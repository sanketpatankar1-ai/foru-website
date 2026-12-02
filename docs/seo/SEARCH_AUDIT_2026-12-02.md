# FORU search audit

2 December 2026, before implementation. Active checkout baseline: `9bf3df2` in `foru-website`.

| Area | Existing | Gap |
| --- | --- | --- |
| Technical SEO | Static HTML for 15 routes, self-canonicals, descriptions, social tags, H1s, image alt text and dimensions, responsive WebP, font preload, bundled homepage CSS and deferred scripts. Production robots allows crawling and declares a sitemap with 13 URLs. | One description exceeds 155 characters. Sitemap has no `lastmod`. Known legal drafts and previews are intentionally excluded from indexing. |
| AEO and GEO | Eight service pages have service-specific FAQs and details. Organization, WebSite, Service and BreadcrumbList markup is generated. The footer links to the existing team bio. | Short answers near the top of service pages, coverage of buying questions, verified visible update dates, schema matching visible FAQs, and an experimental `llms.txt`. |
| Local | Existing contact page and consistent FORU brand. One English site. | Real service areas, public address, phone, hours, map and verified reviews are unavailable in the supplied business context. Separate language variants and local eligibility are unverified. |
| Measurement | Inquiry JavaScript recognizes the server's accepted-response contract. | No configured analytics destination or click/submission instrumentation. The checkout leaves the inquiry endpoint unset. |

The live XML sitemap was verified earlier in this session and Search Console reported Success with 13 discovered URLs. The latest observed homepage returned 200. Production deployment, field Core Web Vitals and indexing of individual pages are separate checks.
