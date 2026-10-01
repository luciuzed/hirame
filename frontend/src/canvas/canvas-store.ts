import { createStore } from 'zustand'
import type { CanvasObject, Viewport, WorkspaceDetails } from '../../../packages/shared/canvas'
import { PRIMARY_COLOR } from '../config.ts'
import { translate, type Point } from './geometry.ts'
import { appendObjects, bringToFront } from './object-layers.ts'

export type Tool = 'select' | 'hand' | 'text' | 'brush'

interface CanvasState {
  objects: CanvasObject[]
  viewport: Viewport
  selection: string[]
  tool: Tool
  brush: { color: string; thickness: number }
  past: CanvasObject[][]
  future: CanvasObject[][]
  commit: (objects: CanvasObject[]) => void
  insert: (items: CanvasObject[]) => void
  replace: (item: CanvasObject) => void
  move: (positions: ReadonlyMap<string, Point>) => void
  setSelection: (ids: string[]) => void
  select: (id: string, toggle: boolean) => void
  setTool: (tool: Tool) => void
  setBrush: (settings: Partial<CanvasState['brush']>) => void
  setViewport: (viewport: Viewport) => void
  removeSelected: () => void
  bringSelectionToFront: () => void
  duplicate: (objects?: CanvasObject[]) => void
  undo: () => void
  redo: () => void
}

const HISTORY_LIMIT = 80
const DUPLICATE_OFFSET = { x: 16, y: 16 }

export function createCanvasStore(workspace: WorkspaceDetails) {
  return createStore<CanvasState>()((set, get) => ({
    objects: workspace.objects,
    viewport: workspace.viewport,
    selection: [],
    tool: 'select',
    brush: { color: PRIMARY_COLOR, thickness: 4 },
    past: [],
    future: [],
    commit(objects) {
      const current = get()
      const ids = new Set(objects.map((object) => object.id))
      set({
        objects,
        selection: current.selection.filter((id) => ids.has(id)),
        past: [...current.past.slice(-HISTORY_LIMIT + 1), current.objects],
        future: [],
      })
    },
    insert(items) {
      if (!items.length) return
      const { objects, commit } = get()
      commit(appendObjects(objects, items))
      set({ selection: items.map((object) => object.id) })
    },
    replace(item) {
      const { objects, commit } = get()
      commit(objects.map((object) => (object.id === item.id ? item : object)))
    },
    move(positions) {
      const { objects, commit } = get()
      commit(
        objects.map((object) => {
          const position = positions.get(object.id)
          return position ? { ...object, ...position } : object
        }),
      )
    },
    setSelection: (selection) => set({ selection }),
    select(id, toggle) {
      const { selection } = get()
      const selected = selection.includes(id)
      if (!toggle) {
        if (!selected) set({ selection: [id] })
        return
      }
      if (selected) {
        set({ selection: selection.filter((item) => item !== id) })
      } else {
        set({ selection: [...selection, id] })
      }
    },
    setTool: (tool) => set(tool === 'select' ? { tool } : { tool, selection: [] }),
    setBrush: (settings) => set(({ brush }) => ({ brush: { ...brush, ...settings } })),
    setViewport: (viewport) => set({ viewport }),
    removeSelected() {
      const { objects, selection, commit } = get()
      if (selection.length) commit(objects.filter((object) => !selection.includes(object.id)))
    },
    bringSelectionToFront() {
      const { objects, selection, commit } = get()
      const reordered = bringToFront(objects, selection)
      if (reordered !== objects) commit(reordered)
    },
    duplicate(items) {
      const { objects, selection, insert } = get()
      const originals = items ?? objects.filter((object) => selection.includes(object.id))
      const copies = originals.map((object) => ({
        ...translate(object, DUPLICATE_OFFSET),
        id: crypto.randomUUID(),
      }))
      insert(copies)
    },
    undo() {
      const { past, future, objects, selection } = get()
      const previous = past.at(-1)
      if (!previous) return
      set({
        objects: previous,
        past: past.slice(0, -1),
        future: [objects, ...future],
        selection: selection.filter((id) => previous.some((object) => object.id === id)),
      })
    },
    redo() {
      const { past, future, objects, selection } = get()
      const next = future[0]
      if (!next) return
      set({
        objects: next,
        past: [...past, objects],
        future: future.slice(1),
        selection: selection.filter((id) => next.some((object) => object.id === id)),
      })
    },
  }))
}

export type CanvasStore = ReturnType<typeof createCanvasStore>
