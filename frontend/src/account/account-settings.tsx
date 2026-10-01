import { useMutation } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { passwordForm } from '../../../packages/shared/auth'
import { Modal } from '../ui/modal'
import { changePassword } from './account-api'

export function AccountSettings({
  username,
  onClose,
  onLogout,
}: {
  username: string
  onClose: () => void
  onLogout: () => Promise<void>
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(passwordForm),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })
  const update = useMutation({ mutationFn: changePassword, onSuccess: () => reset() })
  const exit = useMutation({ mutationFn: onLogout })
  const busy = update.isPending || exit.isPending

  return (
    <Modal title="Account settings" onClose={onClose}>
      <p className="modal-description">@{username}</p>
      <form
        className="account-password-form"
        onSubmit={handleSubmit(({ currentPassword, newPassword }) =>
          update.mutate({ currentPassword, newPassword }),
        )}
      >
        <label className="field">
          Current password
          <input
            {...register('currentPassword')}
            type="password"
            autoComplete="current-password"
            maxLength={128}
            aria-invalid={!!errors.currentPassword}
          />
        </label>
        {errors.currentPassword && (
          <p className="form-error" role="alert">
            {errors.currentPassword.message}
          </p>
        )}
        <label className="field">
          New password
          <input
            {...register('newPassword')}
            type="password"
            autoComplete="new-password"
            maxLength={128}
            aria-invalid={!!errors.newPassword}
          />
        </label>
        {errors.newPassword && (
          <p className="form-error" role="alert">
            {errors.newPassword.message}
          </p>
        )}
        <label className="field">
          Confirm new password
          <input
            {...register('confirmPassword')}
            type="password"
            autoComplete="new-password"
            maxLength={128}
            aria-invalid={!!errors.confirmPassword}
          />
        </label>
        {errors.confirmPassword && (
          <p className="form-error" role="alert">
            {errors.confirmPassword.message}
          </p>
        )}
        {update.error && (
          <p className="form-error" role="alert">
            {update.error.message}
          </p>
        )}
        {update.isSuccess && (
          <p className="account-success" role="status">
            Password changed.
          </p>
        )}
        <button type="submit" className="primary-button" disabled={busy}>
          {update.isPending ? 'Saving…' : 'Change password'}
        </button>
      </form>
      <div className="account-logout">
        {exit.error && (
          <p className="form-error" role="alert">
            {exit.error.message}
          </p>
        )}
        <button type="button" className="secondary-button" disabled={busy} onClick={() => exit.mutate()}>
          {exit.isPending ? 'Logging out…' : 'Log out'}
        </button>
      </div>
    </Modal>
  )
}
