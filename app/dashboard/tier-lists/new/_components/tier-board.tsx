'use client'

import { useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import {
  Droppable,
  Draggable,
  type DraggableProvidedDragHandleProps,
} from '@hello-pangea/dnd'
import { motion } from 'motion/react'
import {
  XIcon,
  CircleNotchIcon,
  PlusIcon,
  PaletteIcon,
  DotsSixVerticalIcon,
} from '@phosphor-icons/react'
import { useTierEditor, type EditorTierRow } from '@/lib/stores/tier-editor'
import {
  droppableIdForRow,
  findDragHandle,
  TIER_ROW_DRAG_TYPE,
} from '@/lib/hooks/tier-dnd-constants'
import {
  fillDragStyle,
  type TierDropTarget,
} from '@/lib/hooks/use-tier-drop-target'
import { cn } from '@/lib/utils'
import { rankLabelSizeClass, rankLabelTextColor } from '@/lib/utils/rank-label'
import {
  dragActiveVariants,
  fadeUpVariants,
  fillDragActiveVariants,
  hoverRevealVariants,
  staggerIndex,
  STAGGER_DELAY,
} from '@/lib/motion-variants'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

// Loaded on first popover open; keeps the color library out of read-only boards.
const TierColorPicker = dynamic(
  () => import('./tier-color-picker').then((m) => m.TierColorPicker),
  { ssr: false, loading: () => <div className="h-64" /> }
)

type TierRowChipProps = {
  label: string
  color: string
  canRemove: boolean
  dragHandleProps?: DraggableProvidedDragHandleProps | null
  readOnly?: boolean
  height?: '20' | '24'
  onLabelChange: (label: string) => void
  onColorChange: (color: string) => void
  onRemove: () => void
}

function TierRowChip({
  label,
  color,
  canRemove,
  dragHandleProps,
  readOnly = false,
  height = '20',
  onLabelChange,
  onColorChange,
  onRemove,
}: TierRowChipProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(label)
  const inputRef = useRef<HTMLInputElement>(null)

  function startEdit() {
    setDraft(label)
    setEditing(true)
    setTimeout(() => inputRef.current?.select(), 0)
  }

  function confirmEdit() {
    const trimmed = draft.trim()
    if (trimmed) onLabelChange(trimmed)
    setEditing(false)
  }

  function cancelEdit() {
    setDraft(label)
    setEditing(false)
  }

  const chipCls = height === '24' ? 'min-h-24 w-20 sm:w-24' : 'min-h-20 w-20'
  const chipClassName = cn(
    'group/chip relative flex shrink-0 items-center justify-center rounded font-heading text-sm font-bold text-white',
    chipCls
  )

  const chipStyle = { background: color, color: rankLabelTextColor(color) }

  if (readOnly) {
    return (
      <div className={chipClassName} style={chipStyle}>
        <span
          className={cn(
            'line-clamp-3 px-1 text-center break-words select-none',
            rankLabelSizeClass(label)
          )}
        >
          {label}
        </span>
      </div>
    )
  }

  return (
    <motion.div
      className={chipClassName}
      style={chipStyle}
      initial="rest"
      whileHover="hover"
    >
      {dragHandleProps && (
        <span
          {...dragHandleProps}
          aria-label={`Reorder ${label} tier`}
          className="absolute top-0 left-0 flex size-7 cursor-grab items-center justify-center rounded-md hover:bg-current/20 focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none active:cursor-grabbing"
        >
          <DotsSixVerticalIcon size={16} weight="bold" aria-hidden="true" />
        </span>
      )}
      {editing ? (
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={confirmEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') confirmEdit()
            if (e.key === 'Escape') cancelEdit()
          }}
          className="relative z-10 w-[4.5rem] rounded bg-transparent text-center text-xs font-bold text-current outline-none focus-visible:ring-2 focus-visible:ring-current"
          maxLength={20}
          aria-label="Edit tier label"
        />
      ) : (
        <span
          role="button"
          tabIndex={0}
          onDoubleClick={startEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              startEdit()
            }
          }}
          className={cn(
            'relative z-10 line-clamp-3 cursor-text rounded px-1 text-center break-words select-none focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none',
            rankLabelSizeClass(label)
          )}
          title="Double-click or press Enter to rename"
        >
          {label}
        </span>
      )}

      <Popover>
        <div className="absolute bottom-0 left-0 size-7">
          <PopoverTrigger
            aria-label="Change tier color"
            onPointerEnter={() => {
              void import('./tier-color-picker').catch(() => {})
            }}
            onFocus={() => {
              void import('./tier-color-picker').catch(() => {})
            }}
            className="group/color flex h-full w-full items-end justify-start p-1 focus-visible:outline-none"
          >
            <span className="flex size-6 items-center justify-center rounded-md group-hover/color:bg-current/20 group-focus-visible/color:ring-2 group-focus-visible/color:ring-current">
              <PaletteIcon size={14} aria-hidden="true" />
            </span>
          </PopoverTrigger>
        </div>
        <PopoverContent
          side="right"
          sideOffset={8}
          align="start"
          className="w-64 p-3"
          initialFocus={false}
        >
          <TierColorPicker value={color} onChange={onColorChange} />
        </PopoverContent>
      </Popover>

      {canRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="group/remove absolute top-0 right-0 flex size-7 items-start justify-end p-1 focus-visible:outline-none"
          aria-label="Remove row"
        >
          <span className="flex size-6 items-center justify-center rounded-md group-hover/remove:bg-current/20 group-focus-visible/remove:ring-2 group-focus-visible/remove:ring-current">
            <XIcon weight="bold" size={14} aria-hidden="true" />
          </span>
        </button>
      )}
    </motion.div>
  )
}

type TierBoardProps = {
  rowMinHeight?: '20' | '24'
  boardRef?: React.RefObject<HTMLElement | null>
  mode?: 'structure' | 'fill'
  canReorderRows?: boolean
  tierDropTarget?: TierDropTarget | null
  onReturnToBank?: (itemId: string) => void
  onOpenMoveMenu?: (itemId: string) => void
}

export function TierBoard({
  rowMinHeight = '20',
  boardRef,
  mode = 'structure',
  canReorderRows = false,
  tierDropTarget,
  onReturnToBank,
  onOpenMoveMenu,
}: TierBoardProps) {
  const rows = useTierEditor((s) => s.rows)
  const removeItem = useTierEditor((s) => s.removeItem)
  const addRow = useTierEditor((s) => s.addRow)
  const updateRow = useTierEditor((s) => s.updateRow)
  const removeRow = useTierEditor((s) => s.removeRow)

  const isStructure = mode === 'structure'
  const lg = rowMinHeight === '24'
  const itemCls = lg ? 'h-20 w-20' : 'h-16 w-16'
  const rowHeightCls = lg ? 'min-h-24' : 'min-h-20'
  const imgSize = lg ? 80 : 64

  function renderRow(
    row: EditorTierRow,
    index: number,
    dragHandleProps?: DraggableProvidedDragHandleProps | null
  ) {
    const droppableId = droppableIdForRow(row.id)
    const target =
      tierDropTarget?.droppableId === droppableId ? tierDropTarget : null
    const targetItems = target
      ? row.items.filter((item) => item.id !== target.draggableId)
      : []
    const insertBefore =
      target && !target.edge && target.index < targetItems.length
    const markerItem =
      target && target.edge !== 'placeholder'
        ? targetItems[insertBefore ? target.index : target.index - 1]
        : undefined

    return (
      <motion.div
        key={row.id}
        variants={fadeUpVariants}
        initial="hidden"
        animate="visible"
        custom={staggerIndex(index) * STAGGER_DELAY}
        className="flex items-stretch gap-1.5"
        data-testid="tier-row"
      >
        <TierRowChip
          label={row.label}
          color={row.color}
          height={rowMinHeight}
          readOnly={!isStructure}
          canRemove={isStructure && rows.length > 1}
          dragHandleProps={dragHandleProps}
          onLabelChange={(label) => updateRow(row.id, { label })}
          onColorChange={(color) => updateRow(row.id, { color })}
          onRemove={() => {
            if (
              window.confirm(
                `Remove the ${row.label} tier? Its items will return to the item bank.`
              )
            ) {
              removeRow(row.id)
            }
          }}
        />
        <Droppable droppableId={droppableId} direction="horizontal">
          {(provided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              role="list"
              aria-label={`${row.label} tier items`}
              className={cn(
                `relative flex ${rowHeightCls} flex-1 flex-wrap items-center gap-1.5 rounded border border-border bg-surface px-2 py-1.5 transition-colors`,
                (isStructure ? snapshot.isDraggingOver : target) &&
                  'border-primary/60 bg-primary/5',
                target?.edge === 'placeholder' &&
                  '[&>[data-rfd-placeholder-context-id]]:rounded [&>[data-rfd-placeholder-context-id]]:bg-primary/10 [&>[data-rfd-placeholder-context-id]]:outline-2 [&>[data-rfd-placeholder-context-id]]:outline-primary [&>[data-rfd-placeholder-context-id]]:outline-dashed'
              )}
              data-testid="tier-row-droppable"
            >
              {target && targetItems.length === 0 && (
                <span
                  aria-hidden="true"
                  data-testid="tier-drop-indicator"
                  className="pointer-events-none absolute start-2 top-1/2 size-20 -translate-y-1/2 rounded border-2 border-dashed border-primary bg-primary/10"
                />
              )}
              {row.items.length === 0 &&
                !(isStructure ? snapshot.isDraggingOver : target) && (
                  <span className="text-xs text-muted-foreground">
                    Drop items here
                  </span>
                )}
              <TooltipProvider>
                {row.items.map((item, index) => (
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
                        style={
                          isStructure
                            ? dragProvided.draggableProps.style
                            : fillDragStyle(dragProvided, dragSnapshot, false)
                        }
                        className={cn(
                          'group/item relative shrink-0 rounded-sm',
                          itemCls,
                          'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:outline-none'
                        )}
                        data-testid="row-item"
                        aria-haspopup={onOpenMoveMenu && 'menu'}
                        onClick={() => onOpenMoveMenu?.(item.id)}
                        onKeyDown={(event) => {
                          if (
                            onOpenMoveMenu &&
                            event.key === 'Enter' &&
                            !dragSnapshot.isDragging
                          ) {
                            event.preventDefault()
                            onOpenMoveMenu(item.id)
                            return
                          }
                          if (
                            !onReturnToBank ||
                            dragSnapshot.isDragging ||
                            (event.key !== 'Delete' &&
                              event.key !== 'Backspace')
                          )
                            return
                          event.preventDefault()
                          onReturnToBank(item.id)
                          requestAnimationFrame(() =>
                            findDragHandle(item.id)?.focus()
                          )
                        }}
                      >
                        {item.id === markerItem?.id && (
                          <span
                            aria-hidden="true"
                            data-testid="tier-drop-indicator"
                            className={cn(
                              'pointer-events-none absolute -inset-y-1 z-10 w-1 rounded-full bg-primary ring-2 ring-surface',
                              insertBefore ? '-start-[5px]' : '-end-[5px]'
                            )}
                          />
                        )}
                        <motion.div
                          initial="rest"
                          variants={
                            isStructure
                              ? dragActiveVariants
                              : fillDragActiveVariants
                          }
                          animate={
                            dragSnapshot.isDragging &&
                            (isStructure || dragSnapshot.mode === 'FLUID')
                              ? 'dragging'
                              : 'idle'
                          }
                          whileHover="hover"
                          className="relative h-full w-full overflow-hidden rounded border border-border bg-background"
                        >
                          {item.status === 'uploaded' && item.url ? (
                            <Tooltip>
                              <TooltipTrigger
                                render={<span />}
                                className="block h-full w-full"
                                aria-label={item.label}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={item.url}
                                  alt={item.label}
                                  width={imgSize}
                                  height={imgSize}
                                  className="h-full w-full object-cover"
                                  draggable={false}
                                />
                              </TooltipTrigger>
                              <TooltipContent>{item.label}</TooltipContent>
                            </Tooltip>
                          ) : item.status === 'uploading' ? (
                            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                              <CircleNotchIcon
                                weight="bold"
                                size={12}
                                className="animate-spin motion-reduce:animate-none"
                                aria-hidden="true"
                              />
                            </div>
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-destructive/20 text-destructive">
                              <XIcon
                                weight="bold"
                                size={12}
                                aria-hidden="true"
                              />
                            </div>
                          )}
                          {isStructure && (
                            <motion.button
                              type="button"
                              variants={hoverRevealVariants}
                              whileFocus="hover"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Remove ${item.label} from the ${row.label} tier?`
                                  )
                                ) {
                                  removeItem({
                                    source: 'row',
                                    id: item.id,
                                    rowId: row.id,
                                  })
                                }
                              }}
                              className="absolute top-0 right-0 rounded bg-background/80 p-0.5 text-muted-foreground hover:text-foreground"
                              aria-label={`Remove ${item.label}`}
                            >
                              <XIcon
                                weight="bold"
                                size={10}
                                aria-hidden="true"
                              />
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
      </motion.div>
    )
  }

  return (
    <section
      ref={boardRef}
      className="flex flex-col gap-1.5"
      aria-label="Tier list board"
    >
      {canReorderRows ? (
        <Droppable droppableId="tier-rows" type={TIER_ROW_DRAG_TYPE}>
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="-mb-1.5 flex flex-col"
            >
              {rows.map((row, index) => (
                <Draggable
                  key={row.id}
                  draggableId={row.id}
                  index={index}
                  isDragDisabled={rows.length < 2}
                >
                  {(dragProvided) => (
                    <div
                      ref={dragProvided.innerRef}
                      {...dragProvided.draggableProps}
                      className="mb-1.5"
                    >
                      {renderRow(row, index, dragProvided.dragHandleProps)}
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      ) : (
        rows.map((row, index) => renderRow(row, index))
      )}

      {isStructure && rows.length < 10 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={addRow}
          className="mt-1 h-11 w-fit gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <PlusIcon weight="bold" size={14} aria-hidden="true" />
          Add row
        </Button>
      )}
    </section>
  )
}
