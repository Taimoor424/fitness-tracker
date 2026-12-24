import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

// Native <dialog>: focus trapping, Escape and inert background come for free.
export default function Sheet({ title, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      {/* Scroll here, not on the dialog: a press on the dialog’s own scroll bar looks
          the same as a press on the backdrop, which closes it. */}
      <div className="max-h-[92dvh] overflow-y-auto overscroll-contain p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="sheet-title" className="text-xl font-semibold">
            {title}
          </h2>
          <button type="button" className="btn-icon -mr-2" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
