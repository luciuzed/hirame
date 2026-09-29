import { Router } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { objectBatch, videoId, workspaceName, workspacePatch } from '../../packages/shared/canvas.ts'
import { AppError } from './app-error.ts'
import { acceptedImageTypes, type AssetsService } from './assets/assets-service.ts'

import type { WorkspacesService } from './workspaces/workspaces-service.ts'

import { readVideoTitle } from './youtube-title.ts'

const idSchema = z.uuid()

export function createRoutes({
  workspaces,
  assets,
  maxUpload,
}: {
  workspaces: WorkspacesService
  assets: AssetsService
  maxUpload: number
}): Router {
  const router = Router()
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { files: 1, fileSize: maxUpload, fields: 0 },
    fileFilter(_request, file, callback) {
      if (acceptedImageTypes.has(file.mimetype)) callback(null, true)
      else callback(new AppError(415, 'invalid_image', 'Choose a supported image file.'))
    },
  })

  router.get('/youtube/:id', async (request, response) => {
    const title = await readVideoTitle(videoId.parse(request.params.id))
    response.json({ title })
  })
  router.get('/workspaces', async (_request, response) => {
    response.json(await workspaces.list(response.locals.account.id))
  })
  router.post('/workspaces', async (request, response) => {
    const { name } = workspaceName.parse(request.body)
    response.status(201).json(await workspaces.create(response.locals.account.id, name))
  })
  router.get('/workspaces/:id', async (request, response) => {
    response.json(await workspaces.read(response.locals.account.id, idSchema.parse(request.params.id)))
  })
  router.patch('/workspaces/:id', async (request, response) => {
    response.json(
      await workspaces.update(
        response.locals.account.id,
        idSchema.parse(request.params.id),
        workspacePatch.parse(request.body),
      ),
    )
  })
  router.delete('/workspaces/:id', async (request, response) => {
    await workspaces.remove(response.locals.account.id, idSchema.parse(request.params.id))
    response.sendStatus(204)
  })
  router.put('/workspaces/:id/objects', async (request, response) => {
    await workspaces.save(
      response.locals.account.id,
      idSchema.parse(request.params.id),
      objectBatch.parse(request.body),
    )
    response.sendStatus(204)
  })
  router.post('/workspaces/:id/assets', upload.single('image'), async (request, response) => {
    if (!request.file) throw new AppError(400, 'missing_image', 'Choose an image to upload.')
    response
      .status(201)
      .json(
        await assets.upload(
          response.locals.account.id,
          idSchema.parse(request.params.id),
          request.file.buffer,
        ),
      )
  })
  router.get('/assets/:id', async (request, response, next) => {
    const asset = await assets.read(response.locals.account.id, idSchema.parse(request.params.id))
    response.type(asset.mimeType).sendFile(asset.path, { cacheControl: false }, (error) => {
      if (error) next(error)
    })
  })
  return router
}
