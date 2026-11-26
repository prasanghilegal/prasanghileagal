// Notification emails sent to the firm's inbox by the website forms.
// Email clients ignore <style> blocks and web fonts unevenly, so this uses
// tables, inline styles and system fonts (Georgia / Helvetica / Arial) on
// purpose. Every visitor-supplied value passes through esc().

import { phoneHref } from './contact-validation'

const C = {
  page: '#f4f1ea',
  card: '#ffffff',
  border: '#e6dfcf',
  ink: '#15171c',
  muted: '#6b6658',
  gold: '#7c5c22',
  goldLight: '#d9bc78',
  goldWash: '#faf5e8',
}
const SANS = "Helvetica,Arial,sans-serif"
const SERIF = "Georgia,'Times New Roman',serif"

export function esc(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function receivedAt(now = new Date()) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(now) + ' IST'
}

type Row = { label: string; value: string; href?: string }

export type NotificationEmail = {
  /** e.g. "Website inquiry" — shown in the header band */
  kind: string
  /** e.g. "New inquiry from Rajwardhan Gawde" */
  heading: string
  /** e.g. "Family Law" — shown under the heading */
  topic: string
  name: string
  phone?: string // normalised (contact-validation.normalizePhone)
  email?: string
  rows: Row[]
  /** Free text shown in its own block (inquiry message) */
  message?: string
  receivedAt: string
}

function button(href: string, label: string, primary: boolean) {
  const bg = primary ? C.ink : C.card
  const fg = primary ? '#ffffff' : C.ink
  return `<td style="padding:0 8px 8px 0"><a href="${esc(href)}" style="display:inline-block;padding:10px 18px;border:1px solid ${C.ink};border-radius:4px;background:${bg};color:${fg};font-family:${SANS};font-size:14px;font-weight:600;text-decoration:none">${esc(label)}</a></td>`
}

export function renderNotification(e: NotificationEmail): { html: string; text: string } {
  const actions = [
    e.phone ? button(`tel:${phoneHref(e.phone)}`, `Call ${e.phone}`, true) : '',
    e.email ? button(`mailto:${e.email}`, 'Reply by email', !e.phone) : '',
  ].join('')

  const contactRows: Row[] = [
    { label: 'Name', value: e.name },
    ...(e.phone ? [{ label: 'Phone', value: e.phone, href: `tel:${phoneHref(e.phone)}` }] : []),
    ...(e.email ? [{ label: 'Email', value: e.email, href: `mailto:${e.email}` }] : []),
    ...e.rows,
  ].filter((r) => r.value)

  const rowHtml = contactRows
    .map(
      (r, i) =>
        `<tr><td style="padding:10px 0;${i ? `border-top:1px solid ${C.border};` : ''}width:150px;vertical-align:top;font-family:${SANS};font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:${C.muted}">${esc(r.label)}</td>` +
        `<td style="padding:10px 0;${i ? `border-top:1px solid ${C.border};` : ''}vertical-align:top;font-family:${SANS};font-size:15px;color:${C.ink}">` +
        (r.href ? `<a href="${esc(r.href)}" style="color:${C.gold};text-decoration:none">${esc(r.value)}</a>` : esc(r.value)) +
        `</td></tr>`
    )
    .join('')

  const messageHtml = e.message
    ? `<tr><td style="padding:8px 32px 0"><div style="font-family:${SANS};font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:${C.muted};padding-bottom:8px">Message</div>` +
      `<div style="background:${C.goldWash};border:1px solid ${C.border};border-radius:4px;padding:14px 16px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.ink};white-space:pre-wrap">${esc(e.message)}</div></td></tr>`
    : ''

  const replyNote = e.email
    ? `Replying to this email goes straight to ${esc(e.name)}.`
    : `${esc(e.name)} gave no email address. Please respond by phone.`

  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(e.heading)}</title></head>
<body style="margin:0;padding:0;background:${C.page}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${C.card};border:1px solid ${C.border};border-radius:6px;overflow:hidden">
<tr><td style="background:${C.ink};padding:18px 32px">
<div style="font-family:${SERIF};font-size:18px;color:${C.goldLight}">PraSanghi</div>
<div style="font-family:${SANS};font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#c9c4b8;padding-top:2px">The Legal Ladder LLP · ${esc(e.kind)}</div>
</td></tr>
<tr><td style="padding:28px 32px 4px">
<div style="font-family:${SERIF};font-size:22px;line-height:1.3;color:${C.ink}">${esc(e.heading)}</div>
<div style="font-family:${SANS};font-size:14px;color:${C.muted};padding-top:6px">${esc(e.topic)} · Received ${esc(e.receivedAt)}</div>
</td></tr>
${actions ? `<tr><td style="padding:18px 32px 4px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>${actions}</tr></table></td></tr>` : ''}
<tr><td style="padding:12px 32px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rowHtml}</table></td></tr>
${messageHtml}
<tr><td style="padding:24px 32px 28px;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.muted}">${replyNote}<br>Sent automatically by the form on prasanghilegal.com.</td></tr>
</table></td></tr></table></body></html>`

  const text = [
    `${e.heading}`,
    `${e.topic} · Received ${e.receivedAt}`,
    '',
    ...contactRows.map((r) => `${r.label}: ${r.value}`),
    ...(e.message ? ['', 'Message:', e.message] : []),
    '',
    e.email ? `Replying to this email goes straight to ${e.name}.` : `${e.name} gave no email address. Please respond by phone.`,
    'Sent automatically by the form on prasanghilegal.com.',
  ].join('\n')

  return { html, text }
}
