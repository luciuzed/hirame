import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { initialViewport, type Workspace, type WorkspaceDetails } from '../../../packages/shared/canvas'
import { discardSaveQueue } from '../canvas/use-autosave'
import {
  createWorkspace,
  deleteWorkspace,
  updateWorkspace,
  workspaceListQuery,
  workspaceQuery,
} from './api'

const RECENT_WORKSPACE = 'hirame:recent'
const STARTED = 'hirame:started'
export type WorkspaceDialogMode = 'create' | 'rename' | 'delete'

export function useWorkspaces(accountId: string) {
  const client = useQueryClient()
  const listOptions = workspaceListQuery(accountId)
  const list = useQuery(listOptions)
  const recentKey = RECENT_WORKSPACE + ':' + accountId
  const startedKey = STARTED + ':' + accountId
  const [requested, setRequested] = useState(() => localStorage.getItem(recentKey))
  const [dialog, setDialog] = useState<WorkspaceDialogMode>()
  const initializing = useRef(false)
  const items = list.data ?? []
  const active = items.find((workspace) => workspace.id === requested) ?? items[0]

  const detail = useQuery({ ...workspaceQuery(accountId, active?.id ?? ''), enabled: !!active })
  const workspace = detail.data && active ? { ...detail.data, name: active.name } : undefined

  function cacheWorkspace(created: Workspace): void {
    client.setQueryData<Workspace[]>(listOptions.queryKey, (current) => [created, ...(current ?? [])])
    client.setQueryData<WorkspaceDetails>(workspaceQuery(accountId, created.id).queryKey, {
      ...created,
      viewport: created.viewport ?? initialViewport,
      objects: [],
    })
    localStorage.setItem(startedKey, '1')
  }

  const create = useMutation({
    mutationFn: createWorkspace,
    onSuccess: (created) => {
      cacheWorkspace(created)
      setRequested(created.id)
      setDialog(undefined)
    },
  })
  const starter = useMutation({ mutationFn: createWorkspace, onSuccess: cacheWorkspace })

  useEffect(() => {
    if (active) {
      localStorage.setItem(startedKey, '1')
      localStorage.setItem(recentKey, active.id)
    }
  }, [active, recentKey, startedKey])

  useEffect(() => {
    if (
      dialog ||
      !list.data ||
      list.data.length ||
      localStorage.getItem(startedKey) ||
      initializing.current
    )
      return
    initializing.current = true
    starter.mutate('Untitled workspace')
  }, [dialog, list.data, startedKey, starter])

  const rename = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => updateWorkspace(id, { name }),
    onSuccess: (renamed) => {
      client.setQueryData<Workspace[]>(listOptions.queryKey, (current) =>
        current?.map((item) => (item.id === renamed.id ? renamed : item)),
      )
      client.setQueryData<WorkspaceDetails>(
        workspaceQuery(accountId, renamed.id).queryKey,
        (current) => current && { ...current, name: renamed.name },
      )
      setDialog(undefined)
    },
  })

  const remove = useMutation({
    mutationFn: deleteWorkspace,
    onSuccess: (_result, id) => {
      discardSaveQueue(id)
      client.removeQueries({ queryKey: workspaceQuery(accountId, id).queryKey })
      client.setQueryData<Workspace[]>(listOptions.queryKey, (current) =>
        current?.filter((item) => item.id !== id),
      )
      setDialog(undefined)
    },
  })

  function openDialog(mode: WorkspaceDialogMode) {
    create.reset()
    rename.reset()
    remove.reset()
    setDialog(mode)
  }

  function submit(name: string) {
    if (dialog === 'create') create.mutate(name)
    if (dialog === 'rename' && active) rename.mutate({ id: active.id, name })
    if (dialog === 'delete' && active) remove.mutate(active.id)
  }

  return {
    items,
    active,
    workspace,
    dialog,
    openDialog,
    submit,
    detail,
    list,
    select: setRequested,
    closeDialog: () => setDialog(undefined),
    busy: create.isPending || rename.isPending || remove.isPending,
    error: (create.error ?? rename.error ?? remove.error)?.message,
    loading:
      list.isPending ||
      (!!active && detail.isPending) ||
      (!dialog && (create.isPending || starter.isPending)),
  }
}
