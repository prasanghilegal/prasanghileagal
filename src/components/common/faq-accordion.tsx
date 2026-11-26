import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import type { FaqItem } from '@/lib/faq-data'
import { faqJsonLd } from '@/lib/structured-data'
import { Bi } from '@/components/i18n/bi'
import { JsonLd } from '@/components/seo/json-ld'

export interface FaqAccordionProps {
  items: FaqItem[]
}

export function FaqAccordion({ items }: FaqAccordionProps) {
  return (
    <>
      <JsonLd data={faqJsonLd(items)} />
      {/* With forceMount Radix no longer hides closed panels itself, so
          closed ones are hidden here (display:none, still in the HTML). */}
      <Accordion
        type="single"
        collapsible
        className="mt-8 [&_[data-slot=accordion-content][data-state=closed]]:hidden"
      >
        {items.map((item, i) => (
          <AccordionItem key={item.question} value={`item-${i}`}>
            <AccordionTrigger className="py-5 text-heading-sm font-semibold text-ink-900 hover:no-underline">
              <Bi en={item.question} hi={item.questionHi ?? item.question} />
            </AccordionTrigger>
            {/* forceMount keeps closed answers in the server HTML (Radix marks
                them `hidden`), so crawlers and answer engines can read every
                answer, not just the questions. Without it Radix unmounts
                closed panels and the answers never reach the page source. */}
            <AccordionContent forceMount className="pb-5 text-body-md text-muted-foreground">
              <Bi en={item.answer} hi={item.answerHi ?? item.answer} />
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </>
  )
}
