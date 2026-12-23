'use client'

import { useCallback, useRef, useState } from 'react'
import type { DropResult, ResponderProvided } from '@hello-pangea/dnd'
import {
  useTierEditor,
  type EditorTierRow,
  type TierItem,
} from '@/lib/stores/tier-editor'
import {
  BANK_DROPPABLE,
  findDragHandle,
  rowIdFromDroppableId,
} from './tier-dnd-constants'

type EditorSnapshot = {
  rows: EditorTierRow[]
  bankItems: TierItem[]
}

export type MoveMenuState = {
  open: boolean
  item: TierItem
  rowId?: string
  anchorRect: DOMRect
}

function locateItem({ rows, bankItems }: EditorSnapshot, itemId: string) {
  for (const { rowId, items } of [
    { rowId: undefined, items: bankItems },
    ...rows.map((row) => ({ rowId: row.id, items: row.items })),
  ]) {
    const index = items.findIndex((item) => item.id === itemId)
    if (index !== -1) return { rowId, index, item: items[index] }
  }
}

export function useTierDnd() {
  const historyRef = useRef<EditorSnapshot[]>([])
  const [canUndo, setCanUndo] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [moveMenu, setMoveMenu] = useState<MoveMenuState | null>(null)

  // Live regions only speak when their text changes, so a repeat needs a difference.
  const announce = useCallback((message: string) => {
    setAnnouncement((previous) =>
      previous === message ? `${message}\u00A0` : message
    )
  }, [])

  const openMoveMenu = useCallback((itemId: string) => {
    const from = locateItem(useTierEditor.getState(), itemId)
    const handle = findDragHandle(itemId)
    if (!from || !handle) return
    setMoveMenu({
      open: true,
      item: from.item,
      rowId: from.rowId,
      anchorRect: handle.getBoundingClientRect(),
    })
  }, [])

  const closeMoveMenu = useCallback(() => {
    setMoveMenu((menu) => menu && { ...menu, open: false })
  }, [])

  const onDragEnd = useCallback(
    (result: DropResult, provided?: ResponderProvided) => {
      const { source, destination } = result
      if (!destination) {
        if (result.reason === 'CANCEL') {
          const message = 'Move cancelled.'
          provided?.announce(message)
        }
        return
      }
      if (
        source.droppableId === destination.droppableId &&
        source.index === destination.index
      ) {
        // A slow tap or shaky click starts a drag that goes nowhere.
        if (result.mode === 'FLUID') openMoveMenu(result.draggableId)
        return
      }

      const state = useTierEditor.getState()
      const fromBank = source.droppableId === BANK_DROPPABLE
      const toBank = destination.droppableId === BANK_DROPPABLE
      const sourceItems = fromBank
        ? state.bankItems
        : state.rows.find(
            (row) => row.id === rowIdFromDroppableId(source.droppableId)
          )?.items
      // Delete can remove a sibling mid-drag, which leaves source.index stale.
      const sourceIndex =
        sourceItems?.findIndex((i) => i.id === result.draggableId) ?? -1
      const item = sourceItems?.[sourceIndex]
      if (!item) return

      historyRef.current.push({ rows: state.rows, bankItems: state.bankItems })

      state.moveItem({
        source: fromBank ? 'bank' : 'row',
        sourceId: fromBank
          ? undefined
          : rowIdFromDroppableId(source.droppableId),
        sourceIndex,
        target: toBank ? 'bank' : 'row',
        targetId: toBank
          ? undefined
          : rowIdFromDroppableId(destination.droppableId),
        targetIndex: destination.index,
      })

      const nextState = useTierEditor.getState()
      if (
        nextState.rows === state.rows &&
        nextState.bankItems === state.bankItems
      ) {
        historyRef.current.pop()
        return
      }

      setCanUndo(true)
      const destinationLabel = toBank
        ? 'Items to place'
        : (state.rows.find(
            (row) => row.id === rowIdFromDroppableId(destination.droppableId)
          )?.label ?? 'the tier list')
      const message = `Moved ${item.label} to ${destinationLabel}.`
      provided?.announce(message)
    },
    [openMoveMenu]
  )

  const moveItemTo = useCallback(
    (itemId: string, targetRowId: string | null) => {
      const state = useTierEditor.getState()
      const from = locateItem(state, itemId)
      const targetRow = state.rows.find((row) => row.id === targetRowId)
      if (!from || (targetRowId && !targetRow)) return

      historyRef.current.push({ rows: state.rows, bankItems: state.bankItems })
      state.moveItem({
        source: from.rowId ? 'row' : 'bank',
        sourceId: from.rowId,
        sourceIndex: from.index,
        target: targetRow ? 'row' : 'bank',
        targetId: targetRow?.id,
        targetIndex: (targetRow?.items ?? state.bankItems).length,
      })
      setCanUndo(true)
      announce(
        `Moved ${from.item.label} to ${targetRow?.label ?? 'Items to place'}.`
      )
    },
    [announce]
  )

  const undoLastMove = useCallback(() => {
    const previous = historyRef.current.pop()
    if (!previous) return false

    useTierEditor.setState({
      rows: previous.rows,
      bankItems: previous.bankItems,
    })
    setCanUndo(historyRef.current.length > 0)
    announce('Last move undone.')
    return true
  }, [announce])

  const clearHistory = useCallback(() => {
    historyRef.current = []
    setCanUndo(false)
  }, [])

  return {
    announcement,
    canUndo,
    clearHistory,
    closeMoveMenu,
    moveItemTo,
    moveMenu,
    onDragEnd,
    openMoveMenu,
    undoLastMove,
  }
}
