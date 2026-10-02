import { useEffect, useState } from 'react'
import type { Account } from '../../packages/shared/auth'
import { AccountSettings } from './account/account-settings'
import { AuthGate } from './account/auth-gate'
import { EmptyCanvas } from './canvas/empty-canvas'
import { isTextTarget } from './canvas/use-clipboard'
import { WorkspaceEditor } from './canvas/workspace-editor'
import { Shortcuts } from './workspaces/shortcuts'
import { useWorkspaces } from './workspaces/use-workspaces'
import { WorkspaceDialog } from './workspaces/workspace-dialog'
import { WorkspaceHeader, type WorkspaceControls } from './workspaces/workspace-header'
import { WorkspaceSidebar } from './workspaces/workspace-sidebar'

const desktop = window.matchMedia('(min-width: 760px)')

function WorkspaceApp({ account, onLogout }: { account: Account; onLogout: () => Promise<void> }) {
  const workspaces = useWorkspaces(account.id)
  const [sidebarOpen, setSidebarOpen] = useState(desktop.matches)
  const [compact, setCompact] = useState(!desktop.matches)
  const [helpOpen, setHelpOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    const onResize = () => {
      setCompact(!desktop.matches)
      setSidebarOpen(desktop.matches)
    }
    desktop.addEventListener('change', onResize)
    return () => desktop.removeEventListener('change', onResize)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '?' || isTextTarget(event.target) || document.querySelector('dialog[open]'))
        return
      event.preventDefault()
      setHelpOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const controls: WorkspaceControls = {
    sidebarOpen: sidebarOpen && !compact,
    onToggleSidebar: () => setSidebarOpen(!sidebarOpen),
    onRename: () => workspaces.openDialog('rename'),
    onDelete: () => workspaces.openDialog('delete'),
    onHelp: () => setHelpOpen(true),
    onAccount: () => setSettingsOpen(true),
  }
  function selectWorkspace(id: string) {
    workspaces.select(id)
    if (compact) setSidebarOpen(false)
  }

  function retry() {
    if (workspaces.list.error) void workspaces.list.refetch()
    else void workspaces.detail.refetch()
  }

  function placeholder() {
    const error = workspaces.list.error ?? workspaces.detail.error
    if (error)
      return (
        <div className="workspace-message" role="alert">
          <h2>Couldn’t open the workspace</h2>
          <p>{error.message}</p>
          <button type="button" className="secondary-button" onClick={retry}>
            Try again
          </button>
        </div>
      )
    if (workspaces.loading)
      return (
        <p className="workspace-message" role="status">
          Opening workspace…
        </p>
      )
    return <EmptyCanvas onCreate={() => workspaces.openDialog('create')} />
  }

  function editor() {
    const { workspace, active } = workspaces
    if (workspace)
      return (
        <WorkspaceEditor
          key={workspace.id}
          accountId={account.id}
          workspace={workspace}
          controls={controls}
        />
      )
    return (
      <>
        <WorkspaceHeader workspace={active} controls={controls} />
        <div className="workspace-canvas canvas-placeholder">{placeholder()}</div>
      </>
    )
  }

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <WorkspaceSidebar
          compact={compact}
          items={workspaces.items}
          activeId={workspaces.active?.id}
          loading={workspaces.list.isPending}
          onSelect={selectWorkspace}
          onClose={() => setSidebarOpen(false)}
          onCreate={() => {
            if (compact) setSidebarOpen(false)
            workspaces.openDialog('create')
          }}
        />
      )}
      <main className="workspace-main">{editor()}</main>
      {workspaces.dialog && (
        <WorkspaceDialog
          key={workspaces.dialog}
          isDeleting={workspaces.dialog === 'delete'}
          workspace={workspaces.dialog === 'create' ? undefined : workspaces.active}
          error={workspaces.error}
          busy={workspaces.busy}
          onClose={workspaces.closeDialog}
          onSave={workspaces.submit}
        />
      )}
      {helpOpen && <Shortcuts onClose={() => setHelpOpen(false)} />}
      {settingsOpen && (
        <AccountSettings
          username={account.username}
          onClose={() => setSettingsOpen(false)}
          onLogout={onLogout}
        />
      )}
    </div>
  )
}

export default function App() {
  return (
    <AuthGate>
      {(account, onLogout) => <WorkspaceApp key={account.id} account={account} onLogout={onLogout} />}
    </AuthGate>
  )
}
