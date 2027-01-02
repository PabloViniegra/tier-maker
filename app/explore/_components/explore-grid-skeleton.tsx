import { Skeleton } from '@/components/ui/skeleton'

/** Single card skeleton matching ExploreCard geometry (262px desktop / 312px mobile). */
function ExploreCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 overflow-hidden rounded-lg border border-border bg-surface">
      {/* Cover image — aspect-video */}
      <Skeleton className="aspect-video w-full rounded-none" />

      <div className="flex flex-1 flex-col gap-3 px-4 pb-3">
        {/* Title (22px) + creator/date line (16px) */}
        <div className="flex flex-col gap-1">
          <Skeleton className="h-[22px] w-4/5 rounded-sm" />
          <Skeleton className="h-4 w-3/5 rounded-sm" />
        </div>

        {/* Footer: category badge, item count, like button (32px) */}
        <div className="mt-auto flex min-h-8 items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-24 rounded-sm" />
            <Skeleton className="h-4 w-12 rounded-sm" />
          </div>
          <Skeleton className="h-8 w-11 rounded" />
        </div>
      </div>
    </div>
  )
}

/** Grid skeleton matching ExploreGrid column breakpoints exactly (1 → sm:2 → lg:3 → xl:4). */
export function ExploreGridSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: 8 }).map((_, i) => (
        <ExploreCardSkeleton key={i} />
      ))}
    </div>
  )
}
