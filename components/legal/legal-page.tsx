import Link from 'next/link'
import { LegalSections } from '@/components/legal/legal-sections'
import { SiteFooter } from '@/components/site-footer'
import { TierMakerIcon } from '@/components/tier-maker-icon'
import type { LegalSection } from '@/lib/legal/content'
import { formatLongDate, LEGAL_UPDATED_AT } from '@/lib/utils/format-date'

type LegalPageProps = {
  title: string
  sections: LegalSection[]
}

export function LegalPage({ title, sections }: LegalPageProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl px-4 py-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-sm font-heading text-base text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <TierMakerIcon size={18} aria-hidden="true" />
            <span translate="no">Tier Maker</span>
          </Link>
        </div>
      </header>
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 md:py-14"
      >
        <h1 className="mb-1 font-heading text-[2rem] leading-tight text-foreground">
          {title}
        </h1>
        <p className="mb-10 text-sm text-muted-foreground">
          Last updated {formatLongDate(LEGAL_UPDATED_AT)}.
        </p>
        <LegalSections sections={sections} />
      </main>
      <SiteFooter />
    </div>
  )
}
