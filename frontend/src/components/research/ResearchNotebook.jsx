import { useEffect, useRef, useState } from 'react'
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
  // 'idle' before the first edit, then 'saved', or 'failed' when the browser
  // refused (storage full or blocked). It used to keep saying "edits save
  // automatically" after a refused write, which is a failure passing for
  // success.
  const [status, setStatus] = useState('idle')
  const latest = useRef(entries)

  useEffect(() => {
    latest.current = entries
    const t = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(entries))
        setStatus('saved')
      } catch {
        setStatus('failed')
      }
    }, 500)
    return () => clearTimeout(t)
  }, [entries, storageKey])

  // Leaving within the half second after a keystroke used to drop it: the
  // cleanup cancelled the pending save. Write the last state on the way out.
  useEffect(() => () => {
    try { localStorage.setItem(storageKey, JSON.stringify(latest.current)) } catch { /* reported above */ }
  }, [storageKey])

  function reset() {
    if (!window.confirm('Clear all notebook entries for this workspace?')) return
    setEntries({})
  }

  return (
    <div className="rw-notebook">
      <div className="rw-notebook-head">
        <span><NotebookPen size={15} style={{ verticalAlign: '-2px' }} aria-hidden="true" /> Lab notebook, kept in this browser</span>
        <span className="rw-notebook-status">
          <span role="status">
            {status === 'saved' && <><Check size={13} aria-hidden="true" /> Saved</>}
            {status === 'idle' && 'Edits save as you type'}
          </span>
          <button type="button" className="rw-notebook-reset" onClick={reset}><RotateCcw size={12} aria-hidden="true" /> Clear</button>
        </span>
      </div>
      {status === 'failed' && (
        <p className="rw-notebook-failed" role="alert">
          This browser did not save your notebook (storage is full or blocked). Copy your entries somewhere safe before you leave.
        </p>
      )}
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
