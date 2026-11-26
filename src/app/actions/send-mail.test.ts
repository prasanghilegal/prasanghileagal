// Security regression tests for the public form Server Actions.
// next/headers and the network are mocked: no email is ever sent.
// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

let ip = '198.51.100.1'
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'x-forwarded-for': ip }),
}))

const fetchMock = vi.fn()

async function load() {
  vi.resetModules() // fresh rate-limiter state per test
  return import('./send-mail')
}

function form(fields: Record<string, string | File>) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(fields)) fd.append(k, v)
  return fd
}

const inquiry = { name: 'Test User', email: 'test@example.com', message: 'Synthetic security test message.' }
const application = { name: 'Test User', email: 'test@example.com', role: 'Litigation Associate' }
const pdf = (name = 'cv.pdf', type = 'application/pdf') =>
  new File([new TextEncoder().encode('%PDF-1.4 synthetic')], name, { type })

beforeEach(() => {
  ip = `198.51.100.${Math.floor(Math.random() * 250)}`
  vi.stubEnv('RESEND_API_KEY', 'test-key-not-real')
  vi.stubEnv('MAIL_FROM', 'Test <test@example.com>')
  vi.stubEnv('TURNSTILE_SECRET_KEY', '')
  fetchMock.mockReset().mockResolvedValue(new Response('{}', { status: 200 }))
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const sentBody = () => JSON.parse(fetchMock.mock.calls[0][1].body as string)

describe('sendInquiry', () => {
  it('delivers a legitimate inquiry', async () => {
    const { sendInquiry } = await load()
    expect(await sendInquiry(form(inquiry))).toEqual({ ok: true })
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('SEC-005: strips CR/LF from fields that reach the subject', async () => {
    const { sendInquiry } = await load()
    await sendInquiry(form({ ...inquiry, name: 'A\r\nB', topic: 'Hi\r\nBcc: victim@example.com' }))
    expect(sentBody().subject).not.toMatch(/[\r\n]/)
  })

  it('renders an XSS payload as inert text in the email HTML', async () => {
    const { sendInquiry } = await load()
    await sendInquiry(form({ ...inquiry, message: `Please review this <img src=x onerror=alert(1)> 'q' "d" text` }))
    const html = sentBody().html as string
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt; &#39;q&#39; &quot;d&quot;')
  })

  it('rejects the junk submission received on 26 Nov 2026 without sending', async () => {
    const { sendInquiry } = await load()
    const junk = { name: 'Rajwardhan Gawde', phone: '+91 983978976', email: 'prasanghilegal@gmail.com', message: "asdfghjkl;'poiuytrewhhjkl" }
    expect(await sendInquiry(form(junk))).toMatchObject({ ok: false })
    expect(await sendInquiry(form({ ...junk, email: '' }))).toMatchObject({ ok: false, error: expect.stringMatching(/phone number/) })
    expect(await sendInquiry(form({ ...junk, phone: '+91 9839789760' }))).toMatchObject({ ok: false, error: expect.stringMatching(/own email/) })
    expect(await sendInquiry(form({ ...junk, phone: '+91 9839789760', email: '' }))).toMatchObject({ ok: false, error: expect.stringMatching(/describe your matter/) })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends a formatted email with clickable phone, reply-to and a plain-text part', async () => {
    const { sendInquiry } = await load()
    await sendInquiry(form({ ...inquiry, phone: '+91 98397 89760', topic: 'Family Law', message: 'I need advice on a custody matter in Indore.' }))
    const body = sentBody()
    expect(body.subject).toBe('New inquiry · Family Law · Test User')
    expect(body.reply_to).toBe('test@example.com')
    expect(body.html).toContain('href="tel:+919839789760"')
    expect(body.html).toContain('New inquiry from Test User')
    expect(body.text).toContain('Phone: +91 98397 89760')
    expect(body.text).toContain('I need advice on a custody matter in Indore.')
  })

  it('silently drops honeypot submissions without sending', async () => {
    const { sendInquiry } = await load()
    expect(await sendInquiry(form({ ...inquiry, website: 'http://spam.example' }))).toEqual({ ok: true })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('SEC-004: rate-limits a single client after 5 submissions', async () => {
    const { sendInquiry } = await load()
    const results = []
    for (let i = 0; i < 7; i++) results.push(await sendInquiry(form(inquiry)))
    expect(results.filter((r) => r.ok)).toHaveLength(5)
    expect(fetchMock).toHaveBeenCalledTimes(5)
    expect(results[6]).toMatchObject({ ok: false, error: expect.stringMatching(/several messages/) })
  })

  it('SEC-008: a network failure returns the fallback, not an exception', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'))
    const { sendInquiry } = await load()
    expect(await sendInquiry(form(inquiry))).toMatchObject({ ok: false, error: expect.stringMatching(/could not send/) })
  })

  it('does not log the provider error body (may echo personal data)', async () => {
    fetchMock.mockResolvedValue(new Response('echo: Test User test@example.com', { status: 422 }))
    const { sendInquiry } = await load()
    await sendInquiry(form(inquiry))
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('test@example.com')
  })
})

describe('sendApplication — CV upload (SEC-003)', () => {
  it('accepts a genuine PDF and sends a sanitised filename', async () => {
    const { sendApplication } = await load()
    expect(await sendApplication(form({ ...application, cv: pdf('../../My CV.pdf') }))).toEqual({ ok: true })
    expect(sentBody().attachments[0].filename).toBe('My CV.pdf')
  })

  it('rejects a Windows executable sent as cv.pdf / application/pdf', async () => {
    const { sendApplication } = await load()
    const exe = new File([new Uint8Array([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0])], 'cv.pdf', { type: 'application/pdf' })
    expect(await sendApplication(form({ ...application, cv: exe }))).toMatchObject({ ok: false })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a double extension (cv.pdf.exe)', async () => {
    const { sendApplication } = await load()
    expect(await sendApplication(form({ ...application, cv: pdf('cv.pdf.exe') }))).toMatchObject({ ok: false })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects SVG regardless of name', async () => {
    const { sendApplication } = await load()
    const svg = new File(['<svg onload=alert(1)>'], 'cv.pdf', { type: 'image/svg+xml' })
    expect(await sendApplication(form({ ...application, cv: svg }))).toMatchObject({ ok: false })
  })

  it('fails closed when Turnstile is configured and verification errors', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-secret-not-real')
    fetchMock.mockRejectedValue(new TypeError('network'))
    const { sendApplication } = await load()
    const fd = form(application)
    fd.append('cf-turnstile-response', 'token')
    expect(await sendApplication(fd)).toMatchObject({ ok: false, error: expect.stringMatching(/Captcha/) })
  })
})
