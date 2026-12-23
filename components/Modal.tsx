import { ReactNode, useLayoutEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { Language } from '../content/projects'

interface Props {
  language: Language
  title: string
  children: ReactNode
  className?: string
  onClose: () => void
}

export function Modal({ language, title, children, className = '', onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    const opener = document.activeElement
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-initial-focus]')?.focus()
    // Close before React detaches the dialog so focus can return to its trigger.
    return () => {
      dialog.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={'modal ' + className}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal-surface">
        <button
          type="button"
          className="round close"
          aria-label={language === 'zh' ? '關閉' : 'Close'}
          onClick={onClose}
        >
          <X size={21} />
        </button>
        {children}
      </div>
    </dialog>
  )
}
