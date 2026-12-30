import { NavLink } from 'react-router-dom'
import { Home, GraduationCap, Library, LineChart, MoreHorizontal, type LucideIcon } from 'lucide-react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'
import { haptic } from '@/lib/haptics'

interface Tab {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const TABS: Tab[] = [
  { to: '/', label: 'Heute', icon: Home, end: true },
  { to: '/lernen', label: 'Lernen', icon: GraduationCap },
  { to: '/bibliothek', label: 'Bibliothek', icon: Library },
  { to: '/noten', label: 'Noten', icon: LineChart },
  { to: '/mehr', label: 'Mehr', icon: MoreHorizontal },
]

export function TabBar() {
  return (
    <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center pad-safe-bottom">
      <div className="glass pointer-events-auto mb-3 flex items-center gap-0.5 rounded-full px-1.5 py-1.5 shadow-glass">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            onClick={() => haptic(8)}
            aria-label={tab.label}
            className="relative block"
          >
            {({ isActive }) => (
              <div
                className={cn(
                  'relative flex h-12 w-[60px] flex-col items-center justify-center gap-0.5 rounded-full transition-colors duration-200',
                  isActive ? 'text-accent' : 'text-muted',
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="tab-pill"
                    className="absolute inset-0 rounded-full bg-accent/[0.14]"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <tab.icon className="relative h-[21px] w-[21px]" strokeWidth={2.1} />
                <span className="relative text-[10px] font-semibold leading-none">{tab.label}</span>
              </div>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
