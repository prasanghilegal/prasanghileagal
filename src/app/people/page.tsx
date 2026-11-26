import type { Metadata } from 'next'
import { Breadcrumb } from '@/components/common/breadcrumb'
import { AttorneyCard } from '@/components/cards/attorney-card'
import { CtaBand } from '@/components/common/cta-band'
import { RevealOnScroll } from '@/components/common/reveal-on-scroll'
import { PageBanner } from '@/components/common/page-banner'
import { Bi } from '@/components/i18n/bi'
import { people } from '@/lib/people-data'
import { pageMetadata } from '@/lib/site-config'
import { siteImages } from '@/lib/site-images'

export const metadata: Metadata = pageMetadata({
  title: 'Our Advocates',
  description: 'The advocates of PraSanghi – The Legal Ladder LLP: the Founder, Senior Associates and Associates across Indore and Madhya Pradesh.',
  path: '/people',
})

export default function PeoplePage() {
  const founder = people.filter((p) => p.isFounder)
  const associates = people.filter((p) => !p.isFounder)

  return (
    <>
      <Breadcrumb segments={[{ label: 'Our Advocates', labelHi: 'हमारे अधिवक्ता' }]} />
      <PageBanner
        eyebrow="Our Team"
        eyebrowHi="हमारी टीम"
        title="Our Advocates"
        titleHi="हमारे अधिवक्ता"
        image={siteImages.people}
      />
      <section className="mx-auto max-w-7xl px-6 py-12">
        <p className="max-w-2xl text-body-lg text-muted-foreground">
          <Bi
            en="Every matter at PraSanghi is led by a named advocate — not routed through unfamiliar staff."
            hi="प्रासंघी में प्रत्येक मामले का नेतृत्व एक नामित अधिवक्ता करता है — न कि अपरिचित स्टाफ के माध्यम से।"
          />
        </p>

        <h2 className="mt-12 text-heading-md font-bold text-ink-900">
          <Bi en="Leadership" hi="नेतृत्व" />
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {founder.map((person, i) => (
            <RevealOnScroll key={person.slug} delayMs={i * 75}>
              <AttorneyCard
                name={person.name}
                role={person.role}
                roleHi={person.roleHi}
                designation={person.designation}
                designationHi={person.designationHi}
                photo={person.photo}
                href={`/people/${person.slug}`}
                practiceTags={person.practiceTags}
                practiceTagsHi={person.practiceTagsHi}
              />
            </RevealOnScroll>
          ))}
        </div>

        <h2 className="mt-12 text-heading-md font-bold text-ink-900">
          <Bi en="Senior Associates & Associates" hi="वरिष्ठ सहयोगी एवं सहयोगी अधिवक्ता" />
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {associates.map((person, i) => (
            <RevealOnScroll key={person.slug} delayMs={i * 75}>
              <AttorneyCard
                name={person.name}
                role={person.role}
                roleHi={person.roleHi}
                designation={person.designation}
                designationHi={person.designationHi}
                photo={person.photo}
                href={`/people/${person.slug}`}
                practiceTags={person.practiceTags}
                practiceTagsHi={person.practiceTagsHi}
              />
            </RevealOnScroll>
          ))}
        </div>
      </section>
      <CtaBand
        headline="Contact the Firm"
        headlineHi="फर्म से संपर्क करें"
        ctaLabel="Contact Us"
        ctaLabelHi="संपर्क करें"
        ctaHref="/contact"
      />
    </>
  )
}
