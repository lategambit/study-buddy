import { type ReactNode } from 'react'
import { motion, type HTMLMotionProps } from 'framer-motion'
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'
import { haptic } from '@/lib/haptics'

/** Full-height, centered, mobile-width page container with safe-area padding. */
export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('min-h-dvh w-full', className)}>
      <div className="mx-auto w-full max-w-screen px-5 pb-32 pt-[max(env(safe-area-inset-top),1.25rem)]">
        {children}
      </div>
    </div>
  )
}

/** iOS-style large title header. Keep to one title + optional subtitle/action. */
export function AppBar({
  title,
  subtitle,
  right,
  onBack,
}: {
  title: string
  subtitle?: string
  right?: ReactNode
  onBack?: () => void
}) {
  return (
    <header className="mb-6">
      {onBack && (
        <Pressable
          onClick={onBack}
          className="mb-3 -ml-1.5 inline-flex items-center gap-0.5 rounded-full py-1 pl-1 pr-3 text-[15px] font-medium text-muted"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2.4} />
          Zurück
        </Pressable>
      )}
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          {subtitle && (
            <p className="truncate text-[13px] font-medium uppercase tracking-wide text-muted">
              {subtitle}
            </p>
          )}
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-text">{title}</h1>
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
    </header>
  )
}

/** Flat content card — NOT glass. Dezente Border + hauchzarter Schatten. */
export function Card({ className, children, ...rest }: HTMLMotionProps<'div'>) {
  return (
    <motion.div
      className={cn('rounded-3xl border border-border bg-surface p-5 shadow-soft', className)}
      {...rest}
    >
      {children}
    </motion.div>
  )
}

type PressableProps = HTMLMotionProps<'button'> & { withHaptic?: boolean }

/** Button that scales subtly on press (Apple-feder) and fires a light haptic. */
export function Pressable({ className, onClick, withHaptic = true, children, ...rest }: PressableProps) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className={cn('select-none outline-none focus-visible:ring-2 focus-visible:ring-accent/60', className)}
      onClick={(e) => {
        if (withHaptic) haptic(8)
        onClick?.(e)
      }}
      {...rest}
    >
      {children}
    </motion.button>
  )
}

export function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={cn('mb-3 px-1 text-[15px] font-semibold tracking-tight text-text', className)}>
      {children}
    </h2>
  )
}

/** Calm empty state used while modules are still unpopulated. */
export function EmptyState({
  icon,
  title,
  hint,
}: {
  icon?: ReactNode
  title: string
  hint?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-border bg-surface/40 px-6 py-10 text-center">
      {icon && <div className="mb-1 text-muted">{icon}</div>}
      <p className="text-[15px] font-medium text-text">{title}</p>
      {hint && <p className="max-w-[24ch] text-[13px] leading-relaxed text-muted">{hint}</p>}
    </div>
  )
}

/** Grouped list container (iOS-style inset list). */
export function ListGroup({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface shadow-soft',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function ListRow({
  icon: Icon,
  label,
  sub,
  right,
  onClick,
  accent,
}: {
  icon?: LucideIcon
  label: string
  sub?: string
  right?: ReactNode
  onClick?: () => void
  accent?: boolean
}) {
  const inner = (
    <div className="flex items-center gap-3.5 px-4 py-3.5">
      {Icon && (
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
            accent ? 'bg-accent/12 text-accent' : 'bg-surface-2 text-muted',
          )}
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
        </div>
      )}
      <div className="min-w-0 flex-1 text-left">
        <p className="text-[15px] font-medium text-text">{label}</p>
        {sub && <p className="text-[13px] text-muted">{sub}</p>}
      </div>
      {right ?? (onClick ? <ChevronRight className="h-5 w-5 shrink-0 text-muted" /> : null)}
    </div>
  )
  if (onClick) {
    return (
      <Pressable onClick={onClick} className="block w-full">
        {inner}
      </Pressable>
    )
  }
  return inner
}

/** Minimal toggle switch. */
export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        haptic(8)
        onChange(!checked)
      }}
      className={cn(
        'relative h-7 w-[46px] shrink-0 rounded-full transition-colors duration-200',
        checked ? 'bg-accent' : 'border border-border bg-surface-2',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all duration-200',
          checked ? 'left-[20px]' : 'left-0.5',
        )}
      />
    </button>
  )
}

/** Small accent-tinted pill badge (e.g. "3 fällig"). */
export function Badge({
  children,
  accent,
  className,
}: {
  children: ReactNode
  accent?: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-semibold',
        className,
      )}
      style={
        accent
          ? { backgroundColor: `${accent}22`, color: accent }
          : undefined
      }
    >
      {children}
    </span>
  )
}
