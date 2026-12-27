import { describe, it, expect, beforeEach, vi } from 'vitest'
import 'fake-indexeddb/auto'
import { act, renderHook, waitFor } from '@testing-library/react'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { useTierEditor } from '@/lib/stores/tier-editor'
import {
  deleteTierFill,
  getTierFill,
  setTierFill,
  type TierFillDraft,
} from '@/lib/idb/tier-fill-store'
import { useConsentStore } from '@/lib/stores/consent'
import { useTierFillPersistence } from './use-tier-fill-persistence'

const KEY = 'user-123:test-id'
const seed = {
  title: 'Test Tier List',
  description: 'A test description',
  category: 'Games',
  coverImageUrl: null,
  sidebarItems: [
    { url: 'https://example.com/a.png', label: 'Item A' },
    { url: 'https://example.com/b.png', label: 'Item B' },
  ],
  rows: [{ id: 'row-1', label: 'S', color: '#ff7f7f', order: 0, items: [] }],
}

function PersistenceProbe() {
  const { status } = useTierFillPersistence('test-id', null, seed)
  return createElement('output', null, status)
}

describe('useTierFillPersistence', () => {
  beforeEach(async () => {
    useTierEditor.getState().reset()
    useConsentStore.setState({ status: 'accepted' })
    await deleteTierFill(KEY).catch(() => {})
  })

  it('resets the local draft to the published arrangement', async () => {
    const draft: TierFillDraft = {
      rows: [
        {
          id: 'row-1',
          label: 'S',
          color: '#ff7f7f',
          items: [
            {
              id: 'item-a',
              label: 'Item A',
              url: 'https://example.com/a.png',
              status: 'uploaded',
            },
          ],
        },
      ],
      bankItems: [
        {
          id: 'item-b',
          label: 'Item B',
          url: 'https://example.com/b.png',
          status: 'uploaded',
        },
      ],
    }
    await setTierFill(KEY, draft)

    const { result } = renderHook(() =>
      useTierFillPersistence('test-id', 'user-123', seed)
    )

    await waitFor(() => expect(result.current.status).toBe('saved'))
    expect(useTierEditor.getState().rows[0].items).toHaveLength(1)

    let resetResult = false
    await act(async () => {
      resetResult = await result.current.resetDraft()
    })

    expect(resetResult).toBe(true)
    expect(useTierEditor.getState().rows[0].items).toHaveLength(0)
    expect(useTierEditor.getState().bankItems).toHaveLength(2)
  })

  it('preserves the active draft when the server seed gets a new reference', async () => {
    const { rerender, result } = renderHook(
      ({ currentSeed }: { currentSeed: typeof seed }) =>
        useTierFillPersistence('test-id', 'user-123', currentSeed),
      { initialProps: { currentSeed: seed } }
    )

    await waitFor(() => expect(result.current.status).toBe('ready'))

    const draftItem = {
      id: 'draft-item',
      label: 'Draft item',
      url: 'https://example.com/draft.png',
      status: 'uploaded' as const,
    }
    act(() => {
      useTierEditor.setState((state) => ({
        ...state,
        rows: [{ ...state.rows[0], items: [draftItem] }],
      }))
    })

    rerender({ currentSeed: { ...seed } })

    expect(useTierEditor.getState().rows[0].items).toEqual([draftItem])
  })

  it('can render an anonymous visitor on the server without browser storage', () => {
    vi.stubGlobal('localStorage', undefined)

    expect(() => renderToString(createElement(PersistenceProbe))).not.toThrow()

    vi.unstubAllGlobals()
  })

  function placeFirstItem() {
    act(() =>
      useTierEditor.getState().moveItem({
        source: 'bank',
        sourceIndex: 0,
        target: 'row',
        targetId: 'row-1',
        targetIndex: 0,
      })
    )
  }

  async function renderReady() {
    const hook = renderHook(() =>
      useTierFillPersistence('test-id', 'user-123', seed)
    )
    await waitFor(() => expect(hook.result.current.status).toBe('ready'))
    return hook
  }

  it('saves the last edit when leaving before the debounce fires', async () => {
    const { unmount } = await renderReady()

    placeFirstItem()
    unmount()

    await waitFor(async () =>
      expect((await getTierFill(KEY))?.rows[0].items).toHaveLength(1)
    )
  })

  it.each(['pending', 'rejected'] as const)(
    'neither saves nor claims to save while consent is %s',
    async (status) => {
      useConsentStore.setState({ status })
      const { result, unmount } = await renderReady()

      placeFirstItem()
      expect(result.current.status).toBe('unsaved')
      await act(() => new Promise((resolve) => setTimeout(resolve, 600)))
      expect(result.current.status).toBe('unsaved')
      unmount()

      expect(await getTierFill(KEY)).toBeNull()
    }
  )

  it('saves earlier placements once the visitor accepts', async () => {
    useConsentStore.setState({ status: 'pending' })
    const { result } = await renderReady()
    placeFirstItem()

    act(() => useConsentStore.setState({ status: 'accepted' }))

    await waitFor(() => expect(result.current.status).toBe('saved'))
    expect((await getTierFill(KEY))?.rows[0].items).toHaveLength(1)
  })

  it('stores the anonymous id only once the visitor accepts', async () => {
    localStorage.clear()
    useConsentStore.setState({ status: 'pending' })
    const { result } = renderHook(() =>
      useTierFillPersistence('test-id', null, seed)
    )
    await waitFor(() => expect(result.current.status).toBe('ready'))
    placeFirstItem()
    expect(localStorage.getItem('tier-maker-anon-id')).toBeNull()

    act(() => useConsentStore.getState().accept())

    await waitFor(() => expect(result.current.status).toBe('saved'))
    const anonId = localStorage.getItem('tier-maker-anon-id')
    expect(anonId).not.toBeNull()
    const draft = await getTierFill(`anon-${anonId}:test-id`)
    expect(draft?.rows[0].items).toHaveLength(1)
  })
})
