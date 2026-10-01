import { API_BASE_URL } from '../config'

export const sessionExpiredEvent = 'hirame:session-expired'

export async function request(path: string, options?: RequestInit): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(API_BASE_URL + path, { credentials: 'include', ...options })
  } catch {
    throw new Error('Could not reach the Hirame server.')
  }
  if (!response.ok) {
    const error: unknown = await response.json().catch(() => undefined)
    if (error && typeof error === 'object') {
      if (response.status === 401 && 'code' in error && error.code === 'login_required') {
        window.dispatchEvent(new Event(sessionExpiredEvent))
      }
      if ('message' in error && typeof error.message === 'string') throw new Error(error.message)
    }
    throw new Error('Could not reach the Hirame server.')
  }
  if (response.status === 204) return
  return response.json()
}

export function json(method: string, body: unknown, keepalive = false): RequestInit {
  const serialized = JSON.stringify(body)
  return {
    method,
    body: serialized,
    headers: { 'Content-Type': 'application/json' },
    keepalive: keepalive && new Blob([serialized]).size <= 60_000,
  }
}
