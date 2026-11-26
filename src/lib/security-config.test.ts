// SEC-006 / SEC-007 / SEC-002: guards against the hardening in
// next.config.ts being dropped or loosened by a later edit.
// @vitest-environment node
import { describe, it, expect } from 'vitest'
import nextConfig from '../../next.config'
import { MAX_CV_BYTES } from './form-limits'

async function headerMap() {
  const rules = (await nextConfig.headers!())!
  const all = rules.find((r) => r.source === '/:path*')
  expect(all).toBeDefined()
  return new Map(all!.headers.map((h) => [h.key.toLowerCase(), h.value]))
}

describe('security headers', () => {
  it('sends the hardening headers on every route', async () => {
    const h = await headerMap()
    expect(h.get('x-frame-options')).toBe('DENY')
    expect(h.get('x-content-type-options')).toBe('nosniff')
    expect(h.get('referrer-policy')).toBe('strict-origin-when-cross-origin')
    expect(h.get('permissions-policy')).toContain('camera=()')
    expect(h.get('strict-transport-security')).toMatch(/max-age=\d{8,}/)
  })

  it('CSP blocks framing, plugins, base hijacking and foreign form posts', async () => {
    const csp = (await headerMap()).get('content-security-policy')!
    for (const d of ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "default-src 'self'"]) {
      expect(csp).toContain(d)
    }
    expect(csp).not.toMatch(/script-src[^;]*\*/) // no wildcard script hosts
  })

  it('does not advertise the framework', () => {
    expect(nextConfig.poweredByHeader).toBe(false)
  })
})

describe('image optimizer', () => {
  it('proxies only the remote host the site uses', () => {
    const hosts = (nextConfig.images?.remotePatterns ?? []).map((p) => ('hostname' in p ? p.hostname : ''))
    expect(hosts).toEqual(['images.unsplash.com'])
  })
})

describe('server action body limit', () => {
  it('admits a maximum-size CV but stays under the 4.5 MB Vercel cap', () => {
    const limit = nextConfig.experimental?.serverActions?.bodySizeLimit as string
    const mb = parseFloat(limit)
    expect(mb * 1024 * 1024).toBeGreaterThan(MAX_CV_BYTES + 64 * 1024)
    expect(mb).toBeLessThanOrEqual(4.5)
  })
})
