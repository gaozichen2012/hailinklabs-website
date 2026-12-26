import { expect, test } from '@playwright/test';
import { guides, templates } from '../src/data/resources';
import { listings } from '../src/data/catalog';

test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
for (const prefix of ['', '/zh']) {
  const lang = prefix || 'en';
  test(`${lang} task links and app index are keyboard and touch operable`, async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 320, height: 667 });
    for (const start of ['', '/guides']) {
      await page.goto(prefix + start || '/');
      if (!start)
        await expect(page.locator('.hero .button')).toBeInViewport({
          ratio: 1,
        });
      const links = page.locator('.task-links a');
      await expect(links).toHaveCount(3);
      for (const [i, slug] of [
        'time-and-materials-ticket',
        'repeat-customer-invoice',
        'equipment-checkout-log',
      ].entries()) {
        await expect(links.nth(i)).toHaveAttribute(
          'href',
          prefix + '/templates/' + slug,
        );
        expect(
          (await links.nth(i).boundingBox())!.height,
        ).toBeGreaterThanOrEqual(44);
      }
      await links.first().press('Enter');
      await expect(page.locator('#downloads')).toBeVisible();
    }
    await page.goto(prefix + '/products');
    const jumps = page.locator('#app-jumps a');
    await expect(jumps).toHaveCount(Object.keys(listings).length);
    for (const jump of await jumps.all()) {
      const id = await jump.getAttribute('href');
      const card = page.locator(id!);
      await expect(jump.locator('span')).not.toBeEmpty();
      await expect(jump.locator('small')).not.toBeEmpty();
      if (isMobile) await jump.tap();
      else await jump.press('Enter');
      await expect(card).toBeInViewport();
      for (const target of [
        'h3',
        '.card-value',
        '.store-download .button',
        '.price-summary',
      ]) {
        await expect(card.locator(target)).toBeInViewport({ ratio: 1 });
      }
      const back = card.locator('a[href="#app-jumps"]');
      if (isMobile) await back.tap();
      else await back.press('Enter');
      await expect(page.locator('#app-jumps')).toBeInViewport();
    }
    const directory = page.locator('.full-catalog > a[href="#app-jumps"]');
    if (isMobile) await directory.tap();
    else await directory.press('Enter');
    await expect(page.locator('#app-jumps')).toBeInViewport();
  });

  test(`${lang} each guide keeps the worksheet first and points to its own app`, async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 390, height: 844 });
    const visited = new Set<string>();
    for (const guide of guides) {
      await page.goto(prefix + '/guides/' + guide.slug);
      const task = page.locator('.task-shortcuts');
      await expect(task.locator('a').first()).toHaveAttribute(
        'href',
        prefix + '/templates/' + guide.template,
      );
      const action = task.locator('.task-app-shortcut a');
      const href = (await action.getAttribute('href'))!;
      expect(href.split(/[?#]/)[0].replace(/\/demo$/, '')).toBe(
        prefix + '/products/' + guide.app,
      );
      const box = (await action.boundingBox())!;
      expect(box.y + box.height, guide.slug).toBeLessThan(2 * 844);
      if (visited.has(href)) continue;
      visited.add(href);
      if (isMobile) await action.tap();
      else await action.press('Enter');
      await expect(page).toHaveURL(new URL(href, page.url()).href);
      await expect(
        page.locator(href.includes('#') ? ':target' : 'h1'),
      ).toBeInViewport();
    }
  });

  test(`${lang} filled examples return to the correct files and wide tables scroll locally`, async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 320, height: 667 });
    for (const sheet of templates) {
      await page.goto(prefix + '/templates');
      const link = page.locator(
        `a[href="${prefix}/templates/${sheet.slug}#filled-example"]`,
      );
      if (isMobile) await link.tap();
      else await link.press('Enter');
      await expect(page.locator('#filled-example')).toBeInViewport();
      const sample = page.locator('.worksheet-example');
      await expect(sample.locator('td[lang="en"]').first()).toBeVisible();
      for (const section of sheet.sections.filter(
        (s) => s.columns.length === 2,
      )) {
        for (const label of section.blankLabels)
          await expect(
            sample
              .getByRole('rowheader', {
                name: label[prefix ? 1 : 0],
                exact: true,
              })
              .first(),
          ).toBeVisible();
      }
      const region = sample
        .locator('.record-table-wrap:has(table:not(.metadata-table))')
        .first();
      expect(
        await region.evaluate((el) => el.scrollWidth > el.clientWidth),
      ).toBe(true);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(320);
      if (!isMobile) {
        // Focusing an offscreen scroll region does not always reveal it in WebKit.
        await region.scrollIntoViewIfNeeded();
        await region.focus();
        await expect(region).toBeFocused();
        await expect(region).toBeInViewport();
        // The focus ring must leave the scrolling instructions readable.
        const gap = await region.evaluate((el) => {
          const hint = el.previousElementSibling!;
          const style = getComputedStyle(el);
          return (
            el.getBoundingClientRect().top -
            hint.getBoundingClientRect().bottom -
            parseFloat(style.outlineOffset) -
            parseFloat(style.outlineWidth)
          );
        });
        expect(gap).toBeGreaterThan(0);
        // WebKit scrolls on key repeat. Keep the key down for a real scroll step.
        await page.keyboard.press('ArrowRight', { delay: 160 });
        await expect
          .poll(() => region.evaluate((el) => el.scrollLeft))
          .toBeGreaterThan(0);
      }
      const back = page.locator('.example-actions a[href="#downloads"]');
      if (isMobile) await back.tap();
      else await back.press('Enter');
      await expect(page.locator('#downloads')).toBeInViewport();
      const download = page.locator('.resource-downloads a').first();
      await expect(download).toBeInViewport({ ratio: 1 });
      await expect(download).toHaveAttribute(
        'href',
        '/downloads/' + sheet.slug + '.pdf',
      );
      if (sheet.app === 'samejob') {
        await page
          .locator('.example-actions a[href="#invoice-excel"]')
          .press('Enter');
        await expect(page.locator('#invoice-excel')).toBeInViewport({
          ratio: 1,
        });
        await expect(page.locator('#invoice-excel')).toHaveAttribute(
          'href',
          '/downloads/' + sheet.slug + '.xlsx',
        );
      }
    }
  });

  test(`${lang} every worksheet starts with named downloads and keeps the example printable`, async ({
    page,
    browserName,
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 320, height: 667 });
    for (const sheet of templates) {
      await page.goto(prefix + '/templates/' + sheet.slug);
      const downloads = page.locator('.resource-downloads a');
      const name = sheet.title[prefix ? 1 : 0];
      const all = await downloads.all();
      expect(all.length).toBe(
        ['repeat-customer-invoice', 'equipment-checkout-log'].includes(
          sheet.slug,
        )
          ? 7
          : 5,
      );
      for (const a of all) {
        const href = await a.getAttribute('href');
        const label = await a.getAttribute('aria-label');
        expect(label).toContain(name);
        const zh = prefix
          ? !href!.endsWith('-zh.csv')
            ? '英文'
            : '中文'
          : href!.endsWith('-zh.csv')
            ? 'Chinese'
            : 'English';
        expect(label).toContain(zh);
        expect(label).toMatch(/CSV|PDF|Excel/);
        await expect(a).toHaveAccessibleName(label!);
        const box = (await a.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.x + box.width).toBeLessThanOrEqual(320);
        expect(box.y, href!).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height, href!).toBeLessThanOrEqual(667);
      }
      if (sheet.app === 'tmproof')
        await expect(all[4]).toBeInViewport({ ratio: 1 });
      if (sheet.app === 'samejob') {
        await expect(all[1]).toHaveAttribute(
          'href',
          '/downloads/repeat-customer-invoice.xlsx',
        );
        await expect(all[1]).toBeInViewport({ ratio: 1 });
        await expect(page.locator('.file-languages')).toContainText(
          prefix ? 'CSV 不含公式' : 'CSV has no formulas',
        );
      }
      await expect(all[0]).toBeInViewport({ ratio: 1 });
      const shortcut = page.locator('.task-app-shortcut');
      expect((await shortcut.boundingBox())!.y).toBeGreaterThan(
        (await all.at(-1)!.boundingBox())!.y,
      );
      expect((await shortcut.boundingBox())!.y).toBeLessThan(
        (await page.locator('.worksheet-preview').first().boundingBox())!.y,
      );
      await page.locator('.worksheet-preview summary').first().press('Enter');
      await page.emulateMedia({ media: 'print' });
      await expect(page.locator('.print-only table')).toHaveCount(
        sheet.sections.length,
      );
      await expect(page.locator('.print-only table').first()).toBeVisible();
      await expect(shortcut).toBeHidden();
      await page.emulateMedia({ media: 'screen' });
    }
    await page.goto(prefix + '/templates/time-and-materials-ticket');
    const tab =
      browserName === 'webkit' && process.platform === 'darwin'
        ? 'Alt+Tab'
        : 'Tab';
    await page.keyboard.press(tab);
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
    for (let i = 0; i < 3; i++) await page.keyboard.press(tab);
    const first = page.locator('.resource-downloads a').first();
    await expect(first).toBeFocused();
    const pending = page.waitForEvent('download');
    await page.keyboard.press('Enter');
    expect((await pending).suggestedFilename()).toBe(
      'time-and-materials-ticket.pdf',
    );
  });

  test(`${lang} workflow examples lead to the correct record, video or import sample`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(prefix + '/templates/time-and-materials-ticket');
    const entry = page.locator('.task-app-shortcut a');
    const box = (await entry.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(844);
    await entry.press('Enter');
    await expect(page.locator('#app-demo h2')).toBeInViewport();
    await expect(page.locator('#app-demo')).toContainText('TM-000001');
    await expect(page.locator('#app-demo .quiet')).toContainText(
      prefix ? '虚构' : 'fictional',
    );
    for (const [slug, action, target] of [
      ['equipment-checkout-log', '/products/gearproof/demo', 'video'],
      ['camera-kit-return-checklist', '/products/gearproof/demo', 'video'],
      [
        'repeat-workout-log',
        '/products/hybridloop#hybridloop-demo',
        '#hybridloop-demo h2',
      ],
      [
        'repeat-workout-log',
        '/guides/how-to-import-a-workout#sample-plan',
        '#sample-plan pre',
      ],
    ]) {
      await page.goto(prefix + '/templates/' + slug);
      await page
        .locator(`.task-app-shortcut a[href="${prefix + action}"]`)
        .press('Enter');
      await expect(page.locator(target)).toBeInViewport();
    }
    await page.goto(prefix + '/products/pressrecipe/support');
    await page.locator('a[href$="#backup-restore"]').press('Enter');
    await expect(page.locator('#backup-restore')).toBeInViewport();
    await expect(page.locator('#backup-restore')).toContainText('.pressrecipe');
    await expect(page.locator('#backup-restore')).toContainText('CSV');
  });

  test(`${lang} narrow displays retain focused controls, long tables and large text`, async ({
    page,
  }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 320, height: 667 });
    for (const path of [
      '',
      '/guides',
      '/products',
      ...templates.map((t) => '/templates/' + t.slug),
    ]) {
      await page.goto(prefix + path || '/');
      for (const size of [24, 32]) {
        const result = await page.evaluate((min) => {
          for (const el of document.querySelectorAll<HTMLElement>(
            'body,body *',
          )) {
            if (parseFloat(getComputedStyle(el).fontSize) < min)
              el.style.fontSize = min + 'px';
          }
          const outside = [
            ...document.querySelectorAll<HTMLElement>(
              'main a,main summary,main button, main .record-table-wrap',
            ),
          ].filter(
            (el) =>
              el.offsetWidth &&
              el.getBoundingClientRect().right > innerWidth + 1,
          );
          return {
            excess: document.documentElement.scrollWidth - innerWidth,
            outside: outside.map((a) => a.innerText.slice(0, 32)),
          };
        }, size);
        expect
          .soft(result, prefix + path + ' ' + size)
          .toEqual({ excess: 0, outside: [] });
      }
    }
  });

  test(`${lang} phone visitors can read the use case and reach the store on the first screen`, async ({
    page,
  }) => {
    for (const viewport of [
      { width: 320, height: 568 },
      { width: 375, height: 667 },
    ]) {
      await page.setViewportSize(viewport);
      for (const slug of Object.keys(listings)) {
        await page.goto(prefix + '/products/' + slug);
        const intro = page.locator('.product-intro');
        await expect(intro.locator('.product-positioning')).toBeInViewport({
          ratio: 1,
        });
        const cta = intro.locator('.store-download a');
        await expect(cta).toBeInViewport({ ratio: 1 });
        const box = (await cta.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(
          await cta.evaluate((el) => {
            const rect = el.getBoundingClientRect();
            return el.contains(
              document.elementFromPoint(
                rect.x + rect.width / 2,
                rect.y + rect.height / 2,
              ),
            );
          }),
        ).toBeTruthy();
        await expect(intro.locator('.price-summary')).not.toBeEmpty();
        await expect(intro.locator('.data-summary')).toBeVisible();
      }
    }
  });

  test(`${lang} landscape watch pages keep the controls and heading in view`, async ({
    page,
  }) => {
    for (const viewport of [
      { width: 568, height: 320 },
      { width: 667, height: 375 },
      { width: 844, height: 390 },
    ]) {
      await page.setViewportSize(viewport);
      for (const slug of ['calvingpocket', 'gearproof']) {
        await page.goto(prefix + '/products/' + slug + '/demo');
        const video = page.locator('.watch-player video[controls]');
        await expect(video).toBeInViewport({ ratio: 1 });
        await expect(page.locator('h1')).toBeInViewport({ ratio: 1 });
        expect((await video.boundingBox())!.height).toBeGreaterThanOrEqual(180);
        expect(
          await video.evaluate((el) => getComputedStyle(el).objectFit),
        ).toEqual('contain');
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(viewport.width);
      }
    }
  });

  test(`${lang} watch pages prioritize the recording and all three videos have timed text`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 320, height: 667 });
    for (const route of [
      'gearproof/demo',
      'calvingpocket/demo',
      'hybridloop',
    ]) {
      await page.goto(prefix + '/products/' + route);
      const video = page.locator('video');
      if (route.endsWith('/demo'))
        await expect(video).toBeInViewport({ ratio: 0.98 });
      await expect(video.locator('track')).toHaveCount(2);
      await expect(video.locator('track[default]')).toHaveAttribute(
        'srclang',
        prefix ? 'zh' : 'en',
      );
      const captions = await request.get(
        (await video.locator('track[default]').getAttribute('src'))!,
      );
      expect(captions.ok()).toBeTruthy();
      expect(await captions.text()).toMatch(/^WEBVTT[\s\S]*-->/);
      const poster = await request.get((await video.getAttribute('poster'))!);
      expect(poster.headers()['content-type']).toMatch(/^image\//);
    }
  });
}
