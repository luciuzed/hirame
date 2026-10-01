import { useEffect, useState } from 'react'
import type { Account } from '../../packages/shared/auth'
import { AccountSettings } from './account/account-settings'
import { AuthGate } from './account/auth-gate'
import { useWorkspaces } from './workspaces/use-workspaces'
import { WorkspaceDialog } from './workspaces/workspace-dialog'
import { WorkspaceHeader, type WorkspaceControls } from './workspaces/workspace-header'
import { WorkspaceSidebar } from './workspaces/workspace-sidebar'

const desktop = window.matchMedia('(min-width: 760px)')

function WorkspaceApp({ account, onLogout }: { account: Account; onLogout: () => Promise<void> }) {
  const workspaces = useWorkspaces(account.id)
  const [sidebarOpen, setSidebarOpen] = useState(desktop.matches)
  const [compact, setCompact] = useState(!desktop.matches)
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    const onResize = () => {
      setCompact(!desktop.matches)
      setSidebarOpen(desktop.matches)
    }
    desktop.addEventListener('change', onResize)
    return () => desktop.removeEventListener('change', onResize)
  }, [])

  const controls: WorkspaceControls = {
    sidebarOpen: sidebarOpen && !compact,
    onToggleSidebar: () => setSidebarOpen(!sidebarOpen),
    onRename: () => workspaces.openDialog('rename'),
    onDelete: () => workspaces.openDialog('delete'),
    onAccount: () => setSettingsOpen(true),
  }

  function selectWorkspace(id: string) {
    workspaces.select(id)
    if (compact) setSidebarOpen(false)
  }

  function content() {
    const error = workspaces.list.error ?? workspaces.detail.error
    if (error) return <p role="alert">{error.message}</p>
    if (workspaces.loading) return <p role="status">Opening workspace…</p>
    if (workspaces.workspace) return <p>{workspaces.workspace.objects.length} saved objects</p>
    return (
      <button type="button" className="primary-button" onClick={() => workspaces.openDialog('create')}>
        New workspace
      </button>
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
      <main className="workspace-main">
        <WorkspaceHeader workspace={workspaces.active} controls={controls} />
        <div className="workspace-message">{content()}</div>
      </main>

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
