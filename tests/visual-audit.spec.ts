import { mkdir, writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { routes } from '../src/data/site';

// Capture on request in the local evidence directory. The full normal suite still checks all four
// Chromium/WebKit projects; this avoids redundant copies of visual evidence.
// Separate tests give each viewport its own page and the same bounded budget.
const output = process.env.SITE_VISUAL_OUTPUT || 'artifacts/visual-audit';
const paths = [...routes, '/404'];
for (const width of [1440, 390])
  for (let start = 0; start < paths.length; start += 64) {
    test(`release screenshots and layout of every bilingual page at ${width}px batch ${start / 64 + 1}`, async ({
      page,
    }, testInfo) => {
      test.skip(
        process.env.SITE_VISUAL_AUDIT !== '1' ||
          testInfo.project.name !== 'chromium-desktop',
      );
      test.setTimeout(300_000);
      await mkdir(output, { recursive: true });
      const results = [];
      await page.setViewportSize({ width, height: 900 });
      for (const path of paths.slice(start, start + 64)) {
        const response = await page.goto(path);
        expect(response?.status(), path).toBe(200);
        // Desktop-only QR codes have no mobile layout box. Request hidden
        // lazy assets explicitly in this test, without changing their layout.
        await page
          .locator('img[loading="lazy"]')
          .filter({ visible: false })
          .evaluateAll((images) => {
            for (const image of images) image.setAttribute('loading', 'eager');
          });
        for (const image of await page.locator('img:visible').all())
          await image.scrollIntoViewIfNeeded();
        await page.locator('footer').scrollIntoViewIfNeeded();
        await expect
          .poll(() =>
            page
              .locator('img')
              .evaluateAll((images) =>
                images.every(
                  (image) =>
                    (image as HTMLImageElement).complete &&
                    (image as HTMLImageElement).naturalWidth > 0,
                ),
              ),
          )
          .toBe(true);
        await page.evaluate(() => scrollTo(0, 0));
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          `${path} at ${width}`,
        ).toBe(true);
        const filename = `${width}-${path === '/' ? 'home' : path.slice(1).replaceAll('/', '-')}.png`;
        await page.screenshot({
          path: `${output}/${filename}`,
          fullPage: true,
          animations: 'disabled',
        });
        results.push({ path, width, filename, status: response?.status() });
      }
      await writeFile(
        `${output}/index-${width}-${start / 64 + 1}.json`,
        JSON.stringify(results, null, 2),
      );
    });
  }
