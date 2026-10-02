import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import {
  initialViewport,
  type CanvasObject,
  type Crop,
  type ImageObject,
  type TextObject,
} from '../../../packages/shared/canvas'
import { cropImage } from './crop-geometry'
import type { CanvasStore, Tool } from './canvas-store'
import {
  clampCanvasPoint,
  clampViewport,
  fitScale,
  screenToWorld,
  zoomAt,
  type Point,
  type Size,
} from './geometry'
import { makeCenteredNote, makeText } from './objects'
import { fitText } from './text-layout'
import { useCanvasKeys } from './use-canvas-keys'
import { useClipboard } from './use-clipboard'

export function useEditorActions(store: CanvasStore, size: Size, workspaceId: string) {
  const [editing, setEditing] = useState<TextObject>()
  const [cropping, setCropping] = useState<ImageObject>()
  const [playing, setPlaying] = useState<string>()
  const [addingLink, setAddingLink] = useState(false)
  const [message, setMessage] = useState<string>()
  const pointer = useRef<Point>(undefined)
  const isMounted = useRef(true)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useLayoutEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
      clearTimeout(timer.current)
    }
  }, [])

  const notify = useCallback((next: string) => {
    if (!isMounted.current) return
    clearTimeout(timer.current)
    setMessage(next)
    timer.current = setTimeout(() => setMessage(undefined), 4500)
  }, [])

  function position() {
    const center = { x: size.width / 2, y: size.height / 2 }
    return clampCanvasPoint(screenToWorld(pointer.current ?? center, store.getState().viewport, size))
  }

  const clipboard = useClipboard({
    store,
    workspaceId,
    position,
    onError: notify,
    isCurrent: () => isMounted.current,
  })

  const stopPlaying = useCallback(() => setPlaying(undefined), [])
  const zoom = useCallback(
    (step: number) => {
      const state = store.getState()
      state.setViewport(
        zoomAt({
          viewport: state.viewport,
          size,
          point: { x: size.width / 2, y: size.height / 2 },
          scale: state.viewport.zoom * 1.2 ** step,
        }),
      )
    },
    [size, store],
  )

  const fitView = useCallback(() => {
    store.getState().setViewport({ ...initialViewport, zoom: fitScale(size) })
  }, [size, store])

  useLayoutEffect(() => {
    const { viewport, setViewport } = store.getState()
    const clamped = clampViewport(viewport, size)
    if (viewport.x !== clamped.x || viewport.y !== clamped.y || viewport.zoom !== clamped.zoom)
      setViewport(clamped)
  }, [size, store])

  const editCrop = useCallback(
    (object: ImageObject) => {
      setCropping(object)
      stopPlaying()
    },
    [stopPlaying],
  )

  const space = useCanvasKeys({ store, zoom, fitView, editCrop, stopPlaying })

  function chooseTool(tool: Tool) {
    store.getState().setTool(tool)
    stopPlaying()
  }

  function placeText(point?: Point) {
    chooseTool('select')
    setEditing(point ? makeText(point) : makeCenteredNote(store.getState().viewport, size))
  }

  function editObject(object: CanvasObject) {
    if (object.type === 'image') editCrop(object)
    if (object.type === 'text') setEditing(object)
  }

  function commitText(text: string) {
    if (!editing) return
    setEditing(undefined)
    const state = store.getState()
    const existing = state.objects.some((object) => object.id === editing.id)
    if (text === editing.data.text) return
    if (text.trim()) {
      const object = fitText({ ...editing, data: { ...editing.data, text } })
      if (existing) state.replace(object)
      else state.insert([object])
    } else if (existing) state.commit(state.objects.filter((object) => object.id !== editing.id))
  }

  function commitCrop(crop: Crop | undefined, originalSize: Size) {
    if (!cropping) return
    const previous = cropping.data.crop
    const unchanged =
      previous?.x === crop?.x &&
      previous?.y === crop?.y &&
      previous?.width === crop?.width &&
      previous?.height === crop?.height
    if (!unchanged) store.getState().replace(cropImage(cropping, crop, originalSize))
    setCropping(undefined)
  }

  return {
    editing,
    cropping,
    playing,
    addingLink,
    message,
    pointer,
    space,
    zoom,
    fitView,
    chooseTool,
    placeText,
    editObject,
    commitText,
    editCrop,
    commitCrop,
    setCropping,
    setPlaying,
    stopPlaying,
    setAddingLink,
    resetView: () => store.getState().setViewport(clampViewport(initialViewport, size)),
    ...clipboard,
  }
}
