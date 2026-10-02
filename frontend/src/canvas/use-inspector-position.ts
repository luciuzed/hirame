import { arrowMovement } from './arrow-movement'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { z } from 'zod'
import { clamp, type Point, type Size } from './geometry'
import { useCanvasSize } from './use-canvas-size'

const storageKey = 'hirame:selection-panel-position'
const positionSchema = z.object({ x: z.number(), y: z.number() })
const inset = 8
const keyboardStep = 10

interface Drag {
  pointerId: number
  start: Point
  origin: Point
  latest?: Point
}

function readPosition(): Point | undefined {
  try {
    const stored = localStorage.getItem(storageKey)
    if (!stored) return undefined
    const position = positionSchema.safeParse(JSON.parse(stored))
    return position.success ? position.data : undefined
  } catch {
    return undefined
  }
}

export function useInspectorPosition(canvasSize: Size) {
  const panelRef = useRef<HTMLElement>(null)
  const panelSize = useCanvasSize(panelRef)
  const drag = useRef<Drag>(undefined)
  const [saved, setSaved] = useState(readPosition)
  const [preview, setPreview] = useState<Point>()
  const position = preview ?? saved

  function constrain(point: Point): Point {
    return {
      x: clamp(point.x, inset, Math.max(inset, canvasSize.width - panelSize.width - inset)),
      y: clamp(point.y, inset, Math.max(inset, canvasSize.height - panelSize.height - inset)),
    }
  }

  function save(point: Point): void {
    setSaved(point)
    localStorage.setItem(storageKey, JSON.stringify(point))
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>): void {
    const panel = panelRef.current
    if (!panel || drag.current || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      pointerId: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      origin: { x: panel.offsetLeft, y: panel.offsetTop },
    }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>): void {
    const active = drag.current
    if (!active || active.pointerId !== event.pointerId) return
    const x = event.clientX - active.start.x
    const y = event.clientY - active.start.y
    if (!active.latest && !x && !y) return
    active.latest = constrain({ x: active.origin.x + x, y: active.origin.y + y })
    setPreview(active.latest)
  }

  function cancelDrag(event: PointerEvent<HTMLDivElement>): void {
    if (drag.current?.pointerId !== event.pointerId) return
    drag.current = undefined
    setPreview(undefined)
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>): void {
    const active = drag.current
    if (!active || active.pointerId !== event.pointerId) return
    cancelDrag(event)
    if (active.latest) save(active.latest)
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    const panel = panelRef.current
    if (!panel) return
    const move = arrowMovement(event.key, keyboardStep)
    if (!move) return
    const { x, y } = move
    event.preventDefault()
    save(constrain({ x: panel.offsetLeft + x, y: panel.offsetTop + y }))
  }

  const bounded = position && constrain(position)
  return {
    panelRef,
    style: bounded && { left: bounded.x, top: bounded.y },
    dragHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: cancelDrag,
      onLostPointerCapture: cancelDrag,
    },
    onKeyDown,
  }
}
