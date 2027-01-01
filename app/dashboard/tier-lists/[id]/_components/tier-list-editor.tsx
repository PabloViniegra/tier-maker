'use client'

import { useEffect, useRef, useState, ViewTransition } from 'react'
import { DragDropContext } from '@hello-pangea/dnd'
import { toast } from 'sonner'
import {
  useTierEditor,
  buildUpdatePayload,
  editorSnapshotFromSeed,
  hasPendingUploads,
  serializeEditorState,
} from '@/lib/stores/tier-editor'
import { useConsentPending } from '@/lib/hooks/use-consent-pending'
import { DRAG_HANDLE_INSTRUCTIONS } from '@/lib/hooks/tier-dnd-constants'
import { useTierDnd } from '@/lib/hooks/use-tier-dnd'
import { useTierDropTarget } from '@/lib/hooks/use-tier-drop-target'
import { cn } from '@/lib/utils'
import { unwrapAction } from '@/lib/action-result'
import { createSerializedSaver } from '@/lib/utils/serialized-save'
import { TierBoard } from '@/app/dashboard/tier-lists/new/_components/tier-board'
import { tierBoardTransitionName } from '@/lib/utils/view-transitions'
import { updateTierListAction } from '../actions'
import { FillLayout } from './fill-layout'
import { ItemBankStrip } from './item-bank-strip'
import { MoveItemMenu } from './move-item-menu'
import { SaveIndicator, type SaveState } from './save-indicator'
import { ExportButton } from './export-button'
import { PageHeader } from '@/components/page-header'
import type { TierListDetailSeed } from '@/lib/stores/tier-editor'
import { useUnsavedChangesGuard } from '@/lib/hooks/use-unsaved-changes-guard'

type Props = {
  id: string
  data: TierListDetailSeed
}

export function TierListEditor({ id, data }: Props) {
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const boardRef = useRef<HTMLElement>(null)
  const saveNowRef = useRef<() => void>(() => undefined)
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    serializeEditorState(editorSnapshotFromSeed(data))
  )
  // Subscribe to the derived flag so edits don't re-render the whole editor.
  const isDirty = useTierEditor(
    (s) => serializeEditorState(s) !== savedSnapshot
  )
  const confirmNavigation = useUnsavedChangesGuard(isDirty)

  useEffect(() => {
    useTierEditor.getState().initFromDb(data)
    let seeded = false
    let debounceTimer: ReturnType<typeof setTimeout> | null = null
    const saver = createSerializedSaver(
      async (payload: ReturnType<typeof buildUpdatePayload>) => {
        await unwrapAction(
          updateTierListAction(id, payload),
          'Could not save your changes'
        )
      }
    )

    async function saveNow() {
      if (debounceTimer) clearTimeout(debounceTimer)
      debounceTimer = null
      const state = useTierEditor.getState()
      if (hasPendingUploads(state)) return
      setSaveState('saving')
      try {
        await saver(buildUpdatePayload(state))
        const latestState = useTierEditor.getState()
        if (
          JSON.stringify(buildUpdatePayload(latestState)) ===
          JSON.stringify(buildUpdatePayload(state))
        ) {
          setSavedSnapshot(serializeEditorState(latestState))
        }
        setSaveState('saved')
        if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
        savedTimerRef.current = setTimeout(() => setSaveState('idle'), 2000)
      } catch (err) {
        setSaveState('error')
        const message = err instanceof Error ? err.message : 'Save failed'
        toast.error(message)
      }
    }
    saveNowRef.current = saveNow

    const raf = requestAnimationFrame(() => {
      seeded = true
    })

    const unsubscribe = useTierEditor.subscribe(() => {
      if (!seeded) return
      if (debounceTimer) clearTimeout(debounceTimer)
      if (savedTimerRef.current) {
        clearTimeout(savedTimerRef.current)
        savedTimerRef.current = null
      }
      setSaveState('saving')
      debounceTimer = setTimeout(saveNow, 1500)
    })

    return () => {
      cancelAnimationFrame(raf)
      if (debounceTimer) {
        clearTimeout(debounceTimer)
        const state = useTierEditor.getState()
        if (!hasPendingUploads(state)) {
          void saver(buildUpdatePayload(state)).catch(() => undefined)
        }
      }
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
      unsubscribe()
      useTierEditor.getState().reset()
    }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  const {
    announcement,
    closeMoveMenu,
    moveItemTo,
    moveMenu,
    onDragEnd,
    openMoveMenu,
  } = useTierDnd()
  const { tierDropTarget, ...dragResponders } = useTierDropTarget(
    boardRef,
    onDragEnd
  )
  const consentPending = useConsentPending()

  return (
    <div
      className={cn(
        'flex h-[calc(100dvh-3rem)] flex-col md:h-dvh',
        consentPending && 'pb-28 sm:pb-20'
      )}
    >
      <PageHeader
        backHref="/dashboard/tier-lists"
        title={data.title}
        onBack={confirmNavigation}
      >
        <SaveIndicator state={saveState} onRetry={() => saveNowRef.current()} />
        <ExportButton boardRef={boardRef} title={data.title} />
      </PageHeader>

      {/* Single DragDropContext wraps both board and bank */}
      <DragDropContext
        {...dragResponders}
        dragHandleUsageInstructions={DRAG_HANDLE_INSTRUCTIONS}
      >
        <div role="status" aria-live="polite" className="sr-only">
          {announcement}
        </div>
        <FillLayout
          board={
            <ViewTransition
              name={tierBoardTransitionName(id)}
              share="board-morph"
              default="none"
            >
              <TierBoard
                rowMinHeight="24"
                boardRef={boardRef}
                mode="fill"
                tierDropTarget={tierDropTarget}
                onReturnToBank={(itemId) => moveItemTo(itemId, null)}
                onOpenMoveMenu={openMoveMenu}
              />
            </ViewTransition>
          }
          bank={
            <ItemBankStrip showInstructions onOpenMoveMenu={openMoveMenu} />
          }
        />
        <MoveItemMenu
          menu={moveMenu}
          onClose={closeMoveMenu}
          onMove={moveItemTo}
        />
      </DragDropContext>
    </div>
  )
}
