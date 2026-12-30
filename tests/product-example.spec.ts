import { test, expect } from '@playwright/test';
import { buildAppStoreUrl } from '../src/data/app-store';
const leads = {
  samejob: 'preview-03-reuse-an-invoice',
  gearproof: 'preview-03-check-every-return',
  calvingpocket: 'preview-02-save-without-a-tag',
  pressrecipe: 'preview-02-log-each-press-test',
  litterround: 'preview-02-weigh-the-litter',
  tmproof: 'preview-02-capture-a-signature',
  hybridloop: 'hl12-03-practice',
};
test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
for (const prefix of ['', '/zh']) {
  for (const [slug, file] of Object.entries(leads)) {
    test(`${prefix || 'en'} ${slug} task links show original screens and return to the matching download`, async ({
      page,
      isMobile,
    }) => {
      await page.goto(`${prefix}/products/${slug}`);
      const preview = page.locator('.example-panel');
      await expect(preview.locator('img')).toHaveAttribute(
        'src',
        `/products/${slug}/${file}.jpg`,
      );
      if (isMobile) {
        await page.locator('.example-jump').tap();
        await expect(page.locator('#gallery-preview-title')).toBeInViewport();
      }
      const links = preview.locator('.example-copy a');
      await expect(links).toHaveCount(3);
      const targets = await links.evaluateAll((ls) =>
        ls.map((a) => a.getAttribute('href')!),
      );
      expect(new Set(targets).size).toBe(3);
      for (const [index, hash] of targets.entries()) {
        const a = links.nth(index);
        expect((await a.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        if (isMobile) await a.tap();
        else await a.press('Enter');
        const shot = page.locator(hash);
        await expect(shot).toBeInViewport();
        await expect(shot.locator('img')).toHaveAttribute(
          'src',
          `/products/${slug}/${hash.slice(8)}.jpg`,
        );
        const back = shot.locator(
          index === 2
            ? 'a[href="#get-app"]'
            : 'a[href="#gallery-preview-title"]',
        );
        if (isMobile) await back.tap();
        else await back.press('Enter');
        await expect(
          page.locator(index === 2 ? '#get-app' : '#gallery-preview-title'),
        ).toBeInViewport();
      }
      await expect(
        page.locator('.product-intro .store-download a'),
      ).toHaveAttribute('href', buildAppStoreUrl({ slug })!);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    });
  }
}
