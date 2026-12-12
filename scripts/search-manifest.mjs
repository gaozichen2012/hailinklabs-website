import { readFile, writeFile } from 'node:fs/promises';
import {
  hasListingDate,
  listingFingerprint,
  legacyFingerprint,
  semanticFingerprint,
} from './indexnow-lib.mjs';
const xml = await readFile('dist/sitemap.xml', 'utf8');
const entries = [];
for (const match of xml.matchAll(
  /<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod><\/url>/g,
)) {
  const url = new URL(match[1]);
  const html = await readFile(
    `dist/${url.pathname === '/' ? 'index' : url.pathname.slice(1)}.html`,
    'utf8',
  );
  entries.push({
    url: url.href,
    lastmod: match[2],
    sha256: legacyFingerprint(html),
    semanticSha256: semanticFingerprint(html),
    ...(hasListingDate({ url: url.href }) && {
      listingNeutralSha256: listingFingerprint(html),
    }),
  });
}
if (!entries.length) throw new Error('Empty indexable manifest');
await writeFile(
  'dist/indexnow-manifest.json',
  JSON.stringify({ version: 1, entries }, null, 2) + '\n',
);
console.log(`Search manifest: ${entries.length} unique indexable URLs`);
