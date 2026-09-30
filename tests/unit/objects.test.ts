import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canvasObject, objectBatch } from '../../packages/shared/canvas.ts'
import { makeStroke, youtubeVideoId } from '../../frontend/src/canvas/objects.ts'

test('YouTube URLs resolve only on supported hosts and with a valid ID', () => {
  const id = 'M7lc1UVf-VE'
  for (const url of [
    'https://youtu.be/' + id,
    'https://www.youtube.com/watch?v=' + id,
    'https://m.youtube.com/shorts/' + id,
  ])
    assert.equal(youtubeVideoId(url), id)

  assert.equal(youtubeVideoId('https://youtube.com.example.org/watch?v=' + id), undefined)
  assert.equal(youtubeVideoId('https://youtu.be/too-short'), undefined)
})

test('a freehand stroke keeps its path relative to the bounding frame', () => {
  const object = makeStroke([80, 10, 25, 125, 51, 110], '#6556cd', 4)
  assert.ok(object)
  assert.deepEqual([object.x, object.y, object.width, object.height], [25, 10, 55, 115])
  assert.deepEqual(object.data.points, [55, 0, 0, 115, 26, 100])
  assert.equal(canvasObject.safeParse(object).success, true)
})

test('strokes need a matching y coordinate for each x', () => {
  const stroke = makeStroke([0, 0, 20, 20], '#6556cd', 4)
  assert.ok(stroke)
  stroke.data.points.push(10)
  assert.equal(canvasObject.safeParse(stroke).success, false)
})

test('a deletion needs a valid object ID', () => {
  assert.equal(objectBatch.safeParse({ upserts: [], deletes: ['bad-id'] }).success, false)
})
