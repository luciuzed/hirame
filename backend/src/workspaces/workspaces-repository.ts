import type { Pool, PoolConnection, RowDataPacket } from 'mysql2/promise'
import { workspaceSchema, type Workspace, type WorkspacePatch } from '../../../packages/shared/canvas.ts'

interface WorkspaceRow extends RowDataPacket {
  id: string
  name: string
  viewport_x: number
  viewport_y: number
  viewport_zoom: number
  created_at: Date
  updated_at: Date
}

function fromRow(row: WorkspaceRow): Workspace {
  return workspaceSchema.parse({
    id: row.id,
    name: row.name,
    viewport: { x: row.viewport_x, y: row.viewport_y, zoom: row.viewport_zoom },
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  })
}

export async function listWorkspaces(db: Pool, ownerId: string): Promise<Workspace[]> {
  const [rows] = await db.execute<WorkspaceRow[]>(
    'SELECT * FROM workspaces WHERE owner_id = ? ORDER BY updated_at DESC, id',
    [ownerId],
  )
  return rows.map(fromRow)
}

export async function findWorkspace(
  db: Pool | PoolConnection,
  ownerId: string,
  id: string,
): Promise<Workspace | undefined> {
  const [rows] = await db.execute<WorkspaceRow[]>(
    'SELECT * FROM workspaces WHERE id = ? AND owner_id = ?',
    [id, ownerId],
  )
  return rows[0] && fromRow(rows[0])
}

export async function lockWorkspace(db: PoolConnection, ownerId: string, id: string): Promise<boolean> {
  const [rows] = await db.execute<WorkspaceRow[]>(
    'SELECT id FROM workspaces WHERE id = ? AND owner_id = ? FOR UPDATE',
    [id, ownerId],
  )
  return rows.length > 0
}

export async function insertWorkspace(
  db: Pool,
  workspace: { id: string; ownerId: string; name: string },
): Promise<void> {
  await db.execute('INSERT INTO workspaces (id, owner_id, name) VALUES (?, ?, ?)', [
    workspace.id,
    workspace.ownerId,
    workspace.name,
  ])
}

export async function updateWorkspace(
  db: Pool | PoolConnection,
  id: string,
  patch: WorkspacePatch,
): Promise<void> {
  await db.execute(
    `UPDATE workspaces SET name = COALESCE(?, name), viewport_x = COALESCE(?, viewport_x),
       viewport_y = COALESCE(?, viewport_y), viewport_zoom = COALESCE(?, viewport_zoom),
       updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
    [
      patch.name ?? null,
      patch.viewport?.x ?? null,
      patch.viewport?.y ?? null,
      patch.viewport?.zoom ?? null,
      id,
    ],
  )
}

export async function deleteWorkspace(db: PoolConnection, id: string): Promise<void> {
  await db.execute('DELETE FROM workspaces WHERE id = ?', [id])
}
