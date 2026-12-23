import { Suspense } from 'react'
import type { Metadata } from 'next'
import { PAGE_SIZE } from '@/lib/explore-params'
import {
  loadExplorePage,
  type ExploreSearchParams,
} from '@/lib/queries/explore-page'
import { FadeUp } from '@/components/ui/fade-up'
import { ExploreSearchInput } from '@/app/explore/_components/explore-search-input'
import { ExploreCategoryFilter } from '@/app/explore/_components/explore-category-filter'
import { ExploreSortSelect } from '@/app/explore/_components/explore-sort-select'
import { ExploreGrid } from '@/app/explore/_components/explore-grid'
import { ExplorePagination } from '@/app/explore/_components/explore-pagination'

export const metadata: Metadata = {
  title: 'Explore — Tier Maker',
}

type Props = {
  searchParams: Promise<ExploreSearchParams>
}

export default async function DashboardExplorePage({ searchParams }: Props) {
  const { filters, session, items, total, categories, userId, likedIds } =
    await loadExplorePage(await searchParams)
  const { q, category, sort, page } = filters

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-6">
        <FadeUp delay={0} onMount>
          <h1 className="font-heading text-[2rem] leading-tight font-semibold text-foreground">
            Explore Tier Lists
          </h1>
        </FadeUp>
        <FadeUp delay={0.06} onMount>
          <p className="mt-1 text-sm text-muted-foreground">
            {total > 0
              ? `${total} public tier list${total === 1 ? '' : 's'} from the community`
              : 'No tier lists found'}
          </p>
        </FadeUp>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <FadeUp delay={0.12} onMount className="w-full sm:w-80">
          <Suspense
            fallback={
              <div className="h-9 w-full animate-pulse rounded-md bg-surface motion-reduce:animate-none" />
            }
          >
            <ExploreSearchInput defaultValue={q} />
          </Suspense>
        </FadeUp>
        <FadeUp delay={0.18} onMount className="min-w-38 flex-1 sm:flex-none">
          <Suspense
            fallback={
              <div className="h-9 w-full animate-pulse rounded-md bg-surface motion-reduce:animate-none sm:w-44" />
            }
          >
            <ExploreCategoryFilter categories={categories} value={category} />
          </Suspense>
        </FadeUp>
        <FadeUp delay={0.24} onMount className="min-w-38 flex-1 sm:flex-none">
          <Suspense
            fallback={
              <div className="h-9 w-full animate-pulse rounded-md bg-surface motion-reduce:animate-none sm:w-44" />
            }
          >
            <ExploreSortSelect value={sort} />
          </Suspense>
        </FadeUp>
      </div>

      <ExploreGrid
        items={items}
        q={q}
        category={category}
        sort={sort}
        likedIds={likedIds}
        currentUserId={userId}
        isAuthenticated={!!session}
        fillHrefPrefix="/dashboard/explore"
        clearFiltersHref="/dashboard/explore"
      />

      <ExplorePagination
        total={total}
        page={page}
        pageSize={PAGE_SIZE}
        searchParams={{ q, category, sort }}
      />
    </div>
  )
}
