import { useRef, useState } from 'react'
import { useStore } from 'zustand'
import type { WorkspaceDetails } from '../../../packages/shared/canvas'
import { MAX_SCALE } from '../config'
import { WorkspaceHeader, type WorkspaceControls } from '../workspaces/workspace-header'
import { BrushPanel } from './brush-panel'
import { CanvasContent } from './canvas-content'
import { createCanvasStore } from './canvas-store'
import { CanvasControls, CanvasToolbar } from './canvas-toolbar'
import { CropDialog } from './crop-dialog'
import { EmptyCanvas } from './empty-canvas'
import { clampCanvasPoint, fitScale, screenToWorld } from './geometry'
import { LinkDialog } from './link-dialog'
import { ObjectInspector } from './object-inspector'
import { useAutosave } from './use-autosave'
import { useCanvasSize } from './use-canvas-size'
import { useEditorActions } from './use-editor-actions'

export function WorkspaceEditor({
  accountId,
  workspace,
  controls,
}: {
  accountId: string
  workspace: WorkspaceDetails
  controls: WorkspaceControls
}) {
  const [store] = useState(() => createCanvasStore(workspace))
  const { status, retry } = useAutosave(store, workspace, accountId)
  const canvas = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const size = useCanvasSize(canvas)
  const state = useStore(store)
  const actions = useEditorActions(store, size, workspace.id)
  const selected =
    state.selection.length === 1
      ? state.objects.find((object) => object.id === state.selection[0])
      : undefined
  const isEmpty = !state.objects.length && state.tool === 'select' && !actions.editing

  function bringToFront() {
    actions.stopPlaying()
    state.bringSelectionToFront()
  }

  function dropImage(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault()
    const image = Array.from(event.dataTransfer.files).find((file) => file.type.startsWith('image/'))
    const bounds = event.currentTarget.getBoundingClientRect()
    const point = screenToWorld(
      { x: event.clientX - bounds.left, y: event.clientY - bounds.top },
      state.viewport,
      size,
    )
    if (image) void actions.addImage(image, clampCanvasPoint(point))
  }

  function chooseImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (file) void actions.addImage(file)
  }

  return (
    <>
      <WorkspaceHeader workspace={workspace} controls={controls} status={status} onRetry={retry} />
      <div
        ref={canvas}
        className="workspace-canvas"
        role="region"
        aria-label="Canvas"
        tabIndex={0}
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes('Files')) event.preventDefault()
        }}
        onDrop={dropImage}
      >
        <CanvasContent
          store={store}
          size={size}
          editing={actions.editing}
          space={actions.space}
          playing={actions.playing}
          pointerRef={actions.pointer}
          onPlaceText={actions.placeText}
          onEdit={actions.editObject}
          onTextCommit={actions.commitText}
          onPlay={actions.setPlaying}
          onStop={actions.stopPlaying}
        />
        {isEmpty && (
          <EmptyCanvas onText={() => actions.placeText()} onPaste={actions.readClipboard} />
        )}
        <CanvasToolbar
          tool={state.tool}
          onTool={actions.chooseTool}
          onImage={() => input.current?.click()}
          onLink={() => actions.setAddingLink(true)}
        />
        {state.tool === 'text' && !actions.editing && (
          <div className="canvas-tool-hint">
            Click anywhere to add text <kbd>Esc</kbd>
          </div>
        )}
        {state.tool === 'brush' && <BrushPanel brush={state.brush} onChange={state.setBrush} />}
        {state.tool === 'select' && state.selection.length > 0 && !actions.editing && (
          <ObjectInspector
            canvasSize={size}
            selection={state.selection.length}
            object={selected}
            onReplace={state.replace}
            onCrop={actions.editCrop}
            onDuplicate={() => state.duplicate()}
            onDelete={state.removeSelected}
            onBringToFront={bringToFront}
          />
        )}
        <CanvasControls
          zoom={state.viewport.zoom}
          onZoom={actions.zoom}
          onReset={actions.resetView}
          onFit={actions.fitView}
          onUndo={state.undo}
          onRedo={state.redo}
          canUndo={!!state.past.length}
          canRedo={!!state.future.length}
          canZoomIn={state.viewport.zoom < MAX_SCALE}
          canZoomOut={state.viewport.zoom > fitScale(size)}
        />
        {actions.message && (
          <p role="status" className="canvas-toast floating-panel">
            {actions.message}
          </p>
        )}
        <input
          ref={input}
          hidden
          type="file"
          aria-label="Image file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/heif,image/tiff"
          onChange={chooseImage}
        />
      </div>
      {actions.cropping && (
        <CropDialog
          key={actions.cropping.id}
          object={actions.cropping}
          onSave={actions.commitCrop}
          onClose={() => actions.setCropping(undefined)}
        />
      )}
      {actions.addingLink && (
        <LinkDialog
          onClose={() => actions.setAddingLink(false)}
          onSave={(url) => {
            actions.addText(url)
            actions.setAddingLink(false)
          }}
        />
      )}
    </>
  )
}
