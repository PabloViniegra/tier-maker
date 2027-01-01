'use client'

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react'
import type {
  DragStart,
  DraggableLocation,
  DraggableProvided,
  DraggableStateSnapshot,
  OnDragEndResponder,
  OnDragUpdateResponder,
} from '@hello-pangea/dnd'
import { BANK_DROPPABLE } from './tier-dnd-constants'

type Point = Pick<MouseEvent, 'clientX' | 'clientY'>

type TierDropLocation = DraggableLocation & {
  edge?: 'after' | 'placeholder'
}

export type TierDropTarget = TierDropLocation & { draggableId: string }

export function fillDragStyle(
  { draggableProps }: DraggableProvided,
  snapshot: DraggableStateSnapshot,
  displaceSiblings: boolean
): CSSProperties | undefined {
  if (snapshot.isDropAnimating) {
    // Pangea needs a transitionend even when our marker supplies the landing feedback.
    return { ...draggableProps.style, transitionDuration: '0.001s', opacity: 0 }
  }
  if (
    snapshot.isDragging &&
    snapshot.mode === 'SNAP' &&
    snapshot.draggingOver &&
    snapshot.draggingOver !== BANK_DROPPABLE
  ) {
    return { ...draggableProps.style, opacity: 0 }
  }
  if (snapshot.isDragging || displaceSiblings) return draggableProps.style
}

function hitTestTier(
  board: HTMLElement | null,
  draggableId: string,
  { clientX, clientY }: Point
): TierDropLocation | null {
  const row = document
    .elementFromPoint(clientX, clientY)
    ?.closest<HTMLElement>('[data-rfd-droppable-id]')
  const droppableId = row?.dataset.rfdDroppableId
  if (!row || !droppableId || !board?.contains(row)) return null

  const tiles = Array.from(
    row.querySelectorAll<HTMLElement>('[data-rfd-draggable-id]')
  )
    .filter((tile) => tile.dataset.rfdDraggableId !== draggableId)
    .map((tile) => tile.getBoundingClientRect())
  if (tiles.length === 0) return { droppableId, index: 0 }

  const distanceToLine = (tile: DOMRect) =>
    Math.abs(tile.top + tile.height / 2 - clientY)
  const line = tiles.reduce((nearest, tile) =>
    distanceToLine(tile) < distanceToLine(nearest) ? tile : nearest
  )
  const placeholder = row
    .querySelector('[data-rfd-placeholder-context-id]')
    ?.getBoundingClientRect()
  if (
    placeholder &&
    placeholder.height > 0 &&
    placeholder.top > tiles[tiles.length - 1].top &&
    distanceToLine(placeholder) < distanceToLine(line)
  ) {
    return { droppableId, index: tiles.length, edge: 'placeholder' }
  }

  const isRtl = getComputedStyle(row).direction === 'rtl'
  let index = tiles.findIndex((tile) => tile.top === line.top)
  while (index < tiles.length && tiles[index].top === line.top) {
    const centerX = tiles[index].left + tiles[index].width / 2
    if (isRtl ? clientX > centerX : clientX < centerX) {
      return { droppableId, index }
    }
    index++
  }
  return { droppableId, index, edge: 'after' }
}

export function useTierDropTarget(
  boardRef: RefObject<HTMLElement | null>,
  finishDrag: OnDragEndResponder
) {
  const drag = useRef<{
    id: string
    point: Point | null
    released: boolean
    destination: TierDropLocation | null
  } | null>(null)
  const [tierDropTarget, setTierDropTarget] = useState<TierDropTarget | null>(
    null
  )

  useEffect(() => {
    let frame = 0

    function update() {
      frame = 0
      const current = drag.current
      if (!current?.point || current.released) return
      const next = hitTestTier(boardRef.current, current.id, current.point)
      const previous = current.destination
      if (
        next?.droppableId === previous?.droppableId &&
        next?.index === previous?.index &&
        next?.edge === previous?.edge
      )
        return
      current.destination = next
      setTierDropTarget(next && { ...next, draggableId: current.id })
    }

    function schedule() {
      if (!frame && drag.current?.point && !drag.current.released) {
        frame = requestAnimationFrame(update)
      }
    }

    function move(point: Point) {
      if (!drag.current || drag.current.released) return
      drag.current.point = { clientX: point.clientX, clientY: point.clientY }
      schedule()
    }

    function touchMove(event: TouchEvent) {
      if (event.touches.length === 1) move(event.touches[0])
    }

    function release() {
      if (!drag.current) return
      if (frame) cancelAnimationFrame(frame)
      update()
      drag.current.released = true
    }

    const options = { capture: true, passive: true }
    // Pangea lifts on the threshold-crossing move during window capture.
    document.addEventListener('mousemove', move, options)
    window.addEventListener('touchmove', touchMove, options)
    window.addEventListener('mouseup', release, options)
    window.addEventListener('touchend', release, options)
    window.addEventListener('scroll', schedule, options)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      document.removeEventListener('mousemove', move, true)
      window.removeEventListener('touchmove', touchMove, true)
      window.removeEventListener('mouseup', release, true)
      window.removeEventListener('touchend', release, true)
      window.removeEventListener('scroll', schedule, true)
    }
  }, [boardRef])

  function onBeforeDragStart({ mode, draggableId }: DragStart) {
    if (mode === 'FLUID') {
      drag.current = {
        id: draggableId,
        point: null,
        released: false,
        destination: null,
      }
    }
  }

  function onDragStart({ mode, source, draggableId }: DragStart) {
    if (mode === 'SNAP' && source.droppableId !== BANK_DROPPABLE) {
      setTierDropTarget({ ...source, draggableId })
    }
  }

  const onDragUpdate: OnDragUpdateResponder = ({
    mode,
    destination,
    draggableId,
  }) => {
    if (mode !== 'SNAP') return
    setTierDropTarget(
      destination && destination.droppableId !== BANK_DROPPABLE
        ? { ...destination, draggableId }
        : null
    )
  }

  const onDragEnd: OnDragEndResponder = (result, provided) => {
    const current = drag.current
    drag.current = null
    setTierDropTarget(null)
    let destination = result.destination
    if (result.reason === 'DROP' && current?.point) {
      destination =
        current.destination ??
        (destination?.droppableId === BANK_DROPPABLE ? destination : null)
    }
    finishDrag({ ...result, destination }, provided)
  }

  return {
    tierDropTarget,
    onBeforeDragStart,
    onDragStart,
    onDragUpdate,
    onDragEnd,
  }
}
