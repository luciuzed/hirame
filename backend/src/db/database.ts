import { createPool, type Pool, type PoolConnection } from 'mysql2/promise'

export function createDatabase(connectionString: string): Pool {
  return createPool({ uri: connectionString, timezone: 'Z', connectionLimit: 8 })
}

export async function inTransaction<T>(
  db: Pool,
  work: (connection: PoolConnection) => Promise<T>,
): Promise<T> {
  const connection = await db.getConnection()
  try {
    await connection.beginTransaction()
    const result = await work(connection)
    await connection.commit()
    return result
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}
