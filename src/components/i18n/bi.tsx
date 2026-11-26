export interface BiProps {
  en: string
  hi: string
}

// Renders both languages server-side and lets CSS (globals.css, keyed off
// `html[data-lang]`) show only one — so every page stays a plain Server
// Component (generateStaticParams/generateMetadata included) and the
// toggle in the header just flips an attribute, no client-side data
// fetching, route change, or hydration mismatch.
export function Bi({ en, hi }: BiProps) {
  return (
    <>
      <span className="lang-en">{en}</span>
      {/* lang="hi" tells search engines, screen readers and translators
          that this run is Hindi, not part of the en-IN document text. */}
      <span className="lang-hi" lang="hi">{hi}</span>
    </>
  )
}
