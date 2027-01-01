export const BANK_DROPPABLE = 'bank'
export const TIER_ROW_DRAG_TYPE = 'tier-row'
const ROW_PREFIX = 'row:'

export const DRAG_HANDLE_INSTRUCTIONS =
  'Press Enter to choose a tier from a menu. To drag an item instead, press Space, use the arrow keys, then press Space to place it. Press Escape to cancel.'

export function findDragHandle(itemId: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(
    `[data-rfd-drag-handle-draggable-id="${CSS.escape(itemId)}"]`
  )
}

export function droppableIdForRow(id: string): string {
  return `${ROW_PREFIX}${id}`
}

export function rowIdFromDroppableId(value: string): string {
  return value.slice(ROW_PREFIX.length)
}
