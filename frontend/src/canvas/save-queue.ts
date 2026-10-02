import type { QueryClient } from '@tanstack/react-query'
import type { CanvasObject, Viewport, WorkspaceDetails } from '../../../packages/shared/canvas'
import { SAVE_DELAY } from '../config'
import { buildObjectBatch } from './object-batch'
import { saveObjects, updateWorkspace, workspaceListQuery, workspaceQuery } from '../workspaces/api'

interface Snapshot {
  objects: CanvasObject[]
  viewport: Viewport
}
export type SaveStatus = 'saved' | 'saving' | 'error'

export class SaveQueue {
  private baseline: Snapshot
  private pending: Snapshot
  private timer: ReturnType<typeof setTimeout> | undefined
  private inFlight: Promise<void> | undefined
  private cancelled = false
  private status: SaveStatus = 'saved'
  private listeners = new Set<() => void>()

  private readonly workspace: WorkspaceDetails
  private readonly client: QueryClient
  readonly accountId: string

  constructor(accountId: string, workspace: WorkspaceDetails, client: QueryClient) {
    this.accountId = accountId
    this.workspace = workspace
    this.client = client
    this.baseline = workspace
    this.pending = workspace
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getStatus = (): SaveStatus => this.status

  private setStatus(status: SaveStatus): void {
    this.status = status
    this.listeners.forEach((listener) => listener())
  }

  update(snapshot: Snapshot): void {
    if (this.cancelled) return
    const sameObjects = this.pending.objects === snapshot.objects
    if (sameObjects && this.pending.viewport === snapshot.viewport) return
    this.pending = snapshot
    this.client.setQueryData<WorkspaceDetails>(
      workspaceQuery(this.accountId, this.workspace.id).queryKey,
      (current) => ({
        ...(current ?? this.workspace),
        objects: snapshot.objects,
        viewport: snapshot.viewport,
      }),
    )
    this.setStatus('saving')
    clearTimeout(this.timer)
    this.timer = setTimeout(this.flush, SAVE_DELAY)
  }

  cancel(): void {
    this.cancelled = true
    clearTimeout(this.timer)
  }

  flush = (): Promise<void> => {
    clearTimeout(this.timer)
    if (this.inFlight) return this.inFlight
    if (this.cancelled || this.pending === this.baseline) return Promise.resolve()
    this.inFlight = this.drain()
    return this.inFlight
  }

  private async writeSnapshot(snapshot: Snapshot): Promise<void> {
    const batch = buildObjectBatch(this.baseline.objects, snapshot.objects)
    if (batch.upserts.length || batch.deletes.length) await saveObjects(this.workspace.id, batch)
    this.baseline = { ...this.baseline, objects: snapshot.objects }
    if (this.cancelled) return
    if (snapshot.viewport !== this.baseline.viewport)
      await updateWorkspace(this.workspace.id, { viewport: snapshot.viewport })
    this.baseline = snapshot
  }

  private async drain(): Promise<void> {
    this.setStatus('saving')
    try {
      while (!this.cancelled && this.pending !== this.baseline) await this.writeSnapshot(this.pending)
      if (!this.cancelled) {
        this.setStatus('saved')
        void this.client.invalidateQueries({ queryKey: workspaceListQuery(this.accountId).queryKey })
      }
    } catch {
      this.setStatus('error')
    } finally {
      this.inFlight = undefined
    }
  }
}
