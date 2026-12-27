'use client'

import { useRef } from 'react'
import { TrayIcon } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'
import { findDragHandle } from '@/lib/hooks/tier-dnd-constants'
import type { MoveMenuState } from '@/lib/hooks/use-tier-dnd'
import { useTierEditor } from '@/lib/stores/tier-editor'

type Props = {
  menu: MoveMenuState | null
  onClose: () => void
  onMove: (itemId: string, targetRowId: string | null) => void
}

export function MoveItemMenu({ menu, onClose, onMove }: Props) {
  const rows = useTierEditor((s) => s.rows)
  const popupRef = useRef<HTMLDivElement>(null)
  if (!menu) return null

  const { item, rowId, anchorRect } = menu

  return (
    <DropdownMenu
      open={menu.open}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      // Without a trigger the menu neither focuses its first option nor finds the
      // tile again, which remounts in its new list.
      onOpenChangeComplete={(open) => {
        const target = open
          ? popupRef.current?.querySelector<HTMLElement>('[role="menuitem"]')
          : findDragHandle(item.id)
        target?.focus({ preventScroll: true })
      }}
    >
      <DropdownMenuContent
        ref={popupRef}
        anchor={{ getBoundingClientRect: () => anchorRect }}
        aria-label={`Move ${item.label}`}
        className="w-56"
        finalFocus={false}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">
            Move {item.label} to
          </DropdownMenuLabel>
          {rows.map(
            (row, index) =>
              row.id !== rowId && (
                <DropdownMenuItem
                  key={row.id}
                  className="h-11"
                  aria-label={`${row.label} tier, row ${index + 1}`}
                  onClick={() => onMove(item.id, row.id)}
                >
                  <span
                    className="size-3 shrink-0 rounded-sm"
                    style={{ backgroundColor: row.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{row.label} tier</span>
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                    Row {index + 1}
                  </span>
                </DropdownMenuItem>
              )
          )}
          {rowId && (
            <DropdownMenuItem
              className="h-11"
              onClick={() => onMove(item.id, null)}
            >
              <TrayIcon className="size-3" aria-hidden="true" />
              Items to place
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
