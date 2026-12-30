# Deployment

## Architecture

The public website repository builds locally with Astro; the existing published site is hosted on GitHub Pages at **https://hailinklabs.com**. The site has no runtime backend.

The private `internal/` submodule contains records only. Local website checks and builds do not read the submodule; no private-repository credentials are needed. Never copy internal records into `src/`, `public/`, `dist/`, public logs or artifacts.

## Workflow

The user's updated 2026-10-07 policy allows Actions only to publish locally verified output and inspect that deployment's progress. All builds and tests remain local. Copilot coding agents, automated AI reviews, GitHub Models and AI workflows remain prohibited.

The manual-only workflow on main verifies the operator-supplied SHA-256 of `.pages-release/site.tar.gz`, extracts it and uploads/deploys Pages. It does not install dependencies, build, test or read private submodules. The adjacent manifest records website source and file hashes. Prepare a new verified package after website changes; dispatching an old package does not publish new source.

Use `[skip ci]` for ordinary source pushes. Keep repository Actions disabled except during an authorized release. Such release authorization permits temporarily enabling Actions, manually dispatching the selected package, reading publication progress and disabling Actions after completion. Verify the live website locally before recording it as released. Keep the existing Pages domain, DNS and email configuration.

A public checkout without initialized submodules supports the local website checks. Use Node.js 22.12.0 or later and leave port 4321 free so Playwright starts the preview for this build.

```sh
npm ci
npx playwright install chromium webkit
npm run check
```

`npm run check` includes the release check, build, SEO checks and browser suite. Run `npm run verify:production` separately with the build that should be live. It compares public responses against local `dist/` and checks the bilingual sitemap routes, robots, favicon, missing-path 404, certificate trust and redirects. An unpublished candidate can produce expected differences.

### Reproduce the local candidate checks

After installing dependencies, use the following sequence in place of the standard `npm run check` above to include screenshots, packaging tests and three mobile Lighthouse runs per selected page. Keep the preview and audit ports (4321, 4322 and 9229) free.

```sh
mkdir -p artifacts
evidence=$(mktemp -d artifacts/checks-XXXXXX)
PLAYWRIGHT_PRODUCTION=0 SITE_VISUAL_AUDIT=1 SITE_VISUAL_OUTPUT="$evidence/screens" \
  PLAYWRIGHT_HTML_OUTPUT_DIR="$evidence/report" npm run check
python3 scripts/test_pages_package.py -v
QUALITY_PRODUCTION=0 QUALITY_RUNS=3 QUALITY_OUTPUT="$evidence/quality" \
  QUALITY_PATHS='/,/templates/time-and-materials-ticket,/products/tmproof,/products/gearproof/demo' \
  npm run audit:quality
```

Only the Chromium desktop project captures the 1440 and 390 pixel screenshots. The other three projects skip those batches by design. Report the skips separately and keep physical Safari testing distinct from browser emulation. In `quality/summary.json`, retain the raw Lighthouse medians alongside the independent `directRobotsCheck` result.

### Prepare the local Pages package

Run `npm run build` from the committed website source. The packaging tool rejects modified or untracked website inputs. From the repository root, snapshot the build that will receive local validation. Keep the snapshot and test logs in an ignored evidence directory.

```sh
source_commit=$(git rev-parse --verify "${SOURCE_COMMIT:-HEAD}^{commit}")
mkdir -p artifacts
evidence=$(mktemp -d "artifacts/pages-$source_commit-XXXXXX")
python3 scripts/prepare-pages-package.py snapshot --source-commit "$source_commit" > "$evidence/candidate.json"
```

To reproduce an existing candidate after documentation-only commits, set `SOURCE_COMMIT` to its original website commit before running the snapshot commands. Compare `snapshotSha256` with the value in [project state](项目当前状态.md). It binds the source commit and the hashes of all built files. The archive SHA-256 identifies the sealed tarball separately.

After the local checks pass, save their actual results in `$evidence/validation.json`. Set `result` to `PASS`, set `contentSourceCommit` to the same full source SHA, copy `snapshotSha256` from `candidate.json` and include a `validation` object with nonempty text fields named `lint`, `typecheck`, `release`, `build`, `seo`, `browser` and `scope`. Include observed counts, skips and limitations in the appropriate fields. This summary goes into the public manifest. Keep raw logs and private details in local evidence.

```sh
python3 scripts/prepare-pages-package.py package \
  --source-commit "$source_commit" \
  --snapshot "$evidence/candidate.json" --validation "$evidence/validation.json"
```

Verify the sealed pair again without writing it. Use the same `--output-dir` on both commands when rehearsing in a local evidence directory.

```sh
python3 scripts/prepare-pages-package.py verify \
  --source-commit "$source_commit" \
  --snapshot "$evidence/candidate.json" --validation "$evidence/validation.json"
```

Both commands compare the source, file inventory and report digest. Rebuild and repeat validation if any input differs. The package command reads the archive back, verifies each file, and writes `.pages-release/site.tar.gz` and `.pages-release/manifest.json`. Use the printed package SHA-256 for the manual dispatch after the package commit reaches main. Use `--output-dir` for a local rehearsal.

Preview notifications with `npm run --silent indexnow:preview -- artifacts/indexnow-baseline.json dist` against the saved pre-deployment baseline. This only reports changed URLs, verified listing-date-only differences and proposed notifications. Missing historical fingerprints require matching archived or live pages. Never replace an unavailable baseline with an empty list.

## Privacy publication gate

`src/data/privacy-review.json` records the existing company publication decision, review date, unresolved items and per-product source-review completion. `npm run release:check` blocks publication until the recorded approval is complete. Authorized maintainers must review the private supporting records when data practices change; the public build does not access them.

## Operations and rollback

For DNS, email or account operations, authorized maintainers must initialize the private submodule and read its engineering handbook and operational records first. Website-only work does not require private access. Do not change infrastructure as part of routine website publishing.

Revert a source change with a normal reviewed Git commit and local verification. Publishing a rollback requires the same separate authorization as a new release. Do not rewrite history or change DNS as a routine deployment rollback.

See [project state](项目当前状态.md) for the public engineering snapshot and [private records instructions](../README.md#private-records) for submodule maintenance.

## Brand assets

The five public brand files are self-contained. Verify them against the V1.1 checksums in the manifest. The brand archive preserves their original HailinkLogo release at commit `9b0fd21397afabdce6ffafea87c352a99e67546a`. The original repository and commit are historical identifiers, never build inputs. Source paths and SHA-256 values are recorded in `src/data/brand-assets.json`. Use the outlined Primary SVG to avoid external font dependencies; keep the original proportions and at least 0.5W surrounding clear space. The header, footer and About use Primary; the homepage uses Symbol; favicon and Apple touch icon use the supplied platform exports. Update assets from the source repository, never redraw them in this website.
