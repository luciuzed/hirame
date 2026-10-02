import { useEffect } from 'react'
import { z } from 'zod'
import { canvasObject, type CanvasObject } from '../../../packages/shared/canvas'
import { assetUrl, uploadImage } from '../workspaces/api'
import type { CanvasStore } from './canvas-store'
import type { Point } from './geometry'
import { makeImage, makeText, makeVideo, youtubeVideoId } from './objects'
import { fitText } from './text-layout'

const MIME = 'application/x-hirame-objects+json'
const clipboardSchema = z.object({ workspaceId: z.uuid(), objects: z.array(canvasObject) })
type ClipboardSelection = z.infer<typeof clipboardSchema>
let latestCopy: { plain: string; selection: ClipboardSelection } | undefined

export function isTextTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || !!target.closest('input, textarea, select'))
  )
}

async function copyImage(id: string, workspaceId: string) {
  const response = await fetch(assetUrl(id), { credentials: 'include' })
  if (!response.ok) throw new Error('The copied image is unavailable.')
  const blob = await response.blob()
  const file = new File([blob], 'image.webp', { type: blob.type })
  const asset = await uploadImage(workspaceId, file)
  return asset.id
}

async function moveImages(selection: ClipboardSelection, workspaceId: string): Promise<CanvasObject[]> {
  if (selection.workspaceId === workspaceId) return selection.objects
  // Crops of the same upload can share one copy in the new workspace.
  const transfers = new Map<string, Promise<string>>()
  async function transfer(object: CanvasObject): Promise<CanvasObject> {
    if (object.type !== 'image') return object
    const id = object.data.assetId
    let pending = transfers.get(id)
    if (!pending) {
      pending = copyImage(id, workspaceId)
      transfers.set(id, pending)
    }
    return { ...object, data: { ...object.data, assetId: await pending } }
  }
  return Promise.all(selection.objects.map(transfer))
}

function readSelection(data: DataTransfer): ClipboardSelection | undefined {
  const value = data.getData(MIME)
  if (value) {
    try {
      const result = clipboardSchema.safeParse(JSON.parse(value))
      if (result.success) return result.data
    } catch {
      return undefined
    }
  }
  if (latestCopy?.plain === data.getData('text/plain')) return latestCopy.selection
  return undefined
}

export function useClipboard({
  store,
  workspaceId,
  position,
  onError,
  isCurrent,
}: {
  store: CanvasStore
  workspaceId: string
  position: () => Point
  onError: (message: string) => void
  isCurrent: () => boolean
}) {
  function addText(text: string, point = position()) {
    if (!text.trim()) return
    const id = youtubeVideoId(text.trim())
    const state = store.getState()
    state.setTool('select')
    state.insert([id ? makeVideo(point, id) : fitText(makeText(point, text))])
  }

  async function addImage(file: File, point = position()) {
    try {
      const asset = await uploadImage(workspaceId, file)
      if (!isCurrent()) return
      const state = store.getState()
      state.setTool('select')
      state.insert([makeImage(point, asset)])
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Could not add the image.')
    }
  }

  async function pasteSelection(selection: ClipboardSelection) {
    try {
      const objects = await moveImages(selection, workspaceId)
      if (!isCurrent()) return
      const state = store.getState()
      state.setTool('select')
      state.duplicate(objects)
    } catch {
      onError('Could not paste the copied objects.')
    }
  }

  async function readClipboard() {
    try {
      const data = await navigator.clipboard.read()
      for (const item of data) {
        const image = item.types.find((type) => type.startsWith('image/'))
        if (image) {
          const blob = await item.getType(image)
          await addImage(new File([blob], 'clipboard-image', { type: image }))
          return
        }
        if (!item.types.includes('text/plain')) continue
        const text = await (await item.getType('text/plain')).text()
        if (latestCopy?.plain === text) {
          await pasteSelection(latestCopy.selection)
        } else if (isCurrent()) addText(text)
        return
      }
      onError('The clipboard does not contain text or an image.')
    } catch {
      onError('Use Ctrl or ⌘ + V to paste from the clipboard.')
    }
  }

  useEffect(() => {
    function onCopy(event: ClipboardEvent) {
      const data = event.clipboardData
      if (!data || isTextTarget(event.target) || document.querySelector('dialog[open]')) return
      const { objects, selection } = store.getState()
      const selected = objects.filter((object) => selection.includes(object.id))
      if (!selected.length) return
      event.preventDefault()
      const payload = { workspaceId, objects: selected }
      const single = selected.length === 1 ? selected[0] : undefined
      const plain =
        single?.type === 'text'
          ? single.data.text
          : 'Hirame canvas objects (' + crypto.randomUUID() + ')'
      data.setData(MIME, JSON.stringify(payload))
      data.setData('text/plain', plain)
      latestCopy = { plain, selection: payload }
    }

    function onPaste(event: ClipboardEvent) {
      const data = event.clipboardData
      if (!data || isTextTarget(event.target) || document.querySelector('dialog[open]')) return
      const selection = readSelection(data)
      if (selection) {
        event.preventDefault()
        void pasteSelection(selection)
        return
      }
      const image = Array.from(data.items)
        .find((item) => item.kind === 'file' && item.type.startsWith('image/'))
        ?.getAsFile()
      const text = data.getData('text/plain')
      if (!image && !text) return
      event.preventDefault()
      if (image) void addImage(image)
      else addText(text)
    }

    window.addEventListener('copy', onCopy)
    window.addEventListener('paste', onPaste)
    return () => {
      window.removeEventListener('copy', onCopy)
      window.removeEventListener('paste', onPaste)
    }
  })

  return { addImage, addText, readClipboard }
}
