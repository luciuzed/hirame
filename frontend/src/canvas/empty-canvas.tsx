import illustration from '../assets/blank-canvas.svg'
import { Icon } from '../ui/icon'

export function EmptyCanvas({
  onText,
  onPaste,
  onCreate,
}: {
  onText?: () => void
  onPaste?: () => void
  onCreate?: () => void
}) {
  return (
    <div className="empty-canvas">
      <img src={illustration} alt="" width={136} height={88} />
      <h2>{onCreate ? 'Your workspaces' : 'A blank canvas'}</h2>
      <p>
        {onCreate
          ? 'Create a workspace to start collecting ideas.'
          : 'Add a note, paste an image, or sketch an idea.'}
      </p>
      <div className="empty-actions">
        {onCreate ? (
          <button type="button" className="primary-button" onClick={onCreate}>
            <Icon name="newWorkspace" size={17} /> New workspace
          </button>
        ) : (
          <>
            <button
              type="button"
              className="primary-button start-note"
              aria-keyshortcuts="T"
              onClick={onText}
            >
              <Icon name="note" size={16} /> Add a note <kbd aria-hidden="true">T</kbd>
            </button>
            <button type="button" className="secondary-button" onClick={onPaste}>
              <Icon name="clipboard" size={16} /> Paste
            </button>
          </>
        )}
      </div>
    </div>
  )
}
