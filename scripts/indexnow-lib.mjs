import { createHash } from 'node:crypto';
import { parse } from 'parse5';

const hash = (value) => createHash('sha256').update(value).digest('hex');

// Keep the original v1 algorithm byte-for-byte for existing manifest consumers
// and for verifying historical HTML before backfilling its semantic hash.
export function legacyFingerprint(html) {
  const parts = [
    html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1],
    html.match(/<title>(.*?)<\/title>/)?.[1],
    ...html.matchAll(/<meta name="(?:description|apple-itunes-app)"[^>]*>/g),
    ...html.matchAll(
      /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
    ),
  ];
  return hash(parts.map(String).join('\n'));
}

const attribute = (node, name) =>
  node.attrs.find((a) => a.name === name)?.value;
function contentTree(node) {
  if (node.nodeName === '#text') return node.value;
  if (!node.tagName) return null;
  const attributes = [];
  for (const { name, value } of node.attrs) {
    if (name === 'class' || name.startsWith('data-astro-cid-')) continue;
    if (
      node.tagName === 'img' &&
      ['sizes', 'loading', 'decoding', 'fetchpriority'].includes(name)
    )
      continue;
    if (name === 'style') {
      // Presentation rarely changes discovery. Keep explicit visibility changes.
      for (const [, property, setting] of value
        .toLowerCase()
        .matchAll(
          /(?:^|;)\s*(display|visibility|content-visibility)\s*:\s*(none|hidden|collapse)\s*(?:!important\s*)?(?=;|$)/g,
        ))
        attributes.push(['style:' + property, setting]);
    } else attributes.push([name, value]);
  }
  return [
    node.tagName,
    attributes.sort(),
    node.childNodes.map(contentTree).filter((child) => child !== null),
  ];
}

function sortedObject(_key, value) {
  if (value && typeof value === 'object' && !Array.isArray(value))
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((k) => [k, value[k]]),
    );
  return value;
}

export function semanticFingerprint(html) {
  const root = parse(html).childNodes.find((n) => n.tagName === 'html');
  const head = root.childNodes.find((n) => n.tagName === 'head');
  const body = root.childNodes.find((n) => n.tagName === 'body');
  const main = body.childNodes.find((n) => n.tagName === 'main');
  if (!main) throw new Error('Missing main content in the IndexNow page');
  const search = [];
  for (const node of head.childNodes.filter((n) => n.tagName)) {
    const name = attribute(node, 'name') || attribute(node, 'property') || '';
    if (
      node.tagName === 'title' ||
      (node.tagName === 'meta' &&
        /^(?:description$|robots$|apple-itunes-app$|og:|twitter:)/.test(
          name,
        )) ||
      (node.tagName === 'link' &&
        ['canonical', 'alternate'].includes(attribute(node, 'rel')))
    )
      search.push(JSON.stringify(contentTree(node)));
    if (
      node.tagName === 'script' &&
      attribute(node, 'type') === 'application/ld+json'
    ) {
      const data = JSON.parse(node.childNodes.map((n) => n.value).join(''));
      search.push(JSON.stringify(data, sortedObject));
    }
  }
  return hash(
    JSON.stringify([attribute(root, 'lang'), contentTree(main), search.sort()]),
  );
}

export async function migrateLegacyManifest(manifest, loadPage) {
  const entries = [...validateManifest(manifest).entries];
  let next = 0;
  async function verifyPages() {
    while (next < entries.length) {
      const index = next++;
      const entry = entries[index];
      if (!needsPage(entry)) continue;
      const html = await loadPage(entry.url);
      if (legacyFingerprint(html) !== entry.sha256)
        throw new Error(
          `HTML does not match the prior IndexNow fingerprint: ${entry.url}`,
        );
      const semanticSha256 = semanticFingerprint(html);
      if (entry.semanticSha256 && entry.semanticSha256 !== semanticSha256)
        throw new Error('Prior semantic fingerprint mismatch: ' + entry.url);
      entries[index] = {
        ...entry,
        semanticSha256,
        ...(hasListingDate(entry) && {
          listingNeutralSha256: listingFingerprint(html),
        }),
      };
    }
  }
  await Promise.all(Array.from({ length: 4 }, verifyPages));
  return { ...manifest, entries };
}

export const changedUrls = (current, previous) => {
  const old = new Map(previous.map((entry) => [entry.url, entry]));
  return current
    .filter((entry) => {
      const prior = old.get(entry.url);
      if (!prior) return true;
      if (!entry.semanticSha256) return entry.sha256 !== prior.sha256;
      if (!prior.semanticSha256)
        throw new Error('Missing verified semantic baseline for ' + entry.url);
      return entry.semanticSha256 !== prior.semanticSha256;
    })
    .map((entry) => entry.url);
};

export function validateManifest(manifest) {
  if (manifest.version !== 1 || !Array.isArray(manifest.entries))
    throw new Error('Invalid search manifest');
  const urls = new Set();
  for (const entry of manifest.entries) {
    const url = new URL(entry.url);
    if (
      url.origin !== 'https://hailinklabs.com' ||
      url.href !== entry.url ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !/^[a-f0-9]{64}$/.test(entry.sha256) ||
      (entry.semanticSha256 !== undefined &&
        !/^[a-f0-9]{64}$/.test(entry.semanticSha256)) ||
      (entry.listingNeutralSha256 !== undefined &&
        !/^[a-f0-9]{64}$/.test(entry.listingNeutralSha256)) ||
      urls.has(entry.url)
    )
      throw new Error('Invalid or duplicate IndexNow URL');
    urls.add(entry.url);
  }
  return manifest;
}

// Only the dated listing attestation is non-editorial. Keep the original
// semantic hash to verify the exact page, including the date, on migration.
export function listingFingerprint(html) {
  return semanticFingerprint(
    html.replace(
      /(Product facts checked against the public US App Store listing: |产品事实已对照公开美区 App Store 核对： )\d{4}-\d{2}-\d{2}(?=\. <a href="https:\/\/apps\.apple\.com\/us\/app\/)/g,
      '$1[checked]',
    ),
  );
}
export const hasListingDate = (entry) =>
  /^\/(?:zh\/)?products\/gearproof$/.test(new URL(entry.url).pathname);
export const needsPage = (entry) =>
  !entry.semanticSha256 ||
  (hasListingDate(entry) && !entry.listingNeutralSha256);

export function notificationPlan(current, previous) {
  const changed = changedUrls(current, previous);
  const before = new Map(previous.map((entry) => [entry.url, entry]));
  const after = new Map(current.map((entry) => [entry.url, entry]));
  const dateOnly = changed.filter((url) => {
    const prior = before.get(url),
      next = after.get(url);
    return (
      prior &&
      hasListingDate(next) &&
      prior.listingNeutralSha256 &&
      prior.listingNeutralSha256 === next.listingNeutralSha256
    );
  });
  return {
    changed,
    dateOnly,
    urls: changed.filter((url) => !dateOnly.includes(url)),
  };
}
