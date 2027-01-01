'use client'

import { useRef, useState } from 'react'
import { useHydrated } from '@/lib/hooks/use-hydrated'
import { DragDropContext } from '@hello-pangea/dnd'
import {
  ArrowLeftIcon,
  ArrowCounterClockwiseIcon,
  ArrowUUpLeftIcon,
} from '@phosphor-icons/react'
import Link from 'next/link'
import { DRAG_HANDLE_INSTRUCTIONS } from '@/lib/hooks/tier-dnd-constants'
import { useTierDnd } from '@/lib/hooks/use-tier-dnd'
import { useTierDropTarget } from '@/lib/hooks/use-tier-drop-target'
import { TierBoard } from '@/app/dashboard/tier-lists/new/_components/tier-board'
import { ItemBankStrip } from '@/app/dashboard/tier-lists/[id]/_components/item-bank-strip'
import { FillLayout } from '@/app/dashboard/tier-lists/[id]/_components/fill-layout'
import { MoveItemMenu } from '@/app/dashboard/tier-lists/[id]/_components/move-item-menu'
import { ExportButton } from '@/app/dashboard/tier-lists/[id]/_components/export-button'
import { ActionTooltip } from '@/components/action-tooltip'
import { LikeButton } from '@/components/like-button'
import { ShareButton } from '@/components/share-button'
import { ReportButton } from '@/components/report-button'
import { Button, buttonVariants } from '@/components/ui/button'
import { TooltipProvider } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import {
  useTierFillPersistence,
  type TierFillPersistenceStatus,
} from '@/lib/hooks/use-tier-fill-persistence'
import { useConsentPending } from '@/lib/hooks/use-consent-pending'
import { PublicTierBoard } from './public-tier-board'
import type { TierListDetailSeed } from '@/lib/stores/tier-editor'
import type { PublicTierRowData } from './public-tier-row'

type Props = {
  tierId: string
  data: TierListDetailSeed
  backHref?: string
  creatorHref?: string
  shareUrl?: string
  userId?: string | null
  like?: {
    templateId: string
    initialCount: number
    initialIsLiked: boolean
    isAuthenticated: boolean
  }
}

// The creator's placements stay out: visitors rank the items themselves, and
// mergeTierFill empties the rows as soon as the store loads.
function deriveEmptyRows(data: TierListDetailSeed): PublicTierRowData[] {
  return data.rows.map((r) => ({ ...r, items: [] }))
}

function persistenceLabel(status: TierFillPersistenceStatus) {
  switch (status) {
    case 'loading':
      return 'Preparing your list'
    case 'ready':
      return 'Ready to edit'
    case 'saving':
      return 'Saving on this device'
    case 'saved':
      return 'Saved on this device'
    case 'unsaved':
      return 'Not saved on this device'
    case 'error':
      return 'Local save unavailable'
  }
}

export function PublicTierFill({
  tierId,
  data,
  backHref = '/explore',
  creatorHref,
  shareUrl,
  userId = null,
  like,
}: Props) {
  const boardRef = useRef<HTMLElement>(null)
  const hydrated = useHydrated()

  // Initialize Zustand store + IndexedDB persistence in the background.
  const { status: persistenceStatus, resetDraft } = useTierFillPersistence(
    tierId,
    userId,
    data
  )

  const {
    announcement,
    canUndo,
    clearHistory,
    closeMoveMenu,
    moveItemTo,
    moveMenu,
    onDragEnd,
    openMoveMenu,
    undoLastMove,
  } = useTierDnd()
  const { tierDropTarget, ...dragResponders } = useTierDropTarget(
    boardRef,
    onDragEnd
  )
  const consentPending = useConsentPending()
  const [resetting, setResetting] = useState(false)

  // Derive static props once — used for the non-hydrated phase only.
  const rows: PublicTierRowData[] = deriveEmptyRows(data)
  const sidebarItems = data.sidebarItems.map((item) => ({
    url: item.url ?? '',
    label: item.label,
  }))
  const isInteractive = hydrated && persistenceStatus !== 'loading'

  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-1 flex-col',
        consentPending && 'pb-28 sm:pb-20'
      )}
    >
      <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-background/90 px-3 py-2 backdrop-blur-sm sm:px-4 lg:px-6">
        <div className="flex min-w-0 flex-1 basis-full items-start gap-2 sm:basis-auto sm:items-center">
          <Link
            href={backHref}
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'sm' }),
              'gap-1.5 text-muted-foreground hover:text-foreground'
            )}
          >
            <ArrowLeftIcon size={14} aria-hidden="true" />
            Explore
          </Link>
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="min-w-0 truncate font-heading text-lg leading-tight">
                {data.title}
              </h1>
              {data.category && (
                <span className="max-w-32 shrink-0 truncate rounded-sm bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {data.category}
                </span>
              )}
            </div>
            {(data.creatorName || data.description) && (
              <div className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                {data.creatorName &&
                  (creatorHref ? (
                    <Link
                      href={creatorHref}
                      className="shrink-0 transition-colors hover:text-foreground hover:underline"
                    >
                      By {data.creatorName}
                    </Link>
                  ) : (
                    <span>By {data.creatorName}</span>
                  ))}
                {data.creatorName && data.description && (
                  <span aria-hidden="true">·</span>
                )}
                {data.description && (
                  <span className="min-w-0 truncate">{data.description}</span>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="ml-auto flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto sm:flex-nowrap">
          <span
            className="order-first basis-full truncate text-right text-xs text-muted-foreground sm:order-none sm:basis-auto"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {persistenceLabel(persistenceStatus)}
          </span>
          <TooltipProvider delay={150}>
            <div
              role="group"
              aria-label="Tier list actions"
              className="inline-flex min-h-11 items-center gap-0.5 rounded-xl border border-border/80 bg-muted/40 p-1 shadow-sm sm:min-h-0"
            >
              {like && <LikeButton {...like} iconOnly showTooltip />}
              {shareUrl && (
                <ShareButton
                  title={data.title}
                  text={data.description ?? undefined}
                  url={shareUrl}
                  iconOnly
                  showTooltip
                />
              )}
              {like && (
                <ReportButton
                  templateId={like.templateId}
                  isAuthenticated={like.isAuthenticated}
                />
              )}
              <ActionTooltip label="Undo last move">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  onClick={undoLastMove}
                  disabled={!canUndo}
                  focusableWhenDisabled
                  aria-label="Undo last move"
                  className="h-11 w-11 sm:h-9 sm:w-9"
                >
                  <ArrowUUpLeftIcon size={14} aria-hidden="true" />
                </Button>
              </ActionTooltip>
              <ActionTooltip label="Reset tier list">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  disabled={resetting || persistenceStatus === 'loading'}
                  aria-label="Reset tier list"
                  className="h-11 w-11 sm:h-9 sm:w-9"
                  onClick={async () => {
                    if (
                      !window.confirm(
                        'Reset this tier list? Your placements will be cleared.'
                      )
                    ) {
                      return
                    }
                    setResetting(true)
                    const reset = await resetDraft()
                    if (reset) clearHistory()
                    setResetting(false)
                  }}
                >
                  <ArrowCounterClockwiseIcon size={14} aria-hidden="true" />
                </Button>
              </ActionTooltip>
              <ExportButton
                boardRef={boardRef}
                title={data.title}
                variant="default"
                iconOnly
                showTooltip
              />
            </div>
          </TooltipProvider>
        </div>
      </header>

      {isInteractive ? (
        <DragDropContext
          {...dragResponders}
          dragHandleUsageInstructions={DRAG_HANDLE_INSTRUCTIONS}
        >
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="sr-only"
          >
            {announcement}
          </div>
          <FillLayout
            board={
              <TierBoard
                rowMinHeight="24"
                boardRef={boardRef}
                mode="fill"
                tierDropTarget={tierDropTarget}
                onReturnToBank={(itemId) => moveItemTo(itemId, null)}
                onOpenMoveMenu={openMoveMenu}
              />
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
      ) : (
        <PublicTierBoard
          rows={rows}
          sidebarItems={sidebarItems}
          boardRef={boardRef}
        />
      )}
    </div>
  )
}
