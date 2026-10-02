import { useRef, useState, type RefObject } from 'react'
import type Konva from 'konva'
import type { CanvasStore } from './canvas-store'
import {
  clampCanvasPoint,
  isOnCanvas,
  moveViewport,
  rectBetween,
  screenToWorld,
  touches,
  zoomAt,
  type Point,
  type Rect,
  type Size,
} from './geometry'
import { makeStroke } from './objects'

type StageEvent = Konva.KonvaEventObject<PointerEvent>
type Gesture =
  | { type: 'pan'; previous: Point }
  | { type: 'marquee'; origin: Point; previousSelection: string[] }
  | { type: 'brush'; points: number[] }
  | { type: 'text'; origin: Point }
  | { type: 'select'; id: string; origin: Point }

const MAX_STROKE_COORDINATES = 200_000

export function useCanvasGestures({
  size,
  store,
  nodes,
  space,
  placeText,
  stopPlaying,
  rememberPointer,
}: {
  size: Size
  store: CanvasStore
  nodes: RefObject<Map<string, Konva.Group>>
  space: boolean
  placeText: (point: Point) => void
  stopPlaying: () => void
  rememberPointer: (point: Point) => void
}) {
  const gesture = useRef<Gesture>(undefined)
  const [marquee, setMarquee] = useState<Rect>()
  const [stroke, setStroke] = useState<number[]>([])
  const [isPanning, setPanning] = useState(false)

  function onPointerDown(event: StageEvent) {
    const stage = event.target.getStage()
    const position = stage?.getPointerPosition()
    if (!position) return
    const state = store.getState()
    const { button, shiftKey } = event.evt
    if (button === 1 || (button === 0 && (space || state.tool === 'hand'))) {
      event.evt.preventDefault()
      const element = event.evt.target
      if (element instanceof Element) element.setPointerCapture(event.evt.pointerId)
      stopPlaying()
      gesture.current = { type: 'pan', previous: position }
      setPanning(true)
      return
    }
    if (button !== 0) return
    const point = screenToWorld(position, state.viewport, size)
    if ((state.tool === 'brush' || state.tool === 'text') && !isOnCanvas(point)) return
    if (state.tool === 'brush' || (event.target === stage && state.tool === 'select')) {
      const element = event.evt.target
      if (element instanceof Element) element.setPointerCapture(event.evt.pointerId)
    }
    if (state.tool === 'text') {
      event.evt.preventDefault()
      gesture.current = { type: 'text', origin: position }
      return
    }
    if (state.tool === 'brush') {
      gesture.current = { type: 'brush', points: [point.x, point.y] }
      setStroke([point.x, point.y])
      return
    }
    const object = event.target.findAncestor('.canvas-object', true)
    if (object) {
      if (!shiftKey && state.selection.length > 1 && state.selection.includes(object.id())) {
        gesture.current = { type: 'select', id: object.id(), origin: position }
      }
      state.select(object.id(), shiftKey)
      return
    }
    if (event.target !== stage) return
    gesture.current = {
      type: 'marquee',
      origin: position,
      previousSelection: shiftKey ? state.selection : [],
    }
    stopPlaying()
    if (!shiftKey) state.setSelection([])
  }

  function onPointerMove(event: StageEvent) {
    const point = event.target.getStage()?.getPointerPosition()
    if (!point) return
    rememberPointer(point)
    const state = store.getState()
    const current = gesture.current
    if (current?.type === 'pan') {
      state.setViewport(
        moveViewport(
          state.viewport,
          { x: point.x - current.previous.x, y: point.y - current.previous.y },
          size,
        ),
      )
      current.previous = point
    }
    if (current?.type === 'marquee') setMarquee(rectBetween(current.origin, point))
    if (current?.type === 'brush' && current.points.length < MAX_STROKE_COORDINATES) {
      const position = clampCanvasPoint(screenToWorld(point, state.viewport, size))
      const points = current.points
      if (Math.hypot(position.x - (points.at(-2) ?? 0), position.y - (points.at(-1) ?? 0)) < 0.35) return
      current.points = [...points, position.x, position.y]
      setStroke(current.points)
    }
  }

  function cancelGesture() {
    gesture.current = undefined
    setPanning(false)
    setMarquee(undefined)
    setStroke([])
  }

  function onPointerUp(event: StageEvent) {
    const current = gesture.current
    cancelGesture()
    const state = store.getState()
    if (current?.type === 'text' && state.tool === 'text') {
      const position = event.target.getStage()?.getPointerPosition()
      if (position && Math.hypot(position.x - current.origin.x, position.y - current.origin.y) < 4) {
        placeText(screenToWorld(current.origin, state.viewport, size))
      }
    }
    if (current?.type === 'brush') {
      const drawing = makeStroke(current.points, state.brush.color, state.brush.thickness)
      if (drawing) {
        state.insert([drawing])
        state.setSelection([])
      }
    }
    if (current?.type === 'select') {
      const position = event.target.getStage()?.getPointerPosition()
      if (position && Math.hypot(position.x - current.origin.x, position.y - current.origin.y) < 3) {
        state.setSelection([current.id])
      }
    }
    if (current?.type === 'marquee') {
      const position = event.target.getStage()?.getPointerPosition()
      if (!position || Math.hypot(position.x - current.origin.x, position.y - current.origin.y) < 4)
        return
      const rect = rectBetween(current.origin, position)
      const selected = new Set(current.previousSelection)
      nodes.current.forEach((node, id) => {
        if (touches(rect, node.getClientRect())) selected.add(id)
      })
      state.setSelection([...selected])
    }
  }

  function onWheel(event: Konva.KonvaEventObject<WheelEvent>) {
    event.evt.preventDefault()
    const point = event.target.getStage()?.getPointerPosition()
    if (!point) return
    const { ctrlKey, metaKey, deltaMode, deltaX, deltaY, shiftKey } = event.evt
    const state = store.getState()
    const isTrackpad = deltaMode === 0 && (deltaX !== 0 || Math.abs(deltaY) < 40)
    if (!ctrlKey && !metaKey && (isTrackpad || shiftKey)) {
      state.setViewport(
        moveViewport(
          state.viewport,
          { x: -(shiftKey ? deltaY : deltaX), y: shiftKey ? 0 : -deltaY },
          size,
        ),
      )
      return
    }
    const pixels = deltaMode === 1 ? deltaY * 16 : deltaY
    const scale = state.viewport.zoom * Math.exp(-pixels * 0.0017)
    state.setViewport(zoomAt({ viewport: state.viewport, size, point, scale }))
  }

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: cancelGesture,
    onWheel,
    marquee,
    stroke,
    isPanning,
  }
}
