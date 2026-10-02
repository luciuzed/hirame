import { useEffect, useState } from 'react'
import type { CanvasStore } from './canvas-store'
import type { ImageObject } from '../../../packages/shared/canvas'
import { isTextTarget } from './use-clipboard'

export function useCanvasKeys({
  store,
  zoom,
  fitView,
  editCrop,
  stopPlaying,
}: {
  store: CanvasStore
  zoom: (step: number) => void
  fitView: () => void
  editCrop: (object: ImageObject) => void
  stopPlaying: () => void
}): boolean {
  const [space, setSpace] = useState(false)

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || isTextTarget(event.target) || document.querySelector('dialog[open]'))
        return
      const state = store.getState()
      const key = event.key.toLowerCase()
      const selected = state.objects.find(
        (object) => state.selection.length === 1 && object.id === state.selection[0],
      )
      const consume = (action: () => void) => {
        event.preventDefault()
        action()
      }

      if (event.metaKey || event.ctrlKey) {
        if (key === 'a') consume(() => state.setSelection(state.objects.map((object) => object.id)))
        if (key === 'z') consume(event.shiftKey ? state.redo : state.undo)
        if (key === 'y') consume(state.redo)
        if (key === 'd') consume(() => state.duplicate())
        if (key === '+' || key === '=') consume(() => zoom(1))
        if (key === '-' || key === '_') consume(() => zoom(-1))
        return
      }
      if (key === ' ' && !(event.target instanceof HTMLButtonElement)) consume(() => setSpace(true))
      if (key === 'v') consume(() => state.setTool('select'))
      if (key === 't') consume(() => state.setTool('text'))
      if (key === '0') consume(fitView)
      if (key === 'b' && !event.repeat)
        consume(() => state.setTool(state.tool === 'brush' ? 'select' : 'brush'))
      if (key === 'delete' || key === 'backspace') consume(state.removeSelected)
      if (key === 'escape') {
        state.setTool('select')
        state.setSelection([])
        stopPlaying()
      }
      if (selected?.type !== 'image') return
      if (key === 'c') consume(() => editCrop(selected))
      if (key === 'h') {
        event.preventDefault()
        if (event.shiftKey) state.replace({ ...selected, scaleY: selected.scaleY === 1 ? -1 : 1 })
        else state.replace({ ...selected, scaleX: selected.scaleX === 1 ? -1 : 1 })
      }
    }

    const release = (event: KeyboardEvent) => {
      if (event.key === ' ') setSpace(false)
    }
    const reset = () => setSpace(false)
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', reset)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', reset)
    }
  }, [editCrop, fitView, stopPlaying, store, zoom])

  return space
}
