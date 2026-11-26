// SEO regression crawl. Usage: npm run build && npx next start -p 3599, then
//   node scripts/seo-crawl.mjs http://localhost:3599 <NEXT_PUBLIC_SITE_URL used for the build> [out.json]
// Crawls the sitemap plus every internal link; reports status codes, orphans,
// duplicate titles/descriptions/canonicals and per-page SEO facts.
import { JSDOM } from 'jsdom'
import { writeFileSync } from 'node:fs'

const BASE = process.argv[2] || 'http://localhost:3599'
const PROD = process.argv[3] || 'https://prasanghilegal.vercel.app'
const OUT = process.argv[4]

const toLocal = (u) => u.replace(PROD, BASE)
const status = {}
const pages = {}
const linkSources = {}

async function get(url, redirect = 'manual') {
  const r = await fetch(url, { redirect })
  return r
}

const smRes = await get(BASE + '/sitemap.xml')
const smXml = await smRes.text()
const sitemapUrls = [...smXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])
const robots = await (await get(BASE + '/robots.txt')).text()

const queue = sitemapUrls.map((u) => new URL(toLocal(u)).pathname)
const seen = new Set()
const assets = new Set()

while (queue.length) {
  const path = queue.shift()
  if (seen.has(path)) continue
  seen.add(path)
  const r = await get(BASE + path)
  status[path] = r.status + (r.headers.get('location') ? ' -> ' + r.headers.get('location') : '')
  const xrobots = r.headers.get('x-robots-tag')
  if (!(r.headers.get('content-type') || '').includes('text/html') || r.status !== 200) continue
  const html = await r.text()
  const d = new JSDOM(html).window.document
  const q = (s) => d.querySelector(s)
  const meta = (n) => q(`meta[name="${n}"]`)?.content ?? q(`meta[property="${n}"]`)?.content ?? null
  const jsonld = [...d.querySelectorAll('script[type="application/ld+json"]')].map((s) => {
    try { const j = JSON.parse(s.textContent); return [].concat(j['@graph'] || j).map((x) => x['@type']).join('+') } catch { return 'INVALID' }
  })
  const h1s = [...d.querySelectorAll('h1')].map((h) => h.textContent.trim().replace(/\s+/g, ' '))
  const headings = [...d.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => +h.tagName[1])
  const skips = []
  for (let i = 1; i < headings.length; i++) if (headings[i] - headings[i - 1] > 1) skips.push(`h${headings[i - 1]}->h${headings[i]}`)
  const imgs = [...d.querySelectorAll('img')]
  const noAlt = imgs.filter((i) => !i.hasAttribute('alt')).map((i) => i.getAttribute('src'))
  for (const i of imgs) { const s = i.getAttribute('src'); if (s && s.startsWith('/')) assets.add(s) }
  const links = [...d.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'))
  const internal = links.filter((h) => h.startsWith('/') && !h.startsWith('//')).map((h) => h.split('#')[0].split('?')[0]).filter(Boolean)
  const emptyAnchors = [...d.querySelectorAll('a[href]')].filter((a) => !a.textContent.trim() && !a.getAttribute('aria-label') && !a.querySelector('img[alt]:not([alt=""])')).map((a) => a.getAttribute('href'))
  for (const l of internal) { (linkSources[l] ||= new Set()).add(path); if (!seen.has(l)) queue.push(l) }
  const bodyText = d.body.textContent.replace(/\s+/g, ' ')
  pages[path] = {
    title: d.title,
    description: meta('description'),
    canonical: q('link[rel="canonical"]')?.href ?? null,
    robots: meta('robots'),
    xrobots,
    ogUrl: meta('og:url'),
    ogTitle: meta('og:title'),
    ogImage: meta('og:image'),
    lang: d.documentElement.lang,
    h1s,
    headingSkips: [...new Set(skips)],
    jsonld,
    imgs: imgs.length,
    noAlt,
    emptyAnchors: [...new Set(emptyAnchors)],
    words: bodyText.split(' ').length,
    hasUndefined: /\bundefined\b|\bnull\b|NaN|\[object Object\]/.test(d.title + (meta('description') || '') + bodyText.slice(0, 50000)) ? 'YES' : '',
  }
}

for (const a of assets) { const r = await get(BASE + a.replace(/&amp;/g, '&'), 'follow'); if (r.status !== 200) status['ASSET ' + a] = r.status }

const dup = (key) => {
  const m = {}
  for (const [p, v] of Object.entries(pages)) (m[v[key]] ||= []).push(p)
  return Object.fromEntries(Object.entries(m).filter(([, ps]) => ps.length > 1))
}
const inSitemap = new Set(sitemapUrls.map((u) => new URL(toLocal(u)).pathname))
const report = {
  robots,
  sitemapCount: sitemapUrls.length,
  sitemapHosts: [...new Set(sitemapUrls.map((u) => new URL(u).origin))],
  crawled: Object.keys(pages).length,
  non200: Object.fromEntries(Object.entries(status).filter(([, s]) => !String(s).startsWith('200'))),
  notInSitemap: Object.keys(pages).filter((p) => !inSitemap.has(p)),
  orphans: [...inSitemap].filter((p) => !linkSources[p] || [...linkSources[p]].every((s) => s === p)),
  dupTitles: dup('title'),
  dupDescriptions: dup('description'),
  dupCanonicals: dup('canonical'),
  pages,
}
const txt = JSON.stringify(report, null, 1)
if (OUT) writeFileSync(OUT, txt)
console.log(txt)
