'use client'

import Link from 'next/link'
import { useState } from 'react'
import { List, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu'
import { Button } from '@/components/ui/button'
import { BrandLogo } from '@/components/common/logo-mark'
import { LanguageToggle } from '@/components/layout/language-toggle'
import { ThemeToggle } from '@/components/layout/theme-toggle'
import { Bi } from '@/components/i18n/bi'
import { primaryNav } from '@/lib/navigation'
import { cn } from '@/lib/utils'
import { practiceAreaDetails, practiceAreaSlugs } from '@/lib/practice-areas-data'

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6 xl:gap-3">
        <Link href="/" aria-label="PraSanghi — home" className="flex h-10 shrink-0 items-center min-[400px]:h-12 sm:h-14">
          <BrandLogo className="h-full" priority />
        </Link>

        <NavigationMenu className="hidden max-w-none flex-1 justify-center xl:flex" viewport={false}>
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuTrigger className="bg-transparent px-1.5 text-sm font-semibold text-ink-900">
                <Bi en="Practice Areas" hi="प्रैक्टिस क्षेत्र" />
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-[560px] grid-cols-2 gap-1 p-2">
                  {practiceAreaSlugs.map((slug) => {
                    const area = practiceAreaDetails[slug]
                    return (
                      <li key={slug}>
                        <NavigationMenuLink asChild>
                          <Link href={`/practice-areas/${slug}`} className="flex-col items-start gap-1">
                            <span className="font-semibold text-ink-900">
                              <Bi en={area.title} hi={area.titleHi} />
                            </span>
                            <span className="line-clamp-2 text-body-sm text-muted-foreground">
                              <Bi en={area.summary} hi={area.summaryHi} />
                            </span>
                          </Link>
                        </NavigationMenuLink>
                      </li>
                    )
                  })}
                  <li className="col-span-2 mt-1 border-t border-border pt-2">
                    <NavigationMenuLink asChild>
                      <Link
                        href="/practice-areas"
                        className="flex items-center justify-between font-semibold text-gold-700"
                      >
                        <Bi en="View All Practice Areas" hi="सभी प्रैक्टिस क्षेत्र देखें" />
                        <ArrowRight weight="light" className="size-4" />
                      </Link>
                    </NavigationMenuLink>
                  </li>
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>

            {primaryNav
              .filter((item) => item.href !== '/contact')
              .map((item) => (
                <NavigationMenuItem key={item.href}>
                  {/* px-1.5 (not the default px-2.5) so seven links + CTA fit the 1280px container at xl */}
                  <NavigationMenuLink asChild className={cn(navigationMenuTriggerStyle(), 'px-1.5')}>
                    <Link href={item.href} className="text-sm font-semibold text-ink-900">
                      <Bi en={item.title} hi={item.titleHi} />
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              ))}
          </NavigationMenuList>
        </NavigationMenu>

        <div className="hidden items-center gap-2 xl:flex">
          {/* px-3, not the default px-4: at 1280px (1265px of layout beside a
              Windows scrollbar) the bar is exactly full. */}
          <Button asChild className="px-3">
            <Link href="/contact">
              <Bi en="Schedule a Consultation" hi="परामर्श निर्धारित करें" />
            </Link>
          </Button>
          <ThemeToggle />
          <LanguageToggle />
        </div>

        {/* Below sm the logo + three controls don't fit 320–375px, so the
            colour-theme toggle moves into the menu sheet and the language
            toggle (needed by Hindi readers on every page) stays in the bar,
            with the menu button last at the thumb-side edge. */}
        <div className="flex items-center gap-2 xl:hidden">
          <ThemeToggle className="hidden sm:flex" />
          <LanguageToggle />
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                aria-label="Open menu"
                className="size-11 border-gold-500 bg-ink-900 text-gold-300 hover:bg-ink-800 hover:text-gold-300"
              >
                <List weight="bold" className="size-6" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full sm:max-w-sm">
              <SheetHeader>
                <SheetTitle className="h-12">
                  <BrandLogo className="h-full" />
                </SheetTitle>
              </SheetHeader>
              <nav aria-label="Mobile" className="flex flex-col gap-1 px-4">
                <p className="mt-2 text-label-eyebrow uppercase tracking-wide text-gold-700">
                  <Bi en="Practice Areas" hi="प्रैक्टिस क्षेत्र" />
                </p>
                {practiceAreaSlugs.map((slug) => (
                  <Link
                    key={slug}
                    href={`/practice-areas/${slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-sm px-2 py-2 text-sm font-medium text-ink-900 hover:bg-off-white"
                  >
                    <Bi en={practiceAreaDetails[slug].title} hi={practiceAreaDetails[slug].titleHi} />
                  </Link>
                ))}
                <div className="my-3 h-px bg-border" />
                {primaryNav
                  .filter((item) => item.href !== '/contact')
                  .map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-sm px-2 py-2 text-sm font-medium text-ink-900 hover:bg-off-white"
                    >
                      <Bi en={item.title} hi={item.titleHi} />
                    </Link>
                  ))}
                <Button asChild className="mt-4" onClick={() => setMobileOpen(false)}>
                  <Link href="/contact">
                    <Bi en="Schedule a Consultation" hi="परामर्श निर्धारित करें" />
                  </Link>
                </Button>
                <div className="mt-6 flex items-center justify-between border-t border-border pt-4 sm:hidden">
                  <span className="text-body-sm text-muted-foreground">
                    <Bi en="Colour theme" hi="रंग थीम" />
                  </span>
                  <ThemeToggle />
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
