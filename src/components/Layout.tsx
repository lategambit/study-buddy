import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { TabBar } from './TabBar'

// Focused, full-screen sessions hide the tab bar (E-Reader-Prinzip:
// Werkzeuge verstecken). They provide their own close button.
function isFullscreen(path: string): boolean {
  return (
    /\/(karteikarten|quiz)$/.test(path) ||
    path === '/fehler' ||
    path === '/bibliothek/gespeichert' ||
    /^\/bibliothek\/(buecher\/[^/]+\/|doc\/)/.test(path) ||
    /^\/lernen\/[^/]+\/(fotos|pfad|training)\/[^/]+$/.test(path)
  )
}

export function Layout() {
  const location = useLocation()
  // Animate only when the top-level tab changes (not on inner navigations).
  const tabKey = '/' + (location.pathname.split('/')[1] ?? '')
  const fullscreen = isFullscreen(location.pathname)

  return (
    <div className="relative min-h-dvh bg-bg">
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={tabKey}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>
      {!fullscreen && <TabBar />}
    </div>
  )
}
