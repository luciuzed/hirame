import type { CanvasObject, Viewport } from '../../../packages/shared/canvas.ts'
import { CANVAS_SIZE, MAX_SCALE, MIN_SCALE } from '../config.ts'

export interface Point {
  x: number
  y: number
}
export interface Size {
  width: number
  height: number
}
export type Rect = Point & Size

const fitPadding = { x: 24, y: 76 }

export function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value))
}

export function fitScale(size: Size): number {
  const width = size.width - Math.min(2 * fitPadding.x, size.width / 2)
  const height = size.height - Math.min(2 * fitPadding.y, size.height / 2)
  return clamp(Math.min(width, height) / CANVAS_SIZE, MIN_SCALE, MAX_SCALE)
}

export function clampCanvasPoint(point: Point): Point {
  return { x: clamp(point.x, 0, CANVAS_SIZE), y: clamp(point.y, 0, CANVAS_SIZE) }
}

export function isOnCanvas(point: Point): boolean {
  return point.x >= 0 && point.y >= 0 && point.x <= CANVAS_SIZE && point.y <= CANVAS_SIZE
}

export function clampViewport(viewport: Viewport, size: Size): Viewport {
  const zoom = clamp(viewport.zoom, fitScale(size), MAX_SCALE)
  const halfWidth = Math.min(CANVAS_SIZE / 2, size.width / zoom / 2)
  const halfHeight = Math.min(CANVAS_SIZE / 2, size.height / zoom / 2)
  return {
    zoom,
    x: clamp(viewport.x, halfWidth, CANVAS_SIZE - halfWidth),
    y: clamp(viewport.y, halfHeight, CANVAS_SIZE - halfHeight),
  }
}

export function stageOffset(viewport: Viewport, size: Size): Point {
  return {
    x: size.width / 2 - viewport.x * viewport.zoom,
    y: size.height / 2 - viewport.y * viewport.zoom,
  }
}

export function screenToWorld(point: Point, viewport: Viewport, size: Size): Point {
  const offset = stageOffset(viewport, size)
  return { x: (point.x - offset.x) / viewport.zoom, y: (point.y - offset.y) / viewport.zoom }
}

export function zoomAt({
  viewport,
  size,
  point,
  scale,
}: {
  viewport: Viewport
  size: Size
  point: Point
  scale: number
}): Viewport {
  const zoom = clamp(scale, fitScale(size), MAX_SCALE)
  const anchor = screenToWorld(point, viewport, size)
  return clampViewport(
    {
      x: anchor.x - (point.x - size.width / 2) / zoom,
      y: anchor.y - (point.y - size.height / 2) / zoom,
      zoom,
    },
    size,
  )
}

export function moveViewport(viewport: Viewport, delta: Point, size: Size): Viewport {
  return clampViewport(
    { ...viewport, x: viewport.x - delta.x / viewport.zoom, y: viewport.y - delta.y / viewport.zoom },
    size,
  )
}

export function rectBetween(a: Point, b: Point): Rect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  }
}

export function touches(a: Rect, b: Rect): boolean {
  return a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y
}

export function translate(object: CanvasObject, delta: Point): CanvasObject {
  return {
    ...object,
    x: clamp(object.x + delta.x, 0, CANVAS_SIZE),
    y: clamp(object.y + delta.y, 0, CANVAS_SIZE),
  }
}
