import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  notificationPlan,
  changedUrls,
  legacyFingerprint,
  semanticFingerprint,
  migrateLegacyManifest,
  validateManifest,
} from './indexnow-lib.mjs';
import {
  checkCoverage,
  sitemapEntries,
  indexablePages,
} from './search-checks.mjs';
const a = {
  url: 'https://hailinklabs.com/products/tmproof',
  sha256: 'a'.repeat(64),
};
const b = {
  url: 'https://hailinklabs.com/guides/time-and-materials-ticket-template',
  sha256: 'b'.repeat(64),
};
test('IndexNow submits changed or new content, not unchanged deploys', () => {
  assert.deepEqual(changedUrls([a, b], [a, b]), []);
  assert.deepEqual(changedUrls([a, b], [a]), [b.url]);
  assert.deepEqual(changedUrls([{ ...a, sha256: 'c'.repeat(64) }, b], [a, b]), [
    a.url,
  ]);
  assert.deepEqual(changedUrls([a], []), [a.url]);
});
const page = `<html lang="en"><head><title>Records</title>
<meta name="description" content="A record"><link rel="canonical" href="https://hailinklabs.com/records">
<script type="application/ld+json">{"name":"Record","@type":"WebPage"}</script></head>
<body><header>Menu</header><main><p class="example astro-xx23" data-astro-cid-xx23>Sample <a href="/sheet">sheet</a>.</p></main></body></html>`;
const fingerprintEntry = (html) => ({
  url: a.url,
  sha256: legacyFingerprint(html),
  semanticSha256: semanticFingerprint(html),
});

test('IndexNow ignores compiler and serialization churn while preserving authored content', () => {
  const equivalent = page
    .replace('example astro-xx23', 'example')
    .replace('data-astro-cid-xx23', 'data-astro-cid-yy34')
    .replace('Menu', 'Menu changed')
    .replace(
      '"name":"Record","@type":"WebPage"',
      '"@type":"WebPage", "name":"Record"',
    );
  assert.notEqual(legacyFingerprint(page), legacyFingerprint(equivalent));
  assert.deepEqual(
    changedUrls([fingerprintEntry(equivalent)], [fingerprintEntry(page)]),
    [],
  );
  for (const [from, to] of [
    ['Sample ', 'A sample '],
    ['href="/sheet"', 'href="/new-sheet"'],
    ['class="example', 'aria-hidden="true" class="example'],
    ['<title>Records', '<title>Record guide'],
    ['content="A record"', 'content="A guide"'],
    ['.com/records"', '.com/guide"'],
    ['"name":"Record"', '"name":"Sheet"'],
    ['lang="en"', 'lang="zh-CN"'],
  ])
    assert.deepEqual(
      changedUrls(
        [fingerprintEntry(page.replace(from, to))],
        [fingerprintEntry(page)],
      ),
      [a.url],
      from,
    );
});

test('image delivery and visual styling leave discovery unchanged while resources and visibility remain significant', () => {
  const markup =
    '<img class="preview" style="color: red" sizes="50vw" src="/photo.jpg" srcset="/small.webp 320w" alt="Checkout form">';
  const sample = page.replace('Sample ', markup);
  const change = (from, to) =>
    changedUrls(
      [fingerprintEntry(sample.replace(from, to))],
      [fingerprintEntry(sample)],
    );
  for (const [from, to] of [
    [
      'sizes="50vw"',
      'sizes="auto, 50vw" loading="lazy" decoding="async" fetchpriority="low"',
    ],
    ['class="preview"', 'class="updated thumbnail"'],
    ['style="color: red"', 'style="margin:0;color:blue"'],
  ])
    assert.deepEqual(change(from, to), [], from);
  for (const [from, to] of [
    ['/photo.jpg', '/new.jpg'],
    ['/small.webp', '/new.webp'],
    ['Checkout form', 'Handoff receipt'],
    ['class="preview"', 'hidden'],
    ['class="preview"', 'aria-label="Detail"'],
    ['color: red', 'display: none'],
  ])
    assert.deepEqual(change(from, to), [a.url], from);
});

test('legacy snapshot migration verifies its HTML and does not notify on the added hash', async () => {
  const prior = {
    version: 1,
    entries: [{ url: a.url, sha256: legacyFingerprint(page) }],
  };
  const before = await migrateLegacyManifest(prior, async () => page);
  const after = fingerprintEntry(page.replace(' astro-xx23', ''));
  assert.equal(prior.entries[0].semanticSha256, undefined);
  assert.deepEqual(changedUrls([after], before.entries), []);
  assert.deepEqual(
    changedUrls(
      [fingerprintEntry(page.replace('Sample', 'Updated'))],
      before.entries,
    ),
    [a.url],
  );
  await assert.rejects(
    migrateLegacyManifest(prior, async () =>
      page.replace('Sample', 'Different release'),
    ),
    /prior IndexNow fingerprint/,
  );
  assert.throws(
    () => changedUrls([after], prior.entries),
    /verified semantic baseline/,
  );
});
test('IndexNow rejects other hosts, duplicate URLs and malformed fingerprints', () => {
  for (const entries of [
    [a, a],
    [{ ...a, url: 'https://example.com/' }],
    [{ ...a, sha256: 'invalid' }],
    [{ ...a, semanticSha256: 'invalid' }],
  ])
    assert.throws(() => validateManifest({ version: 1, entries }));
  assert.equal(
    validateManifest({ version: 1, entries: [a, b] }).entries.length,
    2,
  );
});

test('public AI crawler policy preserves all declared allow groups', async () => {
  const { readFile } = await import('node:fs/promises');
  const robots = await readFile('dist/robots.txt', 'utf8');
  for (const bot of [
    'Googlebot',
    'Bingbot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'GPTBot',
    'Claude-SearchBot',
    'Claude-User',
    'ClaudeBot',
    'PerplexityBot',
    'Perplexity-User',
    'Google-Extended',
    '*',
  ]) {
    assert.ok(robots.includes(`User-agent: ${bot}\nAllow: /`), bot);
  }
  assert.ok(!/Disallow:\s*\//i.test(robots));
});
test('fixed AI benchmark has independent categories and unbranded discovery questions', async () => {
  const { readFile } = await import('node:fs/promises');
  const { questions, extensions } = JSON.parse(
    await readFile('tests/ai-discovery-benchmark.json', 'utf8'),
  );
  assert.equal(questions.length, 36);
  assert.equal(new Set(questions.map((q) => q.id)).size, 36);
  const hybridloop = extensions.hybridloop.questions;
  assert.equal(hybridloop.length, 6);
  assert.ok(hybridloop.every((q) => q.app === 'hybridloop'));
  const allQuestions = [...questions, ...hybridloop];
  assert.equal(
    new Set(allQuestions.map((q) => q.id)).size,
    allQuestions.length,
  );
  for (const [category, count] of Object.entries({
    recommendation: 12,
    workflow_template: 12,
    brand_fact: 6,
    negative_fit: 6,
  })) {
    assert.equal(
      questions.filter((q) => q.category === category).length,
      count,
    );
    assert.equal(
      hybridloop.filter((q) => q.category === category).length,
      count / 6,
    );
  }
  for (const q of allQuestions.filter((q) =>
    ['recommendation', 'workflow_template'].includes(q.category),
  ))
    assert.ok(
      !/Hailink|SameJob|GearProof|TMProof|PressRecipe|LitterRound|CalvingPocket|HybridLoop|hailinklabs\.com/i.test(
        q.question,
      ),
    );
});

test('new listings need guides and a template from the same app', () => {
  const listings = new Map([['future', 'listing']]);
  const sheet = { app: 'future', slug: 'form' };
  const guides = [1, 2, 3].map((n) => ({
    ...sheet,
    slug: 'guide' + n,
    template: 'form',
  }));
  assert.throws(
    () => checkCoverage(listings, [], [sheet]),
    /future: missing guides/,
  );
  assert.throws(() => checkCoverage(listings, guides, []), /missing templates/);
  assert.throws(
    () => checkCoverage(listings, guides, [{ ...sheet, slug: 'other' }]),
    /unrelated template/,
  );
  checkCoverage(listings, guides, [sheet]);
});

test('reject malformed sitemap XML before parsing the URL list', () => {
  const xml = '<urlset><url><loc>a</loc></url><url><loc>b</loc></url></urlset>';
  assert.equal(sitemapEntries(xml).length, 2);
  assert.throws(
    () => sitemapEntries(xml.replace('</loc>', '</url>')),
    /valid XML/,
  );
  assert.throws(() => sitemapEntries(xml.slice(0, -9)), /valid XML/);
});

test('only the verified listing date may be omitted from IndexNow', async () => {
  for (const label of [
    'Product facts checked against the public US App Store listing: ',
    '产品事实已对照公开美区 App Store 核对： ',
  ]) {
    const html = page.replace(
      'Sample ',
      label +
        '2026-12-02. <a href="https://apps.apple.com/us/app/gearproof/id1">Official</a> $9 Original ',
    );
    const url = 'https://hailinklabs.com/products/gearproof';
    const make = async (source) =>
      (
        await migrateLegacyManifest(
          { version: 1, entries: [{ ...fingerprintEntry(source), url }] },
          async () => source,
        )
      ).entries;
    const old = await make(html);
    const dated = html.replace('12-02', '12-10');
    assert.deepEqual(notificationPlan(await make(dated), old), {
      changed: [url],
      dateOnly: [url],
      urls: [],
    });
    for (const change of [
      dated.replace('$9', '$10'),
      dated.replace('id1', 'id2'),
      dated.replace('Original', 'Changed'),
      dated.replace('Record', 'Ticket'),
    ])
      assert.deepEqual(notificationPlan(await make(change), old).urls, [url]);
    assert.deepEqual(notificationPlan(await make(dated), []).urls, [url]);
  }
});

test('IndexNow includes each watch page without submitting video and poster URLs', () => {
  const demo = 'https://hailinklabs.com/products/calvingpocket/demo';
  const entry = (loc, extra = '') =>
    `<url><loc>${loc}</loc><lastmod>2026-12-26</lastmod>${extra}</url>`;
  const xml = (body) =>
    `<urlset xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">${body}</urlset>`;
  const media =
    '<video:video><video:thumbnail_loc>https://hailinklabs.com/poster.jpg</video:thumbnail_loc><video:content_loc>https://hailinklabs.com/demo.mp4</video:content_loc></video:video>';
  assert.deepEqual(
    indexablePages(xml(entry(demo, media) + entry(a.url))).map(
      ({ url, lastmod }) => [url.href, lastmod],
    ),
    [
      [demo, '2026-12-26'],
      [a.url, '2026-12-26'],
    ],
  );
  assert.equal(indexablePages(xml(entry(demo, media))).length, 1);
  assert.throws(
    () => indexablePages(xml(entry(demo, media) + entry(demo))),
    /Duplicate/,
  );
  assert.throws(
    () => indexablePages(xml(entry(demo).replace('12-26', '02-30'))),
    /Invalid sitemap date/,
  );
  assert.throws(
    () =>
      indexablePages(
        xml(entry('https://hailinklabs.com.evil.invalid/products')),
      ),
    /Invalid sitemap location/,
  );
  assert.throws(
    () => indexablePages(xml(entry('https://hailinklabs.com/../config'))),
    /Invalid sitemap location/,
  );
  assert.throws(() => indexablePages(xml('')), /Missing sitemap/);
});
