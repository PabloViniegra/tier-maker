import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div
      className="flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-6"
      role="status"
      aria-busy="true"
      aria-label="Loading profile"
    >
      <div className="rounded-lg border border-border bg-surface p-4">
        <div className="flex items-center gap-4">
          <Skeleton className="size-16 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col">
            <Skeleton className="h-10 w-52 max-w-full" />
            <Skeleton className="mt-1 h-5 w-48 max-w-full" />
            <div className="mt-2 flex gap-1">
              <Skeleton className="h-5 w-14 rounded-sm" />
            </div>
            <Skeleton className="mt-2 h-5 w-44" />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-11 w-24 sm:h-8" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.5fr_1fr]">
          <div className="rounded-lg border border-border bg-surface p-4">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="mt-1 h-9 w-12" />
          </div>
          <div className="rounded-lg border border-border bg-surface p-4">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="mt-1 h-9 w-12" />
          </div>
        </div>
        <Skeleton className="h-5 w-32" />
      </div>

      <div className="max-w-xl rounded-lg border border-border bg-surface p-4">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-5 w-72 max-w-full" />
          <Skeleton className="h-11 w-40 sm:h-8" />
        </div>
      </div>

      <div className="flex max-w-xl flex-col gap-3 border-t border-border pt-6">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-5 w-80 max-w-full" />
        <Skeleton className="h-11 w-32 sm:h-8" />
      </div>
    </div>
  )
}
