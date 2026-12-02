# SEO maintenance

`site.config.json` owns the production origin and page metadata. `publication.json` owns the publication allowlist. Keep their page inventories aligned and use unique titles and descriptions.

Run `npm run check` before release. It builds production assets and checks all public routes, internal links, canonicals, schema, sitemap, robots and private-path exclusions. Preview intentionally stays noindex. Legal publication state is tracked separately and must not be inferred from a successful build.

After a successful deployment, run `python3 scripts/verify-live-seo.py`; results go to ignored `reports/live-verification.json`. Run `python3 scripts/measure-pagespeed.py` for real PageSpeed API responses. Network or quota failures are recorded as blocked, never as invented scores. Lab measurements do not certify field Core Web Vitals.

Verify the domain in Search Console and submit `https://foru.services/sitemap.xml`. Check actual canonical selection, indexing, crawl failures and verified bot access. Source changes and Git pushes alone do not prove that the deployed site or search index changed.
