import { readFile, writeFile } from 'node:fs/promises';
import {
  validateManifest,
  hasListingDate,
  listingFingerprint,
  legacyFingerprint,
  semanticFingerprint,
} from './indexnow-lib.mjs';
import { indexablePages } from './search-checks.mjs';
const xml = await readFile('dist/sitemap.xml', 'utf8');
const entries = [];
for (const { url, lastmod } of indexablePages(xml)) {
  const html = await readFile(
    `dist/${url.pathname === '/' ? 'index' : url.pathname.slice(1)}.html`,
    'utf8',
  );
  entries.push({
    url: url.href,
    lastmod,
    sha256: legacyFingerprint(html),
    semanticSha256: semanticFingerprint(html),
    ...(hasListingDate({ url: url.href }) && {
      listingNeutralSha256: listingFingerprint(html),
    }),
  });
}
const manifest = validateManifest({ version: 1, entries });
await writeFile(
  'dist/indexnow-manifest.json',
  JSON.stringify(manifest, null, 2) + '\n',
);
console.log(`Search manifest: ${entries.length} unique indexable URLs`);
