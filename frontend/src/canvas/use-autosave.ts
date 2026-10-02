import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useSyncExternalStore } from 'react'
import type { WorkspaceDetails } from '../../../packages/shared/canvas'
import type { CanvasStore } from './canvas-store'
import { SaveQueue } from './save-queue'

const queues = new Map<string, SaveQueue>()

export function discardSaveQueue(id: string): void {
  queues.get(id)?.cancel()
  queues.delete(id)
}

export function discardAccountSaveQueues(accountId: string): void {
  for (const [id, queue] of queues) if (queue.accountId === accountId) discardSaveQueue(id)
}

export async function flushAccountSaveQueues(accountId: string): Promise<void> {
  const accountQueues = Array.from(queues.values()).filter((queue) => queue.accountId === accountId)
  await Promise.all(accountQueues.map((queue) => queue.flush()))
  if (accountQueues.some((queue) => queue.getStatus() === 'error')) {
    throw new Error('A workspace has unsaved changes. Retry saving before logging out.')
  }
}

export function useAutosave(store: CanvasStore, workspace: WorkspaceDetails, accountId: string) {
  const client = useQueryClient()
  let queue = queues.get(workspace.id)
  if (!queue) {
    queue = new SaveQueue(accountId, workspace, client)
    queues.set(workspace.id, queue)
  }
  const saveQueue = queue
  const status = useSyncExternalStore(saveQueue.subscribe, saveQueue.getStatus)

  useEffect(() => {
    const unsubscribe = store.subscribe((current) => {
      saveQueue.update({ objects: current.objects, viewport: current.viewport })
    })
    const flush = () => {
      void saveQueue.flush()
    }
    const saveWhenHidden = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    window.addEventListener('online', flush)
    document.addEventListener('visibilitychange', saveWhenHidden)
    return () => {
      unsubscribe()
      window.removeEventListener('pagehide', flush)
      window.removeEventListener('online', flush)
      document.removeEventListener('visibilitychange', saveWhenHidden)
      flush()
    }
  }, [store, saveQueue])

  return { status, retry: saveQueue.flush }
}
