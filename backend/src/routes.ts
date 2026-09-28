import { Router } from 'express'

import { z } from 'zod'
import { objectBatch, workspaceName, workspacePatch } from '../../packages/shared/canvas.ts'

import type { WorkspacesService } from './workspaces/workspaces-service.ts'

const idSchema = z.uuid()

export function createRoutes(workspaces: WorkspacesService): Router {
  const router = Router()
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
  return router
}
