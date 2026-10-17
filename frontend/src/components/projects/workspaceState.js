import { useEffect, useState } from 'react'

/*
 * State for the project workspace shell (WorkspaceShell.jsx draws it). Kept
 * apart from the components so that file exports components only, which is
 * what React Fast Refresh needs.
 */

// Default share of the split given to the brief, and the clamp that keeps
// neither panel from collapsing to an unusable width while dragging.
export const DEFAULT_BRIEF_PCT = 44
export const MIN_BRIEF_PCT = 30
export const MAX_BRIEF_PCT = 64

// Snap presets: the three ratios people actually want.
export const PRESETS = [
  { key: 'theory', label: 'Theory', pct: 60 },
  { key: 'even', label: 'Even', pct: 50 },
  { key: 'lab', label: 'Lab', pct: 34 },
]

const clampPct = (pct) => Math.max(MIN_BRIEF_PCT, Math.min(MAX_BRIEF_PCT, pct))

/**
 * Resizable split state. Pure UI state, nothing persisted server-side.
 * `startDrag(el)` takes the split element itself (the divider's parent), so
 * no ref has to be threaded through the page.
 */
export function useSplit() {
  const [briefPct, setRaw] = useState(DEFAULT_BRIEF_PCT)
  const [dragEl, setDragEl] = useState(null)

  // While dragging, listen on the window so the pointer can leave the divider;
  // the effect's cleanup removes the listeners and restores the cursor, which
  // also covers an unmount mid-drag.
  useEffect(() => {
    if (!dragEl) return undefined
    const onMove = (e) => {
      const rect = dragEl.getBoundingClientRect()
      if (rect.width > 0) setRaw(clampPct(((e.clientX - rect.left) / rect.width) * 100))
    }
    const onUp = () => setDragEl(null)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [dragEl])

  return {
    briefPct,
    setBriefPct: (pct) => setRaw(clampPct(pct)),
    startDrag: (el) => setDragEl(el),
    presetIsActive: (p) => Math.abs(p.pct - briefPct) < 2.5,
  }
}

/** Props for the panel a TabStrip tab controls. */
export function tabPanelProps(idPrefix, key, active) {
  return {
    role: 'tabpanel',
    id: `${idPrefix}-panel-${key}`,
    'aria-labelledby': `${idPrefix}-tab-${key}`,
    hidden: !active,
  }
}

/**
 * Keys of the tabs that have been opened at least once. A workbench panel
 * mounts the first time its tab is chosen and then stays mounted (hidden),
 * so switching from Code to Lab and back keeps the editor buffer, the run
 * output and the lab's settings. It used to unmount, and every switch threw
 * the reader's code away.
 */
export function useVisited(active) {
  const [visited, setVisited] = useState(() => new Set([active]))
  if (!visited.has(active)) {
    const next = new Set(visited)
    next.add(active)
    setVisited(next)
    return next
  }
  return visited
}
