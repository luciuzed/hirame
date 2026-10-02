import type Konva from 'konva'
import { Group, Image, Line, Rect, Text } from 'react-konva'
import type { CanvasObject, ImageObject } from '../../../packages/shared/canvas'
import { assetUrl } from '../workspaces/api'
import { LINE_HEIGHT, textScale } from './text-layout'
import { useImage } from './use-image'
import { VideoPreview } from './video-preview'

type ObjectEvents = {
  onDragStart: (event: Konva.KonvaEventObject<DragEvent>) => void
  onDragMove: (event: Konva.KonvaEventObject<DragEvent>) => void
  onDragEnd: (event: Konva.KonvaEventObject<DragEvent>) => void
}

function CanvasImage({ object }: { object: ImageObject }) {
  const image = useImage(assetUrl(object.data.assetId))
  if (!image) return <Rect width={object.width} height={object.height} fill="#e8eff7" cornerRadius={3} />
  return (
    <Image
      image={image}
      width={object.width}
      height={object.height}
      crop={object.data.crop}
      x={object.scaleX === -1 ? object.width : 0}
      y={object.scaleY === -1 ? object.height : 0}
      scaleX={object.scaleX}
      scaleY={object.scaleY}
    />
  )
}

function Content({
  object,
  fontFamily,
  isPlaying,
  onPlay,
}: {
  object: CanvasObject
  fontFamily: string
  isPlaying: boolean
  onPlay: () => void
}) {
  if (object.type === 'stroke')
    return (
      <Line
        points={object.data.points}
        stroke={object.data.color}
        strokeWidth={object.data.thickness}
        hitStrokeWidth={Math.max(8, object.data.thickness)}
        lineCap="round"
        lineJoin="round"
      />
    )
  if (object.type === 'image') return <CanvasImage object={object} />
  if (object.type === 'youtube')
    return <VideoPreview object={object} fontFamily={fontFamily} isPlaying={isPlaying} onPlay={onPlay} />
  const scale = textScale(object)
  return (
    <>
      <Rect width={object.width} height={object.height} fill="transparent" />
      <Text
        width={object.width / scale.x}
        scaleX={scale.x}
        scaleY={scale.y}
        text={object.data.text}
        fontFamily={fontFamily}
        fontSize={object.data.fontSize}
        lineHeight={LINE_HEIGHT}
        fill={object.data.color}
      />
    </>
  )
}

export function RenderObject({
  object,
  fontFamily,
  register,
  isPlaying,
  isEditing,
  isDraggable,
  onEdit,
  onPlay,
  events,
}: {
  object: CanvasObject
  fontFamily: string
  register: (node: Konva.Group | null) => void
  isPlaying: boolean
  isEditing: boolean
  isDraggable: boolean
  onEdit: () => void
  onPlay: () => void
  events: ObjectEvents
}) {
  return (
    <Group
      ref={register}
      id={object.id}
      name="canvas-object"
      x={object.x}
      y={object.y}
      rotation={object.rotation}
      width={object.width}
      height={object.height}
      draggable={isDraggable}
      visible={!isEditing}
      onDblClick={onEdit}
      onDblTap={onEdit}
      {...events}
    >
      <Content object={object} fontFamily={fontFamily} isPlaying={isPlaying} onPlay={onPlay} />
    </Group>
  )
}
