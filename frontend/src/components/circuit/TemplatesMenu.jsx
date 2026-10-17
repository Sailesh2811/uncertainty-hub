import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, X } from 'lucide-react'
import { useDialog } from '../../lib/useDialog.js'
import { TEMPLATES, TEMPLATE_LEVELS } from '../../lib/quantum/templates.js'
import RichMathText from '../RichMathText.jsx'

/**
 * Templates picker.
 *
 * Was an in-place dropdown that unfurled under the toolbar button and ran
 * past the composer edge once the roster grew. Now opens a centred modal
 * popup over the sandbox, same contract as every other picker in the app
 * (uses the shared .cs-modal-* styles so it reads as one system). The modal
 * closes on Escape, on backdrop click, on the ✕ header button, and when a
 * template is loaded.
 */
export default function TemplatesMenu({ onLoad }) {
  const [open, setOpen] = useState(false)
  // Escape, focus in, inert page behind, focus back to the Templates button.
  const panelRef = useRef(null)
  const close = useCallback(() => setOpen(false), [])
  useDialog(panelRef, { open, onClose: close })

  useEffect(() => {
    if (!open) return undefined
    // Lock body scroll while the modal is open so the sandbox underneath
    // does not scroll under the backdrop.
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  function pick(template) {
    onLoad(template.make(), template.label)
    setOpen(false)
  }

  const modal = open && createPortal(
    <div
      className="cs-modal-backdrop"
      onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false) }}
      role="presentation"
    >
      <div ref={panelRef} tabIndex={-1} className="cs-modal cs-templates-modal" role="dialog" aria-modal="true" aria-labelledby="templates-title">
        <div className="cs-modal-head">
          <div>
            <h2 className="cs-modal-title" id="templates-title">Templates</h2>
            <p className="cs-modal-sub">
              Pick a worked example to load onto the canvas. Take it apart from there.
            </p>
          </div>
          <button
            type="button"
            className="cs-icon-btn"
            onClick={() => setOpen(false)}
            aria-label="Close templates"
          >
            <X size={16} />
          </button>
        </div>

        <div className="cs-modal-body cs-templates-body">
          {TEMPLATE_LEVELS.map(level => {
            const rows = TEMPLATES.filter(t => t.level === level)
            if (!rows.length) return null
            return (
              <section key={level} className="cs-templates-group">
                <h3 className="cs-templates-level">{level}</h3>
                <div className="cs-templates-grid">
                  {rows.map(t => (
                    <button
                      key={t.id}
                      type="button"
                      className="cs-templates-card"
                      onClick={() => pick(t)}
                    >
                      <span className="cs-templates-card-title">{t.label}</span>
                      <RichMathText as="span" value={t.blurb} className="cs-templates-card-blurb" />
                    </button>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </div>,
    document.body,
  )

  return (
    <>
      <button
        type="button"
        className={`cs-btn${open ? ' is-active' : ''}`}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <BookOpen size={16} aria-hidden="true" /> Templates
      </button>
      {modal}
    </>
  )
}
