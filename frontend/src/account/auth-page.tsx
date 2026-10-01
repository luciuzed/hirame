import { useMutation } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { loginInput, registerForm, type Account } from '../../../packages/shared/auth'
import { BrandMark } from '../ui/brand-mark'
import { login, registerAccount } from './account-api'

const loginForm = loginInput.extend({ confirmPassword: z.string() })

export function AuthPage({
  isRegistration,
  onSuccess,
}: {
  isRegistration: boolean
  onSuccess: (user: Account) => void
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isRegistration ? registerForm : loginForm),
    defaultValues: { username: '', password: '', confirmPassword: '' },
  })
  const authenticate = useMutation({ mutationFn: isRegistration ? registerAccount : login, onSuccess })
  const title = isRegistration ? 'Create an account' : 'Log in'

  return (
    <main className="account-page auth-page">
      <div className="auth-brand">
        <BrandMark />
      </div>
      <section className="account-card floating-panel" aria-labelledby="account-title">
        <h1 id="account-title">{title}</h1>
        <form
          onSubmit={handleSubmit(({ username, password }) =>
            authenticate.mutate({ username, password }),
          )}
        >
          <label className="field">
            Username
            <input
              {...register('username')}
              autoComplete="username"
              autoCapitalize="none"
              autoFocus
              spellCheck={false}
              maxLength={32}
              aria-invalid={!!errors.username}
            />
          </label>
          {errors.username && (
            <p className="form-error" role="alert">
              {errors.username.message}
            </p>
          )}
          <label className="field">
            Password
            <input
              {...register('password')}
              type="password"
              maxLength={128}
              aria-invalid={!!errors.password}
              autoComplete={isRegistration ? 'new-password' : 'current-password'}
            />
          </label>
          {errors.password && (
            <p className="form-error" role="alert">
              {errors.password.message}
            </p>
          )}
          {isRegistration && (
            <label className="field">
              Confirm password
              <input
                {...register('confirmPassword')}
                type="password"
                maxLength={128}
                autoComplete="new-password"
                aria-invalid={!!errors.confirmPassword}
              />
            </label>
          )}
          {errors.confirmPassword && (
            <p className="form-error" role="alert">
              {errors.confirmPassword.message}
            </p>
          )}
          {authenticate.error && (
            <p className="form-error" role="alert">
              {authenticate.error.message}
            </p>
          )}
          <button type="submit" className="primary-button" disabled={authenticate.isPending}>
            {authenticate.isPending ? 'Working…' : title}
          </button>
        </form>
        <p className="account-switch">
          {isRegistration ? 'Already have an account?' : 'New to Hirame?'}{' '}
          <a href={isRegistration ? '/login' : '/register'}>
            {isRegistration ? 'Log in' : 'Create an account'}
          </a>
        </p>
      </section>
    </main>
  )
}
