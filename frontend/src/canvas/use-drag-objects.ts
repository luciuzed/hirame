import { useRef, type RefObject } from 'react'
import type Konva from 'konva'
import type { CanvasStore } from './canvas-store'
import { clamp, type Point } from './geometry'
import { CANVAS_SIZE } from '../config'

type ObjectDragEvent = Konva.KonvaEventObject<DragEvent>
type ObjectNodes = RefObject<Map<string, Konva.Group>>

export function useDragObjects({
  nodes,
  store,
  stopPlaying,
  transformer,
}: {
  nodes: ObjectNodes
  store: CanvasStore
  stopPlaying: () => void
  transformer: RefObject<Konva.Transformer | null>
}) {
  const origins = useRef(new Map<string, Point>())

  function onDragStart(event: ObjectDragEvent) {
    const state = store.getState()
    const id = event.target.id()
    if (!state.selection.includes(id)) {
      event.target.stopDrag()
      return
    }
    stopPlaying()
    origins.current = new Map(
      state.objects
        .filter((object) => state.selection.includes(object.id))
        .map(({ id: objectId, x, y }) => [objectId, { x, y }]),
    )
  }

  function onDragMove(event: ObjectDragEvent) {
    const target = event.target
    const origin = origins.current.get(target.id())
    if (!origin) return
    const delta = { x: target.x() - origin.x, y: target.y() - origin.y }
    for (const point of origins.current.values()) {
      delta.x = clamp(delta.x, -point.x, CANVAS_SIZE - point.x)
      delta.y = clamp(delta.y, -point.y, CANVAS_SIZE - point.y)
    }
    for (const [id, point] of origins.current) {
      nodes.current.get(id)?.position({ x: point.x + delta.x, y: point.y + delta.y })
    }
    transformer.current?.forceUpdate()
  }

  function onDragEnd() {
    const positions = new Map<string, Point>()
    for (const [id, original] of origins.current) {
      const position = nodes.current.get(id)?.position()
      if (position && (position.x !== original.x || position.y !== original.y))
        positions.set(id, position)
    }
    if (positions.size) store.getState().move(positions)
    origins.current.clear()
  }

  return { onDragStart, onDragMove, onDragEnd }
}
