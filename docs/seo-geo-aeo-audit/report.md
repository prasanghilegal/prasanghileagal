# SEO / GEO / AEO audit — PraSanghi website

**Date:** 26 November 2026 · **Environment:** local production build (`next build` + `next start`), built with `NEXT_PUBLIC_SITE_URL=https://prasanghilegal.vercel.app` · **Live site:** not inspected (see Unverified).

**Verdict: CONDITIONAL — explicit acceptance required.** No Critical or High issues remain in the code. Two Medium items need a business decision or a value only the client has (V07, V11), and the live-site checks can only run after deploy.

## Stack

Next.js 16.3.5 (App Router), React 19, every route statically prerendered (65 build outputs: 58 pages plus metadata routes). Content lives in typed data files under `src/lib/`. There is no CMS or database. Bilingual EN/HI is done in one URL per page: `<Bi>` renders both languages and CSS shows one. SEO plumbing: `site-config.ts` (`siteUrl`, `pageMetadata()`), `app/sitemap.ts`, `app/robots.ts`, `lib/structured-data.ts`, `app/opengraph-image.tsx`.

## Route inventory (58 indexable pages, all audited)

| Group | Count | Template |
|---|---|---|
| Static pages (home, about ×4, practice areas, people, insights, social initiatives, careers, media, contact, privacy, terms, disclaimer) | 15 | individual `page.tsx` |
| `/practice-areas/[slug]` | 19 | one template |
| `/insights/[slug]` | 10 | one template |
| `/social-initiatives/[slug]` | 7 | one template |
| `/people/[slug]` | 7 | one template |

Not indexable, by design: `/_not-found` (404 with `noindex`), and the server action `actions/send-mail` (not a route). There are no authenticated or admin routes. One redirect: `/people/bhavesh` → `/people/bhavesh-tiwari` (308).

Automated crawl (`scripts/seo-crawl.mjs`), final run: 58/58 sitemap URLs return 200. 0 pages linked but missing from the sitemap, 0 orphans, 0 broken internal links or images, 0 duplicate titles, descriptions or canonicals, 1 `<h1>` on every page, every JSON-LD block parses.

## Violation register

| ID | Sev | Finding | Fix | Verified by | Status |
|---|---|---|---|---|---|
| V01 | High | `siteUrl` fell back to the old project's domain `prasanghi-llp-web.vercel.app`, so a deploy without `NEXT_PUBLIC_SITE_URL` would canonicalise every page, the sitemap and robots to another site. | Fallback is now `VERCEL_PROJECT_PRODUCTION_URL` (Vercel system variable), then localhost. `site-config.ts` | Build + crawl: all canonicals and sitemap hosts are the configured origin. | Fixed |
| V02 | High | FAQ answers (home 14, careers 3) were missing from the HTML: Radix unmounts closed accordion panels, so crawlers saw questions with no answers. | `forceMount` on the panels, closed ones hidden with CSS. `faq-accordion.tsx` | jsdom: answers in the DOM. Chrome: closed answers hidden, open and close still work. | Fixed |
| V02a | High (regression, Round 3) | The first V02 fix showed every answer expanded, because Radix stops hiding panels under `forceMount`. | `[data-state=closed]` → `display:none` on the FAQ accordion. | Chrome: 0 visible before, 1 after a click, 0 after a second click. | Fixed |
| V03 | Medium | Homepage had 4 `<h1>`s (one per hero slide). | First slide `h1`, the rest `h2`. `positioning-hero.tsx` | Crawl: 1 `h1` on `/`. | Fixed |
| V04 | Medium | The only structured data was a sitewide `LegalService` block. | Added `WebSite` (home), `BreadcrumbList` (every page with a breadcrumb, generated from the visible trail), `Person` (advocates), `Article` (insights, firm as author since there are no bylines), `Service` (practice areas), `FAQPage` (mirrors the visible FAQ). The organisation has an `@id` the others reference. `structured-data.ts`, `components/seo/json-ld.tsx` | Crawl: correct types on all 58 pages, values checked against the page. | Fixed |
| V04a | Medium (Round 3) | `Person.honorificPrefix` held the job title (`role` is the position, not "Adv."). | `honorificPrefix: "Adv."`, `jobTitle` = role (+ designation). | Re-read the emitted JSON-LD. | Fixed |
| V05 | Medium | The root layout's `canonical: "/"` and `robots: index,follow` were inherited by the 404 page: canonical pointing to home, plus two contradicting robots tags. | Removed both from the layout. The homepage sets its own canonical. | `/nope`: one `noindex`, no canonical. `/`: canonical is the origin. | Fixed |
| V06 | Medium | Hindi text sat in the en-IN document with no language marker. | `lang="hi"` on the Hindi span in `<Bi>`. | 214 `span[lang=hi]` on `/`. | Fixed |
| V08 | Low | The sitemap stamped static pages with the build time as `lastmod`. | `lastmod` only where a real date exists (insights and initiatives, 17 URLs). | Sitemap inspected. | Fixed |
| V09 | Low | Thin meta descriptions on affiliated organisations, careers, insights, terms and privacy. | Rewritten from facts on each page. | Crawl. | Fixed |
| V10 | Low | JSON-LD serialised without escaping `<`. | `serializeJsonLd()` escapes `<` as `<`. | Code review + parse check. | Fixed |
| V07 | Medium | The footer's LinkedIn icon links to `https://www.linkedin.com` (a placeholder, not the firm's page). It can't be used as `sameAs` either. | Needs the firm's real LinkedIn URL, or remove the icon. | — | **Open: client value** |
| V11 | Medium | Two Vercel projects may serve the same site (old `prasanghi-llp-web`, new `prasanghilegal`) — duplicate content. | Set `NEXT_PUBLIC_SITE_URL` to the chosen domain on **both** projects (both then canonicalise to one), or retire the old project. | — | **Open: decision** |
| V12 | Low | `h1 → h3` heading skip on `/practice-areas`, `/insights`, `/social-initiatives` (card titles under the page title). | Accepted: the cards are a flat list directly under the page heading, so structure stays clear. | — | Accepted |
| V13 | Info | Both languages share one URL, with Hindi hidden by CSS, so Hindi can't rank on its own and there's no hreflang. Separate `/hi` routes would be an architecture change. | Not changed. Recommend only if Hindi search traffic matters. | — | Noted |
| V14 | Info | The first-visit splash covers the page for about 3.2 s, and the BCI disclaimer modal opens on entry. The disclaimer is a legal requirement (Google exempts legally required interstitials). The splash may delay LCP. | Not changed (client-approved design). Measure with PageSpeed after deploy. | — | Noted, UNVERIFIED |

## GEO, AEO and geographic notes

- **Entities:** the firm (legal name, alternates, address, phones), its founder and 7 advocates, and 19 services are now linked in structured data through `@id`. Names match across pages. The domain mailboxes (contact@, support@, director@) do not exist yet, so the site and schema now show `prasanghilegal@gmail.com` everywhere (owner decision, 26 Nov 2026).
- **Crawler access:** `robots.txt` allows all agents. No WAF or bot rules in the repo. All content is server-rendered static HTML.
- **Answers:** the homepage FAQ (14 questions), careers FAQ (3), and each practice area's what/when/how/why/where quick facts are visible and now in the HTML. The insight articles carry dated sources.
- **Geographic:** there's one real office (Indore, `PostalAddress` in schema) plus associate cities listed as text only. There are no city doorway pages, and none should be created. `areaServed` is India, matching the pan-India positioning.
- **Anti-spam check:** no reviews, ratings, prices, awards or fabricated authority signals were found or added. That fits the Bar Council of India's restrictions on advertising.

## Tests

- `tsc --noEmit`: pass. `vitest`: 11/11 pass. `next build`: pass, 65/65 static pages.
- `eslint`: 6 errors, 1 warning, all pre-existing `react-hooks/set-state-in-effect` issues in UI components, unrelated to SEO and present before this audit. Left as is.

## Unverified (needs the live site or an external tool)

1. Live HTTP behaviour of the deployed domain: headers, redirects, Vercel's automatic `noindex` on preview URLs.
2. Google Rich Results Test and Schema Markup Validator on a live URL.
3. PageSpeed Insights / Core Web Vitals (LCP impact of the splash, INP, CLS). No lab or field data was collected.
4. Search Console indexing, Bing Webmaster, AI-answer visibility. None of these can be known before launch.
5. Resolved: the domain mailboxes aren't live yet, so the site shows prasanghilegal@gmail.com.

## After deploy

Set the Vercel env (`NEXT_PUBLIC_SITE_URL` etc.), then rerun `scripts/seo-crawl.mjs` against the live URL, validate one page of each type in the Rich Results Test, run PageSpeed on `/` and an insight page, and submit `/sitemap.xml` in Search Console.
