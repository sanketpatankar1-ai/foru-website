# FORU production search audit, 8 December 2026

Baseline recorded before source edits. Production repository main at 3d4468d, independently checked out because the desktop workspace points to a different, older repository. Python assembles HTML into dist/foru. The Cloudflare Worker serves static assets and handles inquiries. No framework change is needed.

## Inventory and findings

- All 15 configured pages build with main content in the initial HTML. Thirteen are intended for indexing. Privacy and terms are intentionally excluded from discovery. Final public legal details and approval remain owner responsibilities.
- All eight service pages already contain a direct introduction, a project process, three capability sections, FAQs, contact links and an update date. Each has six FAQ entries. Repeated generic quotation, schedule and location wording reduces specificity. Improve buyer questions in place rather than add eight pages.
- The existing generator sets titles, descriptions, canonicals, social metadata, sitemaps, Organization, WebSite, page subtypes, Service, BreadcrumbList and FAQPage. About already emits three founder Person nodes. Founder profile links are visible but missing from those nodes. Service names in the graph use promotional H1s. All baseline images have alt attributes. The SEO gate checks headings, metadata, links and fragments; see final validation for results.
- Production returned a readable llms.txt and a wildcard allow policy with a sitemap reference. The short directory lacks detailed answers. Build a separate, production-only text representation using visible sections of indexable pages. Exclude private routes, legal drafts and form values. The current Worker suppresses preview sitemaps but does not explicitly suppress discovery text when preview uses production assets.
- Legal text discusses confidential client and inquiry data. It establishes no explicit new permission to train models on public marketing pages. Preserve existing crawler permissions pending a separate owner decision.
- India is the target audience. Founders' visible profile links and the inquiry page are usable evidence. No verified local office, in-person coverage, public phone, company social profile or customer-approved project results were established. Existing portfolio examples should retain their original labels. Article and LocalBusiness nodes would require matching content and verified facts.
- Website performance already benefits from a combined homepage stylesheet and self-hosted fonts. No rendering-library or design change is indicated. Existing service copy is substantive; the shortest main section is the purpose-built inquiry form (728 characters).
- Cloudflare settings in source name the Worker website while the previous dashboard showed foru-website. Confirm production binding before any later release. Edge HTTP observations cannot establish the rules seen by verified crawlers.

## Public search sample

For an Indore inventory/POS vendor query, public results included a local electronics inventory project narrative from Hexaloop and a wholesale ERP and outlet POS portfolio from SpaceSoft. These are competitor self-descriptions. The useful buyer detail is how inventory moves between locations and how failed sales or returns reconcile. FORU can publish an original acceptance checklist now and a client-approved implementation later. Frequency across AI citations has not been measured. [Hexaloop](https://hexaloop.com/blogs/choose-software-development-company-indore) · [SpaceSoft](https://spacesoft.in/)

## Crawler policy review

| Purpose | Agents or controls | Decision |
|---|---|---|
| Search discovery | Googlebot, Bingbot, OAI-SearchBot, PerplexityBot, Claude-SearchBot | Public indexable pages accessible under existing wildcard. Keep private data behind server controls. |
| User-requested fetch | ChatGPT-User, Perplexity-User, Claude-User | Test actual retrieval separately. Provider behavior for user-initiated access can differ from scheduled crawling. |
| Training-related | GPTBot, ClaudeBot, Google-Extended | Preserve current wildcard. Owner to decide individual training preferences. Google-Extended is a product control, not a separate Google Search crawler. Review its Gemini implications before changing it. |

No user-agent-only WAF exceptions. Inspect verified bot classifications and Security Events in the account before any exception. Google's search eligibility applies to AI Overviews and AI Mode; llms files are experimental. Bing Webmaster Tools provides a separate citation report. [OpenAI](https://developers.openai.com/api/docs/bots) · [Google Search](https://developers.google.com/search/docs/appearance/ai-features) · [Google-Extended](https://developers.google.com/crawling/docs/google-extended) · [Perplexity](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) · [Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) · [Cloudflare](https://developers.cloudflare.com/bots/concepts/bot/verified-bots/) · [Bing](https://www.bing.com/webmasters/help/ai-performance-9f8e7d6c)

The production HTTP baseline returned 28 PASS, 1 FAIL and 1 BLOCKED. All 15 page checks passed. The failed assertion was the first HTTP hop for a legacy index.html URL. The www hostname could not be resolved here. The tested primary domain and sitemap use the bare host.
