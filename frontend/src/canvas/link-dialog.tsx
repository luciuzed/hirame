import { useState } from 'react'
import { Modal } from '../ui/modal'
import { youtubeVideoId } from './objects'

export function LinkDialog({ onClose, onSave }: { onClose: () => void; onSave: (url: string) => void }) {
  const [error, setError] = useState(false)
  function submitLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('url')
    if (typeof value === 'string' && youtubeVideoId(value.trim())) onSave(value)
    else setError(true)
  }

  return (
    <Modal title="Add a YouTube video" onClose={onClose}>
      <form onSubmit={submitLink}>
        <label className="field">
          YouTube link
          <input
            autoFocus
            name="url"
            autoComplete="off"
            type="text"
            inputMode="url"
            placeholder="https://youtu.be/…"
            required
            onChange={() => setError(false)}
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            Enter a valid YouTube video or Shorts link.
          </p>
        )}
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary-button">
            Add video
          </button>
        </div>
      </form>
    </Modal>
  )
}
