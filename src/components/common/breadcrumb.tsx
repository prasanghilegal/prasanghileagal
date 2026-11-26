import Link from 'next/link'
import { CaretRight } from '@phosphor-icons/react/dist/ssr'
import { Bi } from '@/components/i18n/bi'
import { JsonLd } from '@/components/seo/json-ld'
import { breadcrumbJsonLd } from '@/lib/structured-data'

export interface BreadcrumbSegment {
  label: string
  labelHi?: string
  href?: string
}

export interface BreadcrumbProps {
  segments: BreadcrumbSegment[]
}

export function Breadcrumb({ segments }: BreadcrumbProps) {
  // Same trail as the visible breadcrumb; the last crumb is the current page.
  const crumbs = [
    { name: 'Home', path: '/' },
    ...segments.map((s, i) => ({
      name: s.label,
      path: i === segments.length - 1 ? undefined : s.href,
    })),
  ]
  return (
    <nav aria-label="Breadcrumb" className="mx-auto max-w-7xl px-6 pt-8">
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <ol className="flex flex-wrap items-center gap-2 text-body-sm text-muted-foreground">
        <li>
          <Link href="/" className="hover:text-ink-700">
            <Bi en="Home" hi="होम" />
          </Link>
        </li>
        {segments.map((segment, i) => {
          const isLast = i === segments.length - 1
          const label = <Bi en={segment.label} hi={segment.labelHi ?? segment.label} />
          return (
            <li key={segment.label} className="flex items-center gap-2">
              <CaretRight weight="light" className="size-3.5" aria-hidden="true" />
              {isLast || !segment.href ? (
                <span aria-current={isLast ? 'page' : undefined} className="font-medium text-ink-900">
                  {label}
                </span>
              ) : (
                <Link href={segment.href} className="hover:text-ink-700">
                  {label}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
