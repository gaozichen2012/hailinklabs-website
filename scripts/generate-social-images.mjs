// Regenerate the checked-in 1200 × 630 social cards after changing public copy:
//   node scripts/generate-social-images.mjs
// Run npm ci first. Uses TypeScript and the sharp version already locked through
// Astro, plus local assets and system fonts. No browser or runtime code is added.
// These are brand compositions, not new or modified app interface screenshots.

import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import ts from 'typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'public/social');
const width = 1200;
const height = 630;

// Transpile the site's source data in memory. No build, server, generated module
// or duplicated product descriptions are needed to regenerate the cards.
const asModule = (source) =>
  `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const transpile = (source) =>
  ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
const productsModule = asModule(
  transpile(await readFile(join(root, 'src/data/products.ts'), 'utf8')),
);
const familyModule = asModule(
  transpile(await readFile(join(root, 'src/data/family-products.ts'), 'utf8')),
);
const projectModule = asModule(
  transpile(await readFile(join(root, 'src/data/project-products.ts'), 'utf8')),
);
const catalogSource = transpile(
  await readFile(join(root, 'src/data/catalog.ts'), 'utf8'),
)
  .replace(/from ['"]\.\/products(?:\.ts)?['"]/g, `from '${productsModule}'`)
  .replace(
    /from ['"]\.\/family-products(?:\.ts)?['"]/g,
    `from '${familyModule}'`,
  )
  .replace(
    /from ['"]\.\/project-products(?:\.ts)?['"]/g,
    `from '${projectModule}'`,
  );
const { catalog, categories } = await import(asModule(catalogSource));

const brandManifest = JSON.parse(
  await readFile(join(root, 'src/data/brand-assets.json'), 'utf8'),
);
const mediaManifest = JSON.parse(
  await readFile(join(root, 'src/data/product-media.json'), 'utf8'),
);
async function asset(relativePath, mime) {
  const buffer = await readFile(join(root, relativePath));
  const source = [...brandManifest.assets, ...mediaManifest.assets].find(
    (entry) => entry.file === relativePath,
  );
  assert(source, `Missing source provenance: ${relativePath}`);
  assert.equal(
    createHash('sha256').update(buffer).digest('hex'),
    source.sha256,
    `Source asset changed: ${relativePath}`,
  );
  return `data:${mime};base64,${buffer.toString('base64')}`;
}

const logo = await asset('public/brand/hailink-logo.svg', 'image/svg+xml');
const symbol = await asset('public/brand/hailink-symbol.svg', 'image/svg+xml');
const screenshots = {
  samejob: await asset(
    'public/products/samejob/01-repeat-invoices.jpg',
    'image/jpeg',
  ),
  gearproof: await asset(
    'public/products/gearproof/01-multi-item-handoff.jpg',
    'image/jpeg',
  ),
};

const escape = (value) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        character
      ],
  );

const cards = [
  {
    slug: 'hailink-labs',
    name: 'Small apps.',
    secondLine: 'Real-life value.',
    summary: 'Focused apps for work, training, and family life.',
    category: 'Independent software',
    general: true,
  },
  ...catalog.map((product) => ({
    slug: product.slug,
    name: product.name,
    summary: product.summary[0],
    category: categories.find((category) =>
      category.slugs.includes(product.slug),
    )?.title[0],
  })),
];

// Text and rasterization use the same local font stack. Measure every line so
// future public copy changes fail clearly rather than clipping a social card.
const font = 'Arial';
async function measure(text, size, bold = false) {
  const { info } = await sharp({
    text: {
      text: escape(text),
      font: `${font} ${bold ? 'Bold ' : ''}${size}`,
      rgba: true,
    },
  }).toBuffer({ resolveWithObject: true });
  return info.width;
}

async function balancedLines(text, size, maxWidth) {
  const words = text.split(' ');
  if ((await measure(text, size)) <= 440) return [text];
  const candidates = [];
  for (let index = 1; index < words.length; index += 1) {
    const lines = [
      words.slice(0, index).join(' '),
      words.slice(index).join(' '),
    ];
    const lengths = await Promise.all(lines.map((line) => measure(line, size)));
    if (lengths.every((length) => length <= maxWidth)) {
      candidates.push({ lines, difference: Math.abs(lengths[0] - lengths[1]) });
    }
  }
  candidates.sort((a, b) => a.difference - b.difference);
  assert(
    candidates.length,
    `Summary needs shorter copy or a new layout: ${text}`,
  );
  return candidates[0].lines;
}

async function renderCard(card) {
  assert.match(card.slug, /^[a-z0-9-]+$/);
  assert(card.category, `Missing category for ${card.slug}`);
  const screenshot = screenshots[card.slug];
  const titleSize = card.general ? 80 : 78;
  const summarySize = card.general ? 27 : 32;
  const lines = await balancedLines(card.summary, summarySize, 685);
  assert(
    (await measure(card.name, titleSize, true)) < 736,
    `${card.slug}: title too long`,
  );
  if (card.secondLine) {
    assert(
      (await measure(card.secondLine, titleSize, true)) < 736,
      'Second title line too long',
    );
  }
  const image = screenshot
    ? `<image x="920" y="36" width="220" height="478" href="${screenshot}" preserveAspectRatio="xMidYMid meet"/>
       <text x="1030" y="536" text-anchor="middle" font-size="13" fill="#56655b">App interface · English</text>`
    : `<path d="M898 142H1168 M898 409H1168" stroke="#cad8ce"/>
       <image x="917" y="199" width="232" height="155" href="${symbol}" preserveAspectRatio="xMidYMid meet"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="#f5f7f5"/>
    <rect x="866" width="334" height="551" fill="#e7eee8"/>
    <path d="M866 0V551" stroke="#d7e0d9"/>
    <g font-family="Arial, Helvetica, sans-serif" fill="#17191b">
      ${image}
      <image x="64" y="52" width="292" height="43.05" href="${logo}" preserveAspectRatio="xMinYMid meet"/>
      <text x="64" y="${card.general ? 190 : 219}" fill="#2f7a58" font-size="18" font-weight="600" letter-spacing="1.7">${escape(card.category.toUpperCase())}</text>
      <text x="64" y="${card.general ? 288 : 323}" font-size="${titleSize}" font-weight="700" letter-spacing="-3.3">${escape(card.name)}</text>
      ${card.secondLine ? `<text x="64" y="374" font-size="${titleSize}" font-weight="700" letter-spacing="-3.3" fill="#626269">${escape(card.secondLine)}</text>` : ''}
      ${lines.map((line, index) => `<text x="64" y="${(card.general ? 444 : 391) + index * (card.general ? 38 : 43)}" fill="#555e58" font-size="${summarySize}">${escape(line)}</text>`).join('')}
      <path d="M64 551H1136" stroke="#cad4cb"/>
      <text x="64" y="598" font-size="18" fill="#4d5751">hailinklabs.com</text>
      <path d="M1096 591H1136" stroke="#2f7a58" stroke-width="4"/>
    </g>
  </svg>`;
}

await mkdir(output, { recursive: true });
const selectedSlugs = process.argv.slice(2);
const resourceOnly = selectedSlugs.includes('--resources');
for (const slug of selectedSlugs) {
  if (slug === '--resources' || slug === '--watch') continue;
  assert(
    cards.some((card) => card.slug === slug),
    `Unknown card: ${slug}`,
  );
}
for (const card of cards.filter(
  (card) =>
    !resourceOnly &&
    (!selectedSlugs.length || selectedSlugs.includes(card.slug)),
)) {
  const svg = await renderCard(card);
  const png = await sharp(Buffer.from(svg))
    .png({ compressionLevel: 9 })
    .toBuffer();
  assert.equal(png.readUInt32BE(16), width);
  assert.equal(png.readUInt32BE(20), height);
  const destination = join(output, `${card.slug}.png`);
  await writeFile(destination, png);
  console.log(
    `${card.slug}.png: ${width}×${height}, ${Math.ceil(png.length / 1024)} KiB`,
  );
}

// Resource previews use the actual worksheet fields from the shared source.
// They are independent free worksheets, never representations of app exports.
if (!selectedSlugs.length || resourceOnly) {
  const sheets = JSON.parse(
    await readFile(join(root, 'src/data/templates.json'), 'utf8'),
  );
  for (const sheet of sheets) {
    for (const locale of [0, 1]) {
      const title = sheet.title[locale];
      const lines = locale
        ? [title]
        : title.replace(' Template', '').match(/.{1,25}(?:\s|$)/g) || [title];
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#edf5ef"/><g font-family="Arial, PingFang SC, sans-serif" fill="#173d2c"><text x="56" y="80" font-size="26">HAILINK LABS / ${locale ? '免费模板' : 'FREE TEMPLATE'}</text>${lines.map((line, i) => `<text x="56" y="${200 + i * 62}" font-size="${locale ? 40 : 45}" font-weight="700">${escape(line.trim())}</text>`).join('')}<text x="56" y="410" font-size="26">${sheet.app === 'samejob' ? (locale ? 'PDF · CSV · 公式 Excel' : 'PDF · CSV · Formula Excel') : 'Letter / A4 PDF · CSV'}</text><text x="56" y="460" font-size="22">${locale ? '直接下载 · 无需注册' : 'Direct download · No registration'}</text><text x="56" y="570" font-size="22">hailinklabs.com</text><rect x="680" y="100" width="470" height="440" rx="10" fill="white" stroke="#cad4cb"/><text x="708" y="140" font-size="18">${locale ? '独立工作表预览' : 'Independent worksheet preview'}</text>${sheet.fields
        .slice(0, 7)
        .map(
          (field, i) =>
            `<text x="708" y="${190 + i * 46}" font-size="16">${escape(field[locale])}</text><path d="M708 ${205 + i * 46}H1120" stroke="#d6ded7"/>`,
        )
        .join('')}</g></svg>`;
      const destination = join(
        output,
        `template-${sheet.slug}${locale ? '-zh' : ''}.png`,
      );
      await sharp(Buffer.from(svg)).png().toFile(destination);
      console.log(`${destination}: ${width}×${height}`);
    }
  }
}

// Watch cards are page-level link previews. Keep the full portrait poster
// (not a cropped card) for the player, VideoObject, Open Graph video and sitemap.
// Run node scripts/generate-social-images.mjs --watch for only these four cards.
if (!selectedSlugs.length || selectedSlugs.includes('--watch')) {
  for (const slug of ['gearproof', 'calvingpocket']) {
    const file = join(root, 'src/data', slug + '-demo.ts');
    const demo = (
      await import(asModule(transpile(await readFile(file, 'utf8'))))
    )[slug + 'Demo'];
    assert.equal(demo.slug, slug);
    const frame = await asset('public' + demo.poster, 'image/jpeg');
    const duration = Math.round(demo.segments.at(-1).end);
    const rows = demo.segments.slice(slug === 'gearproof' ? 0 : 1).slice(0, 3);
    assert.equal(rows.length, 3);
    for (const lang of [0, 1]) {
      const label = lang ? '操作演示' : 'VIDEO DEMO';
      const caption = lang
        ? '中英文字幕 · 英文界面'
        : 'English &amp; Chinese captions';
      const titleSize = 78;
      assert((await measure(demo.name, titleSize, true)) < 690);
      const textRows = [];
      for (const [i, row] of rows.entries()) {
        const y = 362 + 61 * i;
        assert((await measure(row.title[lang], 30)) < 568);
        textRows.push(`<text x="64" y="${y}" font-size="23" font-weight="600" fill="#266349">${escape(row.time)}</text>
              <text x="190" y="${y}" font-size="30">${escape(row.title[lang])}</text>`);
      }
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
        <rect width="1200" height="630" fill="#f6f9f5"/>
        <rect x="824" width="376" height="630" fill="#103e38"/>
        <image x="860" y="26" width="304" height="578" href="${frame}" preserveAspectRatio="xMidYMid meet"/>
        <image x="64" y="52" width="272" height="40" href="${logo}" preserveAspectRatio="xMinYMid meet"/>
        <g font-family="Arial, PingFang SC, sans-serif" fill="#14241f">
          <rect x="64" y="153" width="64" height="46" rx="14" fill="#286f51"/>
          <path d="M90 165 107 176 90 187Z" fill="white"/>
          <text x="147" y="184" font-size="24" font-weight="600" letter-spacing="1.2" fill="#225e43">${label} · 0:${duration}</text>
          <text x="61" y="284" font-size="${titleSize}" font-weight="700" letter-spacing="-2">${escape(demo.name)}</text>
          ${textRows.join('')}
          <path d="M64 532H750" stroke="#c0d3c7" stroke-width="2"/>
          <text x="64" y="583" font-size="22" fill="#34564b">${caption}</text>
          <text x="750" y="583" text-anchor="end" font-size="22" fill="#34564b">hailinklabs.com</text>
        </g>
      </svg>`;
      const destination = join(
        output,
        slug + '-demo' + (lang ? '-zh' : '') + '.png',
      );
      const info = await sharp(Buffer.from(svg))
        .png({ compressionLevel: 9 })
        .toFile(destination);
      assert.equal(info.width, width);
      assert.equal(info.height, height);
      assert(info.size < 500_000);
      console.log(slug, lang, info.width, info.height, info.size);
    }
  }
}
