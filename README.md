# FORU website

The FORU marketing website at `https://foru.services`. HTML, CSS and native JavaScript power 15 pages; local GSAP/ScrollTrigger provides motion. A Cloudflare Worker serves static assets and the inquiry API. Python builds the site; Node runs server and frontend state tests. No frontend framework or database is required.

## Quick start

Use Python 3.11+ and Node 22+. From this repository root:

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
npm run preview
```

Open `http://localhost:8001/`. Stop the server with Ctrl+C. No `npm install` is needed for local build or checks.

## Source structure

| Path | Purpose |
| --- | --- |
| `src/` | Only maintained website source: pages and assets |
| `src/_includes/` | Shared navigation and footer, expanded during build |
| `src/assets/foru/` | CSS, JavaScript, optimized images, licensed fonts and vendor files |
| `workers/index.mjs` | Cloudflare request routing and response security |
| `functions/api/inquiry.js` | Inquiry handler imported by the Worker; not a second implementation |
| `scripts/foru_site/` | Build helpers for templates, assets, SEO and hosting rules |
| `scripts/` | Build, preview, validation and read-only remote audits |
| `tests/` | Python, frontend state, inquiry and Worker regression checks |
| `docs/` | Maintenance, release guidance, legal review and asset attribution |
| `publication.json` | Page allowlist, output paths and legal publication state |
| `site.config.json` | Site origin, page metadata, public integration settings and dynamic assets |
| `wrangler.toml` | Worker configuration; production assets come from `dist/foru` |
| `build/foru/` | Generated private preview, ignored by Git |
| `dist/foru/` | Generated production package, ignored by Git |
| `reports/` | Generated audit results, ignored by Git |

Edit `src/`, never generated output. Do not create another nested website/project copy. An existing preview server must point to this checkout to show its builds.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run preview` | Build private preview and serve on port 8001 |
| `npm run build:preview` | Generate preview without starting a server |
| `npm run build` | Generate production assets |
| `npm run check` | Run local content, asset, motion, Python, API, Worker and SEO checks |
| `npm run audit` | Report unused candidates, duplicates and secret-pattern candidates |
| `npm run test:frontend` | Check motion and isolated demo state |
| `npm run test:inquiry` | Check inquiry API contracts |
| `npm run test:workers` | Check routing, security headers and Worker behavior |

`npm run check` includes local HTTP tests. In a restricted runtime that cannot bind a socket, `FORU_SKIP_HTTP_TESTS=1 npm run check` explicitly skips only those four tests; normal development and CI must run them.

## Build and release

`npm run build` generates only allowlisted pages and referenced assets, verifies links and responsive image references, expands shared templates, creates crawl files and applies content-based asset versions. Preview remains noindex. All 15 production routes are indexable and included in the sitemap under the current owner-requested crawl configuration. Preview and 404 pages retain noindex. Legal text approval is tracked separately in `publication.json`.

A build is not a deployment. The GitHub workflow runs checks and dependency/secret scans; Cloudflare Git build/deploy configuration is managed separately. Build from the repository root using `python3 scripts/build-public.py --production`, with the root Worker configuration. Never publish this entire repository as static files.

Before publishing, compare existing Cloudflare bindings and secrets with `wrangler.toml`; preserve the active production KV, mail settings and edge rules. `npm run build` does not approve legal text, provision integrations or certify production readiness. See [release guidance](docs/seo/WORKERS_RELEASE_GUIDE.md), [legal review](docs/legal/IMPLEMENTATION_REVIEW.md) and [maintenance](docs/MAINTENANCE_GUIDE.md).

## Runtime ownership

`foru-ui.js` owns navigation and inquiry submission; `foru-story.js` owns existing tabs and scroll stories; `foru-cards.js` owns disclosures; `foru-demos.js` owns isolated illustrative device state. Homepage hero files are protected by `docs/HERO_LOCK.json`. Do not introduce additional event handlers for these same controls.

Add runtime-computed assets to `site.config.json` before using them. The asset audit cannot infer arbitrary dynamic URLs or prove that a CSS selector is unused. Required licenses and attribution are retained in [third-party notices](THIRD_PARTY_NOTICES.md).

## Device performance

`foru-performance.js` owns the shared rendering budget and loads before feature controllers. Phones up to 767px, devices reporting up to 4 GB memory or 4 CPU threads, Data Saver and slow reported connections use lightweight decorative motion. Missing hardware information alone does not classify a desktop as slow. Reduced-motion preferences also apply. Device classification is conservative for the current page visit; controls and content do not depend on the animation libraries.

Low-budget pages skip decorative GSAP timelines, height animations and hidden character-image creation. CSS removes infinite animations and navigation backdrop blur in this mode. Visible device demos initialize near the viewport; dialogs remain user-initiated. Desktop marquee and hero CSS loops pause outside the viewport or in a hidden tab. Legal navigation uses binary search and only changes link state when the active section changes.

Founder portraits use lazy loading, async decoding, fixed dimensions and responsive 480px/800px/original variants. These are deliberate display sizes, not duplicate project copies. Avoid deleting a responsive variant referenced in `srcset`.

`npm run test:frontend` includes policy, hidden-artwork, marquee lifecycle and legal-navigation work-budget regressions. These deterministic tests do not measure actual phone FPS, input latency, browser layout or field Core Web Vitals; verify representative real phones before making speed guarantees.
