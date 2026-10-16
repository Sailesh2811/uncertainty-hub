import { useEffect, useState } from 'react'
import { Sun, Moon } from 'lucide-react'
import { currentMode, toggleMode, subscribeMode } from '../lib/themeMode.js'

/**
 * Light/dark toggle, mounted in the top bar next to the account menu.
 * Styles sit under `.app-topbar-theme` in index.css so the chrome keeps
 * one home for its own rules.
 */
export default function ThemeToggle() {
  const [mode, setLocal] = useState(() => currentMode())

  useEffect(() => subscribeMode(setLocal), [])

  const isDark = mode === 'dark'
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <button
      type="button"
      className="app-topbar-theme"
      onClick={toggleMode}
      aria-label={label}
      title={label}
    >
      {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
    </button>
  )
}
