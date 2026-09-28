import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { Pool, PoolConnection } from 'mysql2/promise'
import type { Account, LoginInput, PasswordInput } from '../../../packages/shared/auth.ts'
import { AppError } from '../app-error.ts'
import { inTransaction } from '../db/database.ts'
import {
  claimLegacyWorkspaces,
  deleteExpiredSessions,
  deleteSession,
  deleteUserSessions,
  findSession,
  findUser,
  insertSession,
  insertUser,
  lockUser,
  updatePassword,
} from './auth-repository.ts'
import { hashPassword, verifyPassword } from './password.ts'

export const sessionLifetime = 14 * 24 * 60 * 60 * 1000

interface Session {
  user: Account
  token: string
}

function tokenHash(token: string): Buffer {
  return createHash('sha256').update(token).digest()
}

async function issueSession(db: PoolConnection, user: Account): Promise<Session> {
  const token = randomBytes(32).toString('base64url')
  await insertSession(db, {
    tokenHash: tokenHash(token),
    userId: user.id,
    expiresAt: new Date(Date.now() + sessionLifetime),
  })
  return { user: { id: user.id, username: user.username }, token }
}

function invalidLogin(): AppError {
  return new AppError(401, 'invalid_login', 'The username or password is incorrect.')
}

export function requireAccount(user?: Account): Account {
  if (!user) throw new AppError(401, 'login_required', 'Log in to continue.')
  return user
}

export function createAuthService(db: Pool) {
  async function register(input: LoginInput): Promise<Session> {
    const hash = await hashPassword(input.password)
    const user = { id: randomUUID(), username: input.username }
    return inTransaction(db, async (connection) => {
      try {
        await insertUser(connection, user, hash)
      } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'ER_DUP_ENTRY') {
          throw new AppError(409, 'username_taken', 'That username is already taken.')
        }
        throw error
      }
      await claimLegacyWorkspaces(connection, user.id)
      return issueSession(connection, user)
    })
  }

  async function login(input: LoginInput): Promise<Session> {
    const user = await findUser(db, input.username)
    const valid = await verifyPassword(input.password, user?.password_hash)
    if (!valid || !user) throw invalidLogin()
    return inTransaction(db, async (connection) => {
      const current = await lockUser(connection, user.id)
      if (current?.password_hash !== user.password_hash) throw invalidLogin()
      await deleteExpiredSessions(connection, user.id)
      return issueSession(connection, user)
    })
  }

  async function changePassword(token: string, input: PasswordInput): Promise<Session> {
    const user = requireAccount(await findSession(db, tokenHash(token)))
    const current = await findUser(db, user.username)
    if (!current || !(await verifyPassword(input.currentPassword, current.password_hash))) {
      throw new AppError(400, 'incorrect_password', 'The current password is incorrect.')
    }
    if (input.newPassword === input.currentPassword) {
      throw new AppError(400, 'unchanged_password', 'Choose a password different from your current one.')
    }
    const hash = await hashPassword(input.newPassword)
    return inTransaction(db, async (connection) => {
      const row = await lockUser(connection, user.id)
      if (row?.password_hash !== current.password_hash) throw invalidLogin()
      requireAccount(await findSession(connection, tokenHash(token)))
      await updatePassword(connection, user.id, hash)
      await deleteUserSessions(connection, user.id)
      return issueSession(connection, user)
    })
  }

  async function session(token?: string) {
    if (token) return findSession(db, tokenHash(token))
  }

  async function logout(token?: string) {
    if (token) await deleteSession(db, tokenHash(token))
  }

  return { register, login, changePassword, session, logout }
}

export type AuthService = ReturnType<typeof createAuthService>
