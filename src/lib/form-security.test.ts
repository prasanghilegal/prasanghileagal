import { describe, it, expect } from 'vitest'
import { clientIp, createRateLimiter, detectCvKind, safeCvFilename, singleLine } from './form-security'

const bytes = (...b: number[]) => new Uint8Array(b)
const PDF = bytes(0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34)
const OLE = bytes(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1)
const ZIP = bytes(0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0)
const EXE = bytes(0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0)

describe('singleLine (SEC-005)', () => {
  it('removes CR/LF so nothing header-like reaches the subject', () => {
    expect(singleLine('Hi\r\nBcc: victim@example.com')).toBe('Hi Bcc: victim@example.com')
    expect(singleLine('a\u0000b\u2028c\td')).toBe('a b c d')
  })
  it('leaves ordinary and Devanagari text unchanged', () => {
    expect(singleLine('  Rajwardhan Gawde ')).toBe('Rajwardhan Gawde')
    expect(singleLine('पारिवारिक विधि')).toBe('पारिवारिक विधि')
  })
})

describe('detectCvKind (SEC-003)', () => {
  it('accepts genuine PDF, DOC and DOCX with matching extensions', () => {
    expect(detectCvKind(PDF, 'CV.PDF')).toBe('pdf')
    expect(detectCvKind(OLE, 'cv.doc')).toBe('doc')
    expect(detectCvKind(ZIP, 'cv.docx')).toBe('docx')
  })
  it('rejects an executable renamed .pdf', () => {
    expect(detectCvKind(EXE, 'cv.pdf')).toBeNull()
  })
  it('rejects a real PDF with a double extension', () => {
    expect(detectCvKind(PDF, 'cv.pdf.exe')).toBeNull()
  })
  it('rejects content and extension that disagree', () => {
    expect(detectCvKind(ZIP, 'cv.pdf')).toBeNull()
    expect(detectCvKind(PDF, 'cv.docx')).toBeNull()
  })
  it('rejects SVG / HTML disguised as a document', () => {
    expect(detectCvKind(new TextEncoder().encode('<svg onload=alert(1)>'), 'cv.pdf')).toBeNull()
  })
})

describe('safeCvFilename', () => {
  it('strips paths and forces the detected extension', () => {
    expect(safeCvFilename('../../etc/passwd.pdf', 'pdf')).toBe('passwd.pdf')
    expect(safeCvFilename('C:\\Users\\x\\My CV.pdf', 'pdf')).toBe('My CV.pdf')
    expect(safeCvFilename('...', 'docx')).toBe('cv.docx')
    expect(safeCvFilename('résumé<script>.pdf', 'pdf')).toBe('r_sum__script_.pdf')
  })
})

describe('createRateLimiter (SEC-004)', () => {
  it('allows `limit` hits per window, then blocks, then resets', () => {
    const allow = createRateLimiter({ limit: 2, windowMs: 1000 })
    expect(allow('a', 0)).toBe(true)
    expect(allow('a', 10)).toBe(true)
    expect(allow('a', 20)).toBe(false)
    expect(allow('b', 20)).toBe(true) // keys are independent
    expect(allow('a', 1001)).toBe(true) // window reset
  })
})

describe('clientIp', () => {
  it('uses the first X-Forwarded-For entry', () => {
    const h = new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' })
    expect(clientIp((n) => h.get(n))).toBe('203.0.113.7')
  })
  it('falls back to a shared key when no header is present', () => {
    expect(clientIp(() => null)).toBe('unknown')
  })
})
