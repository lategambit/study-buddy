import { X } from 'lucide-react'
import { motion } from 'framer-motion'
import { Pressable } from './ui'

/** Slim top bar for focused learning sessions: close + progress + counter. */
export function SessionTopBar({
  onClose,
  progress,
  counter,
}: {
  onClose: () => void
  progress?: number
  counter?: string
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <Pressable
        onClick={onClose}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-muted"
      >
        <X className="h-5 w-5" />
      </Pressable>
      {progress != null && (
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
          <motion.div
            className="h-full rounded-full bg-accent"
            animate={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
            transition={{ type: 'spring', stiffness: 200, damping: 30 }}
          />
        </div>
      )}
      {counter && (
        <span className="shrink-0 text-[13px] font-medium tabular-nums text-muted">{counter}</span>
      )}
    </div>
  )
}
