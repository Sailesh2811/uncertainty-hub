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

// Parsing + normalizing every note on each read is wasteful when the notebook
// re-reads on every keystroke (search, backlinks). Cache the parsed result keyed
// by the raw JSON string, so an unchanged store — including one changed in
// another tab — is only ever parsed once.
let _cacheRaw = null
let _cacheVal = null

function readStore() {
  let raw
  try {
    raw = localStorage.getItem(STORE_KEY) || '{}'
  } catch {
    return {}
  }
  if (raw === _cacheRaw && _cacheVal) return _cacheVal
  try {
    const parsed = JSON.parse(raw) || {}
    const value = Object.fromEntries(
      Object.entries(parsed)
        .map(([id, note]) => [id, normalizeNote(note)])
        .filter(([, note]) => Boolean(note)),
    )
    _cacheRaw = raw
    _cacheVal = value
    return value
  } catch {
    return {}
  }
}

// Returns true on success, false if the write was rejected (quota exceeded or
// storage disabled) so callers can surface a real "couldn't save" state instead
// of silently losing data.
function writeStore(obj) {
  try {
    const raw = JSON.stringify(obj)
    localStorage.setItem(STORE_KEY, raw)
    _cacheRaw = raw
    _cacheVal = obj
    return true
  } catch {
    _cacheRaw = null // force a fresh read next time
    return false
  }
}

// Rough localStorage footprint for the notebook, in bytes, plus a usage ratio
// against the ~5 MB budget most browsers enforce. Used to warn before saves fail.
const STORAGE_BUDGET_BYTES = 5 * 1024 * 1024
export function getStorageInfo() {
  let used = 0
  try {
    used = (localStorage.getItem(STORE_KEY) || '').length * 2 // UTF-16 code units
  } catch {
    /* ignore */
  }
  return { usedBytes: used, budgetBytes: STORAGE_BUDGET_BYTES, ratio: used / STORAGE_BUDGET_BYTES }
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
  const store = { ...readStore(), [note.id]: note }
  writeStore(store)
  return note
}

// Patch is shallow-merged; `updatedAt` is always refreshed. Returns the saved
// note, or `null` if it doesn't exist OR the write was rejected (e.g. storage
// full) — callers that autosave should treat `null` as "save failed".
export function updateNote(id, patch) {
  const store = readStore()
  const existing = store[id]
  if (!existing) return null
  const next = normalizeNote({ ...existing, ...patch, id, updatedAt: Date.now() })
  const ok = writeStore({ ...store, [id]: next })
  return ok ? next : null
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
  // Don't mutate the object readStore() may be caching — clone without `id`.
  const { [id]: _removed, ...rest } = readStore()
  return writeStore(rest)
}

// ── backup / restore ──────────────────────────────────────────────────────────
// Notes live only in this browser's localStorage, so an explicit export is the
// user's safety net against a cleared cache or a full-storage silent failure.
export function exportAllNotes() {
  return {
    format: 'qcb.notebook.export@1',
    exportedAt: new Date().toISOString(),
    notes: Object.values(readStore()),
  }
}

// Import notes from a previously exported bundle. `mode: 'merge'` keeps existing
// notes (new ids for collisions); `mode: 'replace'` swaps the whole store.
// Returns { imported, ok }.
export function importNotes(payload, { mode = 'merge' } = {}) {
  const incoming = Array.isArray(payload) ? payload : payload?.notes
  if (!Array.isArray(incoming)) return { imported: 0, ok: false }

  const clean = incoming.map(normalizeNote).filter(Boolean)
  const base = mode === 'replace' ? {} : readStore()
  const next = { ...base }
  let imported = 0
  for (const note of clean) {
    const id = mode === 'merge' && next[note.id] ? newId('note') : note.id
    next[id] = { ...note, id }
    imported += 1
  }
  const ok = writeStore(next)
  return { imported: ok ? imported : 0, ok }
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
