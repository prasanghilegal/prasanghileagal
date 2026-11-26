// Server-side guards for the public contact and careers forms
// (app/actions/send-mail.ts). Pure functions so they can be unit-tested
// (form-security.test.ts) — see docs/security-audit/report.md SEC-003..005.

/**
 * Collapses a value that ends up in a single-line context (the email
 * subject, a table cell label) to one line: CR, LF, tabs and every other
 * C0/C1 control character become a space. Stops a visitor from smuggling
 * header-like lines ("\r\nBcc: …") into the subject.
 */
// C0 and C1 control characters plus the Unicode line/paragraph separators
// (U+2028, U+2029), built from char codes so the source stays plain ASCII.
const CONTROL_CHARS = new RegExp('[\x00-\x1f\x7f-\x9f' + String.fromCharCode(0x2028, 0x2029) + ']+', 'g')

export function singleLine(value: string): string {
  return value.replace(CONTROL_CHARS, ' ').replace(/ {2,}/g, ' ').trim()
}

export type CvKind = 'pdf' | 'doc' | 'docx'

const EXTENSIONS: Record<CvKind, string> = { pdf: '.pdf', doc: '.doc', docx: '.docx' }

function startsWith(bytes: Uint8Array, signature: number[]) {
  return signature.every((b, i) => bytes[i] === b)
}

/**
 * Identifies a CV from its first bytes AND its file extension, which must
 * agree. The browser-supplied MIME type is attacker-controlled, so it is
 * never trusted on its own: a Windows executable renamed "cv.pdf" or a
 * "cv.pdf.exe" sent with type application/pdf is rejected here.
 */
export function detectCvKind(head: Uint8Array, filename: string): CvKind | null {
  let kind: CvKind | null = null
  if (startsWith(head, [0x25, 0x50, 0x44, 0x46, 0x2d])) kind = 'pdf' // %PDF-
  else if (startsWith(head, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) kind = 'doc' // OLE2
  else if (startsWith(head, [0x50, 0x4b, 0x03, 0x04])) kind = 'docx' // ZIP (OOXML)
  if (!kind) return null
  return filename.toLowerCase().endsWith(EXTENSIONS[kind]) ? kind : null
}

/** A safe attachment name: no path, only [A-Za-z0-9 _.-], forced extension. */
export function safeCvFilename(original: string, kind: CvKind): string {
  const base = (original.split(/[\\/]/).pop() ?? '')
    .replace(/\.[^.]*$/, '')
    .replace(/[^\w.\- ]/g, '_')
    .replace(/^[.\s]+/, '')
    .slice(0, 100)
  return `${base || 'cv'}${EXTENSIONS[kind]}`
}

/**
 * Fixed-window rate limiter held in memory. On Vercel each function
 * instance has its own memory, so this is a per-instance brake, not a
 * global guarantee — it stops a single client hammering one warm instance
 * (the common case) and caps how fast the Resend quota can be drained.
 * A platform rule (Vercel Firewall rate limiting) is the durable layer;
 * see docs/security-audit/report.md.
 */
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>()
  return function allow(key: string, now = Date.now()): boolean {
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k)
    }
    const entry = hits.get(key)
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs })
      return true
    }
    entry.count += 1
    return entry.count <= limit
  }
}

/**
 * The client IP as Vercel reports it. Vercel overwrites X-Forwarded-For
 * with the real client address, so its first entry is trustworthy there;
 * elsewhere it is client-controlled, which is why a global cap backs it.
 */
export function clientIp(get: (name: string) => string | null): string {
  return (get('x-forwarded-for')?.split(',')[0] ?? get('x-real-ip') ?? 'unknown').trim() || 'unknown'
}
