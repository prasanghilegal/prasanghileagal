import { describe, it, expect } from 'vitest'
import {
  composePhone,
  isFirmEmail,
  isHttpUrl,
  isMeaningfulMessage,
  isPlausibleName,
  normalizePhone,
  phoneHint,
} from './contact-validation'

describe('normalizePhone — India (default)', () => {
  it('accepts 10-digit mobiles in the ways people type them', () => {
    for (const v of ['9617050000', '96170 50000', '+91 96170 50000', '+91-9617050000', '09617050000', '919617050000']) {
      expect(normalizePhone(v)).toBe('+91 96170 50000')
    }
    expect(normalizePhone(composePhone('IN', '98397 89760'))).toBe('+91 98397 89760')
  })
  it('rejects the 9-digit number from the junk submission (26 Nov 2026)', () => {
    expect(normalizePhone(composePhone('IN', '983978976'))).toBeNull()
  })
  it('rejects too long, letters, and one repeated digit', () => {
    expect(normalizePhone(composePhone('IN', '98397897601'))).toBeNull()
    expect(normalizePhone(composePhone('IN', '98397abc60'))).toBeNull()
    expect(normalizePhone(composePhone('IN', '9999999999'))).toBeNull()
  })
  it('accepts a landline written with its STD code', () => {
    expect(normalizePhone(composePhone('IN', '0731 2345678'))).toBe('+91 73123 45678')
  })
})

describe('normalizePhone — other countries', () => {
  it('checks the national length for each listed country', () => {
    expect(normalizePhone(composePhone('AE', '50 123 4567'))).toBe('+971 501234567')
    expect(normalizePhone(composePhone('US', '(415) 555-0132'))).toBe('+1 4155550132')
    expect(normalizePhone(composePhone('GB', '07911 123456'))).toBe('+44 7911123456') // trunk 0 dropped
    expect(normalizePhone(composePhone('US', '415555013'))).toBeNull()
    expect(normalizePhone(composePhone('QA', '1234567'))).toBeNull()
  })
  it('"Other" takes a full international number', () => {
    expect(normalizePhone(composePhone('OTHER', '+33 6 12 34 56 78'))).toBe('+33612345678')
    expect(normalizePhone(composePhone('OTHER', '612345678'))).toBe(null) // read as Indian, 9 digits
  })
  it('gives a country-specific hint', () => {
    expect(phoneHint('IN')).toMatch(/10-digit Indian/)
    expect(phoneHint('AE')).toMatch(/UAE.*8–9 digits after \+971/)
  })
})

describe('isMeaningfulMessage', () => {
  it('rejects the keyboard-mash message from the junk submission', () => {
    expect(isMeaningfulMessage("asdfghjkl;'poiuytrewhhjkl")).toBe(false)
  })
  it('rejects one-word, too-short, and mostly-symbol messages', () => {
    expect(isMeaningfulMessage('help')).toBe(false)
    expect(isMeaningfulMessage('need help now')).toBe(false) // under 20 characters
    expect(isMeaningfulMessage('1234 5678 9012 3456 7890 !!!')).toBe(false)
  })
  it('accepts real matters in English and Hindi', () => {
    expect(isMeaningfulMessage('I need advice on a property dispute with my brother in Indore.')).toBe(true)
    expect(isMeaningfulMessage('मुझे अपनी ज़मीन के विवाद के बारे में सलाह चाहिए।')).toBe(true)
  })
})

describe('isPlausibleName', () => {
  it('accepts names in any script, rejects digits and symbols', () => {
    expect(isPlausibleName('Rajwardhan Gawde')).toBe(true)
    expect(isPlausibleName("D'Souza-Mehta")).toBe(true)
    expect(isPlausibleName('राजवर्धन गावडे')).toBe(true)
    expect(isPlausibleName('a')).toBe(false)
    expect(isPlausibleName('test123')).toBe(false)
    expect(isPlausibleName('<script>')).toBe(false)
  })
})

describe('isFirmEmail', () => {
  it("blocks the firm's own inbox and domain as a visitor address", () => {
    expect(isFirmEmail('prasanghilegal@gmail.com')).toBe(true)
    expect(isFirmEmail('Office@PraSanghiLegal.com')).toBe(true)
    expect(isFirmEmail('client@gmail.com')).toBe(false)
  })
})

describe('isHttpUrl', () => {
  it('allows empty or http(s) links only', () => {
    expect(isHttpUrl('')).toBe(true)
    expect(isHttpUrl('https://www.linkedin.com/in/someone')).toBe(true)
    expect(isHttpUrl('javascript:alert(1)')).toBe(false)
    expect(isHttpUrl('linkedin')).toBe(false)
  })
})
