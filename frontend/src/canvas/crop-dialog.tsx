import { arrowMovement } from './arrow-movement'
import { useRef, useState, type PointerEvent } from 'react'
import type { Crop, ImageObject } from '../../../packages/shared/canvas'
import { Modal } from '../ui/modal'
import { assetUrl } from '../workspaces/api'
import { adjustCrop, type CropHandle } from './crop-geometry'
import type { Point, Size } from './geometry'

const handles = { nw: 'Top left', ne: 'Top right', sw: 'Bottom left', se: 'Bottom right' } as const

export function CropDialog({
  object,
  onClose,
  onSave,
}: {
  object: ImageObject
  onClose: () => void
  onSave: (crop: Crop | undefined, size: Size) => void
}) {
  const [crop, setCrop] = useState(object.data.crop)
  const [size, setSize] = useState<Size>()
  const [hasError, setError] = useState(false)
  const image = useRef<HTMLImageElement>(null)
  const drag = useRef<{ handle: CropHandle; point: Point; source: Crop } | undefined>(undefined)
  const full = size && { x: 0, y: 0, ...size }
  const selected = crop ?? full

  function start(event: PointerEvent<HTMLElement>, handle: CropHandle) {
    if (!selected) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { handle, point: { x: event.clientX, y: event.clientY }, source: selected }
  }

  function move(event: PointerEvent<HTMLElement>) {
    const active = drag.current
    const bounds = image.current?.getBoundingClientRect()
    if (!active || !bounds || !size) return
    const delta = {
      x: ((event.clientX - active.point.x) * size.width) / bounds.width,
      y: ((event.clientY - active.point.y) * size.height) / bounds.height,
    }
    setCrop(adjustCrop(active.source, delta, size, active.handle))
  }

  function apply() {
    if (!selected || !size) return
    onSave(selected.width === size.width && selected.height === size.height ? undefined : selected, size)
  }

  function handleKey(event: React.KeyboardEvent, handle: CropHandle) {
    if (!selected || !size) return
    const step = event.shiftKey ? 10 : 1
    const move = arrowMovement(event.key, step)
    if (!move) return
    const { x, y } = move
    event.preventDefault()
    setCrop(adjustCrop(selected, { x, y }, size, handle))
  }

  return (
    <Modal title="Crop image" onClose={onClose} onEnter={apply} wide>
      <div>
        <p className="modal-description">
          Drag inside the selection to move it, or drag a corner to resize.
        </p>
        <div
          className="crop-surface"
          onPointerMove={move}
          onPointerUp={() => {
            drag.current = undefined
          }}
          onPointerCancel={() => {
            drag.current = undefined
          }}
        >
          <img
            ref={image}
            src={assetUrl(object.data.assetId)}
            alt="Original image to crop"
            draggable={false}
            onError={() => setError(true)}
            onLoad={({ currentTarget }) => {
              setSize({ width: currentTarget.naturalWidth, height: currentTarget.naturalHeight })
            }}
          />
          {size && selected && (
            <div
              className="crop-selection"
              style={{
                left: (selected.x / size.width) * 100 + '%',
                top: (selected.y / size.height) * 100 + '%',
                width: (selected.width / size.width) * 100 + '%',
                height: (selected.height / size.height) * 100 + '%',
              }}
              onPointerDown={(event) => start(event, 'move')}
            >
              <button
                type="button"
                className="crop-move"
                aria-label="Move crop selection with arrow keys"
                onKeyDown={(event) => handleKey(event, 'move')}
              />
              {(['nw', 'ne', 'sw', 'se'] as const).map((handle) => (
                <button
                  key={handle}
                  className={'crop-handle ' + handle}
                  type="button"
                  aria-label={handles[handle] + ' crop handle'}
                  onPointerDown={(event) => start(event, handle)}
                  onKeyDown={(event) => handleKey(event, handle)}
                />
              ))}
            </div>
          )}
        </div>
        {hasError && (
          <p className="form-error" role="alert">
            The original image could not be loaded.
          </p>
        )}
        <div className="modal-actions">
          <button
            type="button"
            className="secondary-button pushed"
            onClick={() => setCrop(undefined)}
            disabled={!crop}
          >
            Reset crop
          </button>
          <button type="button" className="secondary-button" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="primary-button" onClick={apply} disabled={!size}>
            Apply crop
          </button>
        </div>
      </div>
    </Modal>
  )
}
