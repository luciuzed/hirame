import { useEffect, useRef, useState } from 'react'
import type { Workspace } from '../../../packages/shared/canvas'
import type { SaveStatus } from '../canvas/save-queue'
import { Icon } from '../ui/icon'
import { IconButton } from '../ui/icon-button'

export interface WorkspaceControls {
  sidebarOpen: boolean
  onToggleSidebar: () => void
  onRename: () => void
  onDelete: () => void
  onHelp: () => void
  onAccount: () => void
}

export function WorkspaceHeader({
  workspace,
  controls,
  status,
  onRetry,
}: {
  workspace?: Workspace
  controls: WorkspaceControls
  status?: SaveStatus
  onRetry?: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  function closeMenu() {
    setMenuOpen(false)
    trigger.current?.focus()
  }

  useEffect(() => {
    if (!menuOpen) return
    const closeOutside = (event: Event) => {
      if (event.target instanceof Node && !menu.current?.contains(event.target)) setMenuOpen(false)
    }
    window.addEventListener('pointerdown', closeOutside)
    window.addEventListener('focusin', closeOutside)
    return () => {
      window.removeEventListener('pointerdown', closeOutside)
      window.removeEventListener('focusin', closeOutside)
    }
  }, [menuOpen])

  function saveMessage() {
    if (status === 'error')
      return (
        <>
          <span className="save-failure">Changes not saved</span>
          <button type="button" onClick={onRetry}>
            Retry save
          </button>
        </>
      )
    if (status === 'saving') return 'Saving…'
    return 'All changes saved'
  }

  return (
    <header className="workspace-header">
      <div className="workspace-heading">
        {!controls.sidebarOpen && (
          <IconButton icon="panelLeft" label="Show workspaces" onClick={controls.onToggleSidebar} />
        )}
        {workspace ? (
          <div
            className="workspace-menu-anchor"
            ref={menu}
            onKeyDown={(event) => {
              if (menuOpen && event.key === 'Escape') {
                event.preventDefault()
                closeMenu()
              }
            }}
          >
            <h1 aria-label={workspace.name}>
              <button
                type="button"
                className="workspace-title"
                ref={trigger}
                aria-label="Workspace options"
                title={workspace.name}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(!menuOpen)}
              >
                <span>{workspace.name}</span>
                <Icon name="chevronDown" size={15} />
              </button>
            </h1>
            {menuOpen && (
              <div className="workspace-menu floating-panel">
                <button
                  type="button"
                  onClick={() => {
                    closeMenu()
                    controls.onRename()
                  }}
                >
                  <Icon name="pencil" size={16} /> Rename workspace
                </button>
                <button
                  type="button"
                  className="delete-workspace"
                  onClick={() => {
                    closeMenu()
                    controls.onDelete()
                  }}
                >
                  <Icon name="trash" size={16} /> Delete workspace
                </button>
              </div>
            )}
          </div>
        ) : (
          <h1>Workspaces</h1>
        )}
      </div>
      <div className="header-actions">
        {status && (
          <div className={'save-status ' + status} aria-live="polite">
            <span className="save-indicator" />
            <span className="save-message">{saveMessage()}</span>
          </div>
        )}
        <IconButton icon="circleHelp" label="Keyboard shortcuts" onClick={controls.onHelp} />
        <IconButton
          className="account-button"
          icon="userRound"
          label="Account settings"
          onClick={controls.onAccount}
        />
      </div>
    </header>
  )
}
