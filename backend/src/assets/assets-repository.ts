import type { Pool, PoolConnection, RowDataPacket } from 'mysql2/promise'

export interface AssetFile {
  id: string
  workspaceId: string
  filename: string
  mimeType: string
  size: number
  width: number
  height: number
}

interface AssetRow extends RowDataPacket {
  id: string
  workspace_id: string
  filename: string
  mime_type: string
  size_bytes: number
  width: number
  height: number
}

export async function findAsset(db: Pool | PoolConnection, id: string): Promise<AssetFile | undefined> {
  const [rows] = await db.execute<AssetRow[]>('SELECT * FROM assets WHERE id = ?', [id])
  const row = rows[0]
  if (!row) return undefined
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    filename: row.filename,
    mimeType: row.mime_type,
    size: row.size_bytes,
    width: row.width,
    height: row.height,
  }
}

export async function insertAsset(db: PoolConnection, asset: AssetFile): Promise<void> {
  await db.execute(
    'INSERT INTO assets (id, workspace_id, filename, mime_type, size_bytes, width, height) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [asset.id, asset.workspaceId, asset.filename, asset.mimeType, asset.size, asset.width, asset.height],
  )
}
