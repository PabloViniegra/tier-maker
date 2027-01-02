import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div
      className="flex flex-col gap-6 p-4 sm:p-6"
      aria-busy="true"
      aria-label="Loading"
    >
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col gap-3 overflow-hidden rounded-lg border border-border bg-surface"
          >
            <Skeleton className="aspect-video w-full rounded-none" />
            <div className="flex flex-col gap-2 px-4 pb-3">
              <Skeleton className="h-[22px] w-4/5 rounded-sm" />
              <Skeleton className="h-4 w-1/2 rounded-sm" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
