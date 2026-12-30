import { type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

/** Apple-style bottom sheet (glass). Drag down or tap the backdrop to close. */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
}) {
  // AnimatePresence braucht direkte motion-Kinder mit key — ein Fragment
  // verhindert das Unmounten beim Schließen.
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="sheet-backdrop"
          className="fixed inset-0 z-50 bg-black/50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        />
      )}
      {open && (
        <motion.div
          key="sheet-panel"
          className="glass fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88dvh] w-full max-w-screen overflow-y-auto rounded-t-4xl px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] pt-3 shadow-glass"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.4 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 120 || info.velocity.y > 600) onClose()
          }}
        >
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-text/20" />
          {title && <h2 className="mb-4 text-center text-[17px] font-bold">{title}</h2>}
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
