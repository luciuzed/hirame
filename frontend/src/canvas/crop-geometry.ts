import type { Crop, ImageObject } from '../../../packages/shared/canvas.ts'
import { clamp, type Point, type Size } from './geometry.ts'

export type CropHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se'

export function adjustCrop(crop: Crop, delta: Point, size: Size, handle: CropHandle): Crop {
  if (handle === 'move')
    return {
      ...crop,
      x: clamp(crop.x + delta.x, 0, size.width - crop.width),
      y: clamp(crop.y + delta.y, 0, size.height - crop.height),
    }
  const minimumWidth = Math.min(12, size.width)
  const minimumHeight = Math.min(12, size.height)
  const right = crop.x + crop.width
  const bottom = crop.y + crop.height
  const x = handle.endsWith('w') ? clamp(crop.x + delta.x, 0, right - minimumWidth) : crop.x
  const y = handle.startsWith('n') ? clamp(crop.y + delta.y, 0, bottom - minimumHeight) : crop.y
  const edgeX = handle.endsWith('e') ? clamp(right + delta.x, crop.x + minimumWidth, size.width) : right
  const edgeY = handle.startsWith('s')
    ? clamp(bottom + delta.y, crop.y + minimumHeight, size.height)
    : bottom
  return { x, y, width: edgeX - x, height: edgeY - y }
}

export function cropImage(object: ImageObject, crop: Crop | undefined, size: Size): ImageObject {
  const original = { x: 0, y: 0, ...size }
  const before = object.data.crop ?? original
  const after = crop ?? original
  const scaleX = object.width / before.width
  const scaleY = object.height / before.height
  const dx =
    (object.scaleX === 1 ? after.x - before.x : before.x + before.width - after.x - after.width) * scaleX
  const dy =
    (object.scaleY === 1 ? after.y - before.y : before.y + before.height - after.y - after.height) *
    scaleY
  const angle = (object.rotation * Math.PI) / 180
  return {
    ...object,
    x: object.x + dx * Math.cos(angle) - dy * Math.sin(angle),
    y: object.y + dx * Math.sin(angle) + dy * Math.cos(angle),
    width: after.width * scaleX,
    height: after.height * scaleY,
    data: { ...object.data, crop },
  }
}
