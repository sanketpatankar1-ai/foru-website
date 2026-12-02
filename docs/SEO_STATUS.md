# FORU SEO and mobile performance

Audit date: 2 December 2026. Changes are local to the existing repository.

## Production audit

- All 15 configured pages returned HTTP 200 with their expected self-canonical URLs and one H1. The homepage response contains its main content in HTML. The homepage, Our Work, and the two legal pages serve metadata that differs from the current local build.
- `/robots.txt` allows crawling and announces `/sitemap.xml`. The live sitemap contains exactly the 13 indexable canonical URLs in the final local configuration. The Privacy Policy and Terms drafts stay accessible by link and outside the index while their publication review is pending. A request with a Googlebot user-agent does not verify how Cloudflare treats authenticated Googlebot.
- The tested missing page and private paths returned 404. The tested HTTPS legacy About URL redirects in one hop and preserves its query.
- The live HTTP index-file alias takes two hops (308 to HTTPS, then 301 to the clean URL). The live slashless SaaS URL uses a 307. Public DNS returned NXDOMAIN for `www.foru.services`. The local Worker tests cover combined aliases and permanent redirects. Production DNS and Cloudflare routing still require a separately authorized release and configuration review.
- Google Search Console denied the signed-in account access to both the domain and HTTPS URL-prefix properties. The sitemap submission and current Google indexing status require an account with verified owner access.

## Local implementation

- Retained static prerendering for all 15 pages and the shared navigation, footer and associated functionality. The production build validates canonicals, unique descriptions, H1s, sitemap and robots directives, visible breadcrumbs, related service links, image dimensions and alt attributes. Responsive photography uses WebP. SVG artwork and PNG platform icons and social share art retain their original formats.
- Kept the visible FAQs and removed the FAQPage markup because Google retired FAQ rich results. [Google Search documentation updates](https://developers.google.com/search/updates)
- Rewrote the homepage search description and replaced repeated boilerplate on Our Work with the specific behavior each concept illustrates. Kept the team bio and its existing co-founder links. Human approval of the copy, verification of individual biographical claims, and the legal publication review remain open.
- Removed the extra stylesheet request for DM Sans and reduced two Industries image downloads without changing their layout or source photos.

## Mobile measurements

Chrome, 360 × 800 CSS pixels at 2× device pixel ratio, 4× CPU slowdown, 150 ms emulated latency, 1.6 Mbps download and 0.75 Mbps upload. Browser cache disabled. Three runs per page. LCP and full load are medians. CLS is the highest observed session-window score. These are lab measurements.

| Build and route | LCP | Full load | Max CLS |
| --- | ---: | ---: | ---: |
| Local home | 1.09 s | 1.71 s | 0.000 |
| Local website development | 0.77 s | 1.53 s | 0.000 |
| Local industries | 0.70 s | 1.89 s | 0.095 |
| Local about | 0.67 s | 1.75 s | 0.058 |
| Local contact | 0.69 s | 1.40 s | 0.002 |
| Live home | 1.24 s | 2.74 s | 0.000 |

All 15 local runs across the five measured routes completed their load event in under two seconds. The three live homepage runs took 2.67–3.13 seconds. Industries transferred about 111 KB less in the median run after the responsive image changes, and median full load fell from 2.44 s to 1.89 s. The highest local CLS was 0.095 on Industries.

## Editorial opportunities

The exact term “Forbesgo” did not resolve to an identifiable publisher. A news archive uses the joined text next to a Forbes result, so Forbes is a plausible interpretation. Forbes advises pitching the relevant editorial staff. A candidate pitch could document how an Indian small business measured and reduced exceptions in a workflow, with consent, a reproducible method and verified results. YourStory has an editorial contact for startup stories. Forbes Business Council offers a separate membership-based byline route and publishes a typical editing timeline of four to six weeks. There is no secured placement for Friday, 4 December. [Forbes editorial contact guidance](https://help.forbes.com/support/solutions/articles/73000602668-journalists-working-on-a-story-about-forbes-) · [YourStory editorial contact](https://yourstory.com/contact-us) · [Forbes Business Council](https://councils.forbes.com/forbesbusinesscouncil)
