import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import { App } from './App'
import { applyTheme, useSettings } from './store/settings'

// Apply persisted theme before first paint to avoid a flash.
applyTheme(useSettings.getState().theme)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
