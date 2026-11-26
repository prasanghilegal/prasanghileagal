import type { Metadata } from "next";
import { ibmPlexSans, ibmPlexSansDevanagari, libreCaslon, notoSerifDevanagari } from "@/lib/fonts";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { SplashLoader } from "@/components/common/splash-loader";
import { BciDisclaimerModal } from "@/components/compliance/bci-disclaimer-modal";
import { CookieConsentBanner } from "@/components/compliance/cookie-consent-banner";
import { ConsentedAnalytics } from "@/components/compliance/consented-analytics";
import { Toaster } from "@/components/ui/sonner";
import { siteDescription, siteName, siteTagline, siteUrl } from "@/lib/site-config";
import { organizationJsonLd } from "@/lib/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import "./globals.css";

// `true` plays the splash loader once per browser session (production).
// Set to `false` while testing to replay it on every full page load
// (F5 / Ctrl+Shift+R) — and back to `true` before pushing.
const SPLASH_ONCE_PER_SESSION = true;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteName} — ${siteTagline}`,
    template: `%s — ${siteName}`,
  },
  description: siteDescription,
  // No canonical or robots here on purpose: both are inherited by every
  // route that doesn't override them, which gave the 404 page a canonical
  // pointing at the homepage and a contradictory "index, follow" next to
  // Next's own "noindex". Indexable is the default; each page sets its own
  // canonical via pageMetadata() (the homepage in app/page.tsx).
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: `${siteName} — ${siteTagline}`,
    title: `${siteName} — ${siteTagline}`,
    description: siteDescription,
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteName} — ${siteTagline}`,
    description: siteDescription,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-IN"
      className={`${ibmPlexSans.variable} ${ibmPlexSansDevanagari.variable} ${libreCaslon.variable} ${notoSerifDevanagari.variable} h-full antialiased`}
      // The inline script below intentionally sets lang/data-lang on this
      // element before hydration for a returning Hindi-preferring visitor
      // (and data-theme for one who chose the classic palette),
      // which will always differ from the server-rendered "en-IN" — a real,
      // self-inflicted mismatch, not a bug. suppressHydrationWarning here
      // only silences that one expected case (React only applies it one
      // level deep, so it doesn't hide mismatches elsewhere in the tree).
      suppressHydrationWarning
    >
      <head>
        {/* Applies a returning visitor's EN/HI and colour-theme choices
            (site-header.tsx LanguageToggle / ThemeToggle) before first paint, so there's no flash of the
            other language — the same technique a dark-mode toggle uses. Also marks the
            splash loader as seen for the rest of the session (splash-loader.tsx). */}
        <script
          // Browser extensions (ad blockers, color pickers, etc.) commonly
          // inject their own <script> tag as the first child of <head>
          // before React hydrates, which React then diffs against this
          // element and reports as a hydration mismatch. suppressHydrationWarning
          // silences only that false positive for this one node — see
          // https://react.dev/link/hydration-mismatch.
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html:
              "try{var l=localStorage.getItem('prasanghi-lang');if(l==='hi'){document.documentElement.setAttribute('data-lang','hi');document.documentElement.setAttribute('lang','hi');}if(localStorage.getItem('prasanghi-theme')==='classic'){document.documentElement.setAttribute('data-theme','classic');}}catch(e){}" + (SPLASH_ONCE_PER_SESSION ? "try{if(sessionStorage.getItem('prasanghi-splash')){document.documentElement.setAttribute('data-splash-seen','');}else{sessionStorage.setItem('prasanghi-splash','1');}}catch(e){}" : ""),
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <JsonLd data={organizationJsonLd()} />
        <SplashLoader />
        <BciDisclaimerModal />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <CookieConsentBanner />
        <ConsentedAnalytics />
        <Toaster />
      </body>
    </html>
  );
}
