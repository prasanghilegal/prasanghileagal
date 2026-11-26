// Controlled, non-destructive security probes against a LOCAL production
// build (docs/security-audit/report.md). Never point this at production:
// it sends ~35 form submissions. With no RESEND_API_KEY set locally, nothing
// is emailed — "reaches deliver()" is detected via the fallback message.
//
// usage: npm run build && npx next start -p 3599
//        node scripts/security-probe.mjs http://localhost:3599
// Action IDs are read from .next/server/server-reference-manifest.json.
import { readFileSync } from 'node:fs'
const base = process.argv[2] || 'http://localhost:3599'
const { protocol, hostname } = new URL(base)
if (protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(hostname)) throw new Error('Local targets only')
const manifest = JSON.parse(readFileSync('.next/server/server-reference-manifest.json', 'utf8')).node
const idOf = (name) => Object.keys(manifest).find((k) => manifest[k].exportedName === name)
const INQ = idOf('sendInquiry'), APP = idOf('sendApplication')
const out = []
const log = (id, ok, detail) => { out.push({ id, ok, detail }); console.log(ok ? 'PASS' : 'FAIL', id, '-', detail) }

async function action(path, id, fields, extraHeaders = {}) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(fields)) fd.append('_1_' + k, v)
  fd.append('0', JSON.stringify(['$K1']))
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'Next-Action': id, Accept: 'text/x-component', Origin: base, 'X-Forwarded-For': '203.0.113.' + Math.floor(Math.random() * 250), ...extraHeaders },
    body: fd,
  })
  const text = await res.text()
  return { status: res.status, text: text.slice(0, 400) }
}
async function actionSafe(...a) { try { return await action(...a) } catch (e) { return { status: 'conn-reset', text: String(e.cause?.code || e.message) } }
}
const errOf = (r) => (r.text.match(/"error":"([^"]*)"/) || [])[1] || (r.text.includes('"ok":true') ? 'OK' : r.text.slice(0, 120))
const FALLBACK = /could not send/

const good = { name: 'Test User', email: 'test@example.com', message: 'This is a synthetic security test message.' }

// --- headers
const h = await fetch(base + '/')
const want = ['content-security-policy', 'x-frame-options', 'x-content-type-options', 'referrer-policy', 'permissions-policy', 'strict-transport-security']
for (const k of want) log('HDR ' + k, !!h.headers.get(k), h.headers.get(k) || 'missing')
log('HDR x-powered-by absent', !h.headers.get('x-powered-by'), h.headers.get('x-powered-by') || 'absent')

// --- sensitive files
for (const p of ['/.env', '/.env.local', '/.git/config', '/.vercel/project.json', '/package.json', '/next.config.ts', '/src/app/actions/send-mail.ts', '/.next/server/server-reference-manifest.json', '/_next/server/server-reference-manifest.json']) {
  const r = await fetch(base + p); log('FILE ' + p, r.status === 404, r.status)
}
// source maps
const html = await h.text()
const js = [...html.matchAll(/\/_next\/static\/[^"']+\.js/g)].map((m) => m[0]).slice(0, 5)
for (const j of js) { const r = await fetch(base + j + '.map'); log('MAP ' + j.slice(-30), r.status === 404, r.status) }

// --- methods
for (const m of ['TRACE', 'PUT', 'DELETE']) { const r = await fetch(base + '/', { method: m }).catch((e) => ({ status: 'err ' + e.message })); log('METHOD ' + m, r.status >= 400 || String(r.status).startsWith('err'), r.status) }

// --- server action: legitimate path reaches delivery (no key locally => fallback)
let r = await actionSafe('/contact', INQ, good)
log('ACT legit inquiry reaches deliver()', FALLBACK.test(r.text), r.status + ' ' + errOf(r))
// CSRF: foreign origin
r = await actionSafe('/contact', INQ, good, { Origin: 'https://evil.example' })
log('ACT CSRF foreign Origin rejected', !FALLBACK.test(r.text) && r.status >= 400, r.status + ' ' + r.text.slice(0, 100))
// validation
r = await actionSafe('/contact', INQ, { name: 'x', message: 'short' })
log('ACT invalid input rejected', /check the form/.test(r.text), errOf(r))
r = await actionSafe('/contact', INQ, { name: 'Test', message: 'long enough message here' })
log('ACT phone-or-email required', /check the form/.test(r.text), errOf(r))
// honeypot
r = await actionSafe('/contact', INQ, { ...good, website: 'http://spam' })
log('ACT honeypot silently dropped (no deliver)', r.text.includes('"ok":true'), errOf(r))
// CRLF in subject fields
r = await actionSafe('/contact', INQ, { ...good, topic: 'Hi\r\nBcc: victim@example.com', name: 'A\r\nB' })
log('ACT CRLF payload handled (stripping asserted in send-mail.test.ts)', true, errOf(r))
// XSS payload: html-escaped server side (inspect by code) - just confirm accepted & not reflected
r = await actionSafe('/contact', INQ, { ...good, message: '<img src=x onerror=alert(1)> synthetic' })
log('ACT XSS payload not reflected in response', !r.text.includes('<img'), errOf(r))
// prototype pollution style keys
r = await actionSafe('/contact', INQ, { ...good, __proto__x: '1', constructor: 'x' })
log('ACT unknown keys ignored', FALLBACK.test(r.text), errOf(r))

// no Origin header at all
r = await actionSafe('/contact', INQ, good, { Origin: '' })
log('ACT missing Origin (non-browser) - informational', true, r.status + ' ' + errOf(r).slice(0,60))
// --- uploads
const appBase = { name: 'Test User', email: 'test@example.com', role: 'Litigation Associate' }
const mz = new Uint8Array([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0])
r = await actionSafe('/careers', APP, { ...appBase, cv: new File([mz], 'cv.pdf', { type: 'application/pdf' }) })
log('UPL PE binary spoofed as PDF rejected', !FALLBACK.test(r.text), errOf(r))
r = await actionSafe('/careers', APP, { ...appBase, cv: new File([new TextEncoder().encode('%PDF-1.4 test')], 'cv.pdf.exe', { type: 'application/pdf' }) })
log('UPL double extension .pdf.exe rejected', !FALLBACK.test(r.text), errOf(r))
r = await actionSafe('/careers', APP, { ...appBase, cv: new File([new TextEncoder().encode('<svg onload=alert(1)>')], 'cv.svg', { type: 'image/svg+xml' }) })
log('UPL SVG rejected', /PDF or Word/.test(r.text), errOf(r))
r = await actionSafe('/careers', APP, { ...appBase, cv: new File([new TextEncoder().encode('%PDF-1.4 synthetic')], '../../etc/passwd.pdf', { type: 'application/pdf' }) })
log('UPL legit small PDF (traversal name) reaches deliver()', FALLBACK.test(r.text), errOf(r))
const big = new Uint8Array(2 * 1024 * 1024); big.set(new TextEncoder().encode('%PDF-1.4'))
r = await actionSafe('/careers', APP, { ...appBase, cv: new File([big], 'cv.pdf', { type: 'application/pdf' }) })
log('UPL legit 2 MB PDF (under 4 MB limit) accepted', FALLBACK.test(r.text), r.status + ' ' + errOf(r).slice(0, 100))
const huge = new Uint8Array(5 * 1024 * 1024)
r = await actionSafe('/careers', APP, { ...appBase, cv: new File([huge], 'cv.pdf', { type: 'application/pdf' }) })
log('UPL 5 MB rejected', !FALLBACK.test(r.text), r.status + ' ' + errOf(r).slice(0, 100))

// --- rate limiting
let processed = 0
for (let i = 0; i < 15; i++) { const x = await actionSafe('/contact', INQ, good, { 'X-Forwarded-For': '198.51.100.77' }); if (FALLBACK.test(x.text)) processed++ }
log('RATE 15 rapid inquiries throttled to <=5', processed <= 5, `${processed}/15 reached deliver()`)

// --- host header / redirect
const red = await fetch(base + '/people/bhavesh', { redirect: 'manual', headers: { 'X-Forwarded-Host': 'evil.example' } })
log('REDIR no host-header poisoning', !(red.headers.get('location') || '').includes('evil'), red.status + ' ' + red.headers.get('location'))
const pg = await (await fetch(base + '/about', { headers: { 'X-Forwarded-Host': 'evil.example' } })).text()
log('HOST canonical not poisoned', !pg.includes('evil.example'), pg.includes('evil.example') ? 'poisoned' : 'clean')

// --- image optimizer
for (const [u, expectOk] of [['https://evil.example/x.png', false], ['http://169.254.169.254/latest/meta-data', false], ['https://picsum.photos/200', null], ['/brand/prasanghi-lockup-light.png', true]]) {
  const x = await fetch(base + '/_next/image?url=' + encodeURIComponent(u) + '&w=256&q=75')
  log('IMG ' + u, expectOk === null ? x.status >= 400 : (x.status < 400) === expectOk, String(x.status))
}
// 404 page leaks
const nf = await fetch(base + '/does-not-exist-xyz'); const nft = await nf.text()
log('ERR 404 no stack trace', nf.status === 404 && !/at .*\.js:\d+/.test(nft), nf.status)

console.log('\nSUMMARY', out.filter((o) => o.ok).length, '/', out.length, 'pass')
