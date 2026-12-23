import type { ReactNode } from 'react'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { TierMakerIcon } from '@/components/tier-maker-icon'
import { cn } from '@/lib/utils'

type Props = {
  isLoggedIn: boolean
  isDetail?: boolean
  /** Set on the fill page, whose board uses the full window width. */
  fullWidth?: boolean
  notice?: ReactNode
}

export function ExploreHeader({
  isLoggedIn,
  isDetail = false,
  fullWidth = false,
  notice,
}: Props) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-sm">
      <div
        className={cn(
          'flex items-center justify-between gap-4 px-4',
          fullWidth ? 'py-2 lg:px-6' : 'mx-auto max-w-6xl py-3'
        )}
      >
        <Link
          href="/"
          className="flex items-center gap-2 font-heading text-base font-semibold text-foreground"
        >
          <TierMakerIcon size={18} aria-hidden="true" />
          <span translate="no">Tier Maker</span>
        </Link>

        {notice}

        {isLoggedIn ? (
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
          >
            Go to Dashboard
          </Link>
        ) : (
          <Link
            href="/login"
            className={cn(
              buttonVariants({
                variant: isDetail ? 'ghost' : 'default',
                size: 'sm',
              })
            )}
          >
            Sign in
          </Link>
        )}
      </div>
    </header>
  )
}
