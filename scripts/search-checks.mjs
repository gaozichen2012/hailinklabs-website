import assert from 'node:assert/strict';
import { XMLParser } from 'fast-xml-parser';
import { SyntaxValidator } from 'fast-xml-validator';

export function sitemapEntries(xml) {
  try {
    assert.equal(SyntaxValidator.validate(xml), true);
  } catch (cause) {
    throw new Error('Sitemap must be valid XML', { cause });
  }
  const urls = new XMLParser({ ignoreAttributes: false }).parse(xml).urlset
    ?.url;
  assert(Array.isArray(urls), 'Missing sitemap URLs');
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
