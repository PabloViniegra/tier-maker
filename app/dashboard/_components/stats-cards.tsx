'use client'

import { motion } from 'motion/react'
import { RowsIcon, TagIcon, ClockIcon } from '@phosphor-icons/react'
import type { Icon as PhosphorIcon } from '@phosphor-icons/react'
import { RelativeDate } from '@/components/relative-date'
import { Skeleton } from '@/components/ui/skeleton'
import { Sparkline } from '@/components/sparkline'
import { formatDelta } from '@/lib/utils/delta'
import { fadeUpVariants, STAGGER_DELAY } from '@/lib/motion-variants'
import type { TierListStats } from '@/lib/queries/tier-templates'

type DisplayKey = 'total' | 'categories' | 'lastActivity'

type StatsCardDef = {
  key: DisplayKey
  label: string
  sublabel: string | null
  icon: PhosphorIcon
}

const statDefs: StatsCardDef[] = [
  {
    label: 'Tier Lists',
    sublabel: 'total created',
    key: 'total',
    icon: RowsIcon,
  },
  {
    label: 'Topics',
    sublabel: 'categories ranked',
    key: 'categories',
    icon: TagIcon,
  },
  {
    label: 'Last Active',
    sublabel: null,
    key: 'lastActivity',
    icon: ClockIcon,
  },
]

export function StatsCardsSkeleton() {
  return (
    <div className="grid grid-cols-1 divide-y divide-border rounded-xl border border-border bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:grid-cols-1 lg:divide-x-0 lg:divide-y">
      {[0, 1, 2].map((i) => (
        <div key={i} className="p-4">
          <Skeleton className="mb-2 h-3 w-16" />
          <Skeleton className="mb-1.5 h-7 w-12" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
  )
}

export function StatsCards({ stats }: { stats: TierListStats }) {
  const displayValues = {
    total: String(stats.total),
    categories: String(stats.categories),
    lastActivity: stats.lastActivity,
  }

  // Deltas compare current-window vs previous-window counts — not all-time totals
  const totalDelta = formatDelta(stats.totalCurrent, stats.totalPrev)
  const categoriesDelta = formatDelta(
    stats.categoriesCurrent,
    stats.categoriesPrev
  )

  return (
    <motion.div
      className="grid grid-cols-1 divide-y divide-border rounded-xl border border-border bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:grid-cols-1 lg:divide-x-0 lg:divide-y"
      initial="hidden"
      animate="visible"
    >
      {statDefs.map(({ label, sublabel, key, icon: Icon }, i) => {
        const hasSeries = key === 'total'
        const delta =
          key === 'total'
            ? totalDelta
            : key === 'categories'
              ? categoriesDelta
              : null

        return (
          <motion.div
            key={key}
            variants={fadeUpVariants}
            custom={i * STAGGER_DELAY}
            className="p-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">{label}</p>
              <Icon
                size={12}
                className="text-muted-foreground"
                aria-hidden="true"
              />
            </div>

            <div className="mt-1 flex items-end justify-between gap-2">
              <p className="font-mono text-2xl font-semibold text-foreground tabular-nums">
                {key === 'lastActivity' ? (
                  <RelativeDate date={displayValues[key]} />
                ) : (
                  displayValues[key]
                )}
              </p>
              {hasSeries && stats.totalSeries.length > 0 && (
                <Sparkline series={stats.totalSeries} width={64} height={24} />
              )}
            </div>

            <div className="mt-0.5 flex items-center gap-2">
              {sublabel && (
                <p className="text-xs text-muted-foreground">{sublabel}</p>
              )}
              {delta && (
                <p
                  className={[
                    'text-xs tabular-nums',
                    delta.direction === 'positive'
                      ? 'text-foreground'
                      : 'text-muted-foreground',
                  ].join(' ')}
                >
                  {delta.formatted}
                  <span className="ml-1 font-normal text-muted-foreground">
                    vs prev 14 days
                  </span>
                </p>
              )}
            </div>
          </motion.div>
        )
      })}
    </motion.div>
  )
}
