'use server'

import { headers } from 'next/headers'
import { z } from 'zod'
import { firmContact } from '@/lib/site-config'
import { MAX_CV_BYTES, CV_ACCEPTED_TYPES } from '@/lib/form-limits'
import { clientIp, createRateLimiter, detectCvKind, safeCvFilename, singleLine } from '@/lib/form-security'

// Delivery: Resend (https://resend.com) REST API — no SDK dependency.
// Required env (Vercel → Settings → Environment Variables):
//   RESEND_API_KEY      — API key from the Resend dashboard
//   MAIL_FROM           — a sender on a domain verified in Resend, e.g.
//                         "PraSanghi Website <office@prasanghilegal.com>"
// Optional:
//   MAIL_TO             — defaults to firmContact.email (site-config.ts)
//   TURNSTILE_SECRET_KEY — enables Cloudflare Turnstile verification on careers

export type SendResult = { ok: true } | { ok: false; error: string }

const FALLBACK_ERROR = `We could not send your message just now. Please call ${firmContact.phones[0].display} or write to ${firmContact.email}.`

const RATE_LIMITED_ERROR = `You have sent several messages in a short time. Please wait a few minutes, or call ${firmContact.phones[0].display}.`

// Per client IP: 5 submissions per 10 minutes per form. Backstop: 40 per
// 10 minutes across all clients on one instance (X-Forwarded-For can be
// forged outside Vercel). See form-security.ts for the limits of this layer.
const perIp = { inquiry: createRateLimiter({ limit: 5, windowMs: 10 * 60_000 }), application: createRateLimiter({ limit: 5, windowMs: 10 * 60_000 }) }
const allClients = createRateLimiter({ limit: 40, windowMs: 10 * 60_000 })

async function allowSubmission(kind: keyof typeof perIp): Promise<boolean> {
  const h = await headers()
  const key = clientIp((name) => h.get(name))
  const ok = perIp[kind](key) && allClients('all')
  if (!ok) console.warn(`[send-mail] rate limit hit (${kind})`) // no IP / PII in logs
  return ok
}

// Single-line fields (they reach the subject or a one-line cell) lose CR/LF
// and other control characters; the free-text message keeps its newlines.
const line = (max: number) => z.string().transform(singleLine).pipe(z.string().max(max))

const atLeastOneContact = (v: { phone?: string; email?: string }) =>
  Boolean(v.phone?.trim()) || Boolean(v.email?.trim())

const inquirySchema = z
  .object({
    name: line(120).pipe(z.string().min(2)),
    phone: line(20).optional().default(''),
    email: z.union([z.email(), z.literal('')]).optional().default(''),
    topic: line(160).optional().default(''),
    message: z.string().trim().min(10).max(5000),
    // Honeypot: any value means a bot. Accepted by the schema so the bot
    // gets a silent "success" below instead of a hint to retry.
    website: z.string().max(500).optional().default(''),
  })
  .refine(atLeastOneContact, { message: 'phone-or-email' })

const applicationSchema = z
  .object({
    name: line(120).pipe(z.string().min(2)),
    phone: line(20).optional().default(''),
    email: z.union([z.email(), z.literal('')]).optional().default(''),
    role: line(160).pipe(z.string().min(2)),
    link: line(300).optional().default(''),
    website: z.string().max(500).optional().default(''),
  })
  .refine(atLeastOneContact, { message: 'phone-or-email' })

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function rows(fields: Record<string, string>) {
  return Object.entries(fields)
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px;font-weight:600;vertical-align:top">${escapeHtml(k)}</td><td style="padding:6px 12px;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`
    )
    .join('')
}

async function deliver(payload: {
  subject: string
  fields: Record<string, string>
  replyTo?: string
  attachment?: { filename: string; content: string }
}): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.MAIL_FROM
  if (!apiKey || !from) {
    console.error('[send-mail] RESEND_API_KEY / MAIL_FROM not configured')
    return { ok: false, error: FALLBACK_ERROR }
  }

  // A network failure or timeout must come back as the friendly fallback,
  // not an unhandled exception (which the visitor sees as a dead button).
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [process.env.MAIL_TO || firmContact.email],
        reply_to: payload.replyTo || undefined,
        subject: singleLine(payload.subject),
        html: `<table style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">${rows(payload.fields)}</table>`,
        attachments: payload.attachment ? [payload.attachment] : undefined,
      }),
      signal: AbortSignal.timeout(15_000),
    })
    if (!res.ok) {
      // Status only: Resend's error body can echo the submitted content.
      console.error('[send-mail] Resend error', res.status)
      return { ok: false, error: FALLBACK_ERROR }
    }
    return { ok: true }
  } catch (err) {
    console.error('[send-mail] Resend request failed', err instanceof Error ? err.name : 'unknown')
    return { ok: false, error: FALLBACK_ERROR }
  }
}

async function verifyTurnstile(token: FormDataEntryValue | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return true // captcha not configured yet — honeypot + rate limit still apply
  if (typeof token !== 'string' || !token || token.length > 2048) return false
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(10_000),
    })
    const data = (await res.json().catch(() => ({}))) as { success?: boolean }
    return data.success === true
  } catch {
    return false // fail closed once a secret is configured
  }
}

export async function sendInquiry(formData: FormData): Promise<SendResult> {
  if (!(await allowSubmission('inquiry'))) return { ok: false, error: RATE_LIMITED_ERROR }
  const parsed = inquirySchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { ok: false, error: 'Please check the form: your name, a phone number or email, and a few details of your matter are required.' }
  }
  const v = parsed.data
  if (v.website) return { ok: true } // bot — silently accept

  return deliver({
    subject: `Website inquiry: ${v.topic || 'General'} — ${v.name}`,
    replyTo: v.email || undefined,
    fields: {
      Name: v.name,
      Phone: v.phone,
      Email: v.email,
      'Title / Area of Query': v.topic,
      Details: v.message,
    },
  })
}

export async function sendApplication(formData: FormData): Promise<SendResult> {
  if (!(await allowSubmission('application'))) return { ok: false, error: RATE_LIMITED_ERROR }
  const parsed = applicationSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { ok: false, error: 'Please check the form: your name, a phone number or email, and the role you are interested in are required.' }
  }
  const v = parsed.data
  if (v.website) return { ok: true }

  if (!(await verifyTurnstile(formData.get('cf-turnstile-response')))) {
    return { ok: false, error: 'Captcha verification failed. Please try again.' }
  }

  const cv = formData.get('cv')
  let attachment: { filename: string; content: string } | undefined
  if (cv instanceof File && cv.size > 0) {
    if (cv.size > MAX_CV_BYTES) {
      return { ok: false, error: `Your CV is larger than ${MAX_CV_BYTES / 1024 / 1024} MB.` }
    }
    const bytes = new Uint8Array(await cv.arrayBuffer())
    // The declared MIME type is a first filter only; the file's own bytes
    // and its extension decide (form-security.ts detectCvKind).
    const kind = CV_ACCEPTED_TYPES.includes(cv.type) ? detectCvKind(bytes.subarray(0, 8), cv.name) : null
    if (!kind) {
      return { ok: false, error: 'Please upload your CV as a PDF or Word document.' }
    }
    attachment = {
      filename: safeCvFilename(cv.name, kind),
      content: Buffer.from(bytes).toString('base64'),
    }
  }

  return deliver({
    subject: `Careers application: ${v.role} — ${v.name}`,
    replyTo: v.email || undefined,
    fields: {
      Name: v.name,
      Phone: v.phone,
      Email: v.email,
      'Preferred role / area': v.role,
      'LinkedIn / CV link': v.link,
      'CV attached': attachment ? attachment.filename : 'No',
    },
    attachment,
  })
}
