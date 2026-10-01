import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { workspaceName, type Workspace } from '../../../packages/shared/canvas'
import { Modal } from '../ui/modal'

export function WorkspaceDialog({
  workspace,
  isDeleting,
  onClose,
  onSave,
  error,
  busy,
}: {
  workspace?: Workspace
  isDeleting: boolean
  onClose: () => void
  onSave: (name: string) => void
  error?: string
  busy: boolean
}) {
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(workspaceName),
    defaultValues: { name: workspace?.name ?? '' },
  })
  let title = 'New workspace'
  let submit = 'Create workspace'
  if (isDeleting) {
    title = 'Delete workspace?'
    submit = 'Delete workspace'
  } else if (workspace) {
    title = 'Rename workspace'
    submit = 'Save name'
  }

  function deleteWorkspace(event: React.FormEvent) {
    event.preventDefault()
    onSave('')
  }

  const saveName = handleSubmit(({ name }) => onSave(name))
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={isDeleting ? deleteWorkspace : saveName}>
        {isDeleting ? (
          <p className="modal-description">
            “{workspace?.name}” and its contents will be permanently deleted.
          </p>
        ) : (
          <label className="field">
            Workspace name
            <input autoFocus autoComplete="off" placeholder="e.g. Studio ideas" {...register('name')} />
          </label>
        )}
        {formState.errors.name && (
          <p className="form-error" role="alert">
            Enter a name between 1 and 255 characters.
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className={isDeleting ? 'danger-button' : 'primary-button'}
            disabled={busy}
          >
            {busy ? 'Working…' : submit}
          </button>
        </div>
      </form>
    </Modal>
  )
}
