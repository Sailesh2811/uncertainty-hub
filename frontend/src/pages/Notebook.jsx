import { useState, useMemo, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Notebook as NotebookIcon, Plus, Search, Type, Code2, Cpu, Tag as TagIcon, X,
  Star, Folder, Copy, Clock3, FileText, Filter, Command, Download, Upload, AlertTriangle,
  MoreHorizontal, Lightbulb,
} from 'lucide-react'
import {
  listNotes, createNote, searchNotes, allTags, allFolders, updateNote, duplicateNote,
  getRecentNotes, exportAllNotes, importNotes, getStorageInfo, DEFAULT_FOLDER,
} from '../lib/notebook/notebookStore.js'
import { TEMPLATES, templateBlockTypes } from '../lib/notebook/templates.js'
import { tagColor } from '../lib/notebook/noteUtils.js'
import CommandPalette from '../components/notebook/CommandPalette.jsx'
import ToastHost from '../components/notebook/ui/ToastHost.jsx'
import { toastSuccess, toastError } from '../components/notebook/ui/toast.js'

const GUIDE_DISMISSED_KEY = 'qcb.notebook.guideDismissed'

const BLOCK_CHIP = {
  text: { Icon: Type, label: 'Notes' },
  code: { Icon: Code2, label: 'Code' },
  circuit: { Icon: Cpu, label: 'Circuit' },
}

// Highlight query matches inside a plain-text snippet.
function highlightMatch(text, query) {
  const q = (query || '').trim()
  if (!q || !text) return text
  const terms = q.split(/\s+/).filter(Boolean).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (!terms.length) return text
  const splitRe = new RegExp(`(${terms.join('|')})`, 'ig')
  const testRe = new RegExp(`^(?:${terms.join('|')})$`, 'i')
  return text.split(splitRe).map((part, i) =>
    testRe.test(part) ? <mark key={i} className="nb-hit">{part}</mark> : part,
  )
}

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

function snippet(note) {
  for (const b of note.content || []) {
    if (b.type === 'text' && b.markdown?.trim()) {
      return b.markdown
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/\$\$[\s\S]*?\$\$/g, ' formula ')
        .replace(/\$([^$\n]+?)\$/g, '$1')
        .replace(/[#>*`_$-]/g, '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)[0]
        ?.slice(0, 150)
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
          <div>
            <h2>New note</h2>
            <p className="nb-modal-sub">Start fast with a structure you can edit immediately.</p>
          </div>
          <button onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="nb-template-grid">
          {TEMPLATES.map((t) => {
            const types = templateBlockTypes(t)
            return (
              <button key={t.id} className="nb-template-card" onClick={() => onPick(t.id)}>
                <span className="nb-template-label">{t.label}</span>
                <span className="nb-template-desc">{t.description}</span>
                <span className="nb-template-chips">
                  {types.map((type) => {
                    const chip = BLOCK_CHIP[type]
                    return (
                      <span key={type} className="nb-template-chip">
                        <chip.Icon size={11} /> {chip.label}
                      </span>
                    )
                  })}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default function Notebook() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [notes, setNotes] = useState(() => listNotes())
  const [query, setQuery] = useState(() => searchParams.get('search') || '')
  const [activeTag, setActiveTag] = useState(null)
  const [activeFolder, setActiveFolder] = useState('all')
  const [showPinnedOnly, setShowPinnedOnly] = useState(false)
  const [picking, setPicking] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [guideDismissed, setGuideDismissed] = useState(
    () => localStorage.getItem(GUIDE_DISMISSED_KEY) === '1',
  )

  const tags = useMemo(() => allTags(notes), [notes])
  const folders = useMemo(() => allFolders(notes), [notes])
  // eslint-disable-next-line react-hooks/exhaustive-deps -- recompute when the note set changes
  const recent = useMemo(() => getRecentNotes(5), [notes])

  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!moreOpen) return
    function onDown(e) {
      if (!e.target.closest?.('.nb-more-menu')) setMoreOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [moreOpen])

  function dismissGuide() {
    localStorage.setItem(GUIDE_DISMISSED_KEY, '1')
    setGuideDismissed(true)
  }

  const totalBlocks = useMemo(
    () => notes.reduce((sum, note) => sum + (note.content?.length || 0), 0),
    [notes],
  )

  const pinnedCount = useMemo(() => notes.filter((note) => note.pinned).length, [notes])
  const recentNote = useMemo(() => notes[0] || null, [notes])

  const visible = useMemo(() => {
    let result = searchNotes(notes, query)
    if (activeFolder !== 'all') result = result.filter((n) => (n.folder || DEFAULT_FOLDER) === activeFolder)
    if (activeTag) result = result.filter((n) => (n.tags || []).includes(activeTag))
    if (showPinnedOnly) result = result.filter((n) => n.pinned)
    return result
  }, [notes, query, activeFolder, activeTag, showPinnedOnly])

  const importRef = useRef(null)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- recompute footprint when the note set changes
  const storage = useMemo(() => getStorageInfo(), [notes])

  function refreshNotes() {
    setNotes(listNotes())
  }

  // Local-only notes need an escape hatch: export the whole notebook to a JSON
  // file the user can re-import on another browser or after a cleared cache.
  function exportBackup() {
    const bundle = exportAllNotes()
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `quantum-notebook-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    toastSuccess(`Exported ${bundle.notes.length} note${bundle.notes.length === 1 ? '' : 's'}`)
  }

  function importBackup(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const payload = JSON.parse(String(reader.result))
        const { imported, ok } = importNotes(payload, { mode: 'merge' })
        if (!ok) {
          toastError('Import failed — the file was unreadable or storage is full.')
          return
        }
        refreshNotes()
        toastSuccess(`Imported ${imported} note${imported === 1 ? '' : 's'}`)
      } catch {
        toastError("That file isn't a valid notebook export.")
      }
    }
    reader.readAsText(file)
  }

  function handlePick(templateId) {
    const tpl = TEMPLATES.find((t) => t.id === templateId)
    const seed = tpl.build()
    const note = createNote({ ...seed, templateType: templateId })
    navigate(`/notebook/${note.id}`)
  }

  function handleBlankNote() {
    const note = createNote({ folder: activeFolder === 'all' ? DEFAULT_FOLDER : activeFolder })
    navigate(`/notebook/${note.id}`)
  }

  function togglePin(note, event) {
    event.stopPropagation()
    updateNote(note.id, { pinned: !note.pinned })
    refreshNotes()
  }

  function handleDuplicate(note, event) {
    event.stopPropagation()
    const copy = duplicateNote(note.id)
    refreshNotes()
    if (copy) navigate(`/notebook/${copy.id}`)
  }

  const commandItems = useMemo(() => {
    const create = [
      { key: 'new-blank', section: 'Create', title: 'New blank note', Icon: Plus, run: handleBlankNote },
      ...TEMPLATES.map((t) => ({
        key: `new-${t.id}`, section: 'Create', title: `New: ${t.label}`, hint: t.description, Icon: Plus,
        run: () => handlePick(t.id),
      })),
    ]
    const open = notes.slice(0, 40).map((n) => ({
      key: `open-${n.id}`, section: 'Open note', title: n.title || 'Untitled note', hint: n.folder,
      Icon: FileText, keywords: (n.tags || []).join(' '),
      run: () => navigate(`/notebook/${n.id}`),
    }))
    return [...create, ...open]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notes])

  return (
    <div className="nb-dash">
      <div className="nb-dash-header nb-dash-header-pro">
        <div>
          <span className="nb-eyebrow">
            <NotebookIcon size={13} /> Research Notebook
          </span>
          <h1 className="nb-dash-title">Your quantum notes</h1>
          <p className="nb-dash-sub">
            Make clean study notes with folders, pins, rendered KaTeX, runnable code, and saved circuits in one place.
          </p>
        </div>
        <div className="nb-header-actions">
          <button className="nb-new-btn nb-new-btn-secondary" onClick={() => setCmdOpen(true)} title="Command palette (Ctrl+K)">
            <Command size={16} /> Search
          </button>
          {recentNote && (
            <button className="nb-new-btn nb-new-btn-secondary" onClick={() => navigate(`/notebook/${recentNote.id}`)}>
              <Clock3 size={16} /> Continue latest
            </button>
          )}
          <div className="nb-more-menu nb-dash-more-menu">
            <button
              className={`nb-icon-btn${moreOpen ? ' is-open' : ''}`}
              onClick={() => setMoreOpen((o) => !o)}
              title="More actions"
              aria-label="More actions"
              aria-haspopup="menu"
              aria-expanded={moreOpen}
            >
              <MoreHorizontal size={18} />
            </button>
            {moreOpen && (
              <div className="nb-more-pop">
                <button onClick={() => { handleBlankNote() }}>
                  <Plus size={15} /> Blank note
                </button>
                <div className="nb-more-sep" />
                <button onClick={() => { exportBackup(); setMoreOpen(false) }}>
                  <Download size={15} /> Export backup
                </button>
                <button onClick={() => { importRef.current?.click(); setMoreOpen(false) }}>
                  <Upload size={15} /> Import backup
                </button>
              </div>
            )}
          </div>
          <button className="nb-new-btn" onClick={() => setPicking(true)}>
            <Plus size={16} /> New note
          </button>
          <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={importBackup} />
        </div>
      </div>

      {storage.ratio > 0.75 && (
        <div className="nb-storage-warn" role="alert">
          <AlertTriangle size={15} />
          <span>
            Local storage is {Math.round(storage.ratio * 100)}% full. Notes are saved only in this browser —
            <button className="nb-storage-warn-action" onClick={exportBackup}>export a backup</button>
            to avoid losing them.
          </span>
        </div>
      )}

      <div className="nb-overview-grid" aria-label="Notebook overview">
        <div className="nb-overview-card">
          <span>Total notes</span>
          <strong>{notes.length}</strong>
        </div>
        <div className="nb-overview-card">
          <span>Pinned</span>
          <strong>{pinnedCount}</strong>
        </div>
        <div className="nb-overview-card">
          <span>Blocks saved</span>
          <strong>{totalBlocks}</strong>
        </div>
        <div className="nb-overview-card nb-overview-wide">
          <span>Last updated</span>
          <strong>{recentNote ? relativeTime(recentNote.updatedAt) : 'No notes yet'}</strong>
        </div>
      </div>

      {!query && recent.length > 0 && (
        <div className="nb-recent" aria-label="Recently opened">
          <span className="nb-recent-label"><Clock3 size={13} /> Recent</span>
          <div className="nb-recent-chips">
            {recent.map((n) => (
              <button key={n.id} className="nb-recent-chip" onClick={() => navigate(`/notebook/${n.id}`)} title={n.title}>
                <FileText size={12} /> {n.title || 'Untitled note'}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="nb-folder-row" aria-label="Folder filters">
        <button
          className={`nb-folder-chip${activeFolder === 'all' ? ' is-active' : ''}`}
          onClick={() => setActiveFolder('all')}
        >
          <Folder size={13} /> All folders
        </button>
        {folders.map((folder) => (
          <button
            key={folder}
            className={`nb-folder-chip${activeFolder === folder ? ' is-active' : ''}`}
            onClick={() => setActiveFolder(folder)}
          >
            <Folder size={13} /> {folder}
          </button>
        ))}
      </div>

      <div className="nb-controls">
        <div className="nb-search">
          <Search size={15} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, folders, tags, note text, code, and math…"
          />
          {query && (
            <button onClick={() => setQuery('')} aria-label="Clear search">
              <X size={14} />
            </button>
          )}
        </div>
        <button
          className={`nb-filter-pill${showPinnedOnly ? ' is-active' : ''}`}
          onClick={() => setShowPinnedOnly((value) => !value)}
        >
          <Star size={13} /> Pinned
        </button>
        {tags.length > 0 && (
          <div className="nb-tagfilter">
            <TagIcon size={13} className="nb-tagfilter-icon" />
            {tags.map((t) => (
              <button
                key={t}
                className={`nb-tagfilter-chip${activeTag === t ? ' is-active' : ''}`}
                style={activeTag === t ? tagColor(t) : undefined}
                onClick={() => setActiveTag((cur) => (cur === t ? null : t))}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {!guideDismissed && (
        <div className="nb-guide-panel nb-guide-panel-pro">
          <Lightbulb size={16} className="nb-guide-icon" />
          <div>
            <strong>Notebook power tools</strong>
            <span>Pin key notes, group by folder, link notes with [[...]], export Markdown/PDF, and write KaTeX with $...$ or $$...$$.</span>
          </div>
          <div className="nb-guide-examples">
            <code>{'$\\ket{\\psi}$'}</code>
            <code>[[Measurement]]</code>
            <code>$$ |\\alpha|^2 + |\\beta|^2 = 1 $$</code>
            <code>Ctrl+Shift+P PDF</code>
          </div>
          <button className="nb-guide-dismiss" onClick={dismissGuide} title="Dismiss" aria-label="Dismiss power tools guide">
            <X size={14} />
          </button>
        </div>
      )}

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
            <>
              <Filter size={28} />
              <p>No notes match the current search or filters.</p>
            </>
          )}
        </div>
      ) : (
        <div className="nb-grid nb-grid-pro">
          {visible.map((note) => {
            const counts = blockCounts(note)
            return (
              <button key={note.id} className={`nb-card${note.pinned ? ' is-pinned' : ''}`} onClick={() => navigate(`/notebook/${note.id}`)}>
                <div className="nb-card-head">
                  <span className="nb-card-folder"><Folder size={12} /> {note.folder || DEFAULT_FOLDER}</span>
                  <button
                    className={`nb-card-icon-btn${note.pinned ? ' is-active' : ''}`}
                    title={note.pinned ? 'Unpin note' : 'Pin note'}
                    onClick={(event) => togglePin(note, event)}
                  >
                    <Star size={14} />
                  </button>
                </div>
                <h3 className="nb-card-title">{highlightMatch(note.title || 'Untitled note', query)}</h3>
                <p className="nb-card-snippet">{highlightMatch(snippet(note), query) || 'Empty note — open it and start writing.'}</p>
                <div className="nb-card-badges">
                  {counts.text > 0 && <span className="nb-badge"><Type size={11} /> {counts.text}</span>}
                  {counts.code > 0 && <span className="nb-badge"><Code2 size={11} /> {counts.code}</span>}
                  {counts.circuit > 0 && <span className="nb-badge"><Cpu size={11} /> {counts.circuit}</span>}
                </div>
                {note.tags?.length > 0 && (
                  <div className="nb-card-tags">
                    {note.tags.map((t) => (
                      <span key={t} className="nb-card-tag" style={tagColor(t)}>{t}</span>
                    ))}
                  </div>
                )}
                <div className="nb-card-footer">
                  <span className="nb-card-time">{relativeTime(note.updatedAt)}</span>
                  <button className="nb-card-duplicate" onClick={(event) => handleDuplicate(note, event)} title="Duplicate note">
                    <Copy size={12} /> Duplicate
                  </button>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {picking && <TemplatePicker onPick={handlePick} onClose={() => setPicking(false)} />}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} items={commandItems} />
      <ToastHost />
    </div>
  )
}
