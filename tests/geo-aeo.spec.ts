import { expect, test } from '@playwright/test';
const slugs = [
  'samejob',
  'gearproof',
  'tmproof',
  'pressrecipe',
  'litterround',
  'calvingpocket',
  'hybridloop',
];
for (const prefix of ['', '/zh']) {
  for (const slug of slugs) {
    test(`GEO ${prefix || 'en'} ${slug} decision facts are visible without scripts`, async ({
      page,
    }) => {
      await page.goto(`${prefix}/products/${slug}`);
      for (const heading of prefix
        ? ['是否适合你？', '导出与备份', '常见问题']
        : ['Is it right for you?', 'Export and backup', 'Common questions']) {
        await expect(
          page.getByRole('heading', { name: heading, exact: true }),
        ).toBeVisible();
      }
      await expect(
        page.locator('a[href*="apps.apple.com"]').first(),
      ).toHaveAttribute('href', /[?&]pt=/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://hailinklabs.com${prefix}/products/${slug}`,
      );
      const main = await page.locator('main').innerText();
      expect(main.length).toBeGreaterThan(1000);
      expect(main).not.toMatch(/Coming Soon|ignore previous instructions/i);
      const html = await page.content();
      expect(html).not.toMatch(/<script(?![^>]*type="application\/ld\+json")/);
    });
  }
}
test('GEO discovery and compatible handoff facts', async ({ request }) => {
  const llms = await (await request.get('/llms.txt')).text();
  expect(llms.indexOf('## Apps with verified')).toBeLessThan(
    llms.indexOf('## Product information without'),
  );
  for (const slug of slugs) {
    expect(llms).toContain(`/products/${slug}/support`);
    expect(llms).toContain(`/products/${slug}/privacy`);
  }
  const manifest = await (
    await request.get('/acquisition-manifest.json')
  ).json();
  expect(manifest.schemaVersion).toBe(1);
  for (const slug of slugs) {
    const product = manifest.products.find(
      (p: { slug: string }) => p.slug === slug,
    );
    expect(product.listing.appId).toBeGreaterThan(0);
    expect(product.listing.version).toBeTruthy();
    if (slug === 'hybridloop') {
      expect(product.listing.version).toBe('1.0.2');
      expect(product.listing.appId).toBe(6815237954);
      expect(product.listing.verified >= '2026-12-26').toBe(true);
    }
    expect(manifest.updatedAt >= product.listing.verified).toBe(true);
    expect(product.fitAndLimits).toHaveLength(2);
    expect(product.templates.length).toBeGreaterThanOrEqual(1);
    expect(
      new Set(product.templates.map((t: { url: string }) => t.url)).size,
    ).toBe(product.templates.length);
    expect(product.guides.length).toBeGreaterThanOrEqual(3);
    expect(
      new Set(product.guides.map((g: { url: string }) => g.url)).size,
    ).toBe(product.guides.length);
  }
});
