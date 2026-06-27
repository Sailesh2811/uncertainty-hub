import { useState, useRef, useEffect } from 'react'
import { BookOpen, ChevronDown } from 'lucide-react'
import { TEMPLATES, TEMPLATE_LEVELS } from '../../lib/quantum/templates.js'
import RichMathText from '../RichMathText.jsx'

const LEVEL_COLOR = {
  Beginner: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/30',
  Intermediate: 'text-sky-300 bg-sky-500/10 border-sky-400/30',
  Advanced: 'text-fuchsia-300 bg-fuchsia-500/10 border-fuchsia-400/30',
}

// Dropdown of predefined example circuits, grouped by level.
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
    <div className="relative min-w-[140px] shrink-0" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex h-11 w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap px-5 text-sm font-semibold rounded-xl border border-border bg-surface-soft text-text-secondary hover:bg-surface-muted transition-all"
      >
        <BookOpen size={14} /> Templates <ChevronDown size={13} className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 rounded-2xl border border-border bg-[#0C0C0F] shadow-2xl p-2 max-h-[70vh] overflow-y-auto">
          {TEMPLATE_LEVELS.map(level => (
            <div key={level} className="mb-1.5 last:mb-0">
              <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-text-muted">{level}</div>
              {TEMPLATES.filter(t => t.level === level).map(t => (
                <button
                  key={t.id}
                  onClick={() => { onLoad(t.make()); setOpen(false) }}
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-surface-muted/60 transition-colors group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-text-primary text-sm">{t.label}</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${LEVEL_COLOR[t.level]}`}>{t.level}</span>
                  </div>
                  <RichMathText as="p" value={t.blurb} className="text-[11px] text-text-muted leading-snug mt-0.5" />
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
