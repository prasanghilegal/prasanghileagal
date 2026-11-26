'use client'

import type { UseFormRegisterReturn } from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { PHONE_COUNTRIES, type PhoneCountry } from '@/lib/contact-validation'

const PLACEHOLDER: Partial<Record<PhoneCountry, string>> = {
  IN: '98765 43210',
  OTHER: '+33 6 12 34 56 78',
}

/**
 * Country-code dropdown + number box. A native <select> on purpose: phones
 * open their own picker, and it needs no extra JavaScript.
 */
export function PhoneInput({
  id,
  country,
  number,
  selectedCountry,
  invalid,
}: {
  id: string
  country: UseFormRegisterReturn
  number: UseFormRegisterReturn
  selectedCountry: PhoneCountry
  invalid?: boolean
}) {
  return (
    <div className="flex gap-2">
      <select
        aria-label="Country code"
        className={cn(
          'h-10 w-[6.5rem] shrink-0 sm:w-[7.5rem] rounded-lg border border-input bg-transparent pr-1 pl-2 text-base transition-colors outline-none md:text-sm',
          'focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30',
          '[&>option]:bg-background [&>option]:text-foreground'
        )}
        {...country}
      >
        {PHONE_COUNTRIES.map((c) => (
          <option key={c.iso} value={c.iso}>
            +{c.dial} {c.name}
          </option>
        ))}
        <option value="OTHER">Other (+…)</option>
      </select>
      <Input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete={selectedCountry === 'OTHER' ? 'tel' : 'tel-national'}
        placeholder={PLACEHOLDER[selectedCountry] ?? ''}
        className="text-base sm:text-sm"
        aria-invalid={invalid}
        {...number}
      />
    </div>
  )
}
