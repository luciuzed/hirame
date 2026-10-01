import { useEffect, useRef, type ReactNode } from 'react'
import { IconButton } from './icon-button'

export function Modal({
  title,
  onClose,
  onEnter,
  children,
  wide = false,
}: {
  title: string
  onClose: () => void
  onEnter?: () => void
  children: ReactNode
  wide?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  function handleKey(event: React.KeyboardEvent) {
    if (event.key !== 'Enter' || !onEnter) return
    event.preventDefault()
    onEnter()
  }

  function cancel(event: React.SyntheticEvent) {
    event.preventDefault()
    onClose()
  }

  function closeOnBackdrop(event: React.MouseEvent) {
    if (event.target === event.currentTarget) onClose()
  }

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className={'modal ' + (wide ? 'modal-wide' : '')}
      onKeyDown={handleKey}
      onCancel={cancel}
      onClick={closeOnBackdrop}
    >
      <section>
        <div className="modal-heading">
          <h2>{title}</h2>
          <IconButton icon="x" label="Close" onClick={onClose} />
        </div>
        {children}
      </section>
    </dialog>
  )
}
