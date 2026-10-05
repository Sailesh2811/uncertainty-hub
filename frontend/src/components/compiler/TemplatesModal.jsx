import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, ArrowRight, Sparkles } from 'lucide-react'
import { TEMPLATES, TEMPLATE_TAGS, SDK_OPTIONS } from '../../lib/compilerTemplates.js'

/**
 * Full-screen picker for compiler starter programs.
 *
 * The dropdown it replaces held the same roster but hid every description
 * behind a title, and a title alone does not tell "Grover on two qubits"
 * from "Grover as an algorithm chapter". A visible grid with one line of
 * intent per card lets a reader who does not know Qiskit yet still pick
 * with meaning. Filter chips (SDK + topic) keep the grid short — there
 * are fourteen programs, and scrolling three rows to find the one about
 * noise is what the dropdown did wrong.
 */
function TemplatesModalInner({ currentSdk, onSelect, onClose }) {
  // Filter state is initialised from the current SDK; a fresh instance is
  // mounted on each open (keyed by the parent), so no cross-open reset is
  // needed and no state syncs from props inside an effect.
  const [sdk, setSdk] = useState(currentSdk || 'all')
  const [tag, setTag] = useState('all')

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const items = useMemo(() => {
    return TEMPLATES.filter((t) => (sdk === 'all' || t.sdk === sdk) && (tag === 'all' || t.tag === tag))
  }, [sdk, tag])

  return createPortal(
    <div className="compiler-modal-scrim" role="dialog" aria-modal="true" aria-label="Starter programs" onClick={onClose}>
      <div className="compiler-modal" onClick={(e) => e.stopPropagation()}>
        <header className="compiler-modal-head">
          <div>
            <h2 className="compiler-modal-title">
              <Sparkles size={16} /> Starter programs
            </h2>
            <p className="compiler-modal-sub">
              Pick a program to open in the editor. Each one runs as is, and you can take it apart from there.
            </p>
          </div>
          <button className="compiler-modal-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>

        <div className="compiler-modal-filters">
          <div className="compiler-filter-group" role="tablist" aria-label="SDK">
            <button
              type="button"
              className={`compiler-filter-chip${sdk === 'all' ? ' is-active' : ''}`}
              onClick={() => setSdk('all')}
            >
              All SDKs
            </button>
            {SDK_OPTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`compiler-filter-chip${sdk === s.id ? ' is-active' : ''}`}
                onClick={() => setSdk(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="compiler-filter-group" role="tablist" aria-label="Topic">
            <button
              type="button"
              className={`compiler-filter-chip${tag === 'all' ? ' is-active' : ''}`}
              onClick={() => setTag('all')}
            >
              All topics
            </button>
            {TEMPLATE_TAGS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`compiler-filter-chip${tag === t.id ? ' is-active' : ''}`}
                onClick={() => setTag(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="compiler-modal-grid">
          {items.length === 0 && (
            <p className="compiler-modal-empty">No program matches that combination. Reset a filter to see more.</p>
          )}
          {items.map((t) => {
            const sdkLabel = SDK_OPTIONS.find((s) => s.id === t.sdk)?.label || t.sdk
            const lines = t.code.split('\n').length
            return (
              <button
                key={`${t.sdk}-${t.label}`}
                type="button"
                className="compiler-modal-card"
                onClick={() => onSelect(t)}
              >
                <div className="compiler-modal-card-head">
                  <span className="compiler-modal-card-title">{t.label}</span>
                  <span className="compiler-modal-card-sdk">{sdkLabel}</span>
                </div>
                <p className="compiler-modal-card-body">{t.description}</p>
                <div className="compiler-modal-card-foot">
                  <span className="compiler-modal-card-meta">{lines} lines</span>
                  <span className="compiler-modal-card-cta">
                    Load <ArrowRight size={12} />
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default function TemplatesModal({ open, currentSdk, onSelect, onClose }) {
  if (!open) return null
  return <TemplatesModalInner currentSdk={currentSdk} onSelect={onSelect} onClose={onClose} />
}
