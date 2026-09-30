import { MAX_Z_INDEX, type CanvasObject } from '../../../packages/shared/canvas.ts'

export function isForeground(object: CanvasObject): boolean {
  return object.type === 'stroke' || object.data.foreground === true
}

export function appendObjects(objects: CanvasObject[], additions: CanvasObject[]): CanvasObject[] {
  const top = objects.reduce((highest, object) => Math.max(highest, object.zIndex), 0)
  if (top + additions.length <= MAX_Z_INDEX) {
    return [...objects, ...additions.map((object, index) => ({ ...object, zIndex: top + index + 1 }))]
  }
  return [...objects, ...additions].map((object, index) => ({ ...object, zIndex: index + 1 }))
}

function promote<T extends CanvasObject>(object: T): T {
  return isForeground(object) ? object : { ...object, data: { ...object.data, foreground: true } }
}

export function bringToFront(objects: CanvasObject[], selection: string[]): CanvasObject[] {
  if (!selection.length) return objects
  const ids = new Set(selection)
  const foreground = objects.filter(isForeground)
  const moving = [
    ...objects.filter((object) => !isForeground(object) && ids.has(object.id)),
    ...foreground.filter((object) => ids.has(object.id)),
  ]
  if (!moving.length) return objects
  const front = foreground.slice(-moving.length)
  if (front.length === moving.length && front.every((object) => ids.has(object.id))) return objects
  return appendObjects(
    objects.filter((object) => !ids.has(object.id)),
    moving.map(promote),
  )
}
