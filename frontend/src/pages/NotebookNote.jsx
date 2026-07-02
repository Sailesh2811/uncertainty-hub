import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, Type, Code2, Cpu, ChevronUp, ChevronDown, Trash2, Plus, X, Check,
  Copy, Download, Save, Star, Folder, FilePlus, GripVertical, Printer, ListTree,
} from 'lucide-react'
import {
  getNote, updateNote, deleteNote, duplicateNote, textBlock, codeBlock, circuitBlock,
  allFolders, listNotes, DEFAULT_FOLDER,
} from '../lib/notebook/notebookStore.js'
import { portableToCircuit } from '../lib/quantum/persistence.js'
import TextBlock from '../components/notebook/TextBlock.jsx'
import CodeBlock from '../components/notebook/CodeBlock.jsx'
import CircuitBlock from '../components/notebook/CircuitBlock.jsx'
import MarkdownView from '../components/notebook/MarkdownView.jsx'
import NotebookCircuitView from '../components/notebook/NotebookCircuitView.jsx'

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

function extractOutline(content = []) {
  const headings = []
  for (const block of content) {
    if (block.type !== 'text' || !block.markdown) continue
    block.markdown.split('\n').forEach((line) => {
      const match = line.match(/^(#{1,4})\s+(.+)$/)
      if (!match) return
      headings.push({
        level: match[1].length,
        title: match[2].replace(/\$+/g, '').trim().slice(0, 90),
      })
    })
  }
  return headings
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

export default function NotebookNote() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [note, setNote] = useState(() => getNote(id))
  const [tagDraft, setTagDraft] = useState('')
  const [folderDraft, setFolderDraft] = useState(() => getNote(id)?.folder || DEFAULT_FOLDER)
  const [savedAt, setSavedAt] = useState(null)
  const [copiedMarkdown, setCopiedMarkdown] = useState(false)
  const [printRequested, setPrintRequested] = useState(false)
  const saveTimer = useRef(null)
  const titleEditedRef = useRef(Boolean(getNote(id)?.title && getNote(id)?.title !== 'Untitled note'))
  const dragIndex = useRef(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)

  const wordTotal = useMemo(() => countWords(note), [note])
  const blockTotal = note?.content?.length || 0
  const folderOptions = useMemo(() => allFolders(listNotes()), [])
  const outline = useMemo(() => extractOutline(note ? note.content : []), [note])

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
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(saveNow, 400)
    return () => clearTimeout(saveTimer.current)
  }, [note, saveNow])

  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        saveNow()
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault()
        saveNow()
        setPrintRequested(true)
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

  const reorderBlock = useCallback((from, to) => {
    setNote((n) => {
      if (from == null || to == null || from === to) return n
      if (from < 0 || from >= n.content.length || to < 0 || to >= n.content.length) return n
      const content = [...n.content]
      const [moved] = content.splice(from, 1)
      content.splice(to, 0, moved)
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

  function addBlockToEnd(type) {
    const make = BLOCK_TYPES.find((b) => b.id === type)?.make
    if (!make) return
    insertBlockAfter((note?.content?.length || 0) - 1, make())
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
          <button className="nb-note-action" onClick={saveNow} title="Save now (Ctrl+S)">
            <Save size={14} /> Save
          </button>
          <button className="nb-note-action" onClick={togglePin} title={note.pinned ? 'Unpin note' : 'Pin note'}>
            <Star size={14} /> {note.pinned ? 'Pinned' : 'Pin'}
          </button>
          <button className="nb-note-action" onClick={handleDuplicate} title="Duplicate note">
            <FilePlus size={14} /> Duplicate
          </button>
          <button className="nb-note-action" onClick={copyMarkdown} title="Copy the whole note as Markdown">
            {copiedMarkdown ? <Check size={14} /> : <Copy size={14} />}
            {copiedMarkdown ? 'Copied' : 'Copy MD'}
          </button>
          <button className="nb-note-action" onClick={exportMarkdown} title="Download note as Markdown">
            <Download size={14} /> Export
          </button>
          <button className="nb-note-action" onClick={exportPdf} title="Download note as PDF using browser print">
            <Printer size={14} /> PDF
          </button>
          <button className="nb-delete-note" onClick={handleDeleteNote}>
            <Trash2 size={14} /> Delete
          </button>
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

      <div className="nb-note-meta">
        <span>{wordTotal} words</span>
        <span>{blockTotal} block{blockTotal === 1 ? '' : 's'}</span>
        <span>{note.tags.length} tag{note.tags.length === 1 ? '' : 's'}</span>
        <span>{note.folder || DEFAULT_FOLDER}</span>
        <span>Ctrl+S to save</span>
      </div>

      <div className="nb-note-organizer">
        <div className="nb-folder-editor">
          <Folder size={14} />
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
            <span key={t} className="nb-tag">
              {t}
              <button onClick={() => removeTag(t)} aria-label={`Remove tag ${t}`}>
                <X size={11} />
              </button>
            </span>
          ))}
          <span className="nb-tag-input-wrap">
            <input
              className="nb-tag-input"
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
            {tagDraft && (
              <button className="nb-tag-add" onClick={addTag} aria-label="Add tag">
                <Check size={12} />
              </button>
            )}
          </span>
        </div>
      </div>

      <div className="nb-editor-commandbar">
        <div>
          <span className="nb-command-title">Add a block</span>
          <span className="nb-command-sub">Build with clean notes, runnable code, or saved circuits.</span>
        </div>
        <div className="nb-command-actions">
          {BLOCK_TYPES.map((t) => {
            const Icon = t.icon
            return (
              <button key={t.id} className="nb-command-btn" onClick={() => addBlockToEnd(t.id)}>
                <Icon size={14} /> {t.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="nb-note-tips">
        <strong>Write naturally:</strong>
        <span>Type <code>/</code> in a text block for headings, lists, tables, and math. Select text for quick formatting. Inline math still works with <code>{'$\\ket{\\psi}$'}</code>.</span>
      </div>

      {outline.length > 0 && (
        <nav className="nb-outline-panel" aria-label="Note outline">
          <div className="nb-outline-title">
            <ListTree size={14} /> Note outline
          </div>
          <div className="nb-outline-list">
            {outline.map((item, index) => (
              <span key={`${item.title}-${index}`} className={`nb-outline-item nb-outline-l${item.level}`}>
                {item.title}
              </span>
            ))}
          </div>
        </nav>
      )}

      <div className="nb-blocks">
        {note.content.map((block, index) => (
          <div
            key={block.id}
            className={`nb-block group${dragOverIndex === index ? ' is-drop-target' : ''}`}
            onDragOver={(e) => {
              if (dragIndex.current == null) return
              e.preventDefault()
              if (dragOverIndex !== index) setDragOverIndex(index)
            }}
            onDrop={(e) => {
              e.preventDefault()
              reorderBlock(dragIndex.current, index)
              dragIndex.current = null
              setDragOverIndex(null)
            }}
          >
            <div className="nb-block-controls">
              <button
                className="nb-block-drag"
                title="Drag to reorder"
                draggable
                onDragStart={(e) => {
                  dragIndex.current = index
                  e.dataTransfer.effectAllowed = 'move'
                  e.dataTransfer.setData('text/plain', String(index))
                }}
                onDragEnd={() => {
                  dragIndex.current = null
                  setDragOverIndex(null)
                }}
              >
                <GripVertical size={14} />
              </button>
              <button onClick={() => moveBlock(index, -1)} disabled={index === 0} title="Move up">
                <ChevronUp size={14} />
              </button>
              <button onClick={() => moveBlock(index, 1)} disabled={index === note.content.length - 1} title="Move down">
                <ChevronDown size={14} />
              </button>
              <button onClick={() => deleteBlock(block.id)} title="Delete block" className="nb-block-del">
                <Trash2 size={13} />
              </button>
            </div>

            <div className="nb-block-body">
              {block.type === 'text' && (
                <TextBlock block={block} onChange={(p) => updateBlock(block.id, p)} />
              )}
              {block.type === 'code' && (
                <CodeBlock block={block} onChange={(p) => updateBlock(block.id, p)} />
              )}
              {block.type === 'circuit' && (
                <CircuitBlock block={block} onChange={(p) => updateBlock(block.id, p)} />
              )}
            </div>

            <AddBlockBar onAdd={(b) => insertBlockAfter(index, b)} />
          </div>
        ))}

        {note.content.length === 0 && (
          <AddBlockBar onAdd={(b) => insertBlockAfter(-1, b)} />
        )}
      </div>

      <PrintDocument note={note} wordTotal={wordTotal} />
    </div>
  )
}
