import { useEffect, useRef } from 'react'
import type { Workspace } from '../../../packages/shared/canvas'
import logo from '../assets/sidebar-logo.svg'
import { Icon } from '../ui/icon'
import { IconButton } from '../ui/icon-button'

const dayFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })
const timeFormat = new Intl.DateTimeFormat('en', { timeStyle: 'short', hourCycle: 'h23' })

function modifiedLabel(iso: string): string {
  const date = new Date(iso)
  return date.toDateString() === new Date().toDateString()
    ? timeFormat.format(date)
    : dayFormat.format(date)
}

export function WorkspaceSidebar({
  compact,
  items,
  activeId,
  loading,
  onSelect,
  onClose,
  onCreate,
}: {
  compact: boolean
  items: Workspace[]
  activeId?: string
  loading: boolean
  onSelect: (id: string) => void
  onClose: () => void
  onCreate: () => void
}) {
  const drawer = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = drawer.current
    if (!dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [compact])

  const sidebar = (
    <aside className="workspace-sidebar" aria-label="Workspaces">
      <div className="sidebar-brand">
        <img src={logo} alt="Hirame" width={116} />
        <IconButton icon="panelLeft" label="Hide workspaces" onClick={onClose} />
      </div>
      <button type="button" className="secondary-button new-workspace" onClick={onCreate}>
        <Icon name="newWorkspace" size={17} /> New workspace
      </button>
      <nav className="workspace-nav">
        <h2>Workspaces</h2>
        {items.map((workspace) => {
          const active = workspace.id === activeId
          return (
            <button
              type="button"
              className="workspace-row"
              key={workspace.id}
              title={workspace.name}
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelect(workspace.id)}
            >
              <Icon name={active ? 'layersActive' : 'layers'} size={16} />
              <span>{workspace.name}</span>
              <time
                dateTime={workspace.updatedAt}
                title={new Date(workspace.updatedAt).toLocaleString()}
              >
                {modifiedLabel(workspace.updatedAt)}
              </time>
            </button>
          )
        })}
        {!loading && !items.length && <p className="workspace-none">No workspaces yet</p>}
      </nav>
    </aside>
  )

  if (!compact) return sidebar
  return (
    <dialog
      ref={drawer}
      className="workspace-drawer"
      aria-label="Workspaces"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      {sidebar}
    </dialog>
  )
}
