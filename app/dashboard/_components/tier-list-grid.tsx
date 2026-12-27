'use client'

import { motion } from 'motion/react'
import { StackIcon } from '@phosphor-icons/react'
import { Skeleton } from '@/components/ui/skeleton'
import { TierListCard, type TierListCardProps } from './tier-list-card'
import { EmptyState } from '@/components/empty-state'
import {
  fadeUpVariants,
  staggerIndex,
  STAGGER_DELAY,
  cardLiftVariants,
} from '@/lib/motion-variants'

export function TierListGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col gap-3 overflow-hidden rounded-lg border border-border bg-surface"
        >
          <Skeleton className="aspect-video w-full rounded-none" />
          <div className="flex flex-col gap-3 px-4 pb-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-3 w-14" />
            </div>
            <Skeleton className="h-5 w-3/4" />
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-6 w-14" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function TierListGrid({
  tierLists,
}: {
  tierLists: TierListCardProps[]
}) {
  if (tierLists.length === 0) {
    return (
      <motion.div
        variants={fadeUpVariants}
        initial="hidden"
        animate="visible"
        custom={0}
      >
        <EmptyState
          icon={StackIcon}
          title="No tier lists yet"
          description="Create your first tier list to start ranking things."
          cta={{ label: 'Create Tier List', href: '/dashboard/tier-lists/new' }}
        />
      </motion.div>
    )
  }

  return (
    <motion.div
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
      initial="hidden"
      animate="visible"
    >
      {tierLists.map((tierList, i) => (
        <motion.div
          key={tierList.id}
          variants={{ ...fadeUpVariants, ...cardLiftVariants }}
          custom={staggerIndex(i) * STAGGER_DELAY}
          whileHover="hover"
          whileTap="tap"
        >
          <TierListCard {...tierList} />
        </motion.div>
      ))}
    </motion.div>
  )
}
