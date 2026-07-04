import { useEffect, useState } from 'react'
import { NotebookPen, RotateCcw, Check } from 'lucide-react'

// A persistent lab notebook. Entries are free text, saved to localStorage per
// workspace slug, so a researcher's hypothesis / observations / conclusions
// survive reloads. Deliberately unopinionated: it records thinking, it does not
// grade it.

const SECTIONS = [
  { id: 'hypothesis', label: 'Hypothesis', placeholder: 'e.g. Increasing code distance should suppress the logical error rate below threshold.' },
  { id: 'setup', label: 'Experimental setup', placeholder: 'Distances, error rates, noise model, decoder, number of shots…' },
  { id: 'observations', label: 'Observations', placeholder: 'What did the plots and numbers actually show?' },
  { id: 'analysis', label: 'Analysis', placeholder: 'Interpret the crossing point, the scaling, the decoder comparison…' },
  { id: 'conclusion', label: 'Conclusion', placeholder: 'What can you claim, and how strongly?' },
  { id: 'future', label: 'Future questions', placeholder: 'What would you test next?' },
]

export default function ResearchNotebook({ slug }) {
  const storageKey = `research-notebook:${slug}`
  const [entries, setEntries] = useState(() => {
    try { return JSON.parse(localStorage.getItem(storageKey)) || {} } catch { return {} }
  })
  const [savedAt, setSavedAt] = useState(null)

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(entries))
        setSavedAt(Date.now())
      } catch { /* ignore quota */ }
    }, 500)
    return () => clearTimeout(t)
  }, [entries, storageKey])

  function reset() {
    if (!window.confirm('Clear all notebook entries for this workspace?')) return
    setEntries({})
  }

  return (
    <div className="rw-notebook">
      <div className="rw-notebook-head">
        <span><NotebookPen size={15} style={{ verticalAlign: '-2px' }} /> Lab notebook — autosaved to this browser</span>
        <span className="rw-notebook-status">
          {savedAt ? <><Check size={13} /> saved</> : 'edits save automatically'}
          <button type="button" className="rw-notebook-reset" onClick={reset}><RotateCcw size={12} /> clear</button>
        </span>
      </div>
      <div className="rw-notebook-grid">
        {SECTIONS.map((s) => (
          <label key={s.id} className="rw-notebook-field">
            <span className="rw-notebook-label">{s.label}</span>
            <textarea
              value={entries[s.id] || ''}
              placeholder={s.placeholder}
              onChange={(e) => setEntries((prev) => ({ ...prev, [s.id]: e.target.value }))}
              rows={s.id === 'observations' || s.id === 'analysis' ? 4 : 3}
            />
          </label>
        ))}
      </div>
    </div>
  )
}
