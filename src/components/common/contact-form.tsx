'use client'

import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Field, FieldGroup, FieldLabel, FieldError } from '@/components/ui/field'
import { Bi } from '@/components/i18n/bi'
import { firmContact } from '@/lib/site-config'
import { practiceAreaDetails, practiceAreaSlugs } from '@/lib/practice-areas-data'
import { sendInquiry } from '@/app/actions/send-mail'
import { PhoneInput } from '@/components/common/phone-input'
import {
  DEFAULT_PHONE_COUNTRY,
  MESSAGE_HINT,
  NAME_HINT,
  OWN_EMAIL_HINT,
  composePhone,
  isFirmEmail,
  isMeaningfulMessage,
  isPlausibleName,
  normalizePhone,
  phoneHint,
  type PhoneCountry,
} from '@/lib/contact-validation'

// Same rules the server applies (lib/contact-validation.ts).
const contactSchema = z
  .object({
    name: z.string().trim().refine(isPlausibleName, NAME_HINT),
    phoneCountry: z.string(),
    phone: z.string().trim(),
    email: z
      .union([z.email('Please enter a valid email address.'), z.literal('')])
      .refine((v) => !isFirmEmail(v), OWN_EMAIL_HINT),
    practiceArea: z.string().optional(),
    message: z
      .string()
      .trim()
      .max(5000, 'Please keep your message under 5,000 characters.')
      .refine(isMeaningfulMessage, MESSAGE_HINT),
    website: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.phone === '' && v.email === '') {
      ctx.addIssue({ code: 'custom', path: ['phone'], message: 'Please give either a phone number or an email address.' })
    } else if (v.phone !== '' && !normalizePhone(composePhone(v.phoneCountry as PhoneCountry, v.phone))) {
      ctx.addIssue({ code: 'custom', path: ['phone'], message: phoneHint(v.phoneCountry as PhoneCountry) })
    }
  })

type ContactFormValues = z.infer<typeof contactSchema>

export interface ContactFormProps {
  defaultPracticeArea?: string
}

export function ContactForm({ defaultPracticeArea = '' }: ContactFormProps) {
  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: '',
      email: '',
      phoneCountry: DEFAULT_PHONE_COUNTRY,
      phone: '',
      practiceArea: defaultPracticeArea,
      message: '',
      website: '',
    },
  })

  async function onSubmit(values: ContactFormValues) {
    const data = new FormData()
    data.set('name', values.name)
    data.set('phone', composePhone(values.phoneCountry as PhoneCountry, values.phone))
    data.set('email', values.email)
    data.set('topic', values.practiceArea ? (practiceAreaDetails[values.practiceArea]?.title ?? values.practiceArea) : '')
    data.set('message', values.message)
    data.set('website', values.website ?? '')
    // A transport failure (offline, body too large, server error) throws
    // instead of returning; without this the button just stops responding.
    let result: Awaited<ReturnType<typeof sendInquiry>>
    try {
      result = await sendInquiry(data)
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
        en="Thank you. Your inquiry has been received and a member of our team will contact you shortly."
        hi="धन्यवाद। आपकी पूछताछ प्राप्त हो गई है; हमारी टीम के सदस्य शीघ्र ही आपसे संपर्क करेंगे।"
      />
    )
    form.reset()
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
      <FieldGroup>
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="contact-name">
            <Bi en="Full Name" hi="पूरा नाम" />
          </FieldLabel>
          <Input id="contact-name" aria-invalid={!!errors.name} {...register('name')} />
          <FieldError errors={errors.name ? [errors.name] : undefined} />
        </Field>

        <p className="text-body-sm text-muted-foreground">
          <Bi
            en="Please give a phone number or an email address — whichever you prefer us to use."
            hi="कृपया फ़ोन नंबर अथवा ईमेल पता दें — जिस माध्यम से आप संपर्क चाहें।"
          />
        </p>

        <Field data-invalid={!!errors.phone}>
          <FieldLabel htmlFor="contact-phone">
            <Bi en="Phone" hi="फ़ोन" />
          </FieldLabel>
          <PhoneInput
            id="contact-phone"
            country={register('phoneCountry')}
            number={register('phone')}
            selectedCountry={phoneCountry}
            invalid={!!errors.phone}
          />
          <FieldError errors={errors.phone ? [errors.phone] : undefined} />
        </Field>

        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="contact-email">
            <Bi en="Email" hi="ईमेल" />
          </FieldLabel>
          <Input
            id="contact-email"
            type="email"
            className="text-base sm:text-sm"
            aria-invalid={!!errors.email}
            {...register('email')}
          />
          <FieldError errors={errors.email ? [errors.email] : undefined} />
        </Field>

        <Field>
          <FieldLabel htmlFor="contact-practice-area">
            <Bi en="Title / Area of Query" hi="विषय / प्रश्न का क्षेत्र" />
          </FieldLabel>
          <Select
            defaultValue={defaultPracticeArea || undefined}
            onValueChange={(value) => form.setValue('practiceArea', value)}
          >
            <SelectTrigger id="contact-practice-area" className="w-full">
              <SelectValue placeholder="Select the area of your query" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {practiceAreaSlugs.map((slug) => (
                  <SelectItem key={slug} value={slug}>
                    <Bi en={practiceAreaDetails[slug].title} hi={practiceAreaDetails[slug].titleHi} />
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        <Field data-invalid={!!errors.message}>
          <FieldLabel htmlFor="contact-message">
            <Bi en="Details of Your Matter" hi="अपने मामले का विवरण" />
          </FieldLabel>
          <Textarea
            id="contact-message"
            rows={5}
            aria-invalid={!!errors.message}
            {...register('message')}
          />
          <FieldError errors={errors.message ? [errors.message] : undefined} />
        </Field>

        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
          {...register('website')}
        />

        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? (
            <Bi en="Sending…" hi="भेजा जा रहा है…" />
          ) : (
            <Bi en="Submit Inquiry" hi="पूछताछ भेजें" />
          )}
        </Button>
      </FieldGroup>
    </form>
  )
}
