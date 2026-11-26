// Data-quality rules shared by the browser forms and the Server Actions, so
// the two can never disagree (the server used to accept any phone text).
// Safe to import from client components: no server-only APIs here.

const FIRM_DOMAIN = 'prasanghilegal.com'
const FIRM_INBOX = 'prasanghilegal@gmail.com'

// ── Phone ───────────────────────────────────────────────────────────────
// Country codes offered in the phone field's dropdown. India first; then
// the countries the firm's NRI clients most often write from. "Other" lets
// a visitor type any international number with its own + code.
// nsn = digits in the national number (without the leading trunk 0).
export const PHONE_COUNTRIES = [
  { iso: 'IN', name: 'India', dial: '91', nsn: [10, 10] },
  { iso: 'AE', name: 'UAE', dial: '971', nsn: [8, 9] },
  { iso: 'US', name: 'USA / Canada', dial: '1', nsn: [10, 10] },
  { iso: 'GB', name: 'United Kingdom', dial: '44', nsn: [9, 10] },
  { iso: 'SA', name: 'Saudi Arabia', dial: '966', nsn: [9, 9] },
  { iso: 'QA', name: 'Qatar', dial: '974', nsn: [8, 8] },
  { iso: 'KW', name: 'Kuwait', dial: '965', nsn: [8, 8] },
  { iso: 'OM', name: 'Oman', dial: '968', nsn: [8, 8] },
  { iso: 'BH', name: 'Bahrain', dial: '973', nsn: [8, 8] },
  { iso: 'SG', name: 'Singapore', dial: '65', nsn: [8, 8] },
  { iso: 'AU', name: 'Australia', dial: '61', nsn: [9, 9] },
  { iso: 'NZ', name: 'New Zealand', dial: '64', nsn: [8, 10] },
  { iso: 'MY', name: 'Malaysia', dial: '60', nsn: [9, 10] },
  { iso: 'HK', name: 'Hong Kong', dial: '852', nsn: [8, 8] },
  { iso: 'DE', name: 'Germany', dial: '49', nsn: [7, 12] },
  { iso: 'NP', name: 'Nepal', dial: '977', nsn: [8, 10] },
  { iso: 'BD', name: 'Bangladesh', dial: '880', nsn: [10, 10] },
  { iso: 'LK', name: 'Sri Lanka', dial: '94', nsn: [9, 9] },
] as const

type Country = (typeof PHONE_COUNTRIES)[number]
export type PhoneCountry = Country['iso'] | 'OTHER'
export const DEFAULT_PHONE_COUNTRY: PhoneCountry = 'IN'

const byDial = new Map<string, Country>(PHONE_COUNTRIES.map((c) => [c.dial, c]))
const ONE_DIGIT_REPEATED = /^(\d)\1+$/

/**
 * Joins the dropdown choice and the typed number into one "+<code> <number>"
 * string for the server. For "Other" the visitor types the + code themselves.
 * Returns '' when the number box is empty.
 */
export function composePhone(country: PhoneCountry, number: string): string {
  const typed = number.trim()
  if (!typed) return ''
  if (country === 'OTHER' || typed.startsWith('+')) return typed
  const c = PHONE_COUNTRIES.find((x) => x.iso === country)
  return c ? `+${c.dial} ${typed}` : typed
}

/**
 * Validates a phone number and returns it in display form, or null.
 * Input is "+<country code> <number>" (from composePhone); a bare number
 * without + is read as Indian. Spaces, dashes, dots and brackets are ignored,
 * as is a leading trunk 0 after the country code (UK "07…", India "0…").
 * Known codes are checked against their national length (India: 10 digits);
 * other codes need 8–15 digits in all. One digit repeated is rejected.
 */
export function normalizePhone(input: string): string | null {
  const raw = input.trim()
  if (!raw || /[^\d+\s().-]/.test(raw)) return null
  let compact = raw.replace(/[\s().-]/g, '')
  if (!/^\+?\d+$/.test(compact)) return null
  if (!compact.startsWith('+')) {
    const national = compact.length === 12 && compact.startsWith('91') ? compact.slice(2) : compact.replace(/^0+/, '')
    compact = `+91${national}`
  }

  const digits = compact.slice(1)
  const country = [3, 2, 1].map((n) => byDial.get(digits.slice(0, n))).find(Boolean)
  if (country) {
    const nsn = digits.slice(country.dial.length).replace(/^0+/, '')
    const [min, max] = country.nsn
    if (nsn.length < min || nsn.length > max || ONE_DIGIT_REPEATED.test(nsn)) return null
    if (country.iso === 'IN') return `+91 ${nsn.slice(0, 5)} ${nsn.slice(5)}`
    return `+${country.dial} ${nsn}`
  }
  if (!/^[1-9]\d{7,14}$/.test(digits) || ONE_DIGIT_REPEATED.test(digits.slice(3))) return null
  return compact
}

/** Message for an invalid number, specific to the chosen country. */
export function phoneHint(country: PhoneCountry): string {
  if (country === 'IN') return 'Please enter a valid 10-digit Indian phone number.'
  if (country === 'OTHER') return 'Please enter the full number with its country code, e.g. +33 6 12 34 56 78.'
  const c = PHONE_COUNTRIES.find((x) => x.iso === country)
  if (!c) return PHONE_HINT
  const [min, max] = c.nsn
  return `Please enter a valid ${c.name} number (${min === max ? min : `${min}–${max}`} digits after +${c.dial}).`
}

export const PHONE_HINT = 'Please enter a valid phone number with its country code.'

/** Digits-only form for tel: links. */
export function phoneHref(normalized: string) {
  return `+${normalized.replace(/\D/g, '')}`
}

// ── Name, email, message, link ──────────────────────────────────────────

/** A person's name: letters (any script), spaces, . ' - ; at least 2 letters. */
export function isPlausibleName(input: string) {
  const v = input.trim()
  return /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u.test(v) && (v.match(/\p{L}/gu)?.length ?? 0) >= 2
}

export const NAME_HINT = 'Please enter your full name (letters only).'

/** True for the firm's own addresses — a visitor's reply-to must be their own. */
export function isFirmEmail(email: string) {
  const e = email.trim().toLowerCase()
  return e === FIRM_INBOX || e.endsWith(`@${FIRM_DOMAIN}`)
}

export const OWN_EMAIL_HINT = 'Please enter your own email address, so we can reply to you.'

/**
 * Screens out keyboard-mash and one-word messages. It cannot judge meaning;
 * it requires something shaped like a sentence: 20+ characters, at least
 * three words, and mostly letters. Works for Hindi as well as English.
 */
export function isMeaningfulMessage(input: string) {
  const v = input.trim()
  if (v.length < 20) return false
  const words = v.split(/\s+/).filter((w) => (w.match(/\p{L}/gu)?.length ?? 0) >= 2)
  if (words.length < 3) return false
  const visible = v.replace(/\s/g, '')
  const letters = visible.match(/[\p{L}\p{M}]/gu)?.length ?? 0
  if (letters / visible.length < 0.6) return false
  // A single "word" longer than 30 letters is a held-down key, not language.
  return !words.some((w) => w.length > 30)
}

export const MESSAGE_HINT = 'Please describe your matter in a sentence or two, so the right advocate can respond.'

/** Optional profile / CV link: empty, or an http(s) URL. */
export function isHttpUrl(input: string) {
  const v = input.trim()
  if (!v) return true
  try {
    const u = new URL(v)
    return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.')
  } catch {
    return false
  }
}

export const LINK_HINT = 'Please paste a full link starting with https:// (for example your LinkedIn profile).'
