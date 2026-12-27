'use client'

import { Droppable, Draggable } from '@hello-pangea/dnd'
import { motion } from 'motion/react'
import { XIcon, CircleNotchIcon } from '@phosphor-icons/react'
import { useTierEditor } from '@/lib/stores/tier-editor'
import { BANK_DROPPABLE } from '@/lib/hooks/tier-dnd-constants'
import { useSideBank } from '@/lib/hooks/use-side-bank'
import { dragActiveVariants, hoverRevealVariants } from '@/lib/motion-variants'
import { cn } from '@/lib/utils'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export function ItemBankStrip({
  mode = 'fill',
  showInstructions = false,
  onOpenMoveMenu,
}: {
  mode?: 'structure' | 'fill'
  showInstructions?: boolean
  onOpenMoveMenu?: (itemId: string) => void
}) {
  const bankItems = useTierEditor((s) => s.bankItems)
  const removeItem = useTierEditor((s) => s.removeItem)
  const canRemove = mode === 'structure'
  const isSideBank = useSideBank()

  return (
    <div
      suppressHydrationWarning
      className="flex flex-col border-t border-border bg-surface lg:h-full lg:border-t-0 lg:border-l"
    >
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 px-4 pt-3 pb-2 lg:px-5 lg:pt-6 lg:pb-4">
        <p className="text-sm font-medium text-foreground">
          {showInstructions ? 'Items to place' : 'Items'} ({bankItems.length})
        </p>
        {showInstructions && (
          <p className="text-xs text-muted-foreground">
            Drag an item into a tier, or select it to choose one.{' '}
            <span className="hidden sm:inline">
              Keyboard: press Enter to choose a tier, or Space and the arrow
              keys to drag. Delete returns an item here.
            </span>
          </p>
        )}
      </div>
      {/* The library only moves an item to another list across the list's axis,
          so a bank beside the tiers must be vertical for the keyboard to leave it. */}
      <Droppable
        droppableId={BANK_DROPPABLE}
        direction={isSideBank ? 'vertical' : 'horizontal'}
      >
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={cn(
              'flex max-h-44 min-h-24 flex-wrap content-start items-center gap-2 overflow-x-hidden overflow-y-auto overscroll-contain px-4 pt-1 pb-4 transition-colors sm:max-h-52 lg:max-h-none lg:min-h-0 lg:flex-1 lg:px-5 lg:pb-6',
              snapshot.isDraggingOver && 'bg-primary/5'
            )}
          >
            {bankItems.length === 0 && !snapshot.isDraggingOver && (
              <span className="shrink-0 text-xs text-muted-foreground">
                All items placed
              </span>
            )}
            <TooltipProvider>
              {bankItems.map((item, index) => (
                <Draggable
                  key={item.id}
                  draggableId={item.id}
                  index={index}
                  disableInteractiveElementBlocking
                >
                  {(dragProvided, dragSnapshot) => (
                    <div
                      ref={dragProvided.innerRef}
                      {...dragProvided.draggableProps}
                      {...dragProvided.dragHandleProps}
                      aria-haspopup={onOpenMoveMenu && 'menu'}
                      onClick={() => onOpenMoveMenu?.(item.id)}
                      onKeyDown={(event) => {
                        if (
                          !onOpenMoveMenu ||
                          event.key !== 'Enter' ||
                          dragSnapshot.isDragging
                        )
                          return
                        event.preventDefault()
                        onOpenMoveMenu(item.id)
                      }}
                      className="group/item relative h-20 w-20 shrink-0 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:outline-none"
                    >
                      <motion.div
                        initial="rest"
                        variants={dragActiveVariants}
                        animate={dragSnapshot.isDragging ? 'dragging' : 'idle'}
                        whileHover="hover"
                        className="relative h-full w-full overflow-hidden rounded border border-border bg-background"
                      >
                        {item.status === 'uploaded' && item.url ? (
                          <Tooltip>
                            <TooltipTrigger
                              render={<span />}
                              aria-label={item.label}
                              className="block h-full w-full"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={item.url}
                                alt={item.label}
                                width={80}
                                height={80}
                                className="h-full w-full object-cover"
                                draggable={false}
                                loading="lazy"
                              />
                            </TooltipTrigger>
                            <TooltipContent>{item.label}</TooltipContent>
                          </Tooltip>
                        ) : item.status === 'uploading' ? (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                            <CircleNotchIcon
                              weight="bold"
                              size={14}
                              className="animate-spin motion-reduce:animate-none"
                              aria-hidden="true"
                            />
                          </div>
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-destructive/20 text-destructive">
                            <XIcon weight="bold" size={14} aria-hidden="true" />
                          </div>
                        )}
                        {canRemove && (
                          <motion.button
                            type="button"
                            variants={hoverRevealVariants}
                            whileFocus="hover"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Remove ${item.label} from this tier list?`
                                )
                              ) {
                                removeItem({ source: 'bank', id: item.id })
                              }
                            }}
                            className="absolute top-0 right-0 rounded bg-background/80 p-0.5 text-muted-foreground hover:text-foreground"
                            aria-label={`Remove ${item.label}`}
                          >
                            <XIcon weight="bold" size={10} aria-hidden="true" />
                          </motion.button>
                        )}
                      </motion.div>
                    </div>
                  )}
                </Draggable>
              ))}
            </TooltipProvider>
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  )
}
