import Link from "next/link";
import { Buildings, UserFocus, Scales, ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { PositioningHero } from "@/components/common/positioning-hero";
import { FounderSpotlight } from "@/components/common/founder-spotlight";
import { FaqAccordion } from "@/components/common/faq-accordion";
import { InsightCard } from "@/components/cards/insight-card";
import { CtaBand } from "@/components/common/cta-band";
import { TrustedByStrip } from "@/components/common/trusted-by-strip";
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

      <section className="mx-auto max-w-7xl px-6 py-12">
        <RevealOnScroll>
          <TrustedByStrip />
        </RevealOnScroll>
      </section>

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
            <Bi en="Why Choose PraSanghi" hi="प्रासंघी को क्यों चुनें" />
          </h2>
          <span className="mt-3 block h-0.5 w-12 bg-gold-500" aria-hidden="true" />
        </RevealOnScroll>
        <div className="mt-8">
          <ValuesTriad
            items={[
              {
                icon: Buildings,
                label: "One Firm, Every Forum",
                labelHi: "एक फर्म, हर फोरम",
                body: "From the consumer commission and the trial court to the High Courts, the Apex Legal Forum and the arbitral tribunal — one firm, one coordinated strategy.",
                bodyHi:
                  "उपभोक्ता आयोग एवं विचारण न्यायालय से उच्च न्यायालयों, सर्वोच्च विधिक मंच एवं माध्यस्थम् अधिकरण तक — एक फर्म, एक समन्वित रणनीति।",
              },
              {
                icon: UserFocus,
                label: "A Named Advocate, Always",
                labelHi: "सदैव एक नामित अधिवक्ता",
                body: "Government Advocate–level counsel and a named advocate who stays with your matter from first advice to final implementation.",
                bodyHi:
                  "शासकीय अधिवक्ता स्तर का परामर्श, तथा एक नामित अधिवक्ता जो प्रथम परामर्श से अंतिम क्रियान्वयन तक आपके मामले के साथ रहता है।",
              },
              {
                icon: Scales,
                label: "Litigation-Grade Rigor, Applied to Compliance",
                labelHi: "अनुपालन में भी वाद-विवाद जैसी कठोरता",
                body: "Certifications and registrations are prepared with the same discipline PraSanghi brings to a courtroom matter.",
                bodyHi:
                  "प्रमाणन एवं पंजीकरण उसी अनुशासन के साथ तैयार किए जाते हैं जो प्रासंघी किसी न्यायालयीन मामले में लाता है।",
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
              <Bi en="Expert Documentation" hi="विशेषज्ञ प्रलेखन" />
            </p>
            <span className="mx-auto mt-2 block h-0.5 w-12 bg-gold-500" aria-hidden="true" />
            <p className="mt-4 text-body-lg text-muted-foreground">
              <Bi
                en="The exact documents individuals and businesses need — named specifically, drafted with the same care as a courtroom filing."
                hi="व्यक्तियों एवं व्यवसायों को आवश्यक ठीक वही दस्तावेज़ — विशेष रूप से नामित, तथा किसी न्यायालयीन दाखिले जितनी ही सावधानी से प्रारूपित।"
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
        headline="Consult Our Legal Team"
        headlineHi="हमारी विधिक टीम से परामर्श करें"
        ctaLabel="Schedule a Consultation"
        ctaLabelHi="परामर्श निर्धारित करें"
        ctaHref="/contact"
      />
    </>
  );
}
