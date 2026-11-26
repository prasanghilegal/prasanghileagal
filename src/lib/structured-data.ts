import { firmContact, siteDescription, siteName, siteSlogan, siteUrl } from '@/lib/site-config'
import type { FaqItem } from '@/lib/faq-data'
import type { InsightRecord } from '@/lib/insights-data'
import type { PersonRecord } from '@/lib/people-data'
import type { PracticeAreaDetail } from '@/lib/practice-areas-data'

// Every schema below describes content that is visible on the same page.
// Nothing here adds ratings, reviews, prices or claims the page doesn't make.

const ORG_ID = `${siteUrl}/#organization`
const WEBSITE_ID = `${siteUrl}/#website`

const abs = (path: string) => (path.startsWith('http') ? path : `${siteUrl}${path}`)

// JSON.stringify doesn't escape "<", so a value containing "</script>" would
// end the tag early. < is the same character to a JSON parser.
export function serializeJsonLd(data: object) {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

// LegalService (schema.org) — the type Google recommends for law firms.
// Address, phones and email are from the Firm Profile (2026).
export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'LegalService',
    '@id': ORG_ID,
    name: firmContact.legalName,
    alternateName: [siteName, 'PraSanghi Advocates LLP'],
    slogan: siteSlogan,
    url: siteUrl,
    logo: `${siteUrl}/brand/prasanghi-mark.png`,
    image: `${siteUrl}/brand/prasanghi-mark.png`,
    description: siteDescription,
    email: firmContact.email,
    telephone: firmContact.phones.map((p) => p.dial),
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'B-208, The One, Near High Court, RNT Marg',
      addressLocality: 'Indore',
      addressRegion: 'Madhya Pradesh',
      postalCode: '452001',
      addressCountry: 'IN',
    },
    areaServed: { '@type': 'Country', name: 'India' },
    founder: { '@id': `${siteUrl}/people/rajwardhan-gawde#person` },
  }
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: `${siteName} — The Legal Ladder`,
    url: siteUrl,
    inLanguage: ['en-IN', 'hi-IN'],
    publisher: { '@id': ORG_ID },
  }
}

export interface Crumb {
  name: string
  /** Site-relative path; omit for the current page (last crumb). */
  path?: string
}

export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      ...(c.path ? { item: abs(c.path) } : {}),
    })),
  }
}

export function personJsonLd(person: PersonRecord) {
  const url = `${siteUrl}/people/${person.slug}`
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${url}#person`,
    name: person.name,
    // Every profile heading starts "Adv."; `role` holds the
    // position, e.g. "Founder & Senior Lead Counsel".
    honorificPrefix: 'Adv.',
    jobTitle: person.designation ? `${person.role}, ${person.designation}` : person.role,
    description: person.bio[0],
    url,
    ...(person.photo ? { image: abs(person.photo) } : {}),
    worksFor: { '@id': ORG_ID },
    knowsAbout: person.practiceTags,
  }
}

export function articleJsonLd(item: InsightRecord) {
  const url = `${siteUrl}/insights/${item.slug}`
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: item.headline,
    description: item.excerpt,
    datePublished: item.date,
    inLanguage: 'en-IN',
    url,
    mainEntityOfPage: url,
    ...(item.image ? { image: abs(item.image) } : {}),
    ...(item.practiceAreaTag ? { about: item.practiceAreaTag } : {}),
    // Insights carry no individual byline, so the firm is the author.
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
  }
}

export function serviceJsonLd(area: PracticeAreaDetail) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: area.title,
    description: area.summary,
    url: `${siteUrl}/practice-areas/${area.slug}`,
    serviceType: area.title,
    provider: { '@id': ORG_ID },
    areaServed: { '@type': 'Country', name: 'India' },
  }
}

// Mirrors the visible FAQ accordion. Google currently limits FAQ rich
// results to a few site types, so this is for machine understanding, not a
// rich-result play.
export function faqJsonLd(items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  }
}
