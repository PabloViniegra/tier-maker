import 'server-only'
import { PAGE_SIZE, toSort } from '@/lib/explore-params'
import { getUserLikedTemplateIds } from '@/lib/queries/tier-likes'
import {
  getDistinctPublicCategories,
  getPublicTierLists,
} from '@/lib/queries/tier-templates'
import { getSession } from '@/lib/session'

export type ExploreSearchParams = {
  q?: string
  category?: string
  sort?: string
  page?: string
}

export async function loadExplorePage(sp: ExploreSearchParams) {
  const q = sp.q ?? ''
  const category = sp.category ?? ''
  const sort = toSort(sp.sort)
  const rawPage = parseInt(sp.page ?? '1', 10)
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1
  const filters = { q, category, sort, page }

  const [session, { items, total }, categories] = await Promise.all([
    getSession(),
    getPublicTierLists({ ...filters, pageSize: PAGE_SIZE }),
    getDistinctPublicCategories(),
  ])

  const userId = session?.user.id ?? null
  const likedIds = userId
    ? await getUserLikedTemplateIds(
        userId,
        items.map((i) => i.id)
      )
    : []

  return { filters, session, items, total, categories, userId, likedIds }
}
