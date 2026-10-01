import { queryOptions } from '@tanstack/react-query'
import {
  sessionSchema,
  type Account,
  type LoginInput,
  type PasswordInput,
} from '../../../packages/shared/auth'
import { json, request } from '../api/http'

export const sessionQuery = queryOptions({
  queryKey: ['session'],
  queryFn: async () => sessionSchema.parse(await request('/auth/session')),
  refetchOnWindowFocus: 'always',
})

async function authenticate(path: string, input: LoginInput): Promise<Account> {
  const { user } = sessionSchema.parse(await request(path, json('POST', input)))
  if (!user) throw new Error('Could not start a session.')
  return user
}

export function login(input: LoginInput): Promise<Account> {
  return authenticate('/auth/login', input)
}

export function registerAccount(input: LoginInput): Promise<Account> {
  return authenticate('/auth/register', input)
}

export async function changePassword(input: PasswordInput): Promise<void> {
  await request('/auth/password', json('PATCH', input))
}

export async function logout(): Promise<void> {
  await request('/auth/logout', { method: 'POST' })
}
