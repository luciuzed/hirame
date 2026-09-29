import { randomUUID } from 'node:crypto'
import type { Pool, PoolConnection } from 'mysql2/promise'
import type {
  ObjectBatch,
  Workspace,
  WorkspaceDetails,
  WorkspacePatch,
} from '../../../packages/shared/canvas.ts'
import { AppError } from '../app-error.ts'
import { findAsset } from '../assets/assets-repository.ts'
import type { AssetsService } from '../assets/assets-service.ts'
import { inTransaction } from '../db/database.ts'
import { listObjects, removeObject, saveObject } from './objects-repository.ts'
import {
  deleteWorkspace,
  findWorkspace,
  insertWorkspace,
  listWorkspaces,
  lockWorkspace,
  updateWorkspace,
} from './workspaces-repository.ts'

async function readWorkspace(
  db: Pool | PoolConnection,
  ownerId: string,
  id: string,
): Promise<Workspace> {
  const workspace = await findWorkspace(db, ownerId, id)
  if (!workspace) throw new AppError(404, 'missing_workspace', 'Workspace not found.')
  return workspace
}

async function requireWorkspaceLock(db: PoolConnection, ownerId: string, id: string): Promise<void> {
  if (!(await lockWorkspace(db, ownerId, id)))
    throw new AppError(404, 'missing_workspace', 'Workspace not found.')
}

async function applyBatch(db: PoolConnection, id: string, batch: ObjectBatch): Promise<void> {
  for (const object of batch.upserts) {
    if (object.type === 'image') {
      const asset = await findAsset(db, object.data.assetId)
      if (asset?.workspaceId !== id)
        throw new AppError(422, 'invalid_asset', 'The image does not belong to this workspace.')
    }
    await saveObject(db, id, object)
  }
  for (const objectId of batch.deletes) {
    await removeObject(db, id, objectId)
  }
  if (batch.upserts.length || batch.deletes.length) await updateWorkspace(db, id, {})
}

export function createWorkspacesService(db: Pool, assets: AssetsService) {
  return {
    list: (ownerId: string): Promise<Workspace[]> => listWorkspaces(db, ownerId),
    async create(ownerId: string, name: string): Promise<Workspace> {
      const id = randomUUID()
      await insertWorkspace(db, { id, ownerId, name })
      return readWorkspace(db, ownerId, id)
    },
    async read(ownerId: string, id: string): Promise<WorkspaceDetails> {
      return inTransaction(db, async (connection) => ({
        ...(await readWorkspace(connection, ownerId, id)),
        objects: await listObjects(connection, id),
      }))
    },
    async update(ownerId: string, id: string, patch: WorkspacePatch): Promise<Workspace> {
      return inTransaction(db, async (connection) => {
        await requireWorkspaceLock(connection, ownerId, id)
        await updateWorkspace(connection, id, patch)
        return readWorkspace(connection, ownerId, id)
      })
    },
    async remove(ownerId: string, id: string): Promise<void> {
      await inTransaction(db, async (connection) => {
        await requireWorkspaceLock(connection, ownerId, id)
        await deleteWorkspace(connection, id)
      })
      await assets.clearWorkspace(id)
    },
    async save(ownerId: string, id: string, batch: ObjectBatch): Promise<void> {
      await inTransaction(db, async (connection) => {
        await requireWorkspaceLock(connection, ownerId, id)
        await applyBatch(connection, id, batch)
      })
    },
  }
}

export type WorkspacesService = ReturnType<typeof createWorkspacesService>
