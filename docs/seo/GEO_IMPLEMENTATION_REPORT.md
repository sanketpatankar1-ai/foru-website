# FORU implementation handoff

Local candidate based on production repository main at 3d4468d. The older desktop checkout has a different remote. This candidate lives in the separate foru-production-geo directory. Release decision stays with the owner.

| Area | Implementation and changed files |
|---|---|
| Public service answers | In src/services/{website-development,custom-software-development,ai-and-automation,sales-and-marketing,mobile-app-development,saas-development,cloud-solutions,ui-ux-design}/index.html, added one question and practical answer per service in the existing FAQ component. Updated visible dates and their source records in site.config.json. |
| Entity recognition | scripts/foru_site/seo.py reuses homepage metadata for the Organization description, visible service labels for Service names, and the corresponding published founder card links for each Person.sameAs. Person links identify individuals. No organization profile was inferred. Existing stable IDs connect services to their provider, people to FORU, and pages to the official website. |
| Discovery resources | The same build module links the short directory to a production-only llms-full.txt. It serializes service introductions and visible FAQs with canonical source URLs. It reads generated HTML, excludes non-indexable pages and never reads inquiries. No duplicate manually maintained content source. |
| Cloudflare and regression checks | workers/index.mjs suppresses both discovery text routes on preview, even if production assets are attached. tests/workers/worker.test.mjs covers preview and production routing. scripts/check-seo.py checks guide links, answer parity and legal URL exclusions. |
| Documentation | GEO_AUDIT_REPORT.md, this report, AI_VISIBILITY_BENCHMARK.md, SEO_VALIDATION_REPORT.md and GEO_90_DAY_ACTION_PLAN.md are internal under docs/seo. |

## Public content decisions

The website quote question helps buyers in India compare scope, currency, maintenance and tax treatment without publishing an invented rate. The custom software answer walks through a wholesale stock transfer and a retail return. The AI answer describes an invoice pilot with review before posting. Other additions explain lead qualification, offline field work, tenant isolation, retry safety and prototype acceptance. Each example describes a method a buyer can evaluate, rather than a claimed client outcome.

The existing Contact page remains the official inquiry channel. The site has one language. Before adding location-specific claims obtain evidence for Indore/Madhya Pradesh coverage, a public address or delivery model, phone, hours, company profiles, approved founder biographies and publishable customer evidence. Review privacy and terms with the accountable owner. Public-page training preferences require a separate owner decision.

## Production readiness

The candidate passed local build, route, schema, security, mobile and form-behavior checks. It adds no frontend JavaScript, CSS, dependencies or analytics transmission. Local technical readiness is 84/100 under the rubric in the validation report. Real crawler challenge rates, provider acceptance of submissions and field performance still require independent production evidence. Confirm the Worker binding and baseline edge issues before releasing. After approval and deployment, inspect the canonical pages, confirm discovery text matches the release, and compare the benchmark over equal periods.
