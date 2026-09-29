import { randomUUID } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Pool } from 'mysql2/promise'

import sharp from 'sharp'
import type { Asset } from '../../../packages/shared/canvas.ts'
import { AppError } from '../app-error.ts'
import { inTransaction } from '../db/database.ts'
import { findWorkspace, lockWorkspace } from '../workspaces/workspaces-repository.ts'
import { findAsset, insertAsset } from './assets-repository.ts'

const acceptedFormats = new Set(['jpeg', 'png', 'webp', 'gif', 'avif', 'heif', 'tiff'])
export const acceptedImageTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/heif',
  'image/tiff',
])

async function normalizeImage(
  input: Buffer,
): Promise<{ buffer: Buffer; width: number; height: number; size: number }> {
  try {
    const image = sharp(input, { limitInputPixels: 64_000_000 })
    const metadata = await image.metadata()
    if (!metadata.format || !acceptedFormats.has(metadata.format)) throw new Error('Unsupported image')
    const { data, info } = await image
      .rotate()
      .resize(4096, 4096, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 92 })
      .toBuffer({ resolveWithObject: true })
    return { ...info, buffer: data }
  } catch {
    throw new AppError(415, 'invalid_image', 'The selected file could not be read as a supported image.')
  }
}

export function createAssetsService(db: Pool, directory: string) {
  return {
    async upload(ownerId: string, workspaceId: string, input: Buffer): Promise<Asset> {
      if (!(await findWorkspace(db, ownerId, workspaceId)))
        throw new AppError(404, 'missing_workspace', 'Workspace not found.')
      const id = randomUUID()
      const filename = id + '.webp'
      const folder = join(directory, workspaceId)
      const path = join(folder, filename)
      const image = await normalizeImage(input)
      try {
        await inTransaction(db, async (connection) => {
          if (!(await lockWorkspace(connection, ownerId, workspaceId)))
            throw new AppError(404, 'missing_workspace', 'Workspace not found.')
          await mkdir(folder, { recursive: true })
          await writeFile(path, image.buffer, { flag: 'wx' })
          await insertAsset(connection, {
            id,
            workspaceId,
            filename,
            mimeType: 'image/webp',
            size: image.size,
            width: image.width,
            height: image.height,
          })
        })
      } catch (error) {
        await rm(path, { force: true }).catch(() =>
          console.warn('Could not remove the incomplete image.', id),
        )
        throw error
      }
      return { id, width: image.width, height: image.height, url: '/api/assets/' + id }
    },
    async read(ownerId: string, id: string): Promise<{ path: string; mimeType: string }> {
      const asset = await findAsset(db, id)
      if (!asset || !(await findWorkspace(db, ownerId, asset.workspaceId)))
        throw new AppError(404, 'missing_asset', 'Image not found.')
      return { path: join(directory, asset.workspaceId, asset.filename), mimeType: asset.mimeType }
    },
    async clearWorkspace(workspaceId: string): Promise<void> {
      await rm(join(directory, workspaceId), { recursive: true, force: true }).catch(() =>
        console.warn('Could not remove workspace images.', workspaceId),
      )
    },
  }
}

export type AssetsService = ReturnType<typeof createAssetsService>
