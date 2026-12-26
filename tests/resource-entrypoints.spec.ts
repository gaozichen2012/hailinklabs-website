import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
for (const prefix of ['', '/zh']) {
  const lang = prefix || 'en';
  test(`${lang} phone links land directly on the demo and pricing headings with motion enabled`, async ({
    page,
    isMobile,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 320, height: 667 });
    for (const [sheet, destination] of [
      ['time-and-materials-ticket', '/products/tmproof#app-demo'],
      ['puppy-weight-log', '/products/litterround#pricing'],
    ]) {
      await page.goto(prefix + '/templates/' + sheet);
      const link = page.locator(
        `.task-app-shortcut a[href="${prefix + destination}"]`,
      );
      if (isMobile) await link.tap();
      else await link.click();
      await expect(page).toHaveURL(
        new URL(prefix + destination, page.url()).href,
      );
      await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
      await expect(page.locator('main :target h2').first()).toBeInViewport({
        ratio: 1,
      });
    }
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'smooth');
  });

  test(`${lang} both puppies keep their own two measurements and lead to handover and pricing`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 667 });
    const template = prefix + '/templates/puppy-weight-log';
    await page.goto(template);
    const example = page.locator('.free-resource .example-link');
    await expect(example).toBeInViewport({ ratio: 1 });
    await example.click();
    await expect(page.locator('#filled-example')).toBeInViewport();
    await expect(page.locator('#example-reading')).toHaveText(
      prefix
        ? '同一窝 DEMO-L1，连续两个早晨'
        : 'Two mornings with litter DEMO-L1',
    );
    await expect(page.locator('#example-reading span')).toHaveCSS(
      'white-space',
      'nowrap',
    );
    const puppies = page.locator('.reading .puppies > div');
    await expect(puppies.locator('strong')).toHaveText(['L1-A', 'L1-B']);
    await expect(puppies.first().locator('li')).toHaveText([
      '2026-10-07 08:00 · 350 g',
      '2026-10-08 08:00 · 365 g',
    ]);
    await expect(puppies.last().locator('li')).toHaveText([
      '2026-10-07 08:05 · 370 g',
      '2026-10-08 08:05 · 382 g',
    ]);
    await page.locator('.reading a').press('Enter');
    await expect(page).toHaveURL(
      new RegExp(prefix + '/guides/newborn-puppy-record-keeping#workflow$'),
    );
    await expect(page.locator('#workflow')).toBeInViewport();
    await page.goto(template);
    const shortcut = page.locator('.task-app-shortcut');
    await expect(shortcut).toContainText(prefix ? '工作表' : 'sheet');
    await shortcut.locator('a[href$="#pricing"]').click();
    await expect(page.locator('#pricing')).toBeInViewport();
    await expect(page.locator('#pricing')).toContainText('$9.99');
  });

  test(`${lang} the itemized worksheet and signed app export remain distinct`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 667 });
    await page.goto(prefix + '/templates/time-and-materials-ticket');
    const example = page.locator('.free-resource .example-link');
    await expect(example).toBeInViewport({ ratio: 1 });
    await example.press('Enter');
    const summary = page.locator('.reading');
    await expect(summary).toBeInViewport();
    await expect(summary.locator('h3')).toHaveText(
      prefix
        ? '签认前核对工单 DEMO-T07'
        : 'Check ticket DEMO-T07 before sign-off',
    );
    await expect(summary.locator('h3 span')).toHaveCSS('white-space', 'nowrap');
    await expect(summary.locator('dd')).toHaveText([
      '$100 + $25 = $125',
      '$14 + $12 = $26',
      '$35',
      '$186',
    ]);
    const pending = page.waitForEvent('download');
    await summary.locator('a[download]').click();
    const file = await pending;
    expect(file.suggestedFilename()).toBe('demo-TM-000001.pdf');
    expect(
      (await readFile(await file.path())).equals(
        await readFile('public/products/tmproof/demo-TM-000001.pdf'),
      ),
    ).toBe(true);
    await summary.locator('a[href$="#worked-example"]').click();
    await expect(page.locator('#worked-example')).toBeInViewport();
    await expect(page.locator('#worked-example')).toContainText('DEMO-T07');
    await expect(page.locator('#worked-example')).toContainText('186');
  });

  test(`${lang} parent questions open the correct bilingual policy section`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 667 });
    for (const [slug, topic] of [
      ['cluemend', 'recordings'],
      ['minutesprout', 'learning-data'],
    ]) {
      const product = prefix + '/products/' + slug;
      for (const source of [
        prefix + '/support',
        product,
        product + '/support',
      ]) {
        await page.goto(source);
        const path = product + '/privacy#' + topic;
        const container =
          source === prefix + '/support' ? '.parent-links' : '.page-intro';
        const link = page.locator(`${container} a[href="${path}"]`);
        expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        await link.press('Enter');
        await expect(page).toHaveURL(new URL(path, page.url()).href);
        await expect(page.locator('h2:target')).toBeInViewport();
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
          'href',
          'https://hailinklabs.com' + product + '/privacy',
        );
      }
      for (const id of [topic, 'icloud', 'deletion']) {
        await page.locator(`.policy-topics a[href="#${id}"]`).click();
        await expect(page.locator(`h2#${id}:target`)).toBeInViewport();
      }
      await expect(page.locator('main a[href*="apps.apple.com"]')).toHaveCount(
        0,
      );
    }
  });

  test(`${lang} watch pages identify the visible player as the main video`, async ({
    page,
  }) => {
    for (const slug of ['gearproof', 'calvingpocket']) {
      const product = prefix + '/products/' + slug;
      const path = product + '/demo';
      const url = 'https://hailinklabs.com' + path;
      const graph = async () =>
        JSON.parse(
          (await page
            .locator('script[type="application/ld+json"]')
            .textContent())!,
        )['@graph'] as Record<string, unknown>[];
      await page.goto(product);
      const app = (await graph()).find(
        (node) => node['@type'] === 'SoftwareApplication',
      )!;
      expect(app.subjectOf).toEqual({ '@id': url + '#video' });
      await page.locator(`main a[href="${path}"]`).first().click();
      await expect(page).toHaveURL(new URL(path, page.url()).href);
      const nodes = await graph();
      const videos = nodes.filter((n) => n['@type'] === 'VideoObject');
      expect(videos).toHaveLength(1);
      const web = nodes.find((n) => n['@type'] === 'WebPage')!;
      expect(web.mainEntity).toEqual({ '@id': videos[0]['@id'] });
      expect(videos[0]['@id']).toBe(url + '#video');
      expect(videos[0].mainEntityOfPage).toBe(url);
      expect(videos[0].about).toEqual({ '@id': app['@id'] });
      expect(videos[0].name).toBe(
        (await page.locator('h1').innerText()).trim(),
      );
      expect(videos[0].description).toBe(
        await page.locator('meta[name="description"]').getAttribute('content'),
      );
      const player = page.locator('main video');
      await expect(player).toHaveCount(1);
      await expect(player).toHaveAttribute('controls', '');
      expect(videos[0].thumbnailUrl).toEqual([
        'https://hailinklabs.com' + (await player.getAttribute('poster')),
      ]);
      expect(videos[0].contentUrl).toBe(
        'https://hailinklabs.com' +
          (await player.locator('source').getAttribute('src')),
      );
      for (const [width, height] of [
        [320, 667],
        [390, 844],
      ]) {
        await page.setViewportSize({ width, height });
        await expect(player).toBeInViewport({ ratio: 0.99 });
      }
    }
  });
}
