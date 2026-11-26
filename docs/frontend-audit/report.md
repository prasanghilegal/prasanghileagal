# Frontend audit — PraSanghi website

**Date:** 26 November 2026 · **Build:** local production (`next build` + `next start`) · **Verdict: CONDITIONAL APPROVAL**

No P0 or P1 issues remain. What's left is client assets and decisions (listed below) and six P3 lint items.

## Scope and method

- **Routes:** all 58 (15 static, 19 practice areas, 10 insights, 7 initiatives, 7 advocates). **Components:** about 45, in `src/components/`.
- **Automated, in Chrome:** every route was loaded in a real-layout iframe at 320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1366, 1440, 1600 and 1920px. Each load checked horizontal overflow (and which element caused it), touch targets under 24px, and clipped button labels. Totals: 812 loads in Pass 1, 812 in Pass 2, and 464 in Pass 3 (English and Hindi at 320, 375, 1024 and 1280px).
- **Accessibility:** axe-core with the WCAG 2.0/2.1/2.2 A and AA rule sets, run on all 58 routes at 1440 and 390px (116 scans).
- **Visual:** screenshots of every page template at phone and desktop widths (home, practice area index and detail, people, insights index and detail, contact, careers), plus the changed components after each fix.
- **Not done visually:** I didn't screenshot all 58 routes at all 14 widths. The detail pages share a template with the ones shown, and the automated checks covered every route and width. The open mobile menu was verified by script (sheet opens, focus moves inside it, theme toggle present) because the final screenshot didn't capture.

## Findings and fixes

| ID | Sev | Finding | Fix | Verified |
|---|---|---|---|---|
| F01 | P1 | Every page scrolled sideways at 320 to 375px: the header's logo, theme toggle, language toggle and menu button were wider than the screen. | `site-header.tsx`: 16px side padding on phones. Below `sm` the theme toggle moves into the menu sheet. Order is now language toggle, then menu (thumb side). Logo is h-10 below 400px. | Pass 3: 0/232 overflow at 320 and 375 in English and Hindi. Screenshots. |
| F02 | P1 | The homepage button "Learn More About Legal Drafting & Documentation" was 389px wide and couldn't wrap. | Allowed to wrap (`h-auto min-h-11 whitespace-normal`). | Screenshot at 320. |
| F03 | P1 | `Button` `accent` variant (the CTA band on every page) used `text-navy-900` and `hover:bg-gold-400`. Neither token exists, so the label fell back to off-white on `gold-600` (4.43:1, below AA's 4.5:1) and hover did nothing. | Dark ink on `gold-300` (about 9.8:1, about 6.7:1 in the classic theme), hover to `gold-100`. | Computed style + screenshot. |
| F04 | P2 | The homepage hero scroll area showed a second scrollbar inside the page. | `scrollbar-hide` on the hero container. The step indicator and advance button remain. | Screenshot at 1280. |
| F05 | P2 | Display and large-heading sizes were fixed at 44px and 64px, so article titles ran six lines at 375px. | Fluid `clamp()` in the `globals.css` type tokens. Desktop sizes are unchanged maxima. | Screenshots. |
| F06 | P2 | Controls used the compact shadcn defaults (32px buttons with 10px padding, 32px inputs), which looked cramped for a professional services site. | Buttons: default 40px / px-4, lg 44px / px-5, sm 32px, icon 40px. Inputs and select 40px, textarea min 96px. | Screenshots, overflow sweeps. |
| F06a | P1 (regression, Pass 2) | F06 widened the header CTA, so the desktop header overflowed by 21px at 1280px (Windows scrollbar). | Header CTA keeps px-3, and the header gaps tightened at xl. | Pass 3: 0/116 at 1280 in English and Hindi. Screenshot. |
| F07 | P2 | The footer LinkedIn icon target was 20×20px. | 40px hit area with negative margin, so the icon doesn't move. | Pass 2 target scan. |
| F08 | P2 | The "01–04" numerals on `/about/vision-values` used `gold-500` on white (about 2.6:1, below 3:1 for large text). The only axe violation on the site. | `gold-600` (about 5:1). | axe: 0 violations. |
| F09 | P3 | The careers placeholder was clipped at 320px. | Shortened to "e.g. Litigation Associate". | — |
| F10 | P3 | The language toggle and theme toggle were different heights (33px vs 36px). | Both 36px. | Screenshot. |
| F11 | P3 | An unused `eslint-disable` in `layout.tsx`, and a dead variable in `scripts/seo-crawl.mjs`. | Removed. | `eslint`: 0 warnings. |

## Remaining (not fixed, with reason)

| Sev | Item | Why |
|---|---|---|
| P2 | Pankaj Giri Goswami's headshot is black-and-white while the other six are colour. | Needs a colour photo from the client. |
| P2 | The footer LinkedIn icon links to linkedin.com, not the firm's page. | Needs the real URL, or remove the icon. |
| P3 | Justified body text leaves wide word gaps at phone widths. | Client request A4 (`planning/client-review-2026-10-change-register.md`). Hyphenation is already on to reduce it. |
| P3 | Six `react-hooks/set-state-in-effect` lint errors (reveal-on-scroll, practice-area-grid, the language toggle and three "hydrated" flags). | The post-hydration reads work correctly. The lint-clean version is `useSyncExternalStore` (as `theme-toggle.tsx` does), a six-component refactor with no visible effect. Recommended as a follow-up. |
| P3 | Footer, breadcrumb and inline text links are 20–21px tall. | Pass WCAG 2.5.8 through the spacing and inline-link exceptions. |
| P3 | The CV limit is 4 MB, but the client asked for 10 MB. | Vercel's 4.5 MB request-body cap. Documented in `lib/form-limits.ts`. Needs direct-to-storage upload. |
| Info | The splash (about 3.2s, once per session) and the BCI disclaimer on entry. | Client-approved. The disclaimer is required by the Bar Council of India. |

Design detector (Impeccable): two findings, both intentional. The splash dot's overshoot easing (`globals.css:342`), and Arial in the HTML email template (`send-mail.ts`), which email clients need.

## Scores (out of 10)

| Category | Initial | Final |
|---|---:|---:|
| Visual design | 8 | 8.5 |
| Typography | 7 | 8.5 |
| Spacing / proportion | 7 | 8.5 |
| Responsiveness | 5 (sitewide overflow ≤375px) | 9 |
| Accessibility | 7.5 | 9 |
| Interactions | 8 | 8.5 |
| Technical quality | 7.5 | 8 |

## Build

`tsc` passes · `vitest` 11/11 · `next build` 65/65 static · `eslint` 6 errors (P3 above), 0 warnings.
