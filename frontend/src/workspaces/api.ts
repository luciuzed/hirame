import { queryOptions } from '@tanstack/react-query'
import {
  assetSchema,
  workspaceDetails,
  workspaceSchema,
  type Asset,
  type ObjectBatch,
  type Workspace,
  type WorkspacePatch,
} from '../../../packages/shared/canvas'

import { json, request } from '../api/http'
import { API_BASE_URL } from '../config'

export function workspaceListQuery(accountId: string) {
  return queryOptions({
    queryKey: ['workspaces', accountId],
    queryFn: async () => workspaceSchema.array().parse(await request('/workspaces')),
  })
}

export function workspaceQuery(accountId: string, id: string) {
  return queryOptions({
    queryKey: ['workspace', accountId, id],
    queryFn: async () => workspaceDetails.parse(await request('/workspaces/' + id)),
    staleTime: Infinity,
  })
}

export async function createWorkspace(name: string): Promise<Workspace> {
  return workspaceSchema.parse(await request('/workspaces', json('POST', { name })))
}

export async function updateWorkspace(id: string, patch: WorkspacePatch): Promise<Workspace> {
  return workspaceSchema.parse(await request('/workspaces/' + id, json('PATCH', patch, true)))
}

export async function deleteWorkspace(id: string): Promise<void> {
  await request('/workspaces/' + id, { method: 'DELETE' })
}

export async function saveObjects(id: string, batch: ObjectBatch): Promise<void> {
  await request('/workspaces/' + id + '/objects', json('PUT', batch, true))
}

export async function uploadImage(id: string, image: File): Promise<Asset> {
  const form = new FormData()
  form.append('image', image)
  return assetSchema.parse(
    await request('/workspaces/' + id + '/assets', { method: 'POST', body: form }),
  )
}

export function assetUrl(id: string): string {
  return API_BASE_URL + '/assets/' + id
}

export function videoTitleQuery(id: string) {
  return queryOptions({
    queryKey: ['youtube-title', id],
    queryFn: async () => {
      const value = await request('/youtube/' + id)
      return value && typeof value === 'object' && 'title' in value && typeof value.title === 'string'
        ? value.title
        : null
    },
    staleTime: 1000 * 60 * 60,
  })
}
