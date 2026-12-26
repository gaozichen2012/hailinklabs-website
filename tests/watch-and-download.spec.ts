import { expect, test } from '@playwright/test';
import { listings } from '../src/data/catalog';
import { buildAppStoreUrl } from '../src/data/app-store';
import { gearproofDemo } from '../src/data/gearproof-demo';
import { calvingpocketDemo } from '../src/data/calvingpocket-demo';

for (const prefix of ['', '/zh']) {
  const lang = prefix ? 'zh' : 'en';

  test(
    lang +
      ' store choice, price and reading order survive resizing with desktop QR available',
    async ({ page }, info) => {
      test.setTimeout(90000);
      const touch = !!info.project.use.hasTouch;
      for (const slug of Object.keys(listings)) {
        await page.goto(prefix + '/products/' + slug);
        const group = page.locator('.product-opening .store-download');
        const button = group.locator('.button');
        await expect(button).toHaveAttribute(
          'href',
          buildAppStoreUrl({ slug })!,
        );
        for (const [width, height] of touch
          ? [
              [320, 568],
              [568, 320],
              [844, 390],
              [932, 430],
              [375, 667],
              [932, 430],
              [390, 844],
            ]
          : [
              [1280, 720],
              [1000, 500],
              [844, 390],
              [601, 360],
              [667, 375],
              [761, 375],
              [999, 599],
              [1024, 768],
              [1440, 900],
            ]) {
          await page.setViewportSize({ width, height });
          await page.evaluate(() =>
            window.scrollTo({ top: 0, behavior: 'instant' }),
          );
          const qr = page.locator('.decision-qr img');
          await expect(group.locator('.price-summary')).toBeInViewport({
            ratio: 0.999,
          });
          await expect(button).toBeInViewport({ ratio: 0.999 });
          expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(
            44,
          );
          // A missing subtitle must not leave an empty grid row that a later
          // data or backup note could occupy above the description.
          const order = await page
            .locator('.product-opening')
            .evaluate((root) => {
              const region = (selector: string) =>
                root.querySelector(selector)!.getBoundingClientRect();
              return (
                region('.data-summary').top >=
                Math.max(
                  region('.product-positioning').bottom,
                  region('.store-download').bottom,
                ) -
                  1
              );
            });
          expect(order).toBe(true);
          if (touch) {
            await expect(qr).toBeHidden();
            // Trial tap verifies the actual hit target. Never follow the external store.
            await button.tap({ trial: true });
          } else {
            await expect(qr).toBeVisible();
            await expect(qr).toBeInViewport({ ratio: 0.999 });
            await button.click({ trial: true });
            await expect(qr).toHaveAttribute(
              'src',
              '/products/' + slug + '/download-qr.png',
            );
            for (const image of await page
              .locator('.decision-qr img,.download-qr img')
              .all()) {
              await expect(image).toHaveCSS('image-rendering', 'pixelated');
              const size = await image.boundingBox();
              expect(size!.width).toEqual(size!.height);
            }
          }
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
          ).toBeLessThanOrEqual(width);
        }
      }
    },
  );
  for (const demo of [gearproofDemo, calvingpocketDemo]) {
    test(
      lang + ' ' + demo.name + ' recorded chapters, captions and return path',
      async ({ page, request }) => {
        await page.setViewportSize({ width: 1280, height: 720 });
        await page.goto(prefix + demo.path);
        const player = page.locator('.watch-player video');
        await expect(player).toBeInViewport({ ratio: 0.999 });
        const box = (await player.boundingBox())!;
        expect(
          Math.min(box.width, (box.height * demo.width) / demo.height),
        ).toBeGreaterThanOrEqual(220);
        const title = page.locator('main h1');
        await expect(title).toBeInViewport({ ratio: 0.999 });
        expect((await title.boundingBox())!.x).toBeGreaterThan(
          box.x + box.width,
        );
        const links = page.locator('.chapter-list a');
        await expect(links).toHaveCount(demo.segments.length);
        for (const [i, step] of demo.segments.entries()) {
          const link = links.nth(i);
          const target = '#step-' + (i + 1);
          await expect(link).toHaveAttribute('href', target);
          await expect(link).toContainText(step.title[prefix ? 1 : 0]);
          await expect(link).toContainText(step.time);
          expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
          await link.click();
          await expect(page.locator(target)).toBeInViewport();
          const clip = page.locator(target + ' a');
          await expect(clip).toHaveAttribute(
            'href',
            demo.video + '#t=' + step.start + ',' + step.end,
          );
          await expect(clip).toHaveAccessibleName(new RegExp(step.time));
          await page.locator('.replay').click();
          await expect(player).toBeInViewport({ ratio: 0.999 });
        }
        const at = (time: string) =>
          time.split(':').reduce((s, v) => s * 60 + Number(v), 0);
        const tracks = player.locator('track');
        await expect(tracks).toHaveCount(2);
        await expect(player.locator('track[default]')).toHaveAttribute(
          'srclang',
          lang,
        );
        for (const track of await tracks.all()) {
          const caption = await request.get((await track.getAttribute('src'))!);
          expect(caption.ok()).toBeTruthy();
          const lines = (await caption.text()).trim().split(/\r?\n\r?\n/);
          expect(lines.shift()).toBe('WEBVTT');
          expect(lines).toHaveLength(demo.segments.length);
          for (const [i, line] of lines.entries()) {
            const [time, ...content] = line.split(/\r?\n/);
            expect(time.split(' --> ').map(at)).toEqual([
              demo.segments[i].start,
              demo.segments[i].end,
            ]);
            expect(content.join('').trim().length).toBeGreaterThan(4);
          }
        }
        for (const [width, height] of [
          [390, 844],
          [320, 568],
          [568, 320],
          [844, 390],
        ]) {
          await page.setViewportSize({ width, height });
          await page.evaluate(() => window.scrollTo(0, 0));
          await expect(player).toBeInViewport({ ratio: 0.999 });
          await expect(title).toBeInViewport({ ratio: 0.999 });
          await expect(links.first()).toBeHidden();
          await page
            .locator('.watch-links a[href="#try-' + demo.slug + '"]')
            .click();
          const store = page.locator('.store-download a');
          await expect(store).toHaveAttribute(
            'href',
            buildAppStoreUrl({ slug: demo.slug, content: 'demo' })!,
          );
          await expect(store).toBeInViewport();
        }
      },
    );
  }
}
