import { z } from 'zod'

export const CANVAS_SIZE = 10_000
export const MIN_SCALE = 0.001
export const MAX_SCALE = 8
export const INITIAL_SCALE = 2
export const MAX_Z_INDEX = 2_147_483_647

const color = z.string().regex(/^#[\da-f]{6}$/i)
const id = z.uuid()
const viewport = z.object({
  x: z.number().min(0).max(CANVAS_SIZE),
  y: z.number().min(0).max(CANVAS_SIZE),
  zoom: z.number().min(MIN_SCALE).max(MAX_SCALE),
})
export const initialViewport = { x: CANVAS_SIZE / 2, y: CANVAS_SIZE / 2, zoom: INITIAL_SCALE }
export const workspaceName = z.object({ name: z.string().trim().min(1).max(255) })
export const workspacePatch = workspaceName.partial().extend({ viewport: viewport.optional() })
export const workspaceSchema = workspaceName.extend({
  id,
  viewport,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

const crop = z.object({
  x: z.number().nonnegative(),
  y: z.number().nonnegative(),
  width: z.number().positive(),
  height: z.number().positive(),
})
const frame = z.object({
  id,
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
  rotation: z.number().default(0),
  scaleX: z.union([z.literal(1), z.literal(-1)]).default(1),
  scaleY: z.union([z.literal(1), z.literal(-1)]).default(1),
  zIndex: z.number().int().min(0).max(MAX_Z_INDEX).default(0),
})
const contentData = z.object({ foreground: z.boolean().optional() })
export const videoId = z.string().regex(/^[\w-]{11}$/)
export const canvasObject = z.discriminatedUnion('type', [
  frame.extend({
    type: z.literal('text'),
    data: contentData.extend({
      text: z.string().max(20_000),
      fontSize: z.number().min(8).max(240),
      color,
      stretchX: z.number().positive().optional(),
      stretchY: z.number().positive().optional(),
    }),
  }),
  frame.extend({
    type: z.literal('image'),
    data: contentData.extend({ assetId: id, crop: crop.optional() }),
  }),
  frame.extend({ type: z.literal('youtube'), data: contentData.extend({ videoId }) }),
  frame.extend({
    type: z.literal('stroke'),
    data: z.object({
      points: z
        .array(z.number())
        .min(4)
        .max(200_000)
        .refine((points) => points.length % 2 === 0),
      color,
      thickness: z.number().min(1).max(64),
    }),
  }),
])
export const workspaceDetails = workspaceSchema.extend({ objects: z.array(canvasObject) })
export const objectBatch = z.object({ upserts: z.array(canvasObject), deletes: z.array(id) })
export const assetSchema = z.object({
  id,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  url: z.string(),
})
export type Viewport = z.infer<typeof viewport>
export type Workspace = z.infer<typeof workspaceSchema>
export type WorkspaceDetails = z.infer<typeof workspaceDetails>
export type WorkspacePatch = z.infer<typeof workspacePatch>
export type CanvasObject = z.infer<typeof canvasObject>
export type ImageObject = Extract<CanvasObject, { type: 'image' }>
export type TextObject = Extract<CanvasObject, { type: 'text' }>
export type StrokeObject = Extract<CanvasObject, { type: 'stroke' }>
export type Crop = z.infer<typeof crop>
export type ObjectBatch = z.infer<typeof objectBatch>
export type Asset = z.infer<typeof assetSchema>
