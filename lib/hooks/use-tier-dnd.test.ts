import { describe, it, expect, beforeEach, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import type { DropResult } from '@hello-pangea/dnd'
import { useTierEditor } from '@/lib/stores/tier-editor'
import { droppableIdForRow } from './tier-dnd-constants'
import { useTierDnd } from './use-tier-dnd'

describe('useTierDnd', () => {
  beforeEach(() => {
    useTierEditor.getState().reset()
  })

  it('undoes the last completed move', () => {
    const itemId = useTierEditor.getState().addUploadingItem('Item A')
    useTierEditor.getState().markItemUploaded(itemId, 'https://img/a.png')
    const rowId = useTierEditor.getState().rows[0].id
    const { result } = renderHook(() => useTierDnd())
    const announce = vi.fn()
    const dragResult: DropResult = {
      reason: 'DROP',
      mode: 'FLUID',
      draggableId: itemId,
      type: 'DEFAULT',
      source: { droppableId: 'bank', index: 0 },
      destination: { droppableId: droppableIdForRow(rowId), index: 0 },
      combine: null,
    }

    act(() => {
      result.current.onDragEnd(dragResult, { announce })
    })

    expect(useTierEditor.getState().rows[0].items).toHaveLength(1)
    expect(result.current.canUndo).toBe(true)
    expect(announce).toHaveBeenCalledWith('Moved Item A to S.')

    act(() => {
      result.current.undoLastMove()
    })

    expect(useTierEditor.getState().rows[0].items).toHaveLength(0)
    expect(useTierEditor.getState().bankItems).toHaveLength(1)
    expect(result.current.canUndo).toBe(false)
  })

  it('moves the dragged item when a sibling was removed mid-drag', () => {
    const store = useTierEditor.getState()
    const siblingId = store.addUploadingItem('Item A')
    const draggedId = store.addUploadingItem('Item B')
    store.addUploadingItem('Item C')
    const [rowS, rowA] = store.rows
    for (const targetIndex of [0, 1, 2]) {
      store.moveItem({
        source: 'bank',
        sourceIndex: 0,
        target: 'row',
        targetId: rowS.id,
        targetIndex,
      })
    }
    const { result } = renderHook(() => useTierDnd())

    act(() => result.current.moveItemTo(siblingId, null))
    act(() =>
      result.current.onDragEnd({
        reason: 'DROP',
        mode: 'FLUID',
        draggableId: draggedId,
        type: 'DEFAULT',
        source: { droppableId: droppableIdForRow(rowS.id), index: 1 },
        destination: { droppableId: droppableIdForRow(rowA.id), index: 0 },
        combine: null,
      })
    )

    const { rows } = useTierEditor.getState()
    expect(rows[0].items.map((i) => i.label)).toEqual(['Item C'])
    expect(rows[1].items.map((i) => i.label)).toEqual(['Item B'])
  })

  it('returns a placed item to the bank and can undo it', () => {
    const store = useTierEditor.getState()
    const itemId = store.addUploadingItem('Item A')
    const rowId = store.rows[0].id
    store.moveItem({
      source: 'bank',
      sourceIndex: 0,
      target: 'row',
      targetId: rowId,
      targetIndex: 0,
    })
    const { result } = renderHook(() => useTierDnd())

    act(() => result.current.moveItemTo(itemId, null))

    expect(useTierEditor.getState().rows[0].items).toHaveLength(0)
    expect(useTierEditor.getState().bankItems[0].id).toBe(itemId)
    expect(result.current.announcement).toBe('Moved Item A to Items to place.')

    act(() => {
      result.current.undoLastMove()
    })

    expect(useTierEditor.getState().rows[0].items).toHaveLength(1)
  })

  it('moves an item between tiers and appends it to the target', () => {
    const store = useTierEditor.getState()
    const first = store.addUploadingItem('Item A')
    const second = store.addUploadingItem('Item B')
    const [rowS, rowA] = store.rows
    const { result } = renderHook(() => useTierDnd())

    act(() => result.current.moveItemTo(first, rowA.id))
    act(() => result.current.moveItemTo(second, rowS.id))
    act(() => result.current.moveItemTo(second, rowA.id))

    const { rows, bankItems } = useTierEditor.getState()
    expect(bankItems).toHaveLength(0)
    expect(rows[0].items).toHaveLength(0)
    expect(rows[1].items.map((i) => i.id)).toEqual([first, second])
  })

  it('changes the live text when the same message repeats', () => {
    const itemId = useTierEditor.getState().addUploadingItem('Item A')
    const rowId = useTierEditor.getState().rows[0].id
    const { result } = renderHook(() => useTierDnd())

    act(() => result.current.moveItemTo(itemId, rowId))
    const first = result.current.announcement
    act(() => {
      useTierEditor.getState().moveItem({
        source: 'row',
        sourceId: rowId,
        sourceIndex: 0,
        target: 'bank',
        targetIndex: 0,
      })
    })
    act(() => result.current.moveItemTo(itemId, rowId))

    expect(result.current.announcement).not.toBe(first)
    expect(result.current.announcement.trim()).toBe(first)
  })
})
