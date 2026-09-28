import { Router, type Request, type RequestHandler, type Response } from 'express'
import {
  loginInput,
  passwordInput,
  registrationInput,
  type Account,
} from '../../../packages/shared/auth.ts'
import { AppError } from '../app-error.ts'
import { requireAccount, sessionLifetime, type AuthService } from './auth-service.ts'
import { browserOrigin } from './browser-origin.ts'

const cookieName = 'hirame_session'
const cookieOptions = { httpOnly: true, sameSite: 'lax' as const, path: '/api' }

function sessionToken(request: Request): string | undefined {
  const cookie = request.headers.cookie
    ?.split(';')
    .find((entry) => entry.trimStart().startsWith(cookieName + '='))
  const token = cookie?.trim().slice(cookieName.length + 1)
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : undefined
}

function secureCookie(response: Response): boolean {
  return response.req.secure || response.locals.browserUsesHttps === true
}

function sendSession(
  response: Response,
  { user, token }: { user: Account; token: string },
  status = 200,
): void {
  response.cookie(cookieName, token, {
    ...cookieOptions,
    secure: secureCookie(response),
    maxAge: sessionLifetime,
  })
  response.status(status).json({ user })
}

export function createAuthRoutes(auth: AuthService): Router {
  const router = Router()
  const limit = createRateLimit()
  router.get('/session', async (request, response) => {
    response.json({ user: (await auth.session(sessionToken(request))) ?? null })
  })
  router.post('/register', limit, async (request, response) => {
    sendSession(response, await auth.register(registrationInput.parse(request.body)), 201)
  })
  router.post('/login', limit, async (request, response) => {
    sendSession(response, await auth.login(loginInput.parse(request.body)))
  })
  router.post('/logout', async (request, response) => {
    await auth.logout(sessionToken(request))
    response
      .clearCookie(cookieName, { ...cookieOptions, secure: secureCookie(response) })
      .sendStatus(204)
  })
  router.patch('/password', limit, async (request, response) => {
    const token = sessionToken(request)
    if (!token) throw new AppError(401, 'login_required', 'Log in to continue.')
    sendSession(response, await auth.changePassword(token, passwordInput.parse(request.body)))
  })
  return router
}

declare global {
  namespace Express {
    interface Locals {
      account?: Account
      browserUsesHttps?: boolean
    }
  }
}

export function authenticate(auth: AuthService): RequestHandler {
  return async (request, response, next) => {
    response.locals.account = requireAccount(await auth.session(sessionToken(request)))
    next()
  }
}

export function guardBrowserRequests(allowedOrigin?: string): RequestHandler {
  return (request, response, next) => {
    response.setHeader('Cache-Control', 'private, no-store')
    if (request.method === 'GET' || request.method === 'HEAD' || request.method === 'OPTIONS')
      return next()
    const source = browserOrigin(
      {
        origin: request.get('origin'),
        referer: request.get('referer'),
        fetchSite: request.get('sec-fetch-site'),
        host: request.host,
        protocol: request.protocol,
      },
      allowedOrigin,
    )
    if (source === false)
      return next(new AppError(403, 'invalid_origin', 'This request must come from Hirame.'))
    response.locals.browserUsesHttps = source?.protocol === 'https:'
    return next()
  }
}

function createRateLimit(): RequestHandler {
  const windowSize = 60_000
  const maximumAttempts = 24
  const attempts = new Map<string, { count: number; expires: number }>()
  return (request, response, next) => {
    const now = Date.now()
    for (const [key, entry] of attempts) {
      if (entry.expires <= now) attempts.delete(key)
    }
    const key = request.ip ?? 'local'
    const entry = attempts.get(key) ?? { count: 0, expires: now + windowSize }
    if (entry.count >= maximumAttempts) {
      response.setHeader('Retry-After', Math.ceil((entry.expires - now) / 1000))
      return next(new AppError(429, 'too_many_attempts', 'Too many attempts. Try again in a minute.'))
    }
    entry.count += 1
    attempts.set(key, entry)
    return next()
  }
}
