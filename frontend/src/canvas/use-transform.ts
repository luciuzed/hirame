import { useLayoutEffect, type RefObject } from 'react'
import type Konva from 'konva'
import type { CanvasObject } from '../../../packages/shared/canvas'
import type { CanvasStore } from './canvas-store'
import { textScale } from './text-layout'

export function useTransform({
  transformer,
  nodes,
  selection,
  objects,
  store,
  enabled,
}: {
  transformer: RefObject<Konva.Transformer | null>
  nodes: RefObject<Map<string, Konva.Group>>
  selection: string[]
  objects: CanvasObject[]
  store: CanvasStore
  enabled: boolean
}) {
  useLayoutEffect(() => {
    const selected: Konva.Group[] = []
    if (enabled) {
      for (const id of selection) {
        const node = nodes.current.get(id)
        if (node) selected.push(node)
      }
    }
    transformer.current?.nodes(selected)
    transformer.current?.getLayer()?.batchDraw()
  }, [enabled, nodes, objects, selection, transformer])

  function commitTransform() {
    const node = transformer.current?.nodes()[0]
    const state = store.getState()
    const object = state.objects.find(({ id }) => id === node?.id())
    if (!object || !node || object.type === 'stroke') return
    const changed = {
      ...object,
      x: node.x(),
      y: node.y(),
      rotation: node.rotation(),
      width: Math.max(12, object.width * node.scaleX()),
      height: Math.max(12, object.height * node.scaleY()),
    }
    node.scale({ x: 1, y: 1 })
    if (changed.type !== 'text') {
      state.replace(changed)
      return
    }
    const scale = textScale(changed)
    const stretchX = (scale.x * changed.width) / object.width
    const stretchY = (scale.y * changed.height) / object.height
    state.replace({ ...changed, data: { ...changed.data, stretchX, stretchY } })
  }

  return commitTransform
}
