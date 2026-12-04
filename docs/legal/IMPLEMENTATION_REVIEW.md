# FORU legal implementation review

Assessment date: 29 November 2026. Status: substantive local implementation complete; NOT approved for public release. No qualified-lawyer review or owner publication approval is claimed. The owner selected “Continue local review” when asked for missing business facts.

## Documents and scope

- Privacy Policy: 31 numbered sections, 62 substantive paragraphs, approximately 3,634 words.
- Terms & Conditions: 47 numbered sections, 94 substantive paragraphs, approximately 4,791 words.
- Both requested topic inventories are covered in order, with full paragraphs. The last sections record the unresolved identity/contact facts for local review; they are not approved public contact disclosures.
- Clean titles, H1/H2/H3 hierarchy, green accents, readable column, desktop sticky TOC, native collapsible mobile TOC, active-section indication, native fragment URLs, focus management, back-to-top links and print rules are implemented.
- Dates were deliberately not invented. Final effective/updated date rows require actual approved values.
- Titles/descriptions no longer contain the old draft placeholders. The unapproved pages remain non-indexable and excluded from the sitemap. This is crawl hygiene, not access control.
- A local server was started at 127.0.0.1:8002, serving only the built preview. Do not publish or externally tunnel this review output. A production-mode build is a local compilation candidate, not publication approval.

## Changed files

| File | Change |
| --- | --- |
| src/privacypolicy/index.html | Complete 31-section privacy document and review layout |
| src/tnc/index.html | Complete 47-section terms document and review layout |
| src/assets/foru/css/foru-legal.css | Legal-only responsive, sticky, focus, print and reduced-motion styles |
| src/assets/foru/js/foru-legal.js | Legal-only active TOC, header offset and mobile focus/navigation |
| src/_includes/footer.html | Terms link label changed to Terms & Conditions |
| site.config.json | Legal titles/descriptions; indexability remains false |
| publication.json | Explicit unapproved legal state, null dates and release requirements |
| scripts/inspect-release.py | Block release inspection without legal approval/dates and final rebuilt content |
| tests/test_site.py | Replace obsolete legal-placeholder archive comparison with substantive-section/anchor checks; retain all other page comparisons |
| docs/legal/IMPLEMENTATION_REVIEW.md | Evidence, limitations and completion record |

Generated build/foru and dist/foru were rebuilt. They remain local, ignored outputs. The source audit regenerated its ignored local report. No backend handler, Worker, security settings, homepage, founder content, shared animation or service-page source was changed. The before/after SHA-256 inventory confirms the only pre-existing src files changed are the two legal pages and shared footer label. The hero lock check passed.

## Verified operations versus unknowns

| Item | Source evidence | Finding |
| --- | --- | --- |
| Brand and canonical origin | site.config.json | FORU; https://foru.services |
| Hosting implementation | wrangler.toml; workers/index.mjs | Cloudflare Workers + static assets candidate; account state not verified |
| Services | Service pages and inquiry service allowlist | Web, custom software, mobile, SaaS development, AI automation, cloud/API, UI/UX and sales/marketing |
| Consultation data | contact-us form; foru-ui.js; inquiry.js | Name, email, optional phone/company/budget, service and project description |
| Active inquiry configuration | site.config.json | Route configured as `/api/inquiry`. The form requires a public Turnstile site key before the build enables submissions. |
| Turnstile and Resend | functions/api/inquiry.js | Conditional code only; live credentials, recipient and activation unverified |
| KV | functions/api/inquiry.js | Conditional salted-IP rate counters: TTL 120 seconds; accepted-request references: TTL 86,400 seconds; no form body stored there |
| Hashes | inquiry.js | Linkable hashes may be personal data; not described as anonymous |
| Cookies and browser storage | Maintained JS review | No first-party cookie, localStorage or sessionStorage tracking code found; hosting/security cookies not verified |
| Analytics / marketing | Maintained source review | No analytics SDK, advertising pixel or newsletter flow found; Cloudflare account analytics unknown |
| AI visitor processing | Public inquiry handler | No AI model call or visitor scoring found; AI services described conditionally |
| Payments / subscriptions | Public code | No self-service checkout or subscription product established; project agreements govern commercial conditions |
| Identity / contacts | Config, contact page, footer | No verified legal operator, structure, address, privacy/legal mailbox or authorised grievance officer |
| Retention / transfers | Code and deployment configuration | Only conditional KV TTLs established; mailbox, logs, backups, provider contracts, transfer safeguards and deletion schedule unknown |

## Owner information still needed, in one response

1. Full legal operator name and business structure; registration identifiers only if applicable and verified.
2. Official business/notices address; monitored legal and privacy email; authorised grievance contact name and role.
3. Explicit effective date and last-updated date; approval of the completed text after corrections.
4. Actual live hosting configuration: inquiry enablement, Turnstile, Resend, KV, analytics, cookies, logs and email providers. No secret values are needed.
5. Actual inquiry, mailbox, project-record, log and backup retention/deletion practices; locations and transfer agreements.
6. Existing payment, cancellation, refunds, acceptance, warranty/support, IP and dispute policies, or confirmation that each is negotiated by written project agreement.

Do not merely set approved=true. Resolve and replace local-review identity/contact passages, remove the review banner, insert approved date rows using time elements with datetime attributes, confirm operational claims, set legal indexability true, rebuild, verify the sitemap and run release checks. No automatic build enables publication.

## Legal research and review limits

Official sources were checked for the legal approach below. Applicability remains fact-specific, and this is not a legal opinion or a certification. Some India Code and EUR-Lex full-text fetches timed out or returned bot interstitials; their contents were not represented as fully reviewed. A qualified lawyer should confirm the final text, current amendments and business-specific application before release.

- [DPDP commencement notification, G.S.R. 843(E)](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf): enactment/notification is not simultaneous commencement of every substantive duty and right.
- [DPDP Rules 2025, G.S.R. 846(E)](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf): immediate, one-year and eighteen-month commencement groups. The policy avoids falsely presenting all DPDP individual rights as already enforceable.
- [Government clarification of IT/SPDI Rules](https://www.pib.gov.in/newsite/erelcontent.aspx?lang=2&reg=48&relid=74990): context-specific obligations remain relevant during transition; operator and grievance details require verification.
- [Indian Contract Act official record](https://www.indiacode.nic.in/handle/123456789/12845): capacity and valid acceptance; full-text fetch unavailable in this session.
- [Copyright Act, official IP India text](https://ipindia.gov.in/storage/uploads/docs-operator/910cd3b9-98b0-4713-bbd8-db4d02f95d1c.pdf): signed assignment and express scope rather than assuming payment transfers all rights. Counsel must confirm current amendments.
- [Consumer Protection E-Commerce Rules, official text](https://consumeraffairs.gov.in/public/upload/files/E%20commerce%20rules_1732703966.pdf): preserve mandatory rights and assess actual transaction model; no assertion that a consultation website is a marketplace.
- [Consumer Protection Act official record](https://www.indiacode.nic.in/indiacode/bitstream/123456789/15256/1/eng201935.pdf), [IT Act record](https://www.indiacode.nic.in/indiacode/handle/123456789/1999?locale=en), [Arbitration Act record](https://www.indiacode.nic.in/indiacode/handle/123456789/1978?view_type=browse): full fetches unavailable; final counsel review required. No compulsory arbitration or invented exclusive venue is imposed.
- [ICO lawful-basis guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/a-guide-to-lawful-basis/), [ICO transfer guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/), [EU GDPR official record](https://eur-lex.europa.eu/eli/reg/2016/679): territorial applicability and safeguards must be assessed; no signed SCC/UK instrument is claimed. EUR-Lex full text returned a bot check.
- [California Attorney General CCPA guidance](https://oag.ca.gov/privacy/ccpa): statutory thresholds and activity determine applicability; no blanket CCPA coverage asserted.
- [European Commission AI Act guidance](https://digital-strategy.ec.europa.eu/en/faqs/navigating-ai-act): duties depend on actor, activity and phased application; no generic AI compliance guarantee.
- [RBI current trade-regulation FAQ](https://www.rbi.org.in/SCRIPTS/FAQDisplay.aspx?Id=181): cross-border payment requirements must be assessed for the operator and transaction; no unverified exemption is promised.
- [Cloudflare privacy information](https://www.cloudflare.com/privacypolicy/) and [Resend privacy information](https://resend.com/legal/privacy-policy): provider notices do not prove account activation, contracted safeguards or retention settings.

No arbitrary refund percentage, liability cap, penalty, warranty period, incorporation claim, address, mailbox, DPO appointment or country-specific storage promise was invented.

## Validation

| Check | Result |
| --- | --- |
| Preview and production-mode compilation | PASS; local outputs only |
| Content/internal anchors | PASS; 15 pages, 1,288 source references/anchors |
| Production SEO | PASS; 15 pages, 999 internal links; legal pages intentionally excluded from indexable inventory |
| Hero lock | PASS; approved DOM and four protected style/motion files unchanged |
| Python regression | PASS; 20 tests; pre-existing HTTPError cleanup ResourceWarnings remain |
| Inquiry contract tests | PASS; 18 tests; no real email sent |
| Worker regression | PASS; 22 tests; mocked providers only |
| Story controller | PASS; forward/reverse, manual selection and reduced-motion states |
| Interactive demos | PASS; 9 assertions |
| Source asset/secret-pattern audit | PASS; 88 files, zero unreferenced candidates, duplicate groups or high-confidence matches; not an exhaustive secrets guarantee |
| Desktop browser inspection | PASS; both legal pages at 1280px; readable columns, no hero/nav overlap |
| Mobile browser inspection | PASS; both pages at 390px; no horizontal overflow, native TOC |
| Fragment navigation | PASS; no missing legal TOC targets on either page; desktop terms and mobile privacy target positions clear of navbar; mobile closes and focuses target |
| HTTP | PASS; both loopback preview routes return 200 |
| Accessibility | Semantic landmarks, heading order, native disclosure and focus inspected; not a complete assistive-technology audit |
| Print / reduced motion | Styles implemented and statically inspected; physical print and OS reduced-motion emulation not tested |
| Release inspection | EXPECTED BLOCK: legal text, identity, practices, contacts and dates not approved |
| GitHub / Cloudflare / live pages | NOT PERFORMED; final approval absent |

The old archive-preservation test initially failed because it expected the legal placeholder main elements. It was updated only for the two authorised legal replacements, preserving the checks for all other pages, and all 20 tests then passed.

Preview URLs: http://localhost:8002/privacypolicy/ and http://localhost:8002/tnc/ .

## Crawl configuration update

The subsequent owner SEO request enables indexing of all 15 production routes, including the two legal routes. This changes crawl directives and sitemap inclusion only; it does not supply missing business facts, publication dates or legal-content approval. Preview and 404 noindex protections remain.
