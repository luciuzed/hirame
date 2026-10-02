import type { CanvasObject, ImageObject } from '../../../packages/shared/canvas'
import { IconButton } from '../ui/icon-button'
import type { Size } from './geometry'
import { fitText } from './text-layout'
import { useInspectorPosition } from './use-inspector-position'

export function ObjectInspector({
  canvasSize,
  selection,
  object,
  onReplace,
  onCrop,
  onBringToFront,
  onDuplicate,
  onDelete,
}: {
  canvasSize: Size
  selection: number
  object?: CanvasObject
  onReplace: (object: CanvasObject) => void
  onCrop: (object: ImageObject) => void
  onBringToFront: () => void
  onDuplicate: () => void
  onDelete: () => void
}) {
  const { panelRef, style, dragHandlers, onKeyDown } = useInspectorPosition(canvasSize)
  const labels = { text: 'Text', image: 'Image', youtube: 'Video', stroke: 'Stroke' }
  const title = object ? labels[object.type] : selection + ' objects'

  function updateFontSize(event: React.FocusEvent<HTMLInputElement>) {
    if (object?.type !== 'text') return
    const field = event.currentTarget
    const fontSize = Number(field.value)
    if (fontSize >= 8 && fontSize <= 240 && fontSize !== object.data.fontSize) {
      onReplace(fitText({ ...object, data: { ...object.data, fontSize } }))
    } else {
      field.value = String(object.data.fontSize)
    }
  }

  return (
    <section
      ref={panelRef}
      style={style}
      className="floating-panel inspector selection-inspector"
      aria-label="Selection settings"
    >
      <div className="inspector-heading" {...dragHandlers}>
        <h2>{title}</h2>
        <IconButton
          icon="gripHorizontal"
          label="Move selection panel"
          size={16}
          onKeyDown={onKeyDown}
          aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
        />
      </div>
      {object?.type === 'text' && (
        <>
          <label className="field inspector-field">
            Font size
            <input
              type="number"
              min="8"
              max="240"
              defaultValue={object.data.fontSize}
              key={object.id + object.data.fontSize}
              onBlur={updateFontSize}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur()
              }}
            />
          </label>
          <label className="field inspector-field">
            Color
            <input
              type="color"
              value={object.data.color}
              aria-label="Text color"
              onChange={(event) =>
                onReplace({ ...object, data: { ...object.data, color: event.currentTarget.value } })
              }
            />
          </label>
        </>
      )}
      {object?.type === 'image' && (
        <div className="inspector-actions">
          <IconButton icon="crop" label="Crop image (C)" onClick={() => onCrop(object)} />
          <IconButton
            icon="flipHorizontal"
            label="Flip horizontally (H)"
            aria-pressed={object.scaleX === -1}
            onClick={() => onReplace({ ...object, scaleX: object.scaleX === 1 ? -1 : 1 })}
          />
          <IconButton
            icon="flipVertical"
            label="Flip vertically (Shift + H)"
            aria-pressed={object.scaleY === -1}
            onClick={() => onReplace({ ...object, scaleY: object.scaleY === 1 ? -1 : 1 })}
          />
        </div>
      )}
      <div className="inspector-actions">
        <IconButton icon="bringToFront" label="Bring to front" onClick={onBringToFront} />
        <IconButton icon="copy" label="Duplicate selection" onClick={onDuplicate} />
        <IconButton icon="trash" label="Delete selection" onClick={onDelete} />
      </div>
    </section>
  )
}
