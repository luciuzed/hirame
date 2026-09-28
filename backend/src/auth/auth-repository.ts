import type { Pool, PoolConnection, RowDataPacket } from 'mysql2/promise'
import type { Account } from '../../../packages/shared/auth.ts'

type AccountRow = RowDataPacket & Account
type UserRow = AccountRow & { password_hash: string }

export async function findUser(db: Pool, username: string): Promise<UserRow | undefined> {
  const [rows] = await db.execute<UserRow[]>(
    'SELECT id, username, password_hash FROM users WHERE username = ?',
    [username],
  )
  return rows[0]
}

export async function lockUser(db: PoolConnection, id: string): Promise<UserRow | undefined> {
  const [rows] = await db.execute<UserRow[]>(
    'SELECT id, username, password_hash FROM users WHERE id = ? FOR UPDATE',
    [id],
  )
  return rows[0]
}

export async function insertUser(db: PoolConnection, account: Account, hash: string): Promise<void> {
  await db.execute('INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)', [
    account.id,
    account.username,
    hash,
  ])
}

export async function claimLegacyWorkspaces(db: PoolConnection, id: string): Promise<void> {
  await db.query('SELECT id FROM legacy_workspace_claim WHERE id = 1 FOR UPDATE')
  await db.execute(
    'UPDATE workspaces SET owner_id = ?, updated_at = updated_at WHERE owner_id IS NULL',
    [id],
  )
}

export async function updatePassword(db: PoolConnection, userId: string, hash: string): Promise<void> {
  await db.execute('UPDATE users SET password_hash = ? WHERE id = ?', [hash, userId])
}

export async function insertSession(
  db: PoolConnection,
  session: {
    tokenHash: Buffer
    userId: string
    expiresAt: Date
  },
): Promise<void> {
  await db.execute('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)', [
    session.tokenHash,
    session.userId,
    session.expiresAt,
  ])
}

export async function findSession(
  db: Pool | PoolConnection,
  token: Buffer,
): Promise<Account | undefined> {
  const [rows] = await db.execute<AccountRow[]>(
    `SELECT users.id, users.username FROM sessions JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = ? AND sessions.expires_at > UTC_TIMESTAMP(3)`,
    [token],
  )
  const row = rows[0]
  return row && { id: row.id, username: row.username }
}

export async function deleteSession(db: Pool, token: Buffer): Promise<void> {
  await db.execute('DELETE FROM sessions WHERE token_hash = ?', [token])
}

export async function deleteUserSessions(db: PoolConnection, userId: string): Promise<void> {
  await db.execute('DELETE FROM sessions WHERE user_id = ?', [userId])
}

export async function deleteExpiredSessions(db: PoolConnection, userId: string): Promise<void> {
  await db.execute('DELETE FROM sessions WHERE user_id = ? AND expires_at <= UTC_TIMESTAMP(3)', [userId])
}
