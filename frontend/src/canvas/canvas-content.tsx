import { useCallback, useRef, type CSSProperties, type RefObject } from 'react'
import { useStore } from 'zustand'
import type Konva from 'konva'
import { Layer, Line, Rect, Stage, Transformer } from 'react-konva'
import type { CanvasObject, TextObject } from '../../../packages/shared/canvas'
import { ACCENT_COLOR, CANVAS_SIZE, GRID_SPACING, INITIAL_SCALE } from '../config'
import type { CanvasStore } from './canvas-store'
import { stageOffset, type Point, type Size } from './geometry'
import { isForeground } from './object-layers'
import { RenderObject } from './render-object'
import { TextEditor } from './text-editor'
import { useCanvasFont } from './text-layout'
import { useCanvasGestures } from './use-canvas-gestures'
import { useDragObjects } from './use-drag-objects'
import { useTransform } from './use-transform'
import { VideoPlayer } from './video-player'

interface CanvasContentProps {
  store: CanvasStore
  size: Size
  space: boolean
  editing?: TextObject
  playing?: string
  pointerRef: RefObject<Point | undefined>
  onPlaceText: (point: Point) => void
  onEdit: (object: CanvasObject) => void
  onTextCommit: (text: string) => void
  onPlay: (id: string) => void
  onStop: () => void
}

export function CanvasContent(props: CanvasContentProps) {
  const { store, size, space, editing, playing, onPlaceText, onStop, pointerRef } = props
  const { objects, tool, brush, viewport, selection } = useStore(store)
  const fontFamily = useCanvasFont()
  const nodes = useRef(new Map<string, Konva.Group>())
  const transformer = useRef<Konva.Transformer>(null)
  const rememberPointer = useCallback(
    (point: Point) => {
      pointerRef.current = point
    },
    [pointerRef],
  )
  const { marquee, stroke, isPanning, ...gestures } = useCanvasGestures({
    size,
    store,
    nodes,
    space,
    placeText: onPlaceText,
    stopPlaying: onStop,
    rememberPointer,
  })
  const events = useDragObjects({ nodes, store, stopPlaying: onStop, transformer })
  const commitTransform = useTransform({
    transformer,
    nodes,
    selection,
    objects,
    store,
    enabled: !space && tool === 'select' && !editing,
  })
  const offset = stageOffset(viewport, size)
  const transformation = { ...offset, scaleX: viewport.zoom, scaleY: viewport.zoom }
  const gridLevel = 2 ** Math.round(Math.log2(viewport.zoom / INITIAL_SCALE))
  const dotSize = (GRID_SPACING * viewport.zoom) / gridLevel
  const center = CANVAS_SIZE / 2
  const home = viewport.zoom === INITIAL_SCALE && viewport.x === center && viewport.y === center
  const worldSize = CANVAS_SIZE * viewport.zoom
  const gridStyle = {
    left: offset.x,
    top: offset.y,
    width: worldSize,
    height: worldSize,
    '--grid-size': dotSize + 'px',
    backgroundPosition: `${(worldSize - size.width) / 2}px ${(worldSize - size.height) / 2}px`,
  } as CSSProperties
  const selected =
    selection.length === 1 ? objects.find((object) => object.id === selection[0]) : undefined
  const video = objects.find((object) => object.id === playing && object.type === 'youtube')
  let cursor = 'default'
  if (isPanning) cursor = 'grabbing'
  else if (space || tool === 'hand') cursor = 'grab'
  else if (tool === 'text') cursor = 'text'
  else if (tool === 'brush') cursor = 'crosshair'

  const isDraggable = tool === 'select' && !space && !isPanning

  function render(object: CanvasObject) {
    return (
      <RenderObject
        key={object.id}
        object={object}
        fontFamily={fontFamily}
        register={(node) => {
          if (node) nodes.current.set(object.id, node)
          else nodes.current.delete(object.id)
        }}
        events={events}
        isDraggable={isDraggable}
        isPlaying={object.id === playing}
        isEditing={object.id === editing?.id}
        onEdit={() => {
          if (isDraggable) props.onEdit(object)
        }}
        onPlay={() => {
          if (isDraggable) props.onPlay(object.id)
        }}
      />
    )
  }

  return (
    <div className="canvas-content" style={{ cursor }}>
      <div className="canvas-world" aria-hidden="true" data-home={home || undefined} style={gridStyle} />
      <Stage width={size.width} height={size.height} {...gestures}>
        <Layer {...transformation}>
          {objects.filter((object) => !isForeground(object)).map(render)}
        </Layer>
        <Layer {...transformation}>
          {objects.filter(isForeground).map(render)}
          {stroke.length > 2 && (
            <Line
              points={stroke}
              stroke={brush.color}
              strokeWidth={brush.thickness}
              lineJoin="round"
              lineCap="round"
              listening={false}
            />
          )}
        </Layer>
        <Layer>
          {marquee && (
            <Rect
              {...marquee}
              stroke={ACCENT_COLOR}
              strokeWidth={1}
              fill={ACCENT_COLOR + '20'}
              listening={false}
            />
          )}
          <Transformer
            ref={transformer}
            resizeEnabled={!!selected && selected.type !== 'stroke'}
            rotateEnabled={!!selected && selected.type !== 'stroke'}
            flipEnabled={false}
            keepRatio
            borderStroke={ACCENT_COLOR}
            anchorStroke={ACCENT_COLOR}
            anchorFill="#fff"
            anchorSize={8}
            anchorCornerRadius={2}
            rotateAnchorOffset={25}
            boundBoxFunc={(oldBox, box) => (box.width < 24 || box.height < 24 ? oldBox : box)}
            onTransformStart={onStop}
            onTransformEnd={commitTransform}
          />
        </Layer>
      </Stage>
      {video?.type === 'youtube' && (
        <VideoPlayer object={video} size={size} viewport={viewport} onClose={onStop} />
      )}
      {editing && (
        <TextEditor
          key={editing.id}
          object={editing}
          fontFamily={fontFamily}
          size={size}
          viewport={viewport}
          onCommit={props.onTextCommit}
        />
      )}
    </div>
  )
}
