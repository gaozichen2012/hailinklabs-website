import { expect, test } from '@playwright/test';

const examples = [
  // Detailed examples, short guides, topic lists and the separate wash-test layout.
  'equipment-checkout-log-template',
  'calf-birth-record-sheet',
  'puppy-weight-log-template',
  'how-to-document-extra-work',
  'repeat-invoice-workflow',
  'how-to-import-a-workout',
  'heat-press',
  'wash-test-log-for-heat-press',
];

test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
for (const prefix of ['', '/zh']) {
  test(`${prefix || 'en'} guide links keep the product and support targets separate on a narrow display`, async ({
    page,
    hasTouch,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    for (const slug of examples) {
      await page.goto(prefix + '/guides/' + slug);
      const links = page.locator(
        '.resource-body section > ul > li > a[href^="' +
          prefix +
          '/products/"]',
      );
      await expect(links.first()).toBeVisible();
      for (const target of await links.all()) {
        const points = await target.evaluate((node) => {
          node.scrollIntoView({ block: 'center' });
          const link = node.getBoundingClientRect();
          const text = document.createRange();
          text.selectNodeContents(node);
          const line = text.getClientRects()[0];
          const x = (line.left + line.right) / 2;
          const y = (line.top + line.bottom) / 2;
          return {
            height: link.height,
            inside: link.left >= -0.5 && link.right <= innerWidth + 0.5,
            clear: [-20, 0, 20].every((d) =>
              node.contains(document.elementFromPoint(x, y + d)),
            ),
          };
        });
        expect(points.height, slug).toBeGreaterThanOrEqual(44);
        expect(points.inside && points.clear, slug).toBeTruthy();
      }
      const first = links.first();
      const path = await first.getAttribute('href');
      if (hasTouch) await first.tap();
      else await first.press('Enter');
      await page.waitForURL((url) => url.pathname === path);
      expect(new URL(page.url()).pathname).toBe(path);
    }
  });
}
