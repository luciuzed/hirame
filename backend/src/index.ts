import { resolve } from 'node:path'
import cors from 'cors'
import express, { type ErrorRequestHandler } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { AppError } from './app-error.ts'
import { createAssetsService } from './assets/assets-service.ts'
import { authenticate, createAuthRoutes, guardBrowserRequests } from './auth/auth-http.ts'
import { createAuthService } from './auth/auth-service.ts'
import { config, frontendDirectory } from './config.ts'
import { createDatabase } from './db/database.ts'
import { createRoutes } from './routes.ts'
import { createWorkspacesService } from './workspaces/workspaces-service.ts'

const db = createDatabase(config.DATABASE_URL)
const auth = createAuthService(db)
const assets = createAssetsService(db, resolve(config.UPLOAD_DIR))
const workspaces = createWorkspacesService(db, assets)
const app = express()

app.disable('x-powered-by')
if (config.TRUST_PROXY) app.set('trust proxy', config.TRUST_PROXY)
if (config.CLIENT_ORIGIN) app.use(cors({ origin: config.CLIENT_ORIGIN, credentials: true }))
app.use('/api', guardBrowserRequests(config.CLIENT_ORIGIN))
app.use(express.json({ limit: '32mb' }))
app.use('/api/auth', createAuthRoutes(auth))
app.use(
  '/api',
  authenticate(auth),
  createRoutes({ workspaces, assets, maxUpload: config.MAX_UPLOAD_MB * 1024 ** 2 }),
)
if (!import.meta.filename.endsWith('.ts')) {
  app.use(express.static(frontendDirectory, { index: false }))
  app.get(['/', '/login', '/register'], (_request, response) => {
    response.sendFile('index.html', { root: frontendDirectory })
  })
}

app.use((_request, _response, next) => next(new AppError(404, 'missing_route', 'Route not found.')))

const handleError: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) return next(error)
  if (error instanceof z.ZodError) {
    response
      .status(400)
      .json({ code: 'invalid_input', message: error.issues[0]?.message ?? 'Check your input.' })
    return
  }
  if (error instanceof multer.MulterError) {
    const isTooLarge = error.code === 'LIMIT_FILE_SIZE'
    response.status(isTooLarge ? 413 : 400).json({
      code: 'invalid_upload',
      message: isTooLarge ? 'This image exceeds the upload limit.' : 'Choose one image to upload.',
    })
    return
  }
  if (error instanceof AppError) {
    response.status(error.status).json({ code: error.code, message: error.message })
    return
  }
  if (
    error instanceof Error &&
    'status' in error &&
    (error.status === 400 || error.status === 413 || error.status === 404)
  ) {
    response
      .status(error.status)
      .json({ code: 'invalid_request', message: 'The request could not be completed.' })
    return
  }
  response
    .status(500)
    .json({ code: 'internal_error', message: 'Hirame could not complete the request.' })
}

app.use(handleError)

app.listen(config.PORT, config.HOST)
