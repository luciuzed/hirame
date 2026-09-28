import type { PoolConnection, RowDataPacket } from 'mysql2/promise'
import { canvasObject, type CanvasObject } from '../../../packages/shared/canvas.ts'

interface ObjectRow extends RowDataPacket {
  id: string
  type: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
  scale_x: number
  scale_y: number
  z_index: number
  data: unknown
}

export async function listObjects(db: PoolConnection, workspaceId: string): Promise<CanvasObject[]> {
  const [rows] = await db.execute<ObjectRow[]>(
    'SELECT * FROM canvas_objects WHERE workspace_id = ? ORDER BY z_index, created_at, id',
    [workspaceId],
  )
  return rows.map((row) =>
    canvasObject.parse({
      ...row,
      scaleX: row.scale_x,
      scaleY: row.scale_y,
      zIndex: row.z_index,
    }),
  )
}

export async function removeObject(db: PoolConnection, workspaceId: string, id: string): Promise<void> {
  await db.execute('DELETE FROM canvas_objects WHERE workspace_id = ? AND id = ?', [workspaceId, id])
}

export async function saveObject(
  db: PoolConnection,
  workspaceId: string,
  object: CanvasObject,
): Promise<void> {
  const [existing] = await db.execute<ObjectRow[]>(
    'SELECT id FROM canvas_objects WHERE workspace_id = ? AND id = ?',
    [workspaceId, object.id],
  )
  const values = [
    object.type,
    object.x,
    object.y,
    object.width,
    object.height,
    object.rotation,
    object.scaleX,
    object.scaleY,
    object.zIndex,
    JSON.stringify(object.data),
    workspaceId,
    object.id,
  ]
  if (existing.length) {
    await db.execute(
      `UPDATE canvas_objects SET type = ?, x = ?, y = ?, width = ?, height = ?, rotation = ?,
         scale_x = ?, scale_y = ?, z_index = ?, data = ? WHERE workspace_id = ? AND id = ?`,
      values,
    )
    return
  }
  await db.execute(
    `INSERT INTO canvas_objects (type, x, y, width, height, rotation, scale_x, scale_y, z_index, data, workspace_id, id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    values,
  )
}
