import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Notebook as NotebookIcon, Plus, Search, Type, Code2, Cpu, Tag as TagIcon, X,
} from 'lucide-react'
import { listNotes, createNote, searchNotes, allTags } from '../lib/notebook/notebookStore.js'
import { TEMPLATES } from '../lib/notebook/templates.js'

function relativeTime(ts) {
  if (!ts) return ''
  const diff = Date.now() - ts
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min}m ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h ago`
  const day = Math.floor(hr / 24)
  if (day < 7) return `${day}d ago`
  return new Date(ts).toLocaleDateString()
}

// First non-empty line of text content, for the card preview.
function snippet(note) {
  for (const b of note.content || []) {
    if (b.type === 'text' && b.markdown.trim()) {
      return b.markdown
        .replace(/[#>*`_$-]/g, '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)[0]
        ?.slice(0, 140)
    }
  }
  return ''
}

function blockCounts(note) {
  const counts = { text: 0, code: 0, circuit: 0 }
  for (const b of note.content || []) counts[b.type] = (counts[b.type] || 0) + 1
  return counts
}

function TemplatePicker({ onPick, onClose }) {
  return (
    <div className="nb-modal-backdrop" onClick={onClose}>
      <div className="nb-modal" onClick={(e) => e.stopPropagation()}>
        <div className="nb-modal-head">
          <h2>New note</h2>
          <button onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <p className="nb-modal-sub">Start from a template, or a blank page.</p>
        <div className="nb-template-grid">
          {TEMPLATES.map((t) => (
            <button key={t.id} className="nb-template-card" onClick={() => onPick(t.id)}>
              <span className="nb-template-label">{t.label}</span>
              <span className="nb-template-desc">{t.description}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function Notebook() {
  const navigate = useNavigate()
  const [notes] = useState(() => listNotes())
  const [query, setQuery] = useState('')
  const [activeTag, setActiveTag] = useState(null)
  const [picking, setPicking] = useState(false)

  const tags = useMemo(() => allTags(notes), [notes])

  const visible = useMemo(() => {
    let result = searchNotes(notes, query)
    if (activeTag) result = result.filter((n) => (n.tags || []).includes(activeTag))
    return result
  }, [notes, query, activeTag])

  function handlePick(templateId) {
    const tpl = TEMPLATES.find((t) => t.id === templateId)
    const seed = tpl.build()
    const note = createNote({ ...seed, templateType: templateId })
    navigate(`/notebook/${note.id}`)
  }

  return (
    <div className="nb-dash">
      <div className="nb-dash-header">
        <div>
          <span className="nb-eyebrow">
            <NotebookIcon size={13} /> Research Notebook
          </span>
          <h1 className="nb-dash-title">Your quantum notes</h1>
          <p className="nb-dash-sub">
            Write notes with rendered LaTeX, embed live circuits from the Composer, and run code from the Compiler — all in one place.
          </p>
        </div>
        <button className="nb-new-btn" onClick={() => setPicking(true)}>
          <Plus size={16} /> New note
        </button>
      </div>

      {/* Search + tag filter */}
      <div className="nb-controls">
        <div className="nb-search">
          <Search size={15} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes…"
          />
          {query && (
            <button onClick={() => setQuery('')} aria-label="Clear search">
              <X size={14} />
            </button>
          )}
        </div>
        {tags.length > 0 && (
          <div className="nb-tagfilter">
            <TagIcon size={13} className="nb-tagfilter-icon" />
            {tags.map((t) => (
              <button
                key={t}
                className={`nb-tagfilter-chip${activeTag === t ? ' is-active' : ''}`}
                onClick={() => setActiveTag((cur) => (cur === t ? null : t))}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Notes grid */}
      {visible.length === 0 ? (
        <div className="nb-empty">
          {notes.length === 0 ? (
            <>
              <NotebookIcon size={34} />
              <p>No notes yet.</p>
              <button className="nb-new-btn" onClick={() => setPicking(true)}>
                <Plus size={16} /> Create your first note
              </button>
            </>
          ) : (
            <p>No notes match your search.</p>
          )}
        </div>
      ) : (
        <div className="nb-grid">
          {visible.map((note) => {
            const counts = blockCounts(note)
            return (
              <button key={note.id} className="nb-card" onClick={() => navigate(`/notebook/${note.id}`)}>
                <h3 className="nb-card-title">{note.title || 'Untitled note'}</h3>
                <p className="nb-card-snippet">{snippet(note) || 'Empty note'}</p>
                <div className="nb-card-badges">
                  {counts.text > 0 && (
                    <span className="nb-badge"><Type size={11} /> {counts.text}</span>
                  )}
                  {counts.code > 0 && (
                    <span className="nb-badge"><Code2 size={11} /> {counts.code}</span>
                  )}
                  {counts.circuit > 0 && (
                    <span className="nb-badge"><Cpu size={11} /> {counts.circuit}</span>
                  )}
                </div>
                {note.tags?.length > 0 && (
                  <div className="nb-card-tags">
                    {note.tags.map((t) => (
                      <span key={t} className="nb-card-tag">{t}</span>
                    ))}
                  </div>
                )}
                <span className="nb-card-time">{relativeTime(note.updatedAt)}</span>
              </button>
            )
          })}
        </div>
      )}

      {picking && <TemplatePicker onPick={handlePick} onClose={() => setPicking(false)} />}
    </div>
  )
}
