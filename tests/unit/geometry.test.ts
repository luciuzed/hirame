import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CANVAS_SIZE, initialViewport } from '../../packages/shared/canvas.ts'
import { adjustCrop } from '../../frontend/src/canvas/crop-geometry.ts'
import {
  clampViewport,
  fitScale,
  screenToWorld,
  stageOffset,
  zoomAt,
} from '../../frontend/src/canvas/geometry.ts'

test('zoom preserves the world point below the cursor and respects the limits', () => {
  const size = { width: 1200, height: 800 }
  const point = { x: 307, y: 140 }
  const viewport = zoomAt({ viewport: initialViewport, size, point, scale: 99 })
  assert.equal(viewport.zoom, 8)
  assert.deepEqual(screenToWorld(point, viewport, size), screenToWorld(point, initialViewport, size))
  assert.deepEqual(clampViewport({ x: 0, y: 99_000, zoom: 2 }, size), { x: 300, y: 9800, zoom: 2 })
})

test('a crop stays within the original image while moving and resizing', () => {
  const size = { width: 400, height: 250 }
  const crop = { x: 50, y: 40, width: 300, height: 150 }
  assert.deepEqual(adjustCrop(crop, { x: 200, y: -200 }, size, 'move'), {
    x: 100,
    y: 0,
    width: 300,
    height: 150,
  })
  assert.deepEqual(adjustCrop(crop, { x: 400, y: 400 }, size, 'nw'), {
    x: 338,
    y: 178,
    width: 12,
    height: 12,
  })
})

test('the lowest zoom fits the entire world inside a rectangular viewport', () => {
  const size = { width: 1040, height: 770 }
  const viewport = zoomAt({ viewport: initialViewport, size, point: { x: 0, y: 0 }, scale: 0 })
  const offset = stageOffset(viewport, size)
  assert.equal(viewport.zoom, fitScale(size))
  assert.equal(viewport.x, CANVAS_SIZE / 2)
  assert.equal(viewport.y, CANVAS_SIZE / 2)
  assert.equal(offset.y, 76)
  assert.equal(offset.y + CANVAS_SIZE * viewport.zoom, size.height - 76)
  assert.ok(offset.x >= 24)
})
