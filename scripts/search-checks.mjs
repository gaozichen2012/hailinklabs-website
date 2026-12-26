import assert from 'node:assert/strict';
import { XMLParser } from 'fast-xml-parser';
import { SyntaxValidator } from 'fast-xml-validator';

export function sitemapEntries(xml) {
  try {
    assert.equal(SyntaxValidator.validate(xml), true);
  } catch (cause) {
    throw new Error('Sitemap must be valid XML', { cause });
  }
  const urls = new XMLParser({
    ignoreAttributes: false,
    isArray: (_name, path) => path === 'urlset.url',
  }).parse(xml).urlset?.url;
  assert(Array.isArray(urls) && urls.length, 'Missing sitemap URLs');
  return urls;
}

export function checkCoverage(listings, guides, templates) {
  for (const slug of listings.keys()) {
    const sheets = templates.filter((t) => t.app === slug);
    const articles = guides.filter((g) => g.app === slug);
    assert(articles.length >= 3, `${slug}: missing guides`);
    assert(sheets.length, `${slug}: missing templates`);
    for (const article of articles)
      assert(
        sheets.some((t) => t.slug === article.template),
        `${slug}: unrelated template`,
      );
  }
}

// Read only the page-level location and date. A watch entry can have a
// thumbnail, a video URL and other namespaced children after its lastmod.
export function indexablePages(xml) {
  const seen = new Set();
  return sitemapEntries(xml).map(({ loc, lastmod }) => {
    assert(
      typeof loc === 'string' &&
        /^https:\/\/hailinklabs\.com\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(
          loc,
        ),
      'Invalid sitemap location',
    );
    assert(!seen.has(loc), 'Duplicate sitemap location');
    seen.add(loc);
    assert(
      typeof lastmod === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(lastmod) &&
        Number.isFinite(Date.parse(lastmod)) &&
        new Date(lastmod).toISOString().slice(0, 10) === lastmod,
      'Invalid sitemap date',
    );
    return { url: new URL(loc), lastmod };
  });
}
