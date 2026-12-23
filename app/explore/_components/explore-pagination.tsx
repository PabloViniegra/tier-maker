import Link from 'next/link'
import { cn } from '@/lib/utils'

type SearchParams = {
  q?: string
  category?: string
  sort?: string
}

type Props = {
  total: number
  page: number
  pageSize: number
  searchParams: SearchParams
}

function buildPageUrl(searchParams: SearchParams, page: number): string {
  const params = new URLSearchParams()
  if (searchParams.q) params.set('q', searchParams.q)
  if (searchParams.category) params.set('category', searchParams.category)
  if (searchParams.sort) params.set('sort', searchParams.sort)
  params.set('page', String(page))
  return `?${params.toString()}`
}

function pageItems(
  total: number,
  current: number
): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const wanted = new Set(
    [1, 2, total - 1, total, current - 1, current, current + 1].filter(
      (p) => p >= 1 && p <= total
    )
  )
  const sorted = [...wanted].sort((a, b) => a - b)
  const out: (number | 'ellipsis')[] = []
  let prev = 0
  for (const p of sorted) {
    if (p - prev > 1) out.push('ellipsis')
    out.push(p)
    prev = p
  }
  return out
}

export function ExplorePagination({
  total,
  page,
  pageSize,
  searchParams,
}: Props) {
  const totalPages = Math.ceil(total / pageSize)
  if (totalPages <= 1) return null

  const isFirst = page === 1
  const isLast = page === totalPages

  const linkClass = cn(
    'flex h-8 min-w-8 items-center justify-center rounded-md border border-border px-2 text-xs font-medium text-foreground tabular-nums',
    'transition-colors hover:border-primary/30 hover:bg-overlay',
    'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
  )
  const activeLinkClass = 'border-primary bg-primary/10 text-primary-text'

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-1.5 py-6"
    >
      {!isFirst && (
        <Link
          href={buildPageUrl(searchParams, page - 1)}
          aria-label="Previous page"
          className={linkClass}
        >
          Prev
        </Link>
      )}

      {pageItems(totalPages, page).map((p, i) =>
        p === 'ellipsis' ? (
          <span
            key={`ellipsis-${i}`}
            aria-hidden="true"
            className="flex h-8 items-center justify-center px-1 text-xs text-muted-foreground"
          >
            …
          </span>
        ) : (
          <Link
            key={p}
            href={buildPageUrl(searchParams, p)}
            aria-label={`Page ${p}`}
            aria-current={p === page ? 'page' : undefined}
            className={cn(linkClass, p === page && activeLinkClass)}
          >
            {p}
          </Link>
        )
      )}

      {!isLast && (
        <Link
          href={buildPageUrl(searchParams, page + 1)}
          aria-label="Next page"
          className={linkClass}
        >
          Next
        </Link>
      )}
    </nav>
  )
}
