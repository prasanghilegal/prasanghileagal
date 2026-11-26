import Link from "next/link";
import { Buildings, UserFocus, Scales, ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { PositioningHero } from "@/components/common/positioning-hero";
import { FounderSpotlight } from "@/components/common/founder-spotlight";
import { FaqAccordion } from "@/components/common/faq-accordion";
import { InsightCard } from "@/components/cards/insight-card";
import { CtaBand } from "@/components/common/cta-band";
import { DocumentationTree } from "@/components/common/documentation-tree";
import { ValuesTriad } from "@/components/common/values-triad";
import { RevealOnScroll } from "@/components/common/reveal-on-scroll";
import { TextLink } from "@/components/common/text-link";
import { Bi } from "@/components/i18n/bi";
import { Button } from "@/components/ui/button";
import { peopleBySlug } from "@/lib/people-data";
import { insights } from "@/lib/insights-data";
import { homeFaqs } from "@/lib/faq-data";
import { JsonLd } from "@/components/seo/json-ld";
import { websiteJsonLd } from "@/lib/structured-data";
import type { Metadata } from "next";

// Title, description and Open Graph come from the root layout; only the
// canonical is page-specific (it is deliberately not set in the layout).
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const founder = peopleBySlug["rajwardhan-gawde"];
  const featuredInsights = insights.slice(0, 6);

  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <PositioningHero />

      {founder ? (
        <section className="mx-auto max-w-7xl px-6 py-16">
          <RevealOnScroll>
            <FounderSpotlight founder={founder} />
          </RevealOnScroll>
        </section>
      ) : null}

      {/* Homepage-exclusive differentiators — not repeated on any other
          page, which keeps the People/Justice/Progress triad on
          /about/vision-values from reading as a duplicate. */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <RevealOnScroll>
          <h2 className="text-heading-lg font-bold text-ink-900">
            <Bi en="How We Work" hi="हमारी कार्यपद्धति" />
          </h2>
          <span className="mt-3 block h-0.5 w-12 bg-gold-500" aria-hidden="true" />
        </RevealOnScroll>
        <div className="mt-8">
          <ValuesTriad
            items={[
              {
                icon: Buildings,
                label: "Courts and Forums",
                labelHi: "न्यायालय एवं मंच",
                body: "Consumer commissions, trial courts, tribunals, the High Courts, the Supreme Court of India and arbitral tribunals.",
                bodyHi:
                  "उपभोक्ता आयोग, विचारण न्यायालय, अधिकरण, उच्च न्यायालय, भारत का उच्चतम न्यायालय एवं माध्यस्थम् अधिकरण।",
              },
              {
                icon: UserFocus,
                label: "A Named Advocate for Each Matter",
                labelHi: "प्रत्येक मामले हेतु एक नामित अधिवक्ता",
                body: "A named advocate who stays with your matter from first advice to final implementation.",
                bodyHi:
                  "एक नामित अधिवक्ता जो प्रथम परामर्श से अंतिम क्रियान्वयन तक आपके मामले के साथ रहता है।",
              },
              {
                icon: Scales,
                label: "Compliance and Registrations",
                labelHi: "अनुपालन एवं पंजीकरण",
                body: "Certifications, registrations and statutory filings, prepared and tracked by the firm’s advocates.",
                bodyHi:
                  "प्रमाणन, पंजीकरण एवं सांविधिक दाखिले, फर्म के अधिवक्ताओं द्वारा तैयार एवं अनुवर्तित।",
              },
            ]}
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <RevealOnScroll className="flex items-end justify-between gap-4">
          <h2 className="text-heading-lg font-bold text-ink-900">
            <Bi en="Legal Insights" hi="विधिक विश्लेषण" />
          </h2>
          <TextLink href="/insights" className="hidden sm:inline-flex">
            <Bi en="View All Insights" hi="सभी विश्लेषण देखें" />
          </TextLink>
        </RevealOnScroll>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredInsights.map((item, i) => (
            <RevealOnScroll key={item.slug} delayMs={i * 75}>
              <InsightCard
                contentType={item.contentType}
                date={item.date}
                headline={item.headline}
                headlineHi={item.headlineHi}
                excerpt={item.excerpt}
                excerptHi={item.excerptHi}
                practiceAreaTag={item.practiceAreaTag}
                practiceAreaTagHi={item.practiceAreaTagHi}
                image={item.image}
                href={`/insights/${item.slug}`}
              />
            </RevealOnScroll>
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-off-white px-6 py-20">
        <div className="mx-auto max-w-7xl">
          <RevealOnScroll className="mx-auto max-w-2xl text-center">
            <p className="text-label-eyebrow uppercase tracking-wide text-gold-700">
              <Bi en="Legal Documentation" hi="विधिक प्रलेखन" />
            </p>
            <span className="mx-auto mt-2 block h-0.5 w-12 bg-gold-500" aria-hidden="true" />
            <p className="mt-4 text-body-lg text-muted-foreground">
              <Bi
                en="The documents individuals and businesses commonly need, listed by name."
                hi="व्यक्तियों एवं व्यवसायों को सामान्यतः आवश्यक दस्तावेज़, नाम सहित सूचीबद्ध।"
              />
            </p>
          </RevealOnScroll>

          <div className="mt-14 overflow-x-auto overflow-y-hidden">
            <DocumentationTree />
          </div>

          <div className="mt-14 text-center">
            {/* The label is longer than a 320–375px screen, so it may wrap. */}
            <Button asChild size="lg" variant="outline" className="h-auto min-h-11 py-2.5 whitespace-normal">
              <Link href="/practice-areas/legal-drafting-documentation">
                <Bi
                  en="Learn More About Legal Drafting & Documentation"
                  hi="विधिक प्रारूपण एवं प्रलेखन के बारे में अधिक जानें"
                />
                <ArrowRight weight="light" className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <RevealOnScroll>
          <h2 className="text-heading-lg font-bold text-ink-900">
            <Bi en="Frequently Asked Questions" hi="अक्सर पूछे जाने वाले प्रश्न" />
          </h2>
          <span className="mt-3 block h-0.5 w-12 bg-gold-500" aria-hidden="true" />
          <FaqAccordion items={homeFaqs} />
        </RevealOnScroll>
      </section>

      <CtaBand
        headline="Contact the Firm"
        headlineHi="फर्म से संपर्क करें"
        ctaLabel="Contact Us"
        ctaLabelHi="संपर्क करें"
        ctaHref="/contact"
      />
    </>
  );
}
