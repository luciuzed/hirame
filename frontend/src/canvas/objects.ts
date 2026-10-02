import type {
  Asset,
  CanvasObject,
  StrokeObject,
  TextObject,
  Viewport,
} from '../../../packages/shared/canvas.ts'
import { DEFAULT_COLOR, DEFAULT_FONT_SIZE } from '../config.ts'
import type { Point, Size } from './geometry.ts'

function frame(position: Point, size: Size) {
  return {
    id: crypto.randomUUID(),
    ...position,
    ...size,
    rotation: 0,
    scaleX: 1 as const,
    scaleY: 1 as const,
    zIndex: 0,
  }
}

export function makeText(position: Point, text = ''): TextObject {
  return {
    ...frame(position, { width: 210, height: 36 }),
    type: 'text',
    data: { text: text.slice(0, 20_000), fontSize: DEFAULT_FONT_SIZE, color: DEFAULT_COLOR },
  }
}

export function makeCenteredNote(viewport: Viewport, size: Size): TextObject {
  const note = makeText({ x: 0, y: 0 })
  const availableWidth = Math.max(1, size.width - 40) / viewport.zoom
  note.width = Math.min(note.width, availableWidth)
  note.x = viewport.x - note.width / 2
  note.y = viewport.y - note.height / 2
  return note
}

export function makeImage(position: Point, asset: Asset): CanvasObject {
  const ratio = Math.min(1, 260 / asset.width, 200 / asset.height)
  return {
    ...frame(position, { width: asset.width * ratio, height: asset.height * ratio }),
    type: 'image',
    data: { assetId: asset.id },
  }
}

export function makeVideo(position: Point, videoId: string): CanvasObject {
  return { ...frame(position, { width: 232, height: 151 }), type: 'youtube', data: { videoId } }
}

export function makeStroke(
  points: number[],
  color: string,
  thickness: number,
): StrokeObject | undefined {
  if (points.length < 2) return undefined
  let left = Infinity
  let top = Infinity
  let right = -Infinity
  let bottom = -Infinity
  for (let index = 0; index < points.length; index += 2) {
    left = Math.min(left, points[index])
    right = Math.max(right, points[index])
    top = Math.min(top, points[index + 1])
    bottom = Math.max(bottom, points[index + 1])
  }
  const origin = { x: left, y: top }
  const relative = points.map((value, index) => value - (index % 2 ? top : left))
  if (relative.length === 2) relative.push(0.01, 0.01)
  return {
    ...frame(origin, { width: Math.max(1, right - left), height: Math.max(1, bottom - top) }),
    type: 'stroke',
    data: { color, thickness, points: relative },
  }
}

const youtubeHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'])
const videoPaths = new Set(['shorts', 'embed', 'live'])

export function youtubeVideoId(input: string): string | undefined {
  try {
    const hasProtocol = /^https?:\/\//i.test(input)
    const url = new URL(hasProtocol ? input : 'https://' + input)
    const [, path, slug] = url.pathname.split('/')
    let id: string | null | undefined

    if (url.hostname === 'youtu.be') {
      id = path
    } else if (youtubeHosts.has(url.hostname)) {
      if (path === 'watch') id = url.searchParams.get('v')
      if (videoPaths.has(path)) id = slug
    }

    if (id && /^[\w-]{11}$/.test(id)) return id
  } catch {
    return undefined
  }
}
