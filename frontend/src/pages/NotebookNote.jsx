import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, Type, Code2, Cpu, ChevronUp, ChevronDown, Trash2, Plus, X, Check,
} from 'lucide-react'
import {
  getNote, updateNote, deleteNote, textBlock, codeBlock, circuitBlock,
} from '../lib/notebook/notebookStore.js'
import TextBlock from '../components/notebook/TextBlock.jsx'
import CodeBlock from '../components/notebook/CodeBlock.jsx'
import CircuitBlock from '../components/notebook/CircuitBlock.jsx'

const BLOCK_TYPES = [
  { id: 'text', label: 'Text', icon: Type, make: () => textBlock('') },
  { id: 'code', label: 'Code', icon: Code2, make: () => codeBlock() },
  { id: 'circuit', label: 'Circuit', icon: Cpu, make: () => circuitBlock() },
]

// Insert-a-block control: a thin "+" zone that expands into a type picker.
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
  const [savedAt, setSavedAt] = useState(null)
  const saveTimer = useRef(null)

  // Redirect if the note doesn't exist.
  useEffect(() => {
    if (!note) navigate('/notebook', { replace: true })
  }, [note, navigate])

  // Debounced auto-save.
  useEffect(() => {
    if (!note) return
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      updateNote(note.id, { title: note.title, content: note.content, tags: note.tags })
      setSavedAt(Date.now())
    }, 400)
    return () => clearTimeout(saveTimer.current)
  }, [note])

  const patchNote = useCallback((patch) => setNote((n) => ({ ...n, ...patch })), [])

  const updateBlock = useCallback((blockId, patch) => {
    setNote((n) => ({
      ...n,
      content: n.content.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    }))
  }, [])

  const insertBlockAfter = useCallback((index, block) => {
    setNote((n) => {
      const content = [...n.content]
      content.splice(index + 1, 0, block)
      return { ...n, content }
    })
  }, [])

  const deleteBlock = useCallback((blockId) => {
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

  function addTag() {
    const t = tagDraft.trim().toLowerCase()
    if (!t) return
    if (!note.tags.includes(t)) patchNote({ tags: [...note.tags, t] })
    setTagDraft('')
  }

  function removeTag(t) {
    patchNote({ tags: note.tags.filter((x) => x !== t) })
  }

  function handleDeleteNote() {
    if (!window.confirm('Delete this note? This cannot be undone.')) return
    deleteNote(note.id)
    navigate('/notebook')
  }

  if (!note) return null

  return (
    <div className="nb-note-page">
      <div className="nb-note-topbar">
        <Link to="/notebook" className="nb-back-link">
          <ArrowLeft size={15} /> All notes
        </Link>
        <div className="nb-note-topbar-right">
          <span className="nb-saved-hint">{savedAt ? 'Saved' : 'Editing…'}</span>
          <button className="nb-delete-note" onClick={handleDeleteNote}>
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>

      <input
        className="nb-note-title"
        value={note.title}
        onChange={(e) => patchNote({ title: e.target.value })}
        placeholder="Untitled note"
      />

      {/* Tags */}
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

      {/* Blocks */}
      <div className="nb-blocks">
        {note.content.map((block, index) => (
          <div key={block.id} className="nb-block group">
            <div className="nb-block-controls">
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
    </div>
  )
}
