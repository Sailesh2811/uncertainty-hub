import { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useDialog } from '../lib/useDialog.js'
import {
  Notebook as NotebookIcon, Plus, Search, Type, Code2, Cpu, X,
  Star, Folder, Copy, Clock3, FileText, Filter, Command, Download, Upload, AlertTriangle,
  MoreHorizontal, Lightbulb, Trash2, CloudOff, SlidersHorizontal, LayoutGrid, Rows3,
  Undo2,
  BarChart3, PenTool,
} from 'lucide-react'
import {
  listNotes, createNote, allTags, allFolders, updateNote, duplicateNote,
  deleteNote, restoreNote, getRecentNotes, exportAllNotes, importNotes, getStorageInfo,
  syncWithRemote, acknowledgeConflicts, DEFAULT_FOLDER,
} from '../lib/notebook/notebookStore.js'
import SyncStatus from '../components/notebook/SyncStatus.jsx'
import { migrateEmbeddedImages } from '../lib/notebook/assetMigration.js'
import { purgeExpiredTombstones, TOMBSTONE_RETENTION_DAYS } from '../lib/notebook/retention.js'
import { attachmentTargets } from '../lib/notebook/attachments.js'
import { useSyncStatus } from '../lib/notebook/useSyncStatus.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import { useEntitlements } from '../lib/entitlements.js'
import { TEMPLATES, templateBlockTypes } from '../lib/notebook/templates.js'
import { tagColor } from '../lib/notebook/noteUtils.js'
import { atNoteLimit } from '../lib/notebook/noteAllowance.js'
import CommandPalette from '../components/notebook/CommandPalette.jsx'
import FilterPanel from '../components/notebook/FilterPanel.jsx'
import NotebookEmpty from '../components/notebook/NotebookEmpty.jsx'
import TrashPanel from '../components/notebook/TrashPanel.jsx'
import { NO_FILTERS, activeFilterCount, describeFilters, filterNotes } from '../lib/notebook/filters.js'
import { matchExcerpt, whereLabel } from '../lib/notebook/searchExcerpt.js'
import ToastHost from '../components/notebook/ui/ToastHost.jsx'
import { useConfirm } from '../components/notebook/ui/useConfirm.jsx'
import { toast, toastSuccess, toastError } from '../components/notebook/ui/toast.js'
import '../components/notebook/notebook.css'

const GUIDE_DISMISSED_KEY = 'qcb.notebook.guideDismissed'

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

const BLOCK_CHIP = {
  text: { Icon: Type, label: 'Notes' },
  code: { Icon: Code2, label: 'Code' },
  circuit: { Icon: Cpu, label: 'Circuit' },
  plot: { Icon: BarChart3, label: 'Plot' },
  sketch: { Icon: PenTool, label: 'Sketch' },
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
  const counts = { text: 0, code: 0, circuit: 0, plot: 0, sketch: 0 }
  for (const b of note.content || []) counts[b.type] = (counts[b.type] || 0) + 1
  return counts
}

function TemplatePicker({ onPick, onClose }) {
  // A real dialog: focus in, Escape, inert page behind, focus back to "New note".
  const panelRef = useRef(null)
  useDialog(panelRef, { onClose })
  return createPortal(
    <div className="nb-modal-backdrop" onClick={onClose}>
      <div
        ref={panelRef}
        className="nb-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nb-template-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="nb-modal-head">
          <div>
            <h2 id="nb-template-title">New note</h2>
            <p className="nb-modal-sub">Start fast with a structure you can edit immediately.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close new note picker">
            <X size={18} aria-hidden="true" />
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
                    // A block type with no chip yet renders nothing, never a crash.
                    if (!chip) return null
                    return (
                      <span key={type} className="nb-template-chip">
                        <chip.Icon size={11} aria-hidden="true" /> {chip.label}
                      </span>
                    )
                  })}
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

export default function Notebook() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [confirm, confirmEl] = useConfirm()
  const [notes, setNotes] = useState(() => listNotes())
  const sessionUser = useSessionUser()
  const signedIn = Boolean(sessionUser)
  // Loads the plan's note allowance into the store (0017).
  useEntitlements(sessionUser)
  const [query, setQuery] = useState(() => searchParams.get('search') || '')
  // One object rather than four pieces of state: the count on the Filters
  // button, the removable chips and the clear-all action all have to agree
  // about what is on, and they can only do that reading one value.
  const [filters, setFilters] = useState(NO_FILTERS)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [picking, setPicking] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [trashOpen, setTrashOpen] = useState(false)
  const [guideDismissed, setGuideDismissed] = useState(
    () => localStorage.getItem(GUIDE_DISMISSED_KEY) === '1',
  )
  // A compact list is the right shape for a large notebook; the mixed-density
  // grid is right for a small one where each card is doing the work of a
  // preview. Persisted so a reader who prefers one is not made to switch every
  // visit. `grid` on a fresh browser, since that is what everything else on
  // the site draws too.
  const [viewMode, setViewMode] = useState(() => {
    try {
      const v = localStorage.getItem('qcb.notebook.viewMode')
      return v === 'list' || v === 'grid' ? v : 'grid'
    } catch { return 'grid' }
  })
  useEffect(() => {
    try { localStorage.setItem('qcb.notebook.viewMode', viewMode) } catch { /* private mode */ }
  }, [viewMode])

  const tags = useMemo(() => allTags(notes), [notes])
  const folders = useMemo(() => allFolders(notes), [notes])
  const targets = useMemo(() => attachmentTargets(notes), [notes])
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

  // Signed-in users: pull/push against Supabase so notes follow them across
  // devices. No-op (and no UI change) when signed out.
  useEffect(() => {
    let cancelled = false
    syncWithRemote().then(async ({ synced, deleted }) => {
      if (cancelled) return
      if (!synced) return
      setNotes(listNotes())
      // A note vanishing from the list with no explanation reads as data loss,
      // even when it is the delete the user asked for on their other device.
      if (deleted > 0) {
        toast(
          deleted === 1
            ? 'A note deleted on another device was removed here too.'
            : `${deleted} notes deleted on another device were removed here too.`,
        )
      }

      // Housekeeping, after the sync rather than beside it: the pass rewrites
      // note bodies, and doing that while a pull is still deciding what to adopt
      // would have the two writing over each other.
      const moved = await migrateEmbeddedImages()
      if (cancelled) return
      if (moved.ran) {
        setNotes(listNotes())
        if (moved.uploaded > 0) {
          const freed = moved.freedBytes > 0 ? ` (${formatBytes(moved.freedBytes)} freed)` : ''
          toastSuccess(
            `Moved ${moved.uploaded} ${moved.uploaded === 1 ? 'image' : 'images'} to cloud storage${freed}.`,
          )
        }
      }

      // Retire tombstones past the retention window, with their images and
      // version history. Silent by design: the user deleted these notes a month
      // ago and has no reason to hear about the bookkeeping. Self-throttled to
      // one pass per browser per day.
      purgeExpiredTombstones()
    })
    return () => { cancelled = true }
  }, [])

  const moreBtnRef = useRef(null)
  const closePicker = useCallback(() => setPicking(false), [])
  useEffect(() => {
    if (!moreOpen) return
    function onDown(e) {
      if (!e.target.closest?.('.nb-more-menu')) setMoreOpen(false)
    }
    // Escape closes the menu and puts focus back on its button.
    function onKey(e) {
      if (e.key !== 'Escape') return
      setMoreOpen(false)
      moreBtnRef.current?.focus()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [moreOpen])

  // A filter can outlive its folder (last note in it deleted or moved), and with
  // the row hidden there'd be no chip left to clear it — just an empty list.
  useEffect(() => {
    if (filters.folder !== 'all' && !folders.includes(filters.folder)) patchFilters({ folder: 'all' })
  }, [folders, filters.folder])

  // Same hazard as folders: detach or delete the last note for a target and the
  // chip that would clear the filter disappears with it, leaving an empty list
  // and no way back.
  useEffect(() => {
    if (filters.attachment && !targets.some((t) => t.key === filters.attachment)) {
      patchFilters({ attachment: null })
    }
  }, [targets, filters.attachment])

  function dismissGuide() {
    localStorage.setItem(GUIDE_DISMISSED_KEY, '1')
    setGuideDismissed(true)
  }

  const totalBlocks = useMemo(
    () => notes.reduce((sum, note) => sum + (note.content?.length || 0), 0),
    [notes],
  )

  const pinnedCount = useMemo(() => notes.filter((note) => note.pinned).length, [notes])
  // `listNotes()` sorts pinned-first, so notes[0] is the top *pinned* note, not
  // the latest edit. Both "Continue latest" and the "Last updated" stat mean the
  // most recently updated note — find it explicitly.
  const recentNote = useMemo(
    () => notes.reduce((latest, n) => ((n.updatedAt || 0) > (latest?.updatedAt || 0) ? n : latest), null),
    [notes],
  )

  const visible = useMemo(() => filterNotes(notes, query, filters), [notes, query, filters])
  const activeCount = activeFilterCount(filters)
  const filterChips = useMemo(() => describeFilters(filters, targets), [filters, targets])

  const importRef = useRef(null)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- recompute footprint when the note set changes
  const storage = useMemo(() => getStorageInfo(), [notes])
  const syncStatus = useSyncStatus()

  function refreshNotes() {
    setNotes(listNotes())
  }

  function patchFilters(patch) {
    setFilters((current) => ({ ...current, ...patch }))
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
        const { imported, skipped, ok } = importNotes(payload, { mode: 'merge' })
        if (!ok) {
          toastError('Import failed, the file was unreadable or storage is full.')
          return
        }
        refreshNotes()
        if (skipped > 0) {
          toastError(
            `Imported ${imported} note${imported === 1 ? '' : 's'}. ${skipped} more did not fit in your note allowance and were left out.`,
          )
        } else {
          toastSuccess(`Imported ${imported} note${imported === 1 ? '' : 's'}`)
        }
      } catch {
        toastError("That file isn't a valid notebook export.")
      }
    }
    reader.readAsText(file)
  }

  function handlePick(templateId) {
    const tpl = TEMPLATES.find((t) => t.id === templateId)
    const seed = tpl.build()
    // Creating a note while a folder is filtered should put it in that folder —
    // blank notes already did this, templates ignored it and used their own.
    const note = createNote({
      ...seed,
      folder: filters.folder === 'all' ? seed.folder : filters.folder,
      templateType: templateId,
    })
    if (note) navigate(`/notebook/${note.id}`)
  }

  function handleBlankNote() {
    const note = createNote({ folder: filters.folder === 'all' ? DEFAULT_FOLDER : filters.folder })
    if (note) navigate(`/notebook/${note.id}`)
  }

  function togglePin(note) {
    updateNote(note.id, { pinned: !note.pinned })
    refreshNotes()
  }

  function handleDuplicate(note) {
    const copy = duplicateNote(note.id)
    refreshNotes()
    if (copy) navigate(`/notebook/${copy.id}`)
  }

  // Delete from the dashboard, with the same undo the note page offers — the
  // snapshot restores the original id so links to the note keep resolving.
  async function handleDelete(note) {
    const ok = await confirm({
      title: `Delete "${note.title || 'Untitled note'}"?`,
      // Signed in there are two ways back and the reader should know about the
      // slow one before they commit, not after the toast has gone.
      message: signedIn
        ? `The note and all its blocks will be removed. You can undo this from the notification, or restore it from Recently deleted for ${TOMBSTONE_RETENTION_DAYS} days.`
        : 'The note and all its blocks will be removed. You can undo this from the notification, which is the only way back while you are signed out.',
      confirmLabel: 'Delete note',
      danger: true,
    })
    if (!ok) return
    deleteNote(note.id) // snapshots to history on its way out — see the store
    refreshNotes()
    toast(`Deleted "${note.title || 'Untitled note'}"`, {
      duration: 8000,
      action: {
        label: 'Undo',
        run: () => {
          // At the note limit restoreNote opens NoteLimitDialog itself.
          if (restoreNote(note)) refreshNotes()
          else if (!atNoteLimit(listNotes().length)) toastError("Couldn't restore that note.")
        },
      },
    })
  }

  const commandItems = useMemo(() => {
    const create = [
      { key: 'new-blank', section: 'Create', title: 'New blank note', Icon: Plus, run: handleBlankNote },
      ...TEMPLATES.map((t) => ({
        key: `new-${t.id}`, section: 'Create', title: `New: ${t.label}`, hint: t.description, Icon: Plus,
        run: () => handlePick(t.id),
      })),
    ]
    // No slice — the palette filters the full list and caps only what it renders.
    const open = notes.map((n) => ({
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
          <h1 className="nb-dash-title">Research Notebook</h1>
          <p className="nb-dash-sub">
            Write down what you learn, with equations, runnable code and live circuits on the same page. Keep it all tidy with folders and pins.
          </p>
        </div>
        <div className="nb-header-actions">
          <button
            type="button"
            className="nb-new-btn nb-new-btn-secondary"
            onClick={() => setCmdOpen(true)}
            aria-keyshortcuts="Control+K Meta+K"
          >
            <Command size={16} aria-hidden="true" /> Search <kbd className="nb-kbd-hint">Ctrl K</kbd>
          </button>
          {recentNote && (
            <button type="button" className="nb-new-btn nb-new-btn-secondary" onClick={() => navigate(`/notebook/${recentNote.id}`)}>
              <Clock3 size={16} aria-hidden="true" /> Continue latest
            </button>
          )}
          <div className="nb-more-menu nb-dash-more-menu">
            <button
              ref={moreBtnRef}
              type="button"
              className={`nb-icon-btn${moreOpen ? ' is-open' : ''}`}
              onClick={() => setMoreOpen((o) => !o)}
              title="More actions"
              aria-label="More actions"
              aria-expanded={moreOpen}
              aria-controls="nb-dash-more"
            >
              <MoreHorizontal size={18} aria-hidden="true" />
            </button>
            {moreOpen && (
              <div id="nb-dash-more" className="nb-more-pop">
                <button type="button" onClick={() => { setMoreOpen(false); handleBlankNote() }}>
                  <Plus size={15} aria-hidden="true" /> Blank note
                </button>
                <div className="nb-more-sep" />
                <button type="button" onClick={() => { exportBackup(); setMoreOpen(false) }}>
                  <Download size={15} aria-hidden="true" /> Export backup
                </button>
                <button type="button" onClick={() => { importRef.current?.click(); setMoreOpen(false) }}>
                  <Upload size={15} aria-hidden="true" /> Import backup
                </button>
                {/* The undo on a delete lasts eight seconds; the note lasts
                    thirty days. This is the door to the days. */}
                <div className="nb-more-sep" />
                <button type="button" onClick={() => { setMoreOpen(false); setTrashOpen(true) }}>
                  <Undo2 size={15} aria-hidden="true" /> Recently deleted
                </button>
              </div>
            )}
          </div>
          <SyncStatus />
          <button type="button" className="nb-new-btn" onClick={() => setPicking(true)} aria-haspopup="dialog">
            <Plus size={16} aria-hidden="true" /> New note
          </button>
          <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={importBackup} aria-label="Import a notebook backup file" />
        </div>
      </div>

      {/* /notebook is behind sign-in, so a reader here without a session is
          one whose session ended in an open tab. Until they sign in again,
          edits live only in this browser's localStorage, and clearing site
          data loses them, so say so now rather than at 75% storage. */}
      {!signedIn && notes.length > 0 && (
        <div className="nb-storage-warn nb-local-only" role="note">
          <CloudOff size={15} />
          <span>
            Your session has ended, so changes are saved on this device only until you sign in
            again. To be safe,
            <button className="nb-storage-warn-action" onClick={exportBackup}>export a backup</button>
            now.
          </span>
        </div>
      )}

      {/* Conflicts are the one sync outcome that needs an explanation rather
          than an icon: the user has an extra note they didn't create, and no
          way to guess where it came from. */}
      {syncStatus.conflicts.length > 0 && (
        <div className="nb-storage-warn nb-conflict-warn" role="alert">
          <AlertTriangle size={15} />
          <span>
            {syncStatus.conflicts.length === 1
              ? 'A note was edited on two devices at once. Your version was kept and the other was saved as a copy, '
              : `${syncStatus.conflicts.length} notes were edited on two devices at once. Your versions were kept and the others were saved as copies, `}
            {syncStatus.conflicts.map((c, i) => (
              <span key={c.conflictId}>
                {i > 0 && ', '}
                <button className="nb-storage-warn-action" onClick={() => navigate(`/notebook/${c.conflictId}`)}>
                  {c.title}
                </button>
              </span>
            ))}
            . Compare them and delete whichever you don't need.
          </span>
          <button className="nb-storage-warn-action" onClick={acknowledgeConflicts}>Dismiss</button>
        </div>
      )}

      {storage.level !== 'ok' && (
        <div className="nb-storage-warn" role="alert">
          <AlertTriangle size={15} />
          <span>
            Local storage is {Math.round(storage.ratio * 100)}% full.
            {storage.level === 'critical' && ' New images can’t be embedded until you free some space.'}
            {' '}Notes are saved in this browser, so{' '}
            <button type="button" className="nb-storage-warn-action" onClick={exportBackup}>export a backup</button>
            {' '}to avoid losing them.
          </span>
        </div>
      )}

      {/* Four gradient stat cards were the loudest thing above the notes and
          the least useful: a notebook's own size is not what someone came to
          the page to read. Same four numbers, one quiet line, and only once
          there is a notebook to describe. */}
      {notes.length > 0 && (
        <p className="nb-stat-line" aria-label="Notebook overview">
          <span><strong>{notes.length}</strong> {notes.length === 1 ? 'note' : 'notes'}</span>
          {pinnedCount > 0 && <span><strong>{pinnedCount}</strong> pinned</span>}
          <span><strong>{totalBlocks}</strong> {totalBlocks === 1 ? 'block' : 'blocks'}</span>
          {recentNote && <span>edited {relativeTime(recentNote.updatedAt)}</span>}
        </p>
      )}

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

      {/* Nothing to search on an empty notebook, and a search box above the
          first-run panel is one more thing to read past before writing. */}
      {notes.length > 0 && (
      <div className="nb-controls">
        <div className="nb-search" role="search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search notes"
            placeholder="Search titles, folders, tags, note text, code, and math…"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="sr-only" role="status">
          {query || activeCount > 0 ? `${visible.length} of ${notes.length} notes shown` : ''}
        </p>
        {/* One button where three rows of chips used to be. It is only offered
            when something can be filtered: on a fresh notebook every section
            inside would be empty. */}
        {(notes.length > 1 || activeCount > 0) && (
          <button
            className={`nb-filter-pill${filtersOpen || activeCount > 0 ? ' is-active' : ''}`}
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            aria-controls="nb-filter-panel"
          >
            <SlidersHorizontal size={13} /> Filters
            {activeCount > 0 && <span className="nb-filter-count">{activeCount}</span>}
          </button>
        )}
        {/* Compact list vs preview grid. Sits beside the filter pill because
            it's a second axis on the same list: what is shown, and how it is
            shown. */}
        <div className="nb-view-toggle" role="group" aria-label="View mode">
          <button
            className={`nb-view-btn${viewMode === 'grid' ? ' is-active' : ''}`}
            onClick={() => setViewMode('grid')}
            aria-pressed={viewMode === 'grid'}
            aria-label="Grid view"
            title="Grid view"
            type="button"
          >
            <LayoutGrid size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`nb-view-btn${viewMode === 'list' ? ' is-active' : ''}`}
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            aria-label="List view"
            title="List view"
          >
            <Rows3 size={14} aria-hidden="true" />
          </button>
        </div>
        {/* A collapsed panel must not be able to hide a filter that is on, so
            every active one is also a chip out here, and every chip clears the
            filter it names. */}
        {filterChips.map((chip) => (
          <button
            key={chip.key}
            className="nb-active-filter"
            onClick={() => patchFilters(chip.clear)}
            title={`Remove this filter`}
          >
            {chip.label}
            <X size={12} aria-hidden="true" />
          </button>
        ))}
      </div>
      )}

      {filtersOpen && (
        <div id="nb-filter-panel">
          <FilterPanel
            filters={filters}
            folders={folders}
            targets={targets}
            tags={tags}
            activeCount={activeCount}
            onChange={patchFilters}
            onClear={() => setFilters(NO_FILTERS)}
          />
        </div>
      )}

      {/* The power-tools strip is for someone finding their feet. Past a few
          notes they have found them, and it is just a banner above their work.
          Dismissing it is still permanent. */}
      {!guideDismissed && notes.length > 0 && notes.length <= 3 && (
        <div className="nb-guide-panel nb-guide-panel-pro">
          <Lightbulb size={16} className="nb-guide-icon" />
          <div>
            <strong>Notebook power tools</strong>
            <span>Pin key notes, group by folder, link notes with [[...]], export Markdown/PDF, and write KaTeX with $...$ or $$...$$.</span>
          </div>
          {/* Every chip is a JS string, not JSX text. As raw JSX text a
              backslash is literal, so the block-maths example rendered with
              a doubled backslash while the inline one beside it, written as
              a string, rendered with one. */}
          <div className="nb-guide-examples">
            <code>{'$\\ket{\\psi}$'}</code>
            <code>{'[[Measurement]]'}</code>
            <code>{'$$ |\\alpha|^2 + |\\beta|^2 = 1 $$'}</code>
            <code>{'Ctrl+Shift+P'}</code>
          </div>
          <button className="nb-guide-dismiss" onClick={dismissGuide} title="Dismiss" aria-label="Dismiss power tools guide">
            <X size={14} />
          </button>
        </div>
      )}

      {visible.length === 0 ? (
        notes.length === 0 ? (
          <NotebookEmpty onStart={handlePick} onBrowseTemplates={() => setPicking(true)} />
        ) : (
          <div className="nb-empty">
            <Filter size={28} />
            <p>No notes match the current search or filters.</p>
            {/* The filters are behind a disclosure now, so an empty result has
                to offer the way out of it rather than assume the reader can
                see what is on. */}
            {(activeCount > 0 || query) && (
              <button
                className="nb-new-btn nb-new-btn-secondary"
                onClick={() => { setFilters(NO_FILTERS); setQuery('') }}
              >
                <X size={15} /> Clear search and filters
              </button>
            )}
          </div>
        )
      ) : (
        <div className={`nb-grid nb-grid-pro nb-view-${viewMode}`}>
          {visible.map((note) => {
            const counts = blockCounts(note)
            // Search reads the whole note, so a card can match on a line of
            // code or on what a cell printed. When it did, the snippet becomes
            // that passage: a result whose reason you cannot see reads as a
            // broken search. Null means the match is in the title, folder or a
            // tag, all of which the card already draws and highlights.
            const hit = matchExcerpt(note, query)
            return (
              // The card used to be a <button> wrapping the pin/duplicate
              // buttons — invalid HTML, and neither keyboard nor screen readers
              // could reach the inner controls reliably. It's an article now,
              // with one stretched link for "open" and real buttons beside it.
              <article key={note.id} className={`nb-card${note.pinned ? ' is-pinned' : ''}`}>
                <div className="nb-card-head">
                  {/* Only worth showing when it says something — every card
                      reading "General" was noise on an unfiled notebook. */}
                  {note.folder && note.folder !== DEFAULT_FOLDER && (
                    <span className="nb-card-folder"><Folder size={12} /> {note.folder}</span>
                  )}
                  <div className="nb-card-actions">
                    <button
                      className={`nb-card-icon-btn${note.pinned ? ' is-active' : ''}`}
                      title={note.pinned ? 'Unpin note' : 'Pin note'}
                      aria-label={note.pinned ? `Unpin ${note.title || 'Untitled note'}` : `Pin ${note.title || 'Untitled note'}`}
                      aria-pressed={Boolean(note.pinned)}
                      onClick={() => togglePin(note)}
                    >
                      <Star size={14} />
                    </button>
                    <button
                      className="nb-card-icon-btn"
                      title="Duplicate note"
                      aria-label={`Duplicate ${note.title || 'Untitled note'}`}
                      onClick={() => handleDuplicate(note)}
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      className="nb-card-icon-btn nb-card-icon-danger"
                      title="Delete note"
                      aria-label={`Delete ${note.title || 'Untitled note'}`}
                      onClick={() => handleDelete(note)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <h3 className="nb-card-title">
                  <Link className="nb-card-open" to={`/notebook/${note.id}`}>
                    {highlightMatch(note.title || 'Untitled note', query)}
                  </Link>
                </h3>
                {hit ? (
                  <p className="nb-card-snippet nb-card-snippet-hit" data-where={hit.where}>
                    <span className="nb-card-where">{whereLabel(hit.where)}</span>
                    {highlightMatch(hit.text, query)}
                  </p>
                ) : (
                  <p className="nb-card-snippet">{highlightMatch(snippet(note), query) || 'Empty note, open it and start writing.'}</p>
                )}
                <div className="nb-card-badges">
                  {/* The icon says the block kind to the eye; the hidden word
                      says it to a screen reader, which hears the number alone
                      otherwise. */}
                  {counts.text > 0 && <span className="nb-badge"><Type size={11} aria-hidden="true" /> {counts.text}<span className="sr-only"> text blocks</span></span>}
                  {counts.code > 0 && <span className="nb-badge"><Code2 size={11} aria-hidden="true" /> {counts.code}<span className="sr-only"> code blocks</span></span>}
                  {counts.circuit > 0 && <span className="nb-badge"><Cpu size={11} aria-hidden="true" /> {counts.circuit}<span className="sr-only"> circuits</span></span>}
                  {counts.plot > 0 && <span className="nb-badge"><BarChart3 size={11} aria-hidden="true" /> {counts.plot}<span className="sr-only"> plots</span></span>}
                  {counts.sketch > 0 && <span className="nb-badge"><PenTool size={11} aria-hidden="true" /> {counts.sketch}<span className="sr-only"> sketches</span></span>}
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
                </div>
              </article>
            )
          })}
        </div>
      )}

      {picking && <TemplatePicker onPick={handlePick} onClose={closePicker} />}
      {trashOpen && (
        <TrashPanel onClose={() => setTrashOpen(false)} onRestored={refreshNotes} />
      )}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} items={commandItems} />
      {confirmEl}
      <ToastHost />
    </div>
  )
}
