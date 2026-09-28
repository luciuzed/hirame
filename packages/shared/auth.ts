import { z } from 'zod'

const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_-]{2,31}$/, {
    error: 'Use 3–32 letters, numbers, underscores, or hyphens.',
  })
const password = z.string().min(1, 'Enter your password.').max(128, 'Use at most 128 characters.')
export const newPassword = password.min(12, 'Use at least 12 characters.')
export const loginInput = z.object({ username, password })
export const registrationInput = loginInput.extend({ password: newPassword })
export const passwordInput = z.object({ currentPassword: password, newPassword })
export const registerForm = registrationInput
  .extend({ confirmPassword: z.string() })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    error: 'The passwords don’t match.',
  })
export const passwordForm = passwordInput
  .extend({ confirmPassword: z.string() })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    error: 'The passwords don’t match.',
  })
export const accountSchema = z.object({ id: z.uuid(), username })
export const sessionSchema = z.object({ user: accountSchema.nullable() })
export type Account = z.infer<typeof accountSchema>
export type LoginInput = z.infer<typeof loginInput>
export type PasswordInput = z.infer<typeof passwordInput>
