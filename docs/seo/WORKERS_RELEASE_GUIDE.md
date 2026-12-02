# Cloudflare Worker release

This repository targets the existing Worker `website` and domain `https://foru.services`. `wrangler.toml` is a local configuration; it does not establish which settings or version are currently deployed.

## Build configuration

- Repository: `sanketpatankar1-ai/Website`.
- Production branch: `main`.
- Root directory: repository root, with no nested project folder.
- Build command: `python3 -m pip install -r requirements.txt && python3 scripts/build-public.py --production`.
- Worker entry: `workers/index.mjs`.
- Static asset directory: `dist/foru`, declared in `wrangler.toml`.
- Deploy command for an authenticated, reviewed Wrangler setup: `npx wrangler deploy --config wrangler.toml`.

GitHub Actions performs checks only. Automatic publication requires the separate Cloudflare Git integration to be connected and configured successfully. Inspect its build and deploy logs when the live site differs from GitHub. Do not upload the repository root as static assets.

## Preserve production configuration

Before deployment, compare the active Worker settings with the local configuration. Preserve production KV bindings, encrypted secrets, domains/routes, edge security rules and mail-provider settings. The inquiry handler requires `INQUIRY_GUARD`, `TURNSTILE_SECRET`, `RESEND_API_KEY`, `GUARD_SALT`, `INQUIRY_TO`, `INQUIRY_FROM` and the configured `SITE_ORIGIN`. Never commit secret values or invent namespace IDs. The preview environment intentionally has no production inquiry bindings.

Record the previous successful Worker version and its environment configuration for rollback. Resolve the legal publication state in `publication.json` before public legal release; `python3 scripts/inspect-release.py` checks that state and the built package. A successful build is not legal approval or proof that account bindings are correct.

## Verification

Run `npm run check`, inspect the local preview and validate the real inquiry integration in staging. Unit tests mock external services; they do not establish real delivery or Cloudflare asset routing. After deployment, check the actual Cloudflare deployment result, domain routing, all public pages, redirects, private-path 404s, mobile behavior and authorized inquiry delivery. `python3 scripts/verify-live-seo.py` writes live HTTP/SEO evidence to `reports/`.

No deployment, credential provisioning, domain change or rollback is performed by the build scripts.
