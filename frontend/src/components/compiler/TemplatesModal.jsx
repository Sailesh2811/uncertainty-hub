import { useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, ArrowRight } from 'lucide-react'
import { TEMPLATES, TEMPLATE_TAGS, SDK_OPTIONS } from '../../lib/compilerTemplates.js'
import { useDialog } from '../../lib/useDialog.js'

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
  const panelRef = useRef(null)
  // Focus in, Escape, inert page behind, focus back to the Examples button.
  useDialog(panelRef, { onClose })

  const items = useMemo(() => {
    return TEMPLATES.filter((t) => (sdk === 'all' || t.sdk === sdk) && (tag === 'all' || t.tag === tag))
  }, [sdk, tag])

  return createPortal(
    <div className="compiler-modal-scrim" onClick={onClose}>
      <div
        ref={panelRef}
        className="compiler-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="compiler-templates-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="compiler-modal-head">
          <div>
            <h2 id="compiler-templates-title" className="compiler-modal-title">Starter programs</h2>
            <p className="compiler-modal-sub">
              Pick a program to open in the editor. Each one runs as is, and you can take it apart from there.
              The program in the editor now is kept for one step, so you can bring it back.
            </p>
          </div>
          <button type="button" className="compiler-modal-close" onClick={onClose} aria-label="Close starter programs">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="compiler-modal-filters">
          {/* Single choice in each row: toggle buttons with aria-pressed, in
              a labelled group. They filter a list; they are not tabs. */}
          <div className="compiler-filter-group" role="group" aria-labelledby="compiler-filter-sdk">
            <p id="compiler-filter-sdk" className="compiler-filter-legend">SDK</p>
            <button
              type="button"
              className={`compiler-filter-chip${sdk === 'all' ? ' is-active' : ''}`}
              aria-pressed={sdk === 'all'}
              onClick={() => setSdk('all')}
            >
              All SDKs
            </button>
            {SDK_OPTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`compiler-filter-chip${sdk === s.id ? ' is-active' : ''}`}
                aria-pressed={sdk === s.id}
                onClick={() => setSdk(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="compiler-filter-group" role="group" aria-labelledby="compiler-filter-topic">
            <p id="compiler-filter-topic" className="compiler-filter-legend">Topic</p>
            <button
              type="button"
              className={`compiler-filter-chip${tag === 'all' ? ' is-active' : ''}`}
              aria-pressed={tag === 'all'}
              onClick={() => setTag('all')}
            >
              All topics
            </button>
            {TEMPLATE_TAGS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`compiler-filter-chip${tag === t.id ? ' is-active' : ''}`}
                aria-pressed={tag === t.id}
                onClick={() => setTag(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <p className="sr-only" role="status">{items.length} program{items.length === 1 ? '' : 's'} shown</p>
        <div className="compiler-modal-grid">
          {items.length === 0 && (
            <p className="compiler-modal-empty">No program matches that combination. Set one of the filters back to All to see more.</p>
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
                <span className="compiler-modal-card-head">
                  <span className="compiler-modal-card-title">{t.label}</span>
                  <span className="compiler-modal-card-sdk">{sdkLabel}</span>
                </span>
                <span className="compiler-modal-card-body">{t.description}</span>
                <span className="compiler-modal-card-foot">
                  <span className="compiler-modal-card-meta">{lines} lines</span>
                  <span className="compiler-modal-card-cta" aria-hidden="true">
                    Open <ArrowRight size={12} />
                  </span>
                </span>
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
