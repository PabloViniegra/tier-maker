'use client'

import { create } from 'zustand'
import { defaultTierRows, type ImageItem } from '@/lib/validators/tier-list'
import { newId } from '@/lib/utils/new-id'

export type TierItemStatus = 'uploading' | 'uploaded' | 'error'

export type TierItem = {
  id: string
  label: string
  url?: string
  status: TierItemStatus
}

export type EditorTierRow = {
  id: string
  label: string
  color: string
  items: TierItem[]
}

export type EditorMetadata = {
  title: string
  description: string
  category: string
  coverImageUrl?: string
  isPublic: boolean
}

export type TierListDetailSeed = {
  title: string
  description?: string | null
  category: string
  creatorName?: string | null
  coverImageUrl?: string | null
  isPublic?: boolean
  sidebarItems: ImageItem[]
  rows: {
    id: string
    label: string
    color: string
    order: number
    items: ImageItem[]
  }[]
}

type Source = 'bank' | 'row'
type Target = 'bank' | 'row'

export type MoveItem = {
  source: Source
  sourceId?: string
  sourceIndex: number
  target: Target
  targetId?: string
  targetIndex: number
}

type RemoveItem =
  | { source: 'bank'; id: string }
  | { source: 'row'; id: string; rowId: string }

type State = {
  metadata: EditorMetadata
  rows: EditorTierRow[]
  bankItems: TierItem[]
}

export type TierEditorSnapshot = Pick<State, 'metadata' | 'rows' | 'bankItems'>

type Actions = {
  setMetadata: (patch: Partial<EditorMetadata>) => void
  addUploadingItem: (label: string) => string
  markItemUploaded: (id: string, url: string) => void
  markItemError: (id: string) => void
  markItemUploading: (id: string) => void
  removeItem: (input: RemoveItem) => void
  removeItemEverywhere: (id: string) => void
  moveItem: (input: MoveItem) => void
  moveRow: (id: string, targetIndex: number) => void
  updateRow: (
    id: string,
    patch: Partial<Pick<EditorTierRow, 'label' | 'color'>>
  ) => void
  addRow: () => void
  removeRow: (id: string) => void
  reset: () => void
  initFromDb: (data: TierListDetailSeed) => void
}

export const initialState: State = (() => {
  const rows = defaultTierRows().map<EditorTierRow>((r) => ({
    id: r.id,
    label: r.label,
    color: r.color,
    items: [],
  }))
  return {
    metadata: { title: '', description: '', category: '', isPublic: true },
    rows,
    bankItems: [],
  }
})()

export function editorMetadataFromSeed(
  data: TierListDetailSeed
): EditorMetadata {
  return {
    title: data.title,
    description: data.description ?? '',
    category: data.category,
    coverImageUrl: data.coverImageUrl ?? undefined,
    isPublic: data.isPublic ?? true,
  }
}

function removeAt<T>(arr: T[], index: number): T[] {
  const next = arr.slice()
  next.splice(index, 1)
  return next
}

function insertAt<T>(arr: T[], index: number, value: T): T[] {
  const next = arr.slice()
  next.splice(index, 0, value)
  return next
}

function patchItem(
  state: State,
  id: string,
  patch: Partial<TierItem>
): Pick<State, 'bankItems' | 'rows'> {
  const apply = (item: TierItem) =>
    item.id === id ? { ...item, ...patch } : item
  return {
    bankItems: state.bankItems.map(apply),
    rows: state.rows.map((r) => ({ ...r, items: r.items.map(apply) })),
  }
}

export const useTierEditor = create<State & Actions>()((set) => ({
  ...initialState,
  setMetadata: (patch) =>
    set((s) => ({ metadata: { ...s.metadata, ...patch } })),
  addUploadingItem: (label) => {
    const id = newId()
    set((s) => ({
      bankItems: [...s.bankItems, { id, label, status: 'uploading' }],
    }))
    return id
  },
  markItemUploaded: (id, url) =>
    set((s) => patchItem(s, id, { status: 'uploaded', url })),
  markItemError: (id) => set((s) => patchItem(s, id, { status: 'error' })),
  markItemUploading: (id) =>
    set((s) => patchItem(s, id, { status: 'uploading' })),
  removeItem: (input) =>
    set((s) => {
      if (input.source === 'bank') {
        return { bankItems: s.bankItems.filter((i) => i.id !== input.id) }
      }
      return {
        rows: s.rows.map((r) =>
          r.id === input.rowId
            ? { ...r, items: r.items.filter((i) => i.id !== input.id) }
            : r
        ),
      }
    }),
  removeItemEverywhere: (id) =>
    set((s) => ({
      bankItems: s.bankItems.filter((i) => i.id !== id),
      rows: s.rows.map((r) => ({
        ...r,
        items: r.items.filter((i) => i.id !== id),
      })),
    })),
  moveItem: (input) =>
    set((s) => {
      const { source, sourceId, sourceIndex, target, targetId, targetIndex } =
        input

      const fromList: TierItem[] =
        source === 'bank'
          ? s.bankItems
          : (s.rows.find((r) => r.id === sourceId)?.items ?? [])
      if (sourceIndex < 0 || sourceIndex >= fromList.length) return s
      const item = fromList[sourceIndex]

      const withoutItem: State =
        source === 'bank'
          ? { ...s, bankItems: removeAt(s.bankItems, sourceIndex) }
          : {
              ...s,
              rows: s.rows.map((r) =>
                r.id === sourceId
                  ? { ...r, items: removeAt(r.items, sourceIndex) }
                  : r
              ),
            }

      if (target === 'bank') {
        return {
          ...withoutItem,
          bankItems: insertAt(withoutItem.bankItems, targetIndex, item),
        }
      }

      return {
        ...withoutItem,
        rows: withoutItem.rows.map((r) => {
          if (r.id !== targetId) return r
          return { ...r, items: insertAt(r.items, targetIndex, item) }
        }),
      }
    }),
  moveRow: (id, targetIndex) =>
    set((s) => {
      const sourceIndex = s.rows.findIndex((row) => row.id === id)
      if (
        sourceIndex === -1 ||
        sourceIndex === targetIndex ||
        targetIndex < 0 ||
        targetIndex >= s.rows.length
      )
        return s

      return {
        rows: insertAt(
          removeAt(s.rows, sourceIndex),
          targetIndex,
          s.rows[sourceIndex]
        ),
      }
    }),
  updateRow: (id, patch) =>
    set((s) => ({
      rows: s.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    })),
  addRow: () =>
    set((s) => {
      if (s.rows.length >= 10) return s
      return {
        rows: [
          ...s.rows,
          { id: newId(), label: '?', color: '#6b7280', items: [] },
        ],
      }
    }),
  removeRow: (id) =>
    set((s) => {
      if (s.rows.length <= 1) return s
      const row = s.rows.find((r) => r.id === id)
      const rescued = row ? row.items : []
      return {
        rows: s.rows.filter((r) => r.id !== id),
        bankItems: [...s.bankItems, ...rescued],
      }
    }),
  reset: () => set(initialState),
  initFromDb: (data) =>
    set({
      metadata: editorMetadataFromSeed(data),
      bankItems: data.sidebarItems.map((item) => ({
        id: newId(),
        url: item.url,
        label: item.label,
        status: 'uploaded' as const,
      })),
      rows: data.rows.map((r) => ({
        id: r.id,
        label: r.label,
        color: r.color,
        items: r.items.map((item) => ({
          id: newId(),
          url: item.url,
          label: item.label,
          status: 'uploaded' as const,
        })),
      })),
    }),
}))

export function editorSnapshotFromSeed(
  data: TierListDetailSeed
): TierEditorSnapshot {
  return {
    metadata: editorMetadataFromSeed(data),
    bankItems: data.sidebarItems.map((item) => ({
      id: '',
      url: item.url,
      label: item.label,
      status: 'uploaded' as const,
    })),
    rows: data.rows.map((row) => ({
      id: row.id,
      label: row.label,
      color: row.color,
      items: row.items.map((item) => ({
        id: '',
        url: item.url,
        label: item.label,
        status: 'uploaded' as const,
      })),
    })),
  }
}

export function serializeEditorState(state: TierEditorSnapshot): string {
  return JSON.stringify({
    metadata: state.metadata,
    rows: state.rows.map(({ items, ...row }) => ({
      ...row,
      items: items.map(({ label, url }) => ({ label, url })),
    })),
    bankItems: state.bankItems.map(({ label, url }) => ({ label, url })),
  })
}

export function hasPendingUploads(state: State): boolean {
  return (
    state.bankItems.some((i) => i.status === 'uploading') ||
    state.rows.some((r) => r.items.some((i) => i.status === 'uploading'))
  )
}

export function failedUploads(
  state: Pick<State, 'bankItems' | 'rows'>
): TierItem[] {
  return [...state.bankItems, ...state.rows.flatMap((r) => r.items)].filter(
    (i) => i.status === 'error'
  )
}

function toImageItem(item: TierItem & { url: string }): ImageItem {
  return { url: item.url, label: item.label }
}

function uploadedItems(items: TierItem[]): ImageItem[] {
  return items.flatMap((item) =>
    item.status === 'uploaded' && item.url
      ? [toImageItem({ ...item, url: item.url })]
      : []
  )
}

export type SavePayload = {
  title: string
  description?: string
  category: string
  coverImageUrl?: string
  isPublic: boolean
  rows: { id: string; label: string; color: string; items: ImageItem[] }[]
  bankItems: ImageItem[]
}

export function buildSavePayload(state: State): SavePayload {
  return {
    title: state.metadata.title.trim(),
    description: state.metadata.description.trim() || undefined,
    category: state.metadata.category.trim(),
    coverImageUrl: state.metadata.coverImageUrl || undefined,
    isPublic: state.metadata.isPublic,
    rows: state.rows.map((r) => ({
      id: r.id,
      label: r.label,
      color: r.color,
      items: uploadedItems(r.items),
    })),
    bankItems: uploadedItems(state.bankItems),
  }
}

export type UpdatePayload = {
  coverImageUrl?: string
  bankItems: ImageItem[]
  rows: { id: string; label: string; color: string; items: ImageItem[] }[]
}

export function buildUpdatePayload(state: State): UpdatePayload {
  return {
    coverImageUrl: state.metadata.coverImageUrl || undefined,
    bankItems: uploadedItems(state.bankItems),
    rows: state.rows.map((r) => ({
      id: r.id,
      label: r.label,
      color: r.color,
      items: uploadedItems(r.items),
    })),
  }
}
