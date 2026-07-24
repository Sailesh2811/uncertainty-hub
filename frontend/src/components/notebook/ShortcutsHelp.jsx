// Keyboard-shortcuts cheat sheet modal (opened from the note toolbar or `?`).

import { X } from 'lucide-react'

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], label: 'Command palette' },
  { keys: ['/'], label: 'Insert block (slash menu)' },
  { keys: ['[['], label: 'Link a note (wiki link)' },
  { keys: ['Ctrl', 'S'], label: 'Save now' },
  { keys: ['Ctrl', 'Enter'], label: 'Run code block' },
  { keys: ['Ctrl', 'Shift', 'P'], label: 'Export PDF' },
  { keys: ['Ctrl', 'B'], label: 'Bold' },
  { keys: ['Ctrl', 'I'], label: 'Italic' },
  { keys: ['?'], label: 'Show this help' },
]

export default function ShortcutsHelp({ open, onClose }) {
  if (!open) return null
  return (
    <div className="nb-cmd-backdrop" onMouseDown={onClose}>
      <div className="nb-shortcuts" onMouseDown={(e) => e.stopPropagation()}>
        <div className="nb-shortcuts-head">
          <h2>Keyboard shortcuts</h2>
          <button onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <div className="nb-shortcuts-list">
          {SHORTCUTS.map((s) => (
            <div key={s.label} className="nb-shortcuts-row">
              <span>{s.label}</span>
              <span className="nb-shortcuts-keys">
                {s.keys.map((k) => <kbd key={k}>{k}</kbd>)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
