import { Suspense, ViewTransition } from 'react'
import type { Metadata } from 'next'
import { PAGE_SIZE } from '@/lib/explore-params'
import {
  loadExplorePage,
  type ExploreSearchParams,
} from '@/lib/queries/explore-page'
import { FadeUp } from '@/components/ui/fade-up'
import { Skeleton } from '@/components/ui/skeleton'
import { ExploreHeader } from './_components/explore-header'
import { ExploreSearchInput } from './_components/explore-search-input'
import { ExploreCategoryFilter } from './_components/explore-category-filter'
import { ExploreSortSelect } from './_components/explore-sort-select'
import { ExploreGrid } from './_components/explore-grid'
import { ExploreGridSkeleton } from './_components/explore-grid-skeleton'
import { ExplorePagination } from './_components/explore-pagination'

export const metadata: Metadata = {
  title: 'Explore Tier Lists',
  description:
    'Browse and fill community-created tier lists. No account required.',
  openGraph: {
    title: 'Explore Tier Lists — Tier Maker',
    description:
      'Browse and fill community-created tier lists. No account required.',
    images: ['/opengraph-image'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Explore Tier Lists — Tier Maker',
    description:
      'Browse and fill community-created tier lists. No account required.',
    images: ['/opengraph-image'],
  },
}

type Props = {
  searchParams: Promise<ExploreSearchParams>
}

export default async function ExplorePage({ searchParams }: Props) {
  const { filters, session, items, total, categories, userId, likedIds } =
    await loadExplorePage(await searchParams)
  const { q, category, sort, page } = filters

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <ExploreHeader isLoggedIn={!!session} />

      <div className="border-b border-border bg-surface">
        <div className="mx-auto w-full max-w-6xl px-4 py-6">
          <FadeUp delay={0} onMount>
            <h1 className="font-heading text-[2rem] leading-tight font-semibold text-balance text-foreground">
              Explore Tier Lists
            </h1>
          </FadeUp>
          <FadeUp delay={0.06} onMount>
            <p className="mt-1 text-sm text-pretty text-muted-foreground">
              {total > 0
                ? `${total} public tier list${total === 1 ? '' : 's'} from the community`
                : 'No tier lists found'}
            </p>
          </FadeUp>

          {/* Filters — FadeUp wraps Suspense so skeleton is visible during fade-in */}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <FadeUp delay={0.12} onMount className="w-full sm:w-80">
              <Suspense fallback={<Skeleton className="h-9 w-full" />}>
                <ExploreSearchInput defaultValue={q} />
              </Suspense>
            </FadeUp>
            <FadeUp
              delay={0.18}
              onMount
              className="min-w-38 flex-1 sm:flex-none"
            >
              <Suspense fallback={<Skeleton className="h-9 w-full sm:w-44" />}>
                <ExploreCategoryFilter
                  categories={categories}
                  value={category}
                />
              </Suspense>
            </FadeUp>
            <FadeUp
              delay={0.24}
              onMount
              className="min-w-38 flex-1 sm:flex-none"
            >
              <Suspense fallback={<Skeleton className="h-9 w-full sm:w-44" />}>
                <ExploreSortSelect value={sort} />
              </Suspense>
            </FadeUp>
          </div>
        </div>
      </div>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:py-8"
      >
        <ViewTransition>
          <Suspense fallback={<ExploreGridSkeleton />}>
            <ExploreGrid
              items={items}
              q={q}
              category={category}
              sort={sort}
              likedIds={likedIds}
              currentUserId={userId}
              isAuthenticated={!!session}
            />
          </Suspense>

          <ExplorePagination
            total={total}
            page={page}
            pageSize={PAGE_SIZE}
            searchParams={{ q, category, sort }}
          />
        </ViewTransition>
      </main>
    </div>
  )
}
