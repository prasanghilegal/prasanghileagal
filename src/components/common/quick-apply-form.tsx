'use client'

import { useState, type BaseSyntheticEvent } from 'react'
import Script from 'next/script'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { UploadSimple } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldGroup, FieldLabel, FieldError } from '@/components/ui/field'
import { Bi } from '@/components/i18n/bi'
import { firmContact } from '@/lib/site-config'
import { sendApplication } from '@/app/actions/send-mail'
import { CV_ACCEPTED_TYPES, MAX_CV_BYTES, MAX_CV_MB } from '@/lib/form-limits'
import { PhoneInput } from '@/components/common/phone-input'
import {
  DEFAULT_PHONE_COUNTRY,
  LINK_HINT,
  NAME_HINT,
  OWN_EMAIL_HINT,
  composePhone,
  isFirmEmail,
  isHttpUrl,
  isPlausibleName,
  normalizePhone,
  phoneHint,
  type PhoneCountry,
} from '@/lib/contact-validation'

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

// Same rules the server applies (lib/contact-validation.ts).
const quickApplySchema = z
  .object({
    name: z.string().trim().refine(isPlausibleName, NAME_HINT),
    email: z
      .union([z.email('Please enter a valid email address.'), z.literal('')])
      .refine((v) => !isFirmEmail(v), OWN_EMAIL_HINT),
    phoneCountry: z.string(),
    phone: z.string().trim(),
    preferredRole: z.string().trim().min(2, 'Let us know the role or area you are interested in.'),
    linkedinOrCv: z.string().trim().refine(isHttpUrl, LINK_HINT),
    website: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.email === '' && v.phone === '') {
      ctx.addIssue({ code: 'custom', path: ['email'], message: 'Please give either an email address or a phone number.' })
    } else if (v.phone !== '' && !normalizePhone(composePhone(v.phoneCountry as PhoneCountry, v.phone))) {
      ctx.addIssue({ code: 'custom', path: ['phone'], message: phoneHint(v.phoneCountry as PhoneCountry) })
    }
  })

type QuickApplyValues = z.infer<typeof quickApplySchema>

export function QuickApplyForm() {
  const [cv, setCv] = useState<File | null>(null)
  const [cvError, setCvError] = useState<string | null>(null)

  const form = useForm<QuickApplyValues>({
    resolver: zodResolver(quickApplySchema),
    defaultValues: {
      name: '',
      email: '',
      phoneCountry: DEFAULT_PHONE_COUNTRY,
      phone: '',
      preferredRole: '',
      linkedinOrCv: '',
      website: '',
    },
  })

  function onCvChange(file: File | null) {
    setCvError(null)
    if (!file) return setCv(null)
    if (file.size > MAX_CV_BYTES) {
      setCv(null)
      return setCvError(`Your CV must be ${MAX_CV_MB} MB or smaller.`)
    }
    if (!CV_ACCEPTED_TYPES.includes(file.type)) {
      setCv(null)
      return setCvError('Please upload a PDF or Word document.')
    }
    setCv(file)
  }

  async function onSubmit(values: QuickApplyValues, event?: BaseSyntheticEvent) {
    const formEl = event?.target instanceof HTMLFormElement ? event.target : null
    if (cvError) return
    const data = new FormData()
    data.set('name', values.name)
    data.set('email', values.email)
    data.set('phone', composePhone(values.phoneCountry as PhoneCountry, values.phone))
    data.set('role', values.preferredRole)
    data.set('link', values.linkedinOrCv)
    data.set('website', values.website ?? '')
    if (cv) data.set('cv', cv)
    const token = formEl?.querySelector<HTMLInputElement>(
      'input[name="cf-turnstile-response"]'
    )?.value
    if (token) data.set('cf-turnstile-response', token)

    // A transport failure (offline, body too large, server error) throws
    // instead of returning; without this the button just stops responding.
    let result: Awaited<ReturnType<typeof sendApplication>>
    try {
      result = await sendApplication(data)
    } catch {
      result = {
        ok: false,
        error: `We could not send this just now. Please call ${firmContact.phones[0].display} or write to ${firmContact.email}.`,
      }
    }
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success(
      <Bi
        en="Thank you. Your application has been received; our team will be in touch."
        hi="धन्यवाद। आपका आवेदन प्राप्त हो गया है; हमारी टीम शीघ्र आपसे संपर्क करेगी।"
      />
    )
    form.reset()
    setCv(null)
    formEl?.reset()
    // @ts-expect-error — injected by the Turnstile script when configured
    window.turnstile?.reset?.()
  }

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = form
  const phoneCountry = useWatch({ control, name: 'phoneCountry' }) as PhoneCountry

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="relative">
      {turnstileSiteKey ? (
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="lazyOnload" />
      ) : null}
      <FieldGroup>
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="apply-name">
            <Bi en="Full Name" hi="पूरा नाम" />
          </FieldLabel>
          <Input id="apply-name" aria-invalid={!!errors.name} {...register('name')} />
          <FieldError errors={errors.name ? [errors.name] : undefined} />
        </Field>

        <p className="text-body-sm text-muted-foreground">
          <Bi
            en="Email or phone number — at least one is required."
            hi="ईमेल अथवा फ़ोन नंबर — कम से कम एक आवश्यक है।"
          />
        </p>

        <div className="grid grid-cols-1 gap-4">
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="apply-email">
              <Bi en="Email" hi="ईमेल" />
            </FieldLabel>
            <Input
              id="apply-email"
              type="email"
              className="text-base sm:text-sm"
              aria-invalid={!!errors.email}
              {...register('email')}
            />
            <FieldError errors={errors.email ? [errors.email] : undefined} />
          </Field>

          <Field data-invalid={!!errors.phone}>
            <FieldLabel htmlFor="apply-phone">
              <Bi en="Phone Number" hi="फ़ोन नंबर" />
            </FieldLabel>
            <PhoneInput
              id="apply-phone"
              country={register('phoneCountry')}
              number={register('phone')}
              selectedCountry={phoneCountry}
              invalid={!!errors.phone}
            />
            <FieldError errors={errors.phone ? [errors.phone] : undefined} />
          </Field>
        </div>

        <Field data-invalid={!!errors.preferredRole}>
          <FieldLabel htmlFor="apply-role">
            <Bi en="Preferred Role / Area of Interest" hi="इच्छित पद / रुचि का क्षेत्र" />
          </FieldLabel>
          <Input
            id="apply-role"
            placeholder="e.g. Litigation Associate"
            aria-invalid={!!errors.preferredRole}
            {...register('preferredRole')}
          />
          <FieldError errors={errors.preferredRole ? [errors.preferredRole] : undefined} />
        </Field>

        <Field data-invalid={!!cvError}>
          <FieldLabel htmlFor="apply-cv">
            <Bi en={`Upload CV (PDF or Word, up to ${MAX_CV_MB} MB)`} hi={`सीवी अपलोड करें (पीडीएफ़ अथवा वर्ड, अधिकतम ${MAX_CV_MB} एमबी)`} />
          </FieldLabel>
          <label
            htmlFor="apply-cv"
            className="flex cursor-pointer items-center gap-3 border border-dashed border-gold-500/60 bg-card px-4 py-3 text-body-sm text-ink-900 transition-colors hover:bg-gold-50 focus-within:outline-2 focus-within:outline-ring"
          >
            <UploadSimple weight="light" className="size-5 shrink-0 text-gold-700" aria-hidden="true" />
            <span className="truncate">
              {cv ? cv.name : <Bi en="Choose a file…" hi="फ़ाइल चुनें…" />}
            </span>
            <input
              id="apply-cv"
              name="cv"
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              aria-invalid={!!cvError}
              onChange={(e) => onCvChange(e.target.files?.[0] ?? null)}
            />
          </label>
          {cvError ? <FieldError>{cvError}</FieldError> : null}
        </Field>

        <Field data-invalid={!!errors.linkedinOrCv}>
          <FieldLabel htmlFor="apply-link">
            <Bi en="LinkedIn Profile or CV Link (optional)" hi="लिंक्डइन प्रोफ़ाइल अथवा सीवी लिंक (वैकल्पिक)" />
          </FieldLabel>
          <Input
            id="apply-link"
            type="url"
            inputMode="url"
            placeholder="https://"
            aria-invalid={!!errors.linkedinOrCv}
            {...register('linkedinOrCv')}
          />
          <FieldError errors={errors.linkedinOrCv ? [errors.linkedinOrCv] : undefined} />
        </Field>

        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
          {...register('website')}
        />

        {turnstileSiteKey ? (
          <div className="cf-turnstile" data-sitekey={turnstileSiteKey} data-theme="light" />
        ) : null}

        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? (
            <Bi en="Sending…" hi="भेजा जा रहा है…" />
          ) : (
            <Bi en="Send Application" hi="आवेदन भेजें" />
          )}
        </Button>
      </FieldGroup>
    </form>
  )
}
