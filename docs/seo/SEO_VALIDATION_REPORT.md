# FORU validation evidence, 8 December 2026

Baseline is an unmodified production build of 3d4468d. Candidate tests ran against the separate local checkout. Live tests describe the previously deployed site. Ordinary HTTPS success is evidence only for the requesting client.

| Test | Status | Evidence and limit |
|---|---|---|
| Production build and full local suite | PASS | npm run check. 106 validated production files, 15 pages, 1,052 internal links. 23 Python tests plus Node and frontend suites. Locked hero DOM and protected assets matched. |
| All public pages on existing production | PASS | scripts/verify-live-seo.py checked the 15 configured URLs for HTTP 200, official canonical, title, description, indexing directives, JSON-LD, H1, image alt attribute and security headers. Sitemap matched the 13 indexable URLs. Two legal pages intentionally excluded. |
| Existing robots and discovery | PASS | Public robots.txt and llms.txt returned 200. Cloudflare returned the wildcard policy and sitemap. Evaluated the wildcard for all 11 requested agents/tokens on a service URL. |
| New local discovery resources | PASS | HTTP GET on robots.txt, sitemap.xml, llms.txt and llms-full.txt returned 200 and byte-for-byte build output. The full guide has 8 service sections and 56 FAQs. Worker tests cover preview 404 for discovery resources. |
| Metadata, rendering and internal links | PASS | Built artifact gate checks canonical inventory, metadata, heading sequence, indexability, fragments and reachability. All 15 pages contain main content and one H1 before browser execution. Alt presence is tested; editorial quality of every image description was not independently user-tested. |
| Structured data | PASS | Parsed JSON-LD on 15 pages and checked all type/property names against the official Schema.org JSON-LD vocabulary. Site tests compare service questions, answers and dates to visible HTML. This is vocabulary/content validation; no eligibility result from Google's Rich Results Test was recorded. |
| Mobile and JS smoke test | PASS | Headless Chrome at 390 × 844 loaded all 15 baseline and all 15 candidate pages. At load, each had one main H1, zero horizontal overflow and zero uncaught JavaScript exceptions. External requests disabled in this local comparison. |
| Forms, demos and Cloudflare contract | PASS | Existing tests exercise inquiry validation and failure paths, Worker methods, preview isolation, route handling, frontend demo state and reduced motion. The contact form rendered at phone width. |
| Live delivery of a real inquiry | NOT TESTED | No customer submission, email or production form side effect. A GET on the live inquiry endpoint returned its expected method rejection. |
| Private resources and security | PASS | Live missing page, private source and configuration probes returned expected 404. Local source audit found zero high-confidence secret-pattern matches. No change to private API access or data collection. |
| HTTP legacy URL single-hop redirect | FAIL | First hop of http://foru.services/index.html?source=old upgrades scheme while retaining index.html. HTTPS index alias redirects again. Review edge redirect order; Worker tests pass in isolation. |
| www alias | BLOCKED | This network could not resolve www.foru.services. Confirm authoritative DNS, certificate and redirect in the Cloudflare account. Bare domain passed. |
| Account WAF configuration and verified bot visits | NOT TESTED | Public headers confirm Cloudflare. Account rules, bot logs and challenges for real search-provider infrastructure were not inspected. |
| AI answers, indexed URL counts, field Core Web Vitals and lead attribution | NOT TESTED | No current platform-specific, field or analytics evidence available in this run. |
| Candidate deployed on Cloudflare | NOT TESTED | Local validation only, per owner request. |

## Before and after

| Measure | Baseline | Candidate |
|---|---:|---:|
| Visible service FAQs across eight pages | 48 | 56 |
| Founder Person nodes with source-profile links | 0 | 3 |
| Service names matching visible service label | 0 | 8 |
| Public full service text guide | Absent from build | 17,335 bytes |
| Public HTML total, 15 files, uncompressed | 952,511 bytes | 961,055 bytes |
| Homepage HTML gzip | 37,431 bytes | 37,439 bytes |
| JavaScript asset bytes, uncompressed | 190,407 | 190,407 |
| Pages with viewport overflow at 390 px | 0/15 | 0/15 |

Exploratory local navigation timing: median across the 15 routes was 42 ms before and 28 ms after, one load per URL, baseline first, same browser session. Cache, start-up and page mix prevent attributing any speed gain. No field LCP, INP or CLS conclusion follows. No visual pixel-diff or real-device coverage beyond the stated smoke test.

## Internal technical readiness rubric

Award the following points for reproducible evidence. This score assesses implementation and release evidence, not search position, citation probability or a vendor metric.

| Category | Earned / possible | Criteria |
|---|---:|---|
| Retrieval and canonical access | 16/20 | 8 for all apex pages reachable, 4 for valid sitemap, 4 for public crawl policy. Reserve 2 for a working www redirect and 2 for one-hop legacy HTTP. |
| Entity and answer clarity | 20/20 | 5 each for connected graph, sourced founder identity, visible service answers and parity between visible and machine-readable answers. |
| Rendering and regression evidence | 16/20 | 4 each for initial HTML, intact links, mobile smoke test and unchanged runtime payload. Reserve 4 for field performance evidence. |
| Security and deployment | 16/20 | 4 each for private paths, preview isolation, Worker unit coverage and local production build. Reserve 4 for account WAF and verified bot traffic evidence. |
| Measurement | 16/20 | 4 each for fixed query inventory, recording protocol, defined metrics and qualification workflow. Reserve 4 for a completed cross-engine baseline with attribution. |
| Total | 84/100 | Local candidate. Re-score from evidence after authorized release. |

Reproduce with npm run check. Run python3 scripts/verify-live-seo.py against the existing public site with a system-trusted CA bundle. [Schema.org vocabulary](https://schema.org/version/latest/schemaorg-current-https.jsonld)
