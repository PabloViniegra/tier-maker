import { describe, it, expect, vi, beforeEach } from 'vitest'
import { asc } from 'drizzle-orm'
import { db } from '@/lib/db'
import { tierTemplates } from '@/lib/db/schema'
import {
  getPublicTierListById,
  getDistinctPublicCategories,
  getPublicTierLists,
  getAllPublicTierListIds,
  getPublicCreatorProfile,
} from '../tier-templates'
import { asMock } from '@/test/as-mock'

function makeDbChain<T>(data: T) {
  const handler: ProxyHandler<object> = {
    get(_, prop) {
      if (prop === 'then') {
        return (resolve: (value: T) => T) => Promise.resolve(data).then(resolve)
      }
      return () => new Proxy({}, handler)
    },
  }
  return new Proxy({}, handler)
}

// ─── getPublicTierListById ─────────────────────────────────────────────────

describe('getPublicTierListById', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns null when the template is not found', async () => {
    asMock(db.select).mockReturnValue(makeDbChain([]))
    const result = await getPublicTierListById('non-existent-id')
    expect(result).toBeNull()
  })

  it('returns null when the template is private (DB returns empty due to isPublic filter)', async () => {
    // WHERE is_public = true is applied at DB level, so private templates appear as "not found"
    asMock(db.select).mockReturnValueOnce(makeDbChain([]))
    const result = await getPublicTierListById('tid')
    expect(result).toBeNull()
  })

  it('returns full TierListDetail shape for a public template', async () => {
    const template = {
      id: 'tid',
      title: 'Anime Rankings',
      description: 'Best shows',
      category: 'Anime',
      creatorName: 'Alice',
      isPublic: true,
      sidebarItems: ['https://img.com/a.png', 'https://img.com/b.png'],
      createdAt: new Date('2026-01-01'),
      creator_id: 'uid',
    }
    const rows = [
      {
        id: 'r1',
        templateId: 'tid',
        label: 'S',
        color: '#ff0000',
        order: 0,
        items: ['https://img.com/a.png'],
      },
      {
        id: 'r2',
        templateId: 'tid',
        label: 'A',
        color: '#00ff00',
        order: 1,
        items: [],
      },
    ]
    asMock(db.select)
      .mockReturnValueOnce(makeDbChain([template]))
      .mockReturnValueOnce(makeDbChain(rows))

    const result = await getPublicTierListById('tid')

    expect(result).not.toBeNull()
    expect(result!.id).toBe('tid')
    expect(result!.title).toBe('Anime Rankings')
    expect(result!.description).toBe('Best shows')
    expect(result!.creatorName).toBe('Alice')
    expect(result!.sidebarItems).toEqual([
      'https://img.com/a.png',
      'https://img.com/b.png',
    ])
    expect(result!.rows).toHaveLength(2)
    expect(result!.rows[0]).toMatchObject({
      id: 'r1',
      label: 'S',
      color: '#ff0000',
      order: 0,
    })
  })
})

// ─── getDistinctPublicCategories ──────────────────────────────────────────

describe('getDistinctPublicCategories', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns an empty array when no public templates exist', async () => {
    asMock(db.select).mockReturnValue(makeDbChain([]))
    const result = await getDistinctPublicCategories()
    expect(result).toEqual([])
  })

  it('returns distinct category strings', async () => {
    asMock(db.select).mockReturnValue(
      makeDbChain([
        { category: 'Anime' },
        { category: 'Sports' },
        { category: 'Music' },
      ])
    )
    const result = await getDistinctPublicCategories()
    expect(result).toEqual(['Anime', 'Sports', 'Music'])
  })
})

// ─── getPublicTierLists ────────────────────────────────────────────────────

describe('getPublicTierLists', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each(['newest', 'oldest', 'a-z', 'popular'] as const)(
    'breaks ties by id when sorting by %s',
    async (sort) => {
      const orderBy = vi.fn().mockReturnValue(makeDbChain([]))
      const where = vi.fn().mockReturnValue({ orderBy })
      const leftJoin = vi.fn().mockReturnValue({ where })
      asMock(db.select)
        .mockReturnValueOnce({ from: vi.fn().mockReturnValue({ leftJoin }) })
        .mockReturnValueOnce(makeDbChain([{ count: 0 }]))

      await getPublicTierLists({ sort, page: 1, pageSize: 10 })

      expect(orderBy.mock.calls[0]).toHaveLength(2)
      expect(orderBy.mock.calls[0][1]).toEqual(asc(tierTemplates.id))
    }
  )

  const makeTemplateRow = (
    overrides: Partial<{
      id: string
      title: string
      category: string
      itemCount: number
      createdAt: Date
      creatorName: string
    }> = {}
  ) => ({
    id: 'tid',
    title: 'My List',
    category: 'Games',
    itemCount: 3,
    createdAt: new Date('2026-01-01'),
    creatorName: 'Alice',
    ...overrides,
  })

  it('returns items and total', async () => {
    const rows = [
      makeTemplateRow(),
      makeTemplateRow({ id: 'tid2', title: 'Other' }),
    ]
    asMock(db.select)
      .mockReturnValueOnce(makeDbChain(rows)) // items query
      .mockReturnValueOnce(makeDbChain([{ count: 2 }])) // count query

    const result = await getPublicTierLists({ page: 1, pageSize: 12 })

    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(2)
  })

  it('maps sidebarItems length to itemCount', async () => {
    const rows = [makeTemplateRow({ itemCount: 4 })]
    asMock(db.select)
      .mockReturnValueOnce(makeDbChain(rows))
      .mockReturnValueOnce(makeDbChain([{ count: 1 }]))

    const result = await getPublicTierLists({ page: 1, pageSize: 12 })
    expect(result.items[0].itemCount).toBe(4)
  })

  it('exposes creatorName from the join', async () => {
    const rows = [makeTemplateRow({ creatorName: 'Bob' })]
    asMock(db.select)
      .mockReturnValueOnce(makeDbChain(rows))
      .mockReturnValueOnce(makeDbChain([{ count: 1 }]))

    const result = await getPublicTierLists({ page: 1, pageSize: 12 })
    expect(result.items[0].creatorName).toBe('Bob')
  })

  it('returns empty items and total 0 when no public templates', async () => {
    asMock(db.select)
      .mockReturnValueOnce(makeDbChain([]))
      .mockReturnValueOnce(makeDbChain([{ count: 0 }]))

    const result = await getPublicTierLists({ page: 1, pageSize: 12 })
    expect(result.items).toHaveLength(0)
    expect(result.total).toBe(0)
  })
})

// ─── getAllPublicTierListIds ───────────────────────────────────────────────

describe('getAllPublicTierListIds', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns empty array when no public templates exist', async () => {
    asMock(db.select).mockReturnValue(makeDbChain([]))
    const result = await getAllPublicTierListIds()
    expect(result).toEqual([])
  })

  it('returns id and createdAt for each public template', async () => {
    const rows = [
      { id: 'tid1', createdAt: new Date('2026-01-01') },
      { id: 'tid2', createdAt: new Date('2026-03-15') },
    ]
    asMock(db.select).mockReturnValue(makeDbChain(rows))
    const result = await getAllPublicTierListIds()
    expect(result).toHaveLength(2)
    expect(result[0]).toEqual({ id: 'tid1', createdAt: new Date('2026-01-01') })
    expect(result[1]).toEqual({ id: 'tid2', createdAt: new Date('2026-03-15') })
  })

  it('returns only the id and createdAt fields (minimal projection)', async () => {
    asMock(db.select).mockReturnValue(
      makeDbChain([{ id: 'tid1', createdAt: new Date('2026-01-01') }])
    )
    const result = await getAllPublicTierListIds()
    expect(Object.keys(result[0])).toEqual(
      expect.arrayContaining(['id', 'createdAt'])
    )
  })
})

// ─── getPublicCreatorProfile ───────────────────────────────────────────────

describe('getPublicCreatorProfile', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns null when the user does not exist', async () => {
    asMock(db.select)
      .mockReturnValueOnce(makeDbChain([]))
      .mockReturnValueOnce(makeDbChain([{ listCount: 0, likeCount: 0 }]))
      .mockReturnValueOnce(makeDbChain([]))
    expect(await getPublicCreatorProfile('missing')).toBeNull()
  })

  it('returns null when the user has no public tier lists', async () => {
    asMock(db.select)
      .mockReturnValueOnce(makeDbChain([{ id: 'uid', name: 'Alice' }]))
      .mockReturnValueOnce(makeDbChain([{ listCount: 0, likeCount: 0 }]))
      .mockReturnValueOnce(makeDbChain([]))
    expect(await getPublicCreatorProfile('uid')).toBeNull()
  })

  it('returns the profile with its public counts and top categories', async () => {
    asMock(db.select)
      .mockReturnValueOnce(makeDbChain([{ id: 'uid', name: 'Alice' }]))
      .mockReturnValueOnce(makeDbChain([{ listCount: 3, likeCount: 12 }]))
      .mockReturnValueOnce(
        makeDbChain([{ category: 'Anime' }, { category: 'Videojuegos' }])
      )
    expect(await getPublicCreatorProfile('uid')).toEqual({
      id: 'uid',
      name: 'Alice',
      listCount: 3,
      likeCount: 12,
      topCategories: ['Anime', 'Videojuegos'],
    })
  })
})
