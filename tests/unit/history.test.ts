import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initialViewport } from '../../packages/shared/canvas.ts'
import { createCanvasStore } from '../../frontend/src/canvas/canvas-store.ts'
import { makeText } from '../../frontend/src/canvas/objects.ts'

function openBoard() {
  const time = new Date().toISOString()
  return createCanvasStore({
    id: crypto.randomUUID(),
    name: 'Cards',
    viewport: initialViewport,
    createdAt: time,
    updatedAt: time,
    objects: [],
  }).getState
}

test('duplicating a note selects the copy and leaves the original in place', () => {
  const board = openBoard()
  const note = makeText({ x: 5, y: 10 }, 'Paper')
  board().insert([note])
  board().duplicate()

  const [original, copy] = board().objects
  assert.equal(original.id, note.id)
  assert.notEqual(copy.id, note.id)
  assert.deepEqual(board().selection, [copy.id])
  assert.equal(copy.x, original.x + 16)
})

test('undo restores a deleted note and redo removes it again', () => {
  const board = openBoard()
  const note = makeText({ x: 20, y: 25 }, 'Ink')
  board().insert([note])
  board().removeSelected()
  board().undo()

  assert.equal(board().objects[0].id, note.id)
  board().redo()
  assert.equal(board().objects.length, 0)
})

test('the most recent 80 edits can be undone', () => {
  const board = openBoard()
  for (let x = 0; x < 81; x++) board().insert([makeText({ x, y: 0 }, 'Card')])

  for (let i = 0; i < 81; i++) board().undo()
  assert.equal(board().objects.length, 1)
})
