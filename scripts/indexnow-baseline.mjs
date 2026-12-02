import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { migrateLegacyManifest, validateManifest } from './indexnow-lib.mjs';

const run = promisify(execFile);
const manifestUrl = 'https://hailinklabs.com/indexnow-manifest.json';

async function liveText(url) {
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Baseline HTTP ${response.status}: ${url}`);
  return response.text();
}

// Prefer the exact published package when it is still in the checkout. Verify
// its tarball digest and its own copy of the observed manifest before use.
async function previousPackage(manifest) {
  const archive = '.pages-release/site.tar.gz';
  const unpack = async (member) =>
    (
      await run('tar', ['-xOzf', archive, './' + member], {
        maxBuffer: 4 * 1024 * 1024,
      })
    ).stdout;
  try {
    const release = JSON.parse(
      await readFile('.pages-release/manifest.json', 'utf8'),
    );
    const actual = createHash('sha256')
      .update(await readFile(archive))
      .digest('hex');
    if (
      actual === release.packageSha256 &&
      JSON.stringify(JSON.parse(await unpack('indexnow-manifest.json'))) ===
        JSON.stringify(manifest)
    ) {
      return (url) => {
        const path = new URL(url).pathname;
        return unpack(path === '/' ? 'index.html' : path.slice(1) + '.html');
      };
    }
  } catch {
    // A checkout without the previous release can still capture live pages.
  }
}

export async function prepareBaseline(manifest) {
  validateManifest(manifest);
  if (manifest.entries.every((entry) => entry.semanticSha256)) return manifest;
  const unpack = await previousPackage(manifest);
  if (unpack) return migrateLegacyManifest(manifest, unpack);
  // A saved raw v1 baseline may be opened after deployment. Fetch its pages
  // only while that exact manifest is still live, including after the capture.
  async function verifyLiveVersion() {
    if (
      JSON.stringify(
        validateManifest(JSON.parse(await liveText(manifestUrl))),
      ) !== JSON.stringify(manifest)
    )
      throw new Error(
        'The previous release is no longer live and its package is unavailable.',
      );
  }
  await verifyLiveVersion();
  const migrated = await migrateLegacyManifest(manifest, liveText);
  await verifyLiveVersion();
  return migrated;
}
