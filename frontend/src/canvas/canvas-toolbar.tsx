import type { Tool } from './canvas-store'
import { IconButton } from '../ui/icon-button'

const tools = [
  { id: 'select', icon: 'mousePointer', label: 'Select (V)' },
  { id: 'hand', icon: 'hand', label: 'Pan (Space)' },
  { id: 'text', icon: 'type', label: 'Text (T)' },
  { id: 'brush', icon: 'brush', label: 'Brush (B)' },
] as const

export function CanvasToolbar({
  tool,
  onTool,
  onImage,
  onLink,
}: {
  tool: Tool
  onTool: (tool: Tool) => void
  onImage: () => void
  onLink: () => void
}) {
  return (
    <div className="canvas-toolbar floating-panel" role="toolbar" aria-label="Canvas tools">
      {tools.map(({ id, icon, label }) => (
        <IconButton
          key={id}
          icon={icon}
          size={19}
          label={label}
          title=""
          aria-pressed={tool === id}
          onClick={() => onTool(id)}
        />
      ))}
      <span className="toolbar-divider" />
      <IconButton icon="image" size={19} title="" label="Add image" onClick={onImage} />
      <IconButton icon="youtube" size={19} title="" label="Add YouTube link" onClick={onLink} />
    </div>
  )
}

export function CanvasControls({
  zoom,
  onZoom,
  onReset,
  onFit,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  canZoomIn,
  canZoomOut,
}: {
  zoom: number
  onZoom: (step: number) => void
  onReset: () => void
  onFit: () => void
  onUndo: () => void
  onRedo: () => void
  canUndo: boolean
  canRedo: boolean
  canZoomIn: boolean
  canZoomOut: boolean
}) {
  const percentage = zoom < 0.1 ? Math.round(zoom * 1000) / 10 : Math.round(zoom * 100)
  return (
    <div className="canvas-bottom">
      <div className="floating-panel zoom-controls" aria-label="Zoom">
        <IconButton
          icon="minus"
          size={18}
          label="Zoom out"
          disabled={!canZoomOut}
          onClick={() => onZoom(-1)}
        />
        <button
          type="button"
          className="zoom-value"
          title="Reset view"
          aria-label={`Reset view, currently ${percentage}%`}
          onClick={onReset}
        >
          {percentage}%
        </button>
        <IconButton
          icon="plus"
          size={18}
          label="Zoom in"
          disabled={!canZoomIn}
          onClick={() => onZoom(1)}
        />
        <IconButton icon="maximize" size={18} label="Fit entire canvas (0)" onClick={onFit} />
      </div>
      <div className="floating-panel history-controls" aria-label="History">
        <IconButton icon="undo" size={18} label="Undo" disabled={!canUndo} onClick={onUndo} />
        <IconButton icon="redo" size={18} label="Redo" disabled={!canRedo} onClick={onRedo} />
      </div>
    </div>
  )
}
