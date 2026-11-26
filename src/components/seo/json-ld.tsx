import { serializeJsonLd } from '@/lib/structured-data'

/** Server-rendered JSON-LD block. `data` must describe content visible on the page. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  )
}
