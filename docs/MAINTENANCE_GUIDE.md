# Maintenance

Edit only maintained source in `src/`. Use `npm run preview` to rebuild and inspect the website, `npm run check` before committing, and `npm run build` for production output. Use `npm run audit` after adding or removing assets; inspect `reports/source-audit.json` before deleting a candidate. Keep `publication.json` and `site.config.json` page inventories aligned.

The build validates static references and explicitly declared dynamic assets. It does not identify every unused CSS rule or JavaScript branch. Shared event controllers and hero files need functional and visual review when changed.

The read-only GitHub workflow runs checks plus dependency and secret scans. It does not deploy. Review actual workflow results; a local test pass is not proof that the remote workflow or deployment succeeded.

Keep credentials in host-managed secrets or ignored local configuration. Do not include documents, reports, tests, source or credentials in public assets. Monitor real host and inquiry-provider failures. Audit access, dependencies, privacy retention, domain renewal and performance regularly.

For recovery, use Git history and a known successful Cloudflare deployment/version. Preserve that version's binding configuration and asset set. Do not store extra source snapshots or backup ZIPs inside the working tree. Test recovery in a separate staging environment.
