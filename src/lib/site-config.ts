import type { Metadata } from 'next'

// Single source of truth for the site's canonical URL and default
// metadata, so layout.tsx, sitemap.ts, robots.ts, and per-page
// generateMetadata calls never drift out of sync with each other.
//
// Resolution order:
//   1. NEXT_PUBLIC_SITE_URL — set this in Vercel (the canonical origin;
//      change it when the custom domain goes live).
//   2. VERCEL_PROJECT_PRODUCTION_URL — Vercel's system variable for the
//      project's production domain, so a deploy without (1) still
//      canonicalises to its own production host instead of a hardcoded
//      domain belonging to a different project.
//   3. localhost for local builds.
// Only used server-side (metadata, sitemap, robots, JSON-LD), all of
// which are generated at build time, so non-public env vars are fine.
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'http://localhost:3511')
).replace(/\/$/, '')

export const siteName = 'PraSanghi'

export const siteTagline = 'The Legal Ladder'

// The firm's tagline, per the founder's review notes: "keep it in mind everywhere".
export const siteSlogan = 'One Destination for Every Legal Solution'

export const siteDescription =
  'One Destination for Every Legal Solution. PraSanghi – The Legal Ladder LLP is a full-service, pan-India Advocates LLP at Indore: Supreme Court, High Court and trial-court litigation, hybrid arbitration, corporate advisory and regulatory compliance.'

// Source: PraSanghi Firm Profile (2026), Contact & Correspondence.
export const firmContact = {
  legalName: 'PraSanghi – The Legal Ladder LLP',
  address: 'B-208, The One, Near High Court, RNT Marg, Indore, Madhya Pradesh – 452001',
  addressHi: 'बी-208, द वन, उच्च न्यायालय के समीप, आर.एन.टी. मार्ग, इंदौर, मध्य प्रदेश – 452001',
  phones: [
    { display: '+91 96170 50000', dial: '+919617050000' },
    { display: '+91 97139 77121', dial: '+919713977121' },
    { display: '+91 89650 66666', dial: '+918965066666' },
  ],
  // The @prasanghilegal.com mailboxes don't exist yet (Nov 2026), so every
  // address on the site is the Gmail inbox the forms also deliver to. When
  // the domain mailboxes are live, restore the three-address list:
  //   contact@  — Regular contact and appointments / सामान्य संपर्क एवं भेंट-समय
  //   support@  — Grievances and issues / शिकायत एवं समस्याएँ
  //   director@ — Emergency or confidential use only / केवल आपात अथवा गोपनीय विषयों हेतु
  // and update faq-data.ts and careers/page.tsx, which also mention it.
  email: 'prasanghilegal@gmail.com',
  emails: [
    {
      address: 'prasanghilegal@gmail.com',
      purpose: 'Enquiries, appointments, grievances and confidential matters',
      purposeHi: 'सामान्य संपर्क, भेंट-समय, शिकायत एवं गोपनीय विषय',
    },
  ],
  associateCities: ['Delhi', 'Mumbai', 'Lucknow', 'Jabalpur', 'Gwalior', 'Ahmedabad', 'Jaipur', 'Bilaspur'],
} as const

// Direct-contact channels (Call/WhatsApp) used by practice-area-modal.tsx.
export const contactPhoneDisplay: string | null = firmContact.phones[0].display
export const contactPhoneDialable: string | null = firmContact.phones[0].dial
export const contactWhatsappNumber: string | null = firmContact.phones[0].dial.replace('+', '')

// Next.js does not deep-merge a route's `openGraph`/`twitter` objects with
// the root layout's — a child that sets one replaces it entirely, dropping
// type/siteName/locale unless it re-declares them. Every page's metadata
// should go through this so Open Graph/Twitter cards always carry that
// page's own title, description, and canonical URL instead of silently
// falling back to the homepage's.
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string
  description: string
  path: string
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      siteName: `${siteName} — ${siteTagline}`,
      title,
      description,
      url: path,
      // A route that defines its own `openGraph` object replaces the root
      // layout's entirely, which also drops the auto-detected
      // opengraph-image.tsx file unless it's referenced again here.
      images: ['/opengraph-image'],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/opengraph-image'],
    },
  }
}
