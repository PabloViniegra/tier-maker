import type { Metadata } from 'next'
import Link from 'next/link'
import { TierMakerIcon } from '@/components/tier-maker-icon'
import { HeroClip } from '@/components/hero-clip'
import { HeroDemo } from '@/components/hero-demo'
import { FadeUp } from '@/components/ui/fade-up'
import { SiteFooter } from '@/components/site-footer'
import { cn } from '@/lib/utils'
import { htmlSafeJson } from '@/lib/utils/html-safe-json'
import { STAGGER_DELAY, staggerIndex } from '@/lib/motion-variants'
import { buttonVariants } from '@/components/ui/button'
import { MAX_ITEM_COUNT } from '@/lib/validators/tier-list'

const HEADLINE = 'Drag your images into tiers.'
const SUBHEAD =
  'Rename or recolor any row, then share a link or export the board as a PNG.'

const FEATURES = [
  {
    title: `Up to ${MAX_ITEM_COUNT} images`,
    body: 'JPG, PNG, WEBP or GIF, picked from disk, dropped in, or pasted from the clipboard. Photos are resized automatically; GIFs up to 4 MB.',
  },
  {
    title: 'New lists start with S to F',
    body: 'Add or remove rows, rename them, and pick any color for each one.',
  },
  {
    title: 'PNG export at 2× scale',
    body: 'The exported image shows the tiers and items, without buttons or the item bank.',
  },
] as const

export const metadata: Metadata = {
  openGraph: {
    type: 'website',
    title: `Tier Maker — ${HEADLINE}`,
    description: SUBHEAD,
  },
  twitter: {
    card: 'summary_large_image',
    title: `Tier Maker — ${HEADLINE}`,
    description: SUBHEAD,
  },
}

const baseUrl =
  process.env.NEXT_PUBLIC_APP_URL ?? 'https://tiermaker.pabloviniegra.dev'

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Tier Maker',
  url: baseUrl,
}

export default function HomePage() {
  return (
    <div className="isolate flex min-h-[100dvh] flex-col bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh bg-[url(/images/home-background-light.webp)] bg-cover bg-center dark:bg-[url(/images/home-background-dark.webp)]"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: htmlSafeJson(websiteJsonLd) }}
      />
      <header className="sticky top-0 z-10 border-b border-foreground/5 bg-background/50 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-6">
          <div className="flex items-center gap-2">
            <TierMakerIcon size={18} aria-hidden="true" />
            <span
              className="font-heading text-base font-semibold text-foreground"
              translate="no"
            >
              Tier Maker
            </span>
          </div>
          <nav aria-label="Main" className="flex items-center gap-2">
            <Link
              href="/login"
              className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className={cn(buttonVariants({ size: 'sm' }))}
            >
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-6 md:py-8"
      >
        <section className="relative overflow-hidden rounded-xl border border-border bg-card">
          <HeroClip />
          <div className="relative grid grid-cols-1 gap-8 p-5 sm:p-8 lg:grid-cols-2 lg:items-center lg:gap-10 lg:px-10 lg:py-16">
            <div className="flex flex-col justify-center">
              <FadeUp delay={0}>
                <h1 className="font-heading text-4xl leading-[1.1] font-semibold text-balance text-foreground sm:text-5xl lg:text-6xl">
                  {HEADLINE}
                </h1>
              </FadeUp>
              <FadeUp delay={0.06}>
                <p className="mt-4 max-w-md text-base leading-relaxed text-pretty text-muted-foreground">
                  {SUBHEAD}
                </p>
              </FadeUp>
              <FadeUp delay={0.12} className="mt-7">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    href="/register"
                    className={cn(buttonVariants({ size: 'lg' }), 'px-4')}
                  >
                    Get started
                  </Link>
                  <Link
                    href="/explore"
                    className={cn(
                      buttonVariants({ variant: 'ghost', size: 'lg' }),
                      'px-4'
                    )}
                  >
                    Browse tier lists
                  </Link>
                </div>
              </FadeUp>
            </div>

            <FadeUp delay={0.18} className="w-full">
              <div className="rounded-lg border border-border bg-surface p-2 sm:p-4">
                <HeroDemo />
              </div>
            </FadeUp>
          </div>
        </section>

        <section
          aria-label="What you can do"
          className="mt-6 grid grid-cols-1 divide-y divide-border rounded-xl border border-border bg-background/80 md:grid-cols-3 md:divide-x md:divide-y-0"
        >
          {FEATURES.map(({ title, body }, i) => (
            <FadeUp
              key={title}
              delay={staggerIndex(i) * STAGGER_DELAY}
              className="p-5 lg:p-6"
            >
              <h2 className="font-heading text-lg leading-snug font-semibold text-balance text-foreground">
                {title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground">
                {body}
              </p>
            </FadeUp>
          ))}
        </section>

        <FadeUp className="mt-6 flex flex-col items-start gap-3 rounded-xl border border-border bg-surface p-5 md:flex-row md:items-center md:justify-between lg:px-6">
          <p className="text-sm text-muted-foreground">
            Other people&apos;s public lists are on Explore. You can fill one in
            and export it without an account.
          </p>
          <Link
            href="/explore"
            className={cn(
              buttonVariants({ variant: 'outline', size: 'default' }),
              'shrink-0'
            )}
          >
            Open Explore
          </Link>
        </FadeUp>
      </main>

      <SiteFooter />
    </div>
  )
}
