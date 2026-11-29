import { useEffect, useRef, type ReactNode } from 'react'
import type { IconDefinition } from '@fortawesome/free-solid-svg-icons'

/** Draws an icon at the size of the surrounding text. */
export function Icon({ of }: { of: IconDefinition }) {
  const [w, h, , , d] = of.icon
  return (
    <svg className="fa" viewBox={`0 0 ${w} ${h}`} fill="currentColor" aria-hidden="true">
      <path d={Array.isArray(d) ? d.join(' ') : d} />
    </svg>
  )
}

/** A pop-up window; stays in the page but hidden while closed. */
export function Modal({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title}>
      <h3>{title}</h3>
      {open && children}
    </dialog>
  )
}
