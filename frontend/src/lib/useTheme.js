import { useCallback, useSyncExternalStore } from 'react'
import {
  applyTheme,
  clearThemePreference,
  isFollowingSystem,
  persistTheme,
  resolveInitialTheme,
  watchSystemTheme,
} from './themeMode.js'

/**
 * Read and change the active theme.
 *
 *   const { theme, toggleTheme } = useTheme()
 *
 * Deliberately not a React context. The source of truth is
 * `document.documentElement.dataset.theme`, which is already set by the inline
 * bootstrap in index.html before React mounts — wrapping that in a provider
 * would mean two places could disagree about the current theme, and would
 * force every consumer under a provider that only exists to re-broadcast a DOM
 * attribute. useSyncExternalStore subscribes to the DOM directly instead, so
 * any component anywhere can read the theme with no wiring.
 */

const listeners = new Set()

function emit() {
  listeners.forEach(fn => fn())
}

function subscribe(onStoreChange) {
  listeners.add(onStoreChange)

  // Two external sources can change the theme behind our back:
  //   1. another tab of the app writing to localStorage
  //   2. the OS flipping appearance, if the user has never chosen explicitly
  const stopWatchingSystem = watchSystemTheme(next => {
    if (isFollowingSystem()) {
      applyTheme(next)
      emit()
    }
  })

  function onStorage(event) {
    if (event.key === 'qualium-theme') {
      applyTheme(resolveInitialTheme())
      emit()
    }
  }
  window.addEventListener('storage', onStorage)

  return () => {
    listeners.delete(onStoreChange)
    stopWatchingSystem()
    window.removeEventListener('storage', onStorage)
  }
}

function getSnapshot() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

/** Server/prerender snapshot. The real value is resolved on the client. */
function getServerSnapshot() {
  return 'light'
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const setTheme = useCallback(next => {
    applyTheme(next)
    persistTheme(next)
    emit()
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(getSnapshot() === 'dark' ? 'light' : 'dark')
  }, [setTheme])

  /** Drop the explicit choice and track the OS again. */
  const useSystemTheme = useCallback(() => {
    clearThemePreference()
    applyTheme(resolveInitialTheme())
    emit()
  }, [])

  return { theme, isDark: theme === 'dark', setTheme, toggleTheme, useSystemTheme }
}
