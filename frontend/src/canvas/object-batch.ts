import type { CanvasObject, ObjectBatch } from '../../../packages/shared/canvas.ts'

export function buildObjectBatch(previous: CanvasObject[], next: CanvasObject[]): ObjectBatch {
  const before = new Map(previous.map((object) => [object.id, object]))
  const after = new Set(next.map((object) => object.id))
  return {
    upserts: next.filter((object) => before.get(object.id) !== object),
    deletes: previous.filter((object) => !after.has(object.id)).map((object) => object.id),
  }
}
