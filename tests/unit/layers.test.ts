import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MAX_Z_INDEX, canvasObject } from '../../packages/shared/canvas.ts'
import { makeText, makeStroke } from '../../frontend/src/canvas/objects.ts'
import { buildObjectBatch } from '../../frontend/src/canvas/object-batch.ts'
import { bringToFront, isForeground } from '../../frontend/src/canvas/object-layers.ts'

test('autosave sends changed and added objects with the IDs of removed objects', () => {
  const point = { x: 25, y: 50 }
  const removed = makeText(point, 'Removed')
  const retained = makeText(point, 'Retained')
  const edited = makeText(point, 'Edited')
  const changed = { ...edited, x: 39 }
  const added = makeText(point, 'Added')
  assert.deepEqual(buildObjectBatch([removed, retained, edited], [retained, changed, added]), {
    upserts: [changed, added],
    deletes: [removed.id],
  })
})

test('bringing a mixed selection forward preserves its visible order and compacts exhausted z-indices', () => {
  const lowerStroke = makeStroke([0, 0, 10, 10], '#406289', 4)
  const upperStroke = makeStroke([0, 10, 10, 0], '#406289', 4)
  assert.ok(lowerStroke && upperStroke)
  const note = { ...makeText({ x: 0, y: 0 }, 'A note'), zIndex: 2 }
  const objects = [{ ...lowerStroke, zIndex: 1 }, note, { ...upperStroke, zIndex: MAX_Z_INDEX }]
  const selection = [lowerStroke.id, note.id]
  const reordered = bringToFront(objects, selection)

  assert.deepEqual(
    reordered.map((object) => object.id),
    [upperStroke.id, note.id, lowerStroke.id],
  )
  assert.deepEqual(
    reordered.map((object) => object.zIndex),
    [1, 2, 3],
  )
  assert.equal(isForeground(note), false)
  const saved = reordered.map((object) => canvasObject.parse(object))
  assert.ok(saved.every(isForeground))
  assert.equal(bringToFront(reordered, selection), reordered)
})
