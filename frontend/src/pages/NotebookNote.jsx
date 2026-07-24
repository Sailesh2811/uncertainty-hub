import { useState, useEffect, useRef, useCallback, useMemo, lazy, Suspense } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { Reorder, useDragControls } from 'framer-motion'
import {
  ArrowLeft, Type, Code2, Cpu, ChevronUp, ChevronDown, Trash2, Plus, X, Check,
  Folder, Copy, Star, Download, Printer, ClipboardCheck, MoreHorizontal,
  GripVertical, MoreVertical, Repeat2, ListTree, Command, Keyboard, FileText,
} from 'lucide-react'
import {
  getNote, createNote, updateNote, deleteNote, duplicateNote, textBlock, codeBlock, circuitBlock,
  allFolders, allTags, listNotes, pushRecentNote, DEFAULT_FOLDER,
} from '../lib/notebook/notebookStore.js'
import { TEMPLATES } from '../lib/notebook/templates.js'
import { extractOutline, tagColor } from '../lib/notebook/noteUtils.js'
import { portableToCircuit } from '../lib/quantum/persistence.js'
import MarkdownView from '../components/notebook/MarkdownView.jsx'
import NotebookCircuitView from '../components/notebook/NotebookCircuitView.jsx'
import CommandPalette from '../components/notebook/CommandPalette.jsx'
import OutlinePanel from '../components/notebook/OutlinePanel.jsx'
import ShortcutsHelp from '../components/notebook/ShortcutsHelp.jsx'

// The text and code blocks embed heavy editors (TipTap, Monaco). Code-split them
// so the note shell loads first and each editor streams in on demand.
const TextBlock = lazy(() => import('../components/notebook/TextBlock.jsx'))
const CodeBlock = lazy(() => import('../components/notebook/CodeBlock.jsx'))
const CircuitBlock = lazy(() => import('../components/notebook/CircuitBlock.jsx'))

const BLOCK_TYPES = [
  { id: 'text', label: 'Text', icon: Type, make: () => textBlock('') },
  { id: 'code', label: 'Code', icon: Code2, make: () => codeBlock() },
  { id: 'circuit', label: 'Circuit', icon: Cpu, make: () => circuitBlock() },
]

function countWords(note) {
  const text = (note?.content || [])
    .filter((b) => b.type === 'text')
    .map((b) => b.markdown || '')
    .join('\n')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+?\$/g, ' ')
    .replace(/[#>*_`[\](){}\\|-]/g, ' ')
    .trim()

  return text ? text.split(/\s+/).filter(Boolean).length : 0
}

function noteToMarkdown(note) {
  if (!note) return ''

  const lines = [`# ${note.title || 'Untitled note'}`]

  if (note.folder) lines.push('', `Folder: ${note.folder}`)
  if (note.tags?.length) lines.push('', `Tags: ${note.tags.map((t) => `#${t}`).join(' ')}`)

  for (const block of note.content || []) {
    lines.push('')

    if (block.type === 'text') {
      lines.push(block.markdown || '')
      continue
    }

    if (block.type === 'code') {
      lines.push(`\`\`\`${block.framework || 'python'}`)
      lines.push(block.code || '')
      lines.push('```')
      continue
    }

    if (block.type === 'circuit') {
      lines.push(`> Circuit: ${block.name || 'Untitled circuit'}`)
      if (block.data) {
        lines.push('')
        lines.push('```json')
        lines.push(JSON.stringify(block.data, null, 2))
        lines.push('```')
      } else {
        lines.push('> No circuit imported yet.')
      }
    }
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
}

function safeFilename(title) {
  return (title || 'quantum-note')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'quantum-note'
}

function deriveTitleFromContent(content = []) {
  for (const block of content) {
    if (block.type !== 'text' || !block.markdown) continue
    const heading = block.markdown
      .split('\n')
      .map((line) => line.match(/^#{1,3}\s+(.+)$/)?.[1]?.trim())
      .find(Boolean)

    if (heading) return heading.slice(0, 80)
  }
  return ''
}

function safePortableToCircuit(data) {
  try {
    return data ? portableToCircuit(data) : null
  } catch {
    return null
  }
}

function PrintDocument({ note, wordTotal }) {
  if (!note) return null

  return (
    <article className="nb-print-document" aria-hidden="true">
      <header className="nb-print-header">
        <p>Quantum Codebook Notebook</p>
        <h1>{note.title || 'Untitled note'}</h1>
        <div>
          <span>{note.folder || DEFAULT_FOLDER}</span>
          <span>{wordTotal} words</span>
          {note.tags?.length > 0 && <span>{note.tags.map((tag) => `#${tag}`).join(' ')}</span>}
        </div>
      </header>

      {(note.content || []).map((block) => {
        if (block.type === 'text') {
          return (
            <section key={block.id} className="nb-print-block">
              <MarkdownView markdown={block.markdown || ''} />
            </section>
          )
        }

        if (block.type === 'code') {
          return (
            <section key={block.id} className="nb-print-block">
              <p className="nb-print-block-label">Code · {block.framework || 'python'}</p>
              <pre className="nb-print-code">{block.code || '# Empty code block'}</pre>
              {block.lastResult?.output && (
                <>
                  <p className="nb-print-block-label">Output</p>
                  <pre className="nb-print-code">{block.lastResult.output}</pre>
                </>
              )}
            </section>
          )
        }

        if (block.type === 'circuit') {
          const circuit = safePortableToCircuit(block.data)
          return (
            <section key={block.id} className="nb-print-block">
              <p className="nb-print-block-label">Circuit{block.name ? ` · ${block.name}` : ''}</p>
              {circuit ? <NotebookCircuitView circuit={circuit} /> : <p>No circuit imported.</p>}
            </section>
          )
        }

        return null
      })}
    </article>
  )
}

function AddBlockBar({ onAdd }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="nb-addbar">
      {open ? (
        <div className="nb-addbar-menu">
          {BLOCK_TYPES.map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                className="nb-addbar-item"
                onClick={() => {
                  onAdd(t.make())
                  setOpen(false)
                }}
              >
                <Icon size={14} /> {t.label}
              </button>
            )
          })}
          <button className="nb-addbar-cancel" onClick={() => setOpen(false)} aria-label="Cancel">
            <X size={14} />
          </button>
        </div>
      ) : (
        <button className="nb-addbar-trigger" onClick={() => setOpen(true)}>
          <Plus size={14} /> Add block
        </button>
      )}
    </div>
  )
}

const CONVERT_TARGETS = {
  text: [{ type: 'code', label: 'Code' }, { type: 'circuit', label: 'Circuit' }],
  code: [{ type: 'text', label: 'Text' }, { type: 'circuit', label: 'Circuit' }],
  circuit: [{ type: 'text', label: 'Text' }, { type: 'code', label: 'Code' }],
}

// One outer block with the shared interaction model: gutter (add + drag handle),
// the block editor, and an overflow menu (duplicate / move / convert / delete).
function NotebookBlock({
  block, index, total, onUpdateBlock, insertBlockAfter, onDuplicate, onDelete, onMove, onConvert, onInsertOuterAfter,
}) {
  const controls = useDragControls()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e) => { if (!e.target.closest?.('.nb-block-menu')) setMenuOpen(false) }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [menuOpen])

  return (
    <Reorder.Item as="div" id={`nbblk-${block.id}`} value={block} dragListener={false} dragControls={controls} className="nb-block group" transition={{ duration: 0.18 }}>
      <div className="nb-block-gutter">
        <button className="nb-gutter-btn" title="Add block below" onClick={() => insertBlockAfter(index, textBlock(''))}>
          <Plus size={15} />
        </button>
        <button className="nb-gutter-btn nb-gutter-drag" title="Drag to reorder" onPointerDown={(e) => controls.start(e)}>
          <GripVertical size={15} />
        </button>
      </div>

      <div className="nb-block-body">
        <Suspense fallback={<div className="nb-block-loading">Loading editor…</div>}>
          {block.type === 'text' && (
            <TextBlock block={block} onChange={(p) => onUpdateBlock(block.id, p)} onInsertOuter={(type) => onInsertOuterAfter(index, type)} />
          )}
          {block.type === 'code' && (
            <CodeBlock block={block} onChange={(p) => onUpdateBlock(block.id, p)} />
          )}
          {block.type === 'circuit' && (
            <CircuitBlock block={block} onChange={(p) => onUpdateBlock(block.id, p)} onCreateCode={(data) => insertBlockAfter(index, codeBlock(data))} />
          )}
        </Suspense>
      </div>

      <div className="nb-block-menu">
        <button className="nb-block-menu-btn" title="Block actions" onClick={() => setMenuOpen((o) => !o)}>
          <MoreVertical size={16} />
        </button>
        {menuOpen && (
          <div className="nb-block-menu-pop">
            <button onClick={() => { onDuplicate(index); setMenuOpen(false) }}><Copy size={14} /> Duplicate</button>
            <button onClick={() => { onMove(index, -1); setMenuOpen(false) }} disabled={index === 0}><ChevronUp size={14} /> Move up</button>
            <button onClick={() => { onMove(index, 1); setMenuOpen(false) }} disabled={index === total - 1}><ChevronDown size={14} /> Move down</button>
            <div className="nb-block-menu-label"><Repeat2 size={13} /> Convert to</div>
            {CONVERT_TARGETS[block.type].map((t) => (
              <button key={t.type} className="nb-block-menu-sub" onClick={() => { onConvert(index, t.type); setMenuOpen(false) }}>{t.label}</button>
            ))}
            <div className="nb-block-menu-sep" />
            <button className="nb-block-menu-danger" onClick={() => { onDelete(block.id); setMenuOpen(false) }}><Trash2 size={14} /> Delete</button>
          </div>
        )}
      </div>
    </Reorder.Item>
  )
}

export default function NotebookNote() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [note, setNote] = useState(() => getNote(id))
  const [tagDraft, setTagDraft] = useState('')
  const [folderDraft, setFolderDraft] = useState(() => getNote(id)?.folder || DEFAULT_FOLDER)
  const [savedAt, setSavedAt] = useState(null)
  const [printRequested, setPrintRequested] = useState(false)
  const [copiedMarkdown, setCopiedMarkdown] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [showOutline, setShowOutline] = useState(true)
  const saveTimer = useRef(null)
  const latestNote = useRef(note)
  const titleEditedRef = useRef(false)

  const wordTotal = useMemo(() => countWords(note), [note])
  const folderOptions = allFolders(listNotes())
  const tagOptions = useMemo(() => allTags(listNotes()), [])
  const outline = useMemo(() => extractOutline(note), [note])

  // Track this note as recently opened (for the dashboard's Recent list).
  useEffect(() => {
    if (id) pushRecentNote(id)
  }, [id])

  // Scroll to a heading's block, then to the specific heading text within it.
  const jumpToOutline = useCallback((item) => {
    const el = document.getElementById(`nbblk-${item.blockId}`)
    if (!el) return
    const heading = [...el.querySelectorAll('h1, h2, h3')].find(
      (h) => h.textContent.trim() === item.text,
    )
    ;(heading || el).scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  // Close the actions menu on an outside click.
  useEffect(() => {
    if (!menuOpen) return
    function onDown(e) {
      if (!e.target.closest?.('.nb-more-menu')) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [menuOpen])

  // Redirect if the note doesn't exist.
  useEffect(() => {
    if (!note) navigate('/notebook', { replace: true })
  }, [note, navigate])

  const saveNow = useCallback(() => {
    if (!note) return
    updateNote(note.id, {
      title: note.title,
      content: note.content,
      tags: note.tags,
      folder: note.folder || DEFAULT_FOLDER,
      pinned: Boolean(note.pinned),
    })
    setSavedAt(Date.now())
  }, [note])

  useEffect(() => {
    if (!note) return
    latestNote.current = note
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      updateNote(note.id, {
        title: note.title,
        content: note.content,
        tags: note.tags,
        folder: note.folder || DEFAULT_FOLDER,
        pinned: Boolean(note.pinned),
      })
      setSavedAt(Date.now())
    }, 400)
    return () => clearTimeout(saveTimer.current)
  }, [note])

  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((o) => !o)
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        saveNow()
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault()
        saveNow()
        setPrintRequested(true)
      } else if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        // only when not typing into a field / the editor
        const el = e.target
        const typing = el.isContentEditable || /^(INPUT|TEXTAREA)$/.test(el.tagName)
        if (!typing) {
          e.preventDefault()
          setHelpOpen(true)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [saveNow])

  useEffect(() => {
    if (!printRequested) return
    const timer = window.setTimeout(() => {
      window.print()
      setPrintRequested(false)
    }, 120)
    return () => window.clearTimeout(timer)
  }, [printRequested])

  const patchNote = useCallback((patch) => setNote((n) => (n ? { ...n, ...patch } : n)), [])

  const updateBlock = useCallback((blockId, patch) => {
    setNote((n) => {
      if (!n) return n
      const content = n.content.map((b) => (b.id === blockId ? { ...b, ...patch } : b))
      const derivedTitle = deriveTitleFromContent(content)
      const shouldAutoTitle = !titleEditedRef.current && derivedTitle && (!n.title || n.title === 'Untitled note')
      return { ...n, content, title: shouldAutoTitle ? derivedTitle : n.title }
    })
  }, [])

  const insertBlockAfter = useCallback((index, block) => {
    setNote((n) => {
      if (!n) return n
      const content = [...n.content]
      content.splice(index + 1, 0, block)
      return { ...n, content }
    })
  }, [])

  const deleteBlock = useCallback((blockId) => {
    if (!window.confirm('Delete this block?')) return
    setNote((n) => ({ ...n, content: n.content.filter((b) => b.id !== blockId) }))
  }, [])

  const duplicateBlock = useCallback((index) => {
    setNote((n) => {
      const source = n.content[index]
      let copy
      if (source.type === 'text') copy = textBlock(source.markdown)
      else if (source.type === 'code') copy = codeBlock({ framework: source.framework, code: source.code })
      else copy = circuitBlock({ data: source.data, source: source.source, name: source.name ? `${source.name} copy` : '' })
      const content = [...n.content]
      content.splice(index + 1, 0, copy)
      return { ...n, content }
    })
  }, [])

  const moveBlock = useCallback((index, dir) => {
    setNote((n) => {
      const to = index + dir
      if (to < 0 || to >= n.content.length) return n
      const content = [...n.content]
      const [moved] = content.splice(index, 1)
      content.splice(to, 0, moved)
      return { ...n, content }
    })
  }, [])

  const handleReorder = useCallback((newOrder) => {
    setNote((n) => (n ? { ...n, content: newOrder } : n))
  }, [])

  // Insert a new outer code/circuit block after `index` (fired by the text
  // block's slash menu, and the gutter).
  const insertOuterAfter = useCallback((index, type) => {
    const make = type === 'circuit' ? circuitBlock() : codeBlock()
    insertBlockAfter(index, make)
  }, [insertBlockAfter])

  const convertBlock = useCallback((index, toType) => {
    setNote((n) => {
      const src = n.content[index]
      if (!src || src.type === toType) return n
      const nonEmpty =
        (src.type === 'text' && src.markdown?.trim()) ||
        (src.type === 'code' && src.code?.trim()) ||
        (src.type === 'circuit' && src.data)
      if (nonEmpty && !window.confirm(`Convert this ${src.type} block to ${toType}? Its current content may be lost.`)) return n

      let next
      if (toType === 'text') {
        const md = src.type === 'code' && src.code?.trim()
          ? `\`\`\`${src.framework || 'python'}\n${src.code}\n\`\`\``
          : ''
        next = textBlock(md)
      } else if (toType === 'code') {
        next = codeBlock({ code: src.type === 'text' ? src.markdown || '' : '' })
      } else {
        next = circuitBlock()
      }
      const content = [...n.content]
      content[index] = next
      return { ...n, content }
    })
  }, [])

  function addTag() {
    const t = tagDraft.trim().toLowerCase()
    if (!t) return
    if (!note.tags.includes(t)) patchNote({ tags: [...note.tags, t] })
    setTagDraft('')
  }

  function removeTag(t) {
    patchNote({ tags: note.tags.filter((x) => x !== t) })
  }

  function applyFolder() {
    const folder = folderDraft.trim() || DEFAULT_FOLDER
    patchNote({ folder })
    setFolderDraft(folder)
  }

  function handleDeleteNote() {
    if (!window.confirm('Delete this note? This cannot be undone.')) return
    deleteNote(note.id)
    navigate('/notebook')
  }

  function togglePin() {
    patchNote({ pinned: !note.pinned })
  }

  function handleDuplicate() {
    saveNow()
    const copy = duplicateNote(note.id)
    if (copy) navigate(`/notebook/${copy.id}`)
  }

  async function copyMarkdown() {
    if (!note) return
    const markdown = noteToMarkdown(note)
    try {
      await navigator.clipboard.writeText(markdown)
      setCopiedMarkdown(true)
      setTimeout(() => setCopiedMarkdown(false), 1600)
    } catch {
      setCopiedMarkdown(false)
    }
  }

  function exportMarkdown() {
    if (!note) return
    const blob = new Blob([noteToMarkdown(note)], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${safeFilename(note.title)}.md`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  function exportPdf() {
    saveNow()
    setPrintRequested(true)
  }

  const commandItems = useMemo(() => {
    if (!note) return []
    const actions = [
      { key: 'pin', section: 'This note', title: note.pinned ? 'Unpin note' : 'Pin note', Icon: Star, run: togglePin },
      { key: 'dup', section: 'This note', title: 'Duplicate note', Icon: Copy, run: handleDuplicate },
      { key: 'copymd', section: 'This note', title: 'Copy as Markdown', Icon: Copy, run: copyMarkdown },
      { key: 'exportmd', section: 'This note', title: 'Export .md', Icon: Download, run: exportMarkdown },
      { key: 'exportpdf', section: 'This note', title: 'Export PDF', hint: 'Ctrl+Shift+P', Icon: Printer, run: exportPdf },
      { key: 'outline', section: 'This note', title: showOutline ? 'Hide outline' : 'Show outline', Icon: ListTree, run: () => setShowOutline((o) => !o) },
      { key: 'help', section: 'This note', title: 'Keyboard shortcuts', hint: '?', Icon: Keyboard, run: () => setHelpOpen(true) },
      { key: 'delete', section: 'This note', title: 'Delete note', Icon: Trash2, run: handleDeleteNote },
    ]
    const create = [
      { key: 'new-blank', section: 'Create', title: 'New blank note', Icon: Plus, run: () => navigate(`/notebook/${createNote({ folder: note.folder }).id}`) },
      ...TEMPLATES.map((t) => ({
        key: `new-${t.id}`, section: 'Create', title: `New: ${t.label}`, hint: t.description, Icon: Plus,
        run: () => navigate(`/notebook/${createNote({ ...t.build(), templateType: t.id }).id}`),
      })),
    ]
    const openNotes = listNotes()
      .filter((n) => n.id !== note.id)
      .slice(0, 30)
      .map((n) => ({
        key: `open-${n.id}`, section: 'Open note', title: n.title || 'Untitled note', hint: n.folder, Icon: FileText, keywords: (n.tags || []).join(' '),
        run: () => navigate(`/notebook/${n.id}`),
      }))
    return [...actions, ...create, ...openNotes]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note, showOutline])

  const saveLabel = savedAt ? 'Saved just now' : 'Editing…'

  if (!note) return null

  return (
    <div className="nb-note-page nb-note-page-pro">
      <div className="nb-note-topbar">
        <Link to="/notebook" className="nb-back-link">
          <ArrowLeft size={15} /> All notes
        </Link>
        <div className="nb-note-topbar-right">
          <span className="nb-saved-hint">{saveLabel}</span>
          <span className="nb-topbar-count">{wordTotal} words</span>
          {outline.length > 0 && (
            <button className={`nb-icon-btn${showOutline ? ' is-open' : ''}`} onClick={() => setShowOutline((o) => !o)} title="Toggle outline" aria-label="Toggle outline">
              <ListTree size={17} />
            </button>
          )}
          <button className="nb-icon-btn" onClick={() => setCmdOpen(true)} title="Command palette (Ctrl+K)" aria-label="Command palette">
            <Command size={17} />
          </button>
          <button className="nb-icon-btn" onClick={() => setHelpOpen(true)} title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts">
            <Keyboard size={17} />
          </button>
          <div className="nb-more-menu">
            <button
              className={`nb-icon-btn${menuOpen ? ' is-open' : ''}`}
              onClick={() => setMenuOpen((o) => !o)}
              title="Note actions"
              aria-label="Note actions"
            >
              <MoreHorizontal size={18} />
            </button>
            {menuOpen && (
              <div className="nb-more-pop">
                <button onClick={() => { togglePin(); setMenuOpen(false) }}>
                  <Star size={15} /> {note.pinned ? 'Unpin note' : 'Pin note'}
                </button>
                <button onClick={() => { handleDuplicate() }}>
                  <Copy size={15} /> Duplicate
                </button>
                <button onClick={() => { copyMarkdown() }}>
                  {copiedMarkdown ? <ClipboardCheck size={15} /> : <Copy size={15} />}
                  {copiedMarkdown ? 'Copied' : 'Copy as Markdown'}
                </button>
                <button onClick={() => { exportMarkdown(); setMenuOpen(false) }}>
                  <Download size={15} /> Export .md
                </button>
                <button onClick={() => { exportPdf(); setMenuOpen(false) }}>
                  <Printer size={15} /> Export PDF
                </button>
                <div className="nb-more-sep" />
                <button className="nb-more-danger" onClick={() => { setMenuOpen(false); handleDeleteNote() }}>
                  <Trash2 size={15} /> Delete note
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <input
        className="nb-note-title"
        value={note.title}
        onChange={(e) => {
          titleEditedRef.current = true
          patchNote({ title: e.target.value })
        }}
        placeholder="Untitled note"
      />

      <div className="nb-note-organizer nb-note-organizer-slim">
        <div className="nb-folder-editor">
          <Folder size={13} />
          <input
            list="nb-folder-options"
            value={folderDraft}
            onChange={(e) => setFolderDraft(e.target.value)}
            onBlur={applyFolder}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                applyFolder()
              }
            }}
            placeholder="Folder"
          />
          <datalist id="nb-folder-options">
            {folderOptions.map((folder) => <option key={folder} value={folder} />)}
          </datalist>
        </div>

        <div className="nb-tagbar">
          {note.tags.map((t) => (
            <span key={t} className="nb-tag" style={tagColor(t)}>
              {t}
              <button onClick={() => removeTag(t)} aria-label={`Remove tag ${t}`}>
                <X size={11} />
              </button>
            </span>
          ))}
          <span className="nb-tag-input-wrap">
            <input
              className="nb-tag-input"
              list="nb-tag-options"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addTag()
                }
              }}
              placeholder="add tag"
            />
            <datalist id="nb-tag-options">
              {tagOptions.map((t) => <option key={t} value={t} />)}
            </datalist>
            {tagDraft && (
              <button className="nb-tag-add" onClick={addTag} aria-label="Add tag">
                <Check size={12} />
              </button>
            )}
          </span>
        </div>
      </div>

      {note.content.length === 0 ? (
        <div className="nb-blocks">
          <AddBlockBar onAdd={(b) => insertBlockAfter(-1, b)} />
        </div>
      ) : (
        <Reorder.Group as="div" axis="y" values={note.content} onReorder={handleReorder} className="nb-blocks">
          {note.content.map((block, index) => (
            <NotebookBlock
              key={block.id}
              block={block}
              index={index}
              total={note.content.length}
              onUpdateBlock={updateBlock}
              insertBlockAfter={insertBlockAfter}
              onDuplicate={duplicateBlock}
              onDelete={deleteBlock}
              onMove={moveBlock}
              onConvert={convertBlock}
              onInsertOuterAfter={insertOuterAfter}
            />
          ))}
        </Reorder.Group>
      )}

      <PrintDocument note={note} wordTotal={wordTotal} />

      {showOutline && <OutlinePanel items={outline} onJump={jumpToOutline} onClose={() => setShowOutline(false)} />}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} items={commandItems} />
      <ShortcutsHelp open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  )
}
