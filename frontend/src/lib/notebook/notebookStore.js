// Quantum Research Notebook — persistence + data model.
//
// A note is a self-contained JSON document made of ordered "blocks". Embedded
// circuits are stored inline in the portable `qcircuit.json@1` shape (the same
// format the Composer/Sandbox exports), so a note never depends on the
// Composer's internals — only on the agreed JSON contract.
//
//   Note  = { id, title, content: Block[], tags: string[], templateType?,
//             createdAt, updatedAt }
//   Block = TextBlock | CodeBlock | CircuitBlock
//
// Storage mirrors the Sandbox's localStorage approach (lib/quantum/persistence).

const STORE_KEY = 'qcb.notebook.notes'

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
  // `data` is the portable circuit form ({ n, i, g }) or null when empty.
  return { id: newId('b'), type: 'circuit', format: 'qcircuit.json@1', data, source, name }
}

export const BLOCK_FACTORIES = {
  text: () => textBlock(''),
  code: () => codeBlock(),
  circuit: () => circuitBlock(),
}

// ── store ─────────────────────────────────────────────────────────────────────
function readStore() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {}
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

// Newest first.
export function listNotes() {
  return Object.values(readStore()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
}

export function getNote(id) {
  return readStore()[id] || null
}

export function createNote({ title = 'Untitled note', content, tags = [], templateType } = {}) {
  const now = Date.now()
  const note = {
    id: newId('note'),
    title,
    content: content && content.length ? content : [textBlock('')],
    tags,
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
  const next = { ...existing, ...patch, id, updatedAt: Date.now() }
  store[id] = next
  writeStore(store)
  return next
}

export function deleteNote(id) {
  const store = readStore()
  delete store[id]
  writeStore(store)
}

// ── search & tags ─────────────────────────────────────────────────────────────

// Flatten the searchable text of a note (title + tags + text/code blocks).
function noteHaystack(note) {
  const parts = [note.title, ...(note.tags || [])]
  for (const b of note.content || []) {
    if (b.type === 'text') parts.push(b.markdown)
    else if (b.type === 'code') parts.push(b.code)
    else if (b.type === 'circuit' && b.name) parts.push(b.name)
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

// ── shared draft from the Compiler ────────────────────────────────────────────
// The Compiler writes its current editor state here so code blocks can pull it
// in via "Import from Compiler" without any backend round-trip.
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
