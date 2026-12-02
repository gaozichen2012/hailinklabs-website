import { writeFile, mkdir, readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const brand = JSON.parse(
  await readFile(
    new URL('../src/data/brand-assets.json', import.meta.url),
    'utf8',
  ),
);

const origin = 'https://hailinklabs.com';
// Read the built sitemap so new language routes cannot be silently skipped.
const sitemap = await readFile(
  new URL('../dist/sitemap.xml', import.meta.url),
  'utf8',
);
const businessPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (match) => new URL(match[1]).pathname,
);
if (businessPaths.length === 0)
  throw new Error('Build the site before verifying production.');
const media = JSON.parse(
  await readFile(
    new URL('../src/data/product-media.json', import.meta.url),
    'utf8',
  ),
);
const searchConfig = JSON.parse(
  await readFile('src/data/search-config.json', 'utf8'),
);
const qrTargets = JSON.parse(
  await readFile('src/data/download-qr.json', 'utf8'),
);
const requiredPaths = [
  '/acquisition-manifest.json',
  ...Object.keys(qrTargets).map((slug) => `/products/${slug}/download-qr.png`),
  ...['storyundo', 'cluemend', 'affixhop', 'carttinker'].flatMap((slug) =>
    ['', '/zh'].flatMap((prefix) =>
      ['', '/support', '/privacy'].map(
        (suffix) => `${prefix}/${slug}${suffix}`,
      ),
    ),
  ),
  ...(await readdir(new URL('../public/downloads/', import.meta.url))).map(
    (file) => `/downloads/${file}`,
  ),
  ...['', '/zh'].flatMap((prefix) =>
    ['', '-support', '-privacy'].map((suffix) => `${prefix}/beatmend${suffix}`),
  ),
  '/llms.txt',
  '/indexnow-manifest.json',
  `/${searchConfig.indexNowKey}.txt`,
  ...businessPaths,
  '/404',
  ...media.assets.map((asset) => asset.file.replace(/^public/, '')),
  ...(await readdir(new URL('../public/social/', import.meta.url)))
    .filter((file) => file.endsWith('.png'))
    .map((file) => `/social/${file}`),
  '/robots.txt',
  '/sitemap.xml',
  '/favicon.svg',
  '/favicon-32.png',
  '/apple-touch-icon.png',
  '/brand/hailink-logo.svg',
  '/brand/hailink-symbol.svg',
  ...(await readdir(new URL('../dist/_astro/', import.meta.url)))
    .filter((file) => file.endsWith('.css'))
    .map((file) => `/_astro/${file}`),
];
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const entries = await readdir(dist, { recursive: true, withFileTypes: true });
const files = entries
  .filter((entry) => entry.isFile())
  .map((entry) =>
    relative(dist, join(entry.parentPath, entry.name)).split(sep).join('/'),
  )
  .filter((file) => file !== 'CNAME' && file !== '.nojekyll')
  .sort();
const route = (file) =>
  file === 'index.html' ? '/' : '/' + file.replace(/\.html$/, '');
const builtPaths = new Set(files.map(route));
for (const path of requiredPaths)
  if (!builtPaths.has(path))
    throw new Error(`Missing required build output for ${path}`);

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const request = (url, options) =>
  fetch(url, { signal: AbortSignal.timeout(20000), ...options });

async function readRemote(url, file, size) {
  const video = file.endsWith('.mp4');
  const chunk = 1024 * 1024;
  const hash = createHash('sha256');
  for (let start = 0; ; start += chunk) {
    const end = Math.min(start + chunk, size) - 1;
    const response = await request(
      url,
      video ? { headers: { Range: `bytes=${start}-${end}` } } : {},
    );
    const info = {
      status: response.status,
      finalUrl: response.url,
      contentType: response.headers.get('content-type'),
    };
    const isRange = video && response.status === 206;
    if (
      new URL(response.url).origin !== origin ||
      (!isRange && response.status !== 200)
    ) {
      await response.body?.cancel();
      return { ...info, error: 'Unexpected response', start };
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!isRange) {
      return {
        ...info,
        sha256: digest(bytes),
        body: file.endsWith('.html') ? bytes.toString() : '',
      };
    }
    const contentRange = response.headers.get('content-range');
    if (
      contentRange !== `bytes ${start}-${end}/${size}` ||
      bytes.length !== end - start + 1
    )
      return {
        ...info,
        error: 'Invalid video byte range',
        start,
        end,
        contentRange,
        bytes: bytes.length,
      };
    hash.update(bytes);
    if (end + 1 === size)
      return {
        ...info,
        sha256: hash.digest('hex'),
        rangeRequests: 1 + start / chunk,
      };
  }
}

async function verifyFile(file) {
  const path = route(file);
  const url = origin + path;
  const expected = await readFile(join(dist, file));
  const expectedSha256 = digest(expected);
  const result = await withRetries(url, async () => {
    const remote = await readRemote(url, file, expected.length);
    const { body, ...evidence } = remote;
    if (remote.error) return { ...evidence, pass: false };
    const asset = brand.assets.find((entry) => entry.file === `public${path}`);
    const page = file.endsWith('.html');
    const storyUndo =
      /^\/(?:zh\/)?(?:products\/)?storyundo(?:\/(?:support|privacy))?$/.test(
        path,
      );
    const pass =
      remote.sha256 === expectedSha256 &&
      (!asset || remote.sha256 === asset.sha256) &&
      (!path.endsWith('.pdf') ||
        (remote.contentType || '').includes('application/pdf')) &&
      (!path.endsWith('.csv') ||
        (remote.contentType || '').includes('text/csv')) &&
      (!page ||
        (body.includes(
          path.startsWith('/zh')
            ? '深圳市海狸智联科技有限公司'
            : 'Shenzhen Hailink Technology Co., Ltd.',
        ) &&
          body.includes(`lang="${path.startsWith('/zh') ? 'zh-CN' : 'en'}"`) &&
          (!['/contact', '/products/samejob/support'].includes(path) ||
            body.includes('gaozichen@hailinklabs.com')) &&
          body.includes(
            `rel="canonical" href="${origin}${path.replace(/^((?:\/zh)?)\/beatmend-(support|privacy)$/, '$1/products/beatmend/$2').replace(/^((?:\/zh)?)(\/(?:storyundo|cluemend|affixhop|carttinker|beatmend))(?=\/|$)/, '$1/products$2')}"`,
          ) &&
          body.includes('/brand/hailink-logo.svg') &&
          !(
            storyUndo
              ? /lorem ipsum|placeholder|\bTODO\b|review copy|in development|开发中|\bBeta\b/i
              : /lorem ipsum|placeholder|\bTODO\b|review copy|coming soon/i
          ).test(body) &&
          (!storyUndo ||
            (body.includes(
              path.startsWith('/zh')
                ? '下载链接暂未提供。'
                : 'Download link not yet available.',
            ) &&
              !/href=["']https:\/\/apps\.apple\.com(?:\/|["'])/i.test(body)))));
    return { ...evidence, pass };
  });
  return { file, expectedSha256, ...result };
}

// Only transport errors, throttling and server failures warrant a repeat.
// Keep every failed attempt alongside the final response in the evidence.
async function withRetries(url, check) {
  const previousFailures = [];
  for (let attempt = 1; ; attempt++) {
    let result;
    let retryable;
    try {
      result = await check();
      retryable = result.status === 429 || result.status >= 500;
    } catch (error) {
      result = { pass: false, error: error.cause?.code || error.message };
      retryable =
        error instanceof TypeError ||
        ['TimeoutError', 'AbortError'].includes(error.name);
    }
    if (result.pass || !retryable || attempt === 3)
      return {
        url,
        ...result,
        attempt,
        ...(previousFailures.length && { previousFailures }),
      };
    previousFailures.push({ attempt, ...result });
    await delay(400 * attempt);
  }
}

const results = new Array(files.length);
let nextFile = 0;
async function verifyFiles() {
  while (nextFile < files.length) {
    const index = nextFile++;
    results[index] = await verifyFile(files[index]);
  }
}
await Promise.all(Array.from({ length: 6 }, verifyFiles));

const missingUrl = origin + '/this-page-does-not-exist';
results.push(
  await withRetries(missingUrl, async () => {
    const response = await request(missingUrl);
    const body = await response.text();
    return {
      status: response.status,
      finalUrl: response.url,
      pass:
        response.status === 404 &&
        new URL(response.url).origin === origin &&
        body.includes('Page not found'),
    };
  }),
);
for (const url of [
  'https://www.hailinklabs.com/products/samejob/support?check=1',
  'http://hailinklabs.com/products/samejob?check=1',
]) {
  results.push(
    await withRetries(url, async () => {
      const response = await request(url, { redirect: 'manual' });
      const expected = url.replace(/^http:/, 'https:').replace('www.', '');
      const location = response.headers.get('location');
      await response.body?.cancel();
      return {
        status: response.status,
        location,
        pass: [301, 308].includes(response.status) && location === expected,
      };
    }),
  );
}
await mkdir('artifacts', { recursive: true });
const failures = results.filter((row) => !row.pass);
await writeFile(
  'artifacts/production-verification.json',
  JSON.stringify(
    { checkedAt: new Date().toISOString(), files: files.length, results },
    null,
    2,
  ),
);
console.log(
  `Production checks: ${results.length - failures.length}/${results.length} passed (${files.length} files, custom 404 and two redirects).`,
);
if (failures.length) {
  console.table(failures);
  process.exitCode = 1;
}
