// Quantum Research Notebook — persistence + data model.
//
// Notes are local JSON documents made of ordered blocks. The model stays
// intentionally small and portable: text, runnable code, and embedded circuit
// snapshots. Folder/pin metadata is optional and backward-compatible with older
// notes already saved in localStorage.

const STORE_KEY = 'qcb.notebook.notes'

export const DEFAULT_FOLDER = 'General'

// ── ids ───────────────────────────────────────────────────────────────────────
let _counter = 0
export function newId(prefix = 'n') {
  _counter += 1
  return `${prefix}${Date.now().toString(36)}_${_counter}`
}

// ── block factories ───────────────────────────────────────────────────────────
export function textBlock(markdown = '') {
  return { id: newId('b'), type: 'text', markdown }
}

export function codeBlock({ framework = 'qiskit', code = '' } = {}) {
  return { id: newId('b'), type: 'code', framework, code, lastResult: null }
}

export function circuitBlock({ data = null, source = 'manual', name = '' } = {}) {
  return { id: newId('b'), type: 'circuit', format: 'qcircuit.json@1', data, source, name }
}

export const BLOCK_FACTORIES = {
  text: () => textBlock(''),
  code: () => codeBlock(),
  circuit: () => circuitBlock(),
}

// ── store ─────────────────────────────────────────────────────────────────────
function normalizeNote(note) {
  if (!note || typeof note !== 'object') return null

  return {
    ...note,
    title: note.title || 'Untitled note',
    content: Array.isArray(note.content) ? note.content : [textBlock('')],
    tags: Array.isArray(note.tags) ? note.tags : [],
    folder: note.folder || DEFAULT_FOLDER,
    pinned: Boolean(note.pinned),
    createdAt: note.createdAt || Date.now(),
    updatedAt: note.updatedAt || note.createdAt || Date.now(),
  }
}

function readStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY)) || {}
    return Object.fromEntries(
      Object.entries(raw)
        .map(([id, note]) => [id, normalizeNote(note)])
        .filter(([, note]) => Boolean(note)),
    )
  } catch {
    return {}
  }
}

function writeStore(obj) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(obj))
  } catch {
    /* quota / disabled */
  }
}

// Pinned first, then newest first.
export function listNotes() {
  return Object.values(readStore()).sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return (b.updatedAt || 0) - (a.updatedAt || 0)
  })
}

export function getNote(id) {
  return readStore()[id] || null
}

export function createNote({
  title = 'Untitled note',
  content,
  tags = [],
  folder = DEFAULT_FOLDER,
  pinned = false,
  templateType,
} = {}) {
  const now = Date.now()
  const note = {
    id: newId('note'),
    title,
    content: content && content.length ? content : [textBlock('')],
    tags,
    folder: folder || DEFAULT_FOLDER,
    pinned: Boolean(pinned),
    templateType,
    createdAt: now,
    updatedAt: now,
  }
  const store = readStore()
  store[note.id] = note
  writeStore(store)
  return note
}

// Patch is shallow-merged; `updatedAt` is always refreshed.
export function updateNote(id, patch) {
  const store = readStore()
  const existing = store[id]
  if (!existing) return null
  const next = normalizeNote({ ...existing, ...patch, id, updatedAt: Date.now() })
  store[id] = next
  writeStore(store)
  return next
}

export function duplicateNote(id) {
  const source = getNote(id)
  if (!source) return null

  return createNote({
    title: `${source.title || 'Untitled note'} copy`,
    content: (source.content || []).map((block) => ({
      ...block,
      id: newId('b'),
      lastResult: block.type === 'code' ? null : block.lastResult,
    })),
    tags: [...(source.tags || [])],
    folder: source.folder || DEFAULT_FOLDER,
    pinned: false,
    templateType: source.templateType,
  })
}

export function deleteNote(id) {
  const store = readStore()
  delete store[id]
  writeStore(store)
}

// ── search, folders & tags ───────────────────────────────────────────────────
function noteHaystack(note) {
  const parts = [note.title, note.folder, ...(note.tags || [])]
  for (const b of note.content || []) {
    if (b.type === 'text') parts.push(b.markdown)
    else if (b.type === 'code') parts.push(b.code, b.framework)
    else if (b.type === 'circuit') parts.push(b.name, b.source)
  }
  return parts.join('\n').toLowerCase()
}

// Client-side filter: every whitespace-separated term must appear somewhere.
export function searchNotes(notes, query) {
  const q = query.trim().toLowerCase()
  if (!q) return notes
  const terms = q.split(/\s+/)
  return notes.filter((note) => {
    const hay = noteHaystack(note)
    return terms.every((t) => hay.includes(t))
  })
}

export function allTags(notes) {
  const set = new Set()
  for (const note of notes) for (const t of note.tags || []) set.add(t)
  return [...set].sort()
}

export function allFolders(notes) {
  const set = new Set([DEFAULT_FOLDER])
  for (const note of notes) set.add(note.folder || DEFAULT_FOLDER)
  return [...set].sort((a, b) => (a === DEFAULT_FOLDER ? -1 : b === DEFAULT_FOLDER ? 1 : a.localeCompare(b)))
}

// ── recently opened notes ─────────────────────────────────────────────────────
const RECENT_KEY = 'qcb.notebook.recent'
const RECENT_MAX = 8

export function pushRecentNote(id) {
  if (!id) return
  try {
    const prev = JSON.parse(localStorage.getItem(RECENT_KEY)) || []
    const next = [id, ...prev.filter((x) => x !== id)].slice(0, RECENT_MAX)
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
}

// Returns recent notes as full note objects, skipping ones since deleted.
export function getRecentNotes(limit = RECENT_MAX) {
  try {
    const ids = JSON.parse(localStorage.getItem(RECENT_KEY)) || []
    const store = readStore()
    return ids.map((id) => store[id]).filter(Boolean).slice(0, limit)
  } catch {
    return []
  }
}

// ── shared draft from the Compiler ────────────────────────────────────────────
const COMPILER_DRAFT_KEY = 'qcb.compiler.draft'

export function readCompilerDraft() {
  try {
    return JSON.parse(localStorage.getItem(COMPILER_DRAFT_KEY)) || null
  } catch {
    return null
  }
}

export function writeCompilerDraft(draft) {
  try {
    localStorage.setItem(COMPILER_DRAFT_KEY, JSON.stringify(draft))
  } catch {
    /* ignore */
  }
}
