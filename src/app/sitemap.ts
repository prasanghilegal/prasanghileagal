import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site-config'
import { practiceAreaSlugs } from '@/lib/practice-areas-data'
import { insights } from '@/lib/insights-data'
import { initiatives } from '@/lib/initiatives-data'
import { people } from '@/lib/people-data'

function url(path: string) {
  return `${siteUrl}${path}`
}

export default function sitemap(): MetadataRoute.Sitemap {
  // lastModified is only set where a real date exists (insights and
  // initiatives). Stamping every static page with the build time tells
  // search engines everything changed on every deploy, which teaches them
  // to ignore the field.
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: url('/'), changeFrequency: 'weekly', priority: 1 },
    { url: url('/practice-areas'), changeFrequency: 'weekly', priority: 0.9 },
    { url: url('/about'), changeFrequency: 'monthly', priority: 0.7 },
    { url: url('/about/vision-values'), changeFrequency: 'monthly', priority: 0.5 },
    { url: url('/about/leadership'), changeFrequency: 'monthly', priority: 0.5 },
    {
      url: url('/about/affiliated-organisations'),
     
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    { url: url('/people'), changeFrequency: 'monthly', priority: 0.7 },
    { url: url('/insights'), changeFrequency: 'weekly', priority: 0.8 },
    { url: url('/social-initiatives'), changeFrequency: 'monthly', priority: 0.6 },
    { url: url('/careers'), changeFrequency: 'monthly', priority: 0.5 },
    { url: url('/media'), changeFrequency: 'monthly', priority: 0.4 },
    { url: url('/contact'), changeFrequency: 'yearly', priority: 0.6 },
    { url: url('/privacy-policy'), changeFrequency: 'yearly', priority: 0.2 },
    { url: url('/terms-of-use'), changeFrequency: 'yearly', priority: 0.2 },
    { url: url('/disclaimer'), changeFrequency: 'yearly', priority: 0.2 },
  ]

  const practiceAreaRoutes: MetadataRoute.Sitemap = practiceAreaSlugs.map((slug) => ({
    url: url(`/practice-areas/${slug}`),
   
    changeFrequency: 'monthly',
    priority: 0.8,
  }))

  const insightRoutes: MetadataRoute.Sitemap = insights.map((item) => ({
    url: url(`/insights/${item.slug}`),
    lastModified: new Date(item.date),
    changeFrequency: 'monthly',
    priority: 0.6,
  }))

  const initiativeRoutes: MetadataRoute.Sitemap = initiatives.map((item) => ({
    url: url(`/social-initiatives/${item.slug}`),
    lastModified: new Date(item.date),
    changeFrequency: 'yearly',
    priority: 0.4,
  }))

  const peopleRoutes: MetadataRoute.Sitemap = people.map((person) => ({
    url: url(`/people/${person.slug}`),
   
    changeFrequency: 'monthly',
    priority: 0.5,
  }))

  return [...staticRoutes, ...practiceAreaRoutes, ...insightRoutes, ...initiativeRoutes, ...peopleRoutes]
}
