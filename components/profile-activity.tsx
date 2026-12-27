import { StackIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'

import { EmptyState } from '@/components/empty-state'
import { buttonVariants } from '@/components/ui/button'
import { Sparkline } from '@/components/sparkline'
import type { ProfileStats } from '@/lib/queries/tier-templates'
import { cn } from '@/lib/utils'

export function ProfileActivity({ stats }: { stats: ProfileStats }) {
  if (stats.created === 0) {
    return (
      <EmptyState
        icon={StackIcon}
        title="No lists yet"
        description="Create your first tier list to start ranking things."
        cta={{
          label: 'Create Tier List',
          href: '/dashboard/tier-lists/new',
        }}
      />
    )
  }

  const cards = [
    {
      label: 'Created',
      value: stats.created,
      series: stats.createdSeries,
    },
    {
      label: 'Published',
      value: stats.published,
      series: stats.publishedSeries,
    },
  ]

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-base">Your lists</h2>
        <Link
          href="/dashboard/tier-lists"
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'sm' }),
            'h-11 px-2 sm:h-8'
          )}
        >
          View all lists
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.5fr_1fr]">
        {cards.map(({ label, value, series }) => (
          <div
            key={label}
            className="rounded-lg border border-border bg-surface p-4"
          >
            <p className="text-xs text-muted-foreground">{label}</p>
            <div className="mt-1 flex items-end justify-between gap-2">
              <p className="font-mono text-3xl font-semibold text-foreground tabular-nums">
                {value}
              </p>
              {series.some((n) => n > 0) && (
                <>
                  <Sparkline series={series} width={72} height={28} />
                  <span className="sr-only">
                    {describeSeries(label, series)}
                  </span>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="text-sm text-pretty text-muted-foreground">
        <span className="font-mono font-semibold text-foreground tabular-nums">
          {stats.likesReceived}
        </span>{' '}
        {stats.likesReceived === 1 ? 'like' : 'likes'} received
      </p>
      {cards.some(({ series }) => series.some((n) => n > 0)) && (
        <p className="text-xs text-pretty text-muted-foreground">
          Sparklines show the last 14 days. Totals are all-time.
        </p>
      )}
    </div>
  )
}

function describeSeries(label: string, series: number[]) {
  const total = series.reduce((sum, value) => sum + value, 0)
  const midpoint = Math.ceil(series.length / 2)
  const previous = series
    .slice(0, midpoint)
    .reduce((sum, value) => sum + value, 0)
  const recent = series
    .slice(midpoint)
    .reduce((sum, value) => sum + value, 0)
  const trend = recent === previous ? 'steady' : recent > previous ? 'up' : 'down'

  return `${label} activity over the last 14 days: ${total} total, trending ${trend} in the most recent days.`
}
