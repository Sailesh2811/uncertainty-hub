import { useState, useRef, useEffect } from 'react'
import { BookOpen, ChevronDown } from 'lucide-react'
import { TEMPLATES, TEMPLATE_LEVELS } from '../../lib/quantum/templates.js'
import RichMathText from '../RichMathText.jsx'

// Worked examples, grouped by level — a table of contents rather than a
// dropdown of buttons.
export default function TemplatesMenu({ onLoad }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onClick = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    window.addEventListener('mousedown', onClick)
    return () => window.removeEventListener('mousedown', onClick)
  }, [open])

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        className={`cs-btn${open ? ' is-active' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
      >
        <BookOpen size={13} /> Templates <ChevronDown size={12} />
      </button>

      {open && (
        <div className="cs-menu">
          {TEMPLATE_LEVELS.map(level => (
            <div key={level}>
              <div className="cs-menu-label">{level}</div>
              {TEMPLATES.filter(t => t.level === level).map(t => (
                <button
                  key={t.id}
                  className="cs-menu-item"
                  style={{ display: 'block' }}
                  onClick={() => { onLoad(t.make(), t.label); setOpen(false) }}
                >
                  <span className="cs-menu-item-title">
                    {t.label}
                    <span className="cs-menu-tag">{t.level}</span>
                  </span>
                  <RichMathText as="p" value={t.blurb} className="cs-menu-item-blurb" />
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
