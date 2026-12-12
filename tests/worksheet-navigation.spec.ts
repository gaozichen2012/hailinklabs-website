import { expect, test } from '@playwright/test';
import { templates } from '../src/data/resources';
import { listings } from '../src/data/catalog';

test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
for (const prefix of ['', '/zh']) {
  const lang = prefix || 'en';
  test(`${lang} task links and app index are keyboard and touch operable`, async ({
    page,
    isMobile,
  }) => {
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
    const last = jumps.last();
    const id = await last.getAttribute('href');
    const card = page.locator(id!);
    if (isMobile) await last.tap();
    else await last.press('Enter');
    await expect(card).toBeInViewport();
    const back = card.locator('a[href="#app-jumps"]');
    if (isMobile) await back.tap();
    else await back.press('Enter');
    await expect(page.locator('#app-jumps')).toBeInViewport();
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
    expect(box.y + box.height).toBeLessThanOrEqual(1300);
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
