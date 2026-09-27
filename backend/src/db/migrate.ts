import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { config } from '../config.ts'
import { createDatabase } from './database.ts'

const db = createDatabase(config.DATABASE_URL)

const migrationDirectory = fileURLToPath(new URL('./migrations/', import.meta.url))

try {
  await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(255) PRIMARY KEY)')
  const files = await readdir(migrationDirectory)
  for (const file of files.sort()) {
    if (!file.endsWith('.sql')) continue
    const [existing] = await db.execute('SELECT name FROM schema_migrations WHERE name = ?', [file])
    if (Array.isArray(existing) && existing.length) continue
    const sql = await readFile(join(migrationDirectory, file), 'utf8')
    for (const statement of sql.split(';')) {
      if (statement.trim()) await db.query(statement)
    }
    await db.execute('INSERT INTO schema_migrations (name) VALUES (?)', [file])
  }
} finally {
  await db.end()
}
