// Quantum Research Notebook — persistence + data model.
//
// Notes are local JSON documents made of ordered blocks. The model stays
// intentionally small and portable: text, runnable code, and embedded circuit
// snapshots. Folder/pin metadata is optional and backward-compatible with older
// notes already saved in localStorage.
//
// Local-first + best-effort cloud sync (signed-in users only): every mutation
// still writes to localStorage synchronously first — that's the source of
// truth the UI reads — then fires an async Supabase upsert/delete in the
// background (see remoteUpsert/remoteDelete). A failed remote call is logged
// and swallowed; the local write already succeeded, matching the fallback
// pattern used by lib/progress.js. syncWithRemote() (called on notebook page
// mount) pulls newer remote notes into the local store and backfills any
// local notes the remote doesn't have yet — this is what makes a first sign-in
// upload existing local notes, and what pulls notes made on another device.
// Known gap: deleting a note removes its remote row, but another device that
// already has a local copy won't have that deletion propagated to it (no
// tombstone tracking) — a documented v1 limitation, not a bug.

import { supabase, getUser } from '../auth.js'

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

// ── remote sync (Supabase, signed-in users only) ────────────────────────────
const REMOTE_TABLE = 'notebook_notes'

function rowToNote(row) {
  return normalizeNote({
    id: row.id,
    title: row.title,
    content: row.content,
    tags: row.tags || [],
    folder: row.folder,
    pinned: row.pinned,
    templateType: row.template_type || undefined,
    createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
    updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : Date.now(),
  })
}

function noteToRow(note, userId) {
  return {
    id: note.id,
    user_id: userId,
    title: note.title,
    content: note.content,
    tags: note.tags,
    folder: note.folder,
    pinned: note.pinned,
    template_type: note.templateType || null,
    created_at: new Date(note.createdAt || Date.now()).toISOString(),
    updated_at: new Date(note.updatedAt || Date.now()).toISOString(),
  }
}

async function remoteUpsert(note) {
  const userId = getUser()?.id
  if (!userId) return
  try {
    const { error } = await supabase.from(REMOTE_TABLE).upsert(noteToRow(note, userId))
    if (error) throw error
  } catch (err) {
    console.warn('[notebook] remote save failed, kept locally:', err?.message)
  }
}

// The editor autosaves every ~400ms while typing. Pushing each of those to
// Supabase meant a full-note upload several times a second for as long as
// someone kept writing. Coalesce instead: hold the latest version of each note
// and push once the user pauses. The local write already happened synchronously,
// so nothing here is on the critical path — and syncWithRemote() is the backstop
// that pushes anything a closed tab never got around to sending.
const REMOTE_PUSH_DELAY_MS = 2500 // quiet period before pushing
const REMOTE_PUSH_MAX_WAIT_MS = 15000 // …but never sit on an edit longer than this
const _pendingPush = new Map() // id → latest note
let _pushTimer = null
let _oldestPendingAt = 0

function flushRemoteUpserts() {
  clearTimeout(_pushTimer)
  _pushTimer = null
  _oldestPendingAt = 0
  if (_pendingPush.size === 0) return
  const notes = [..._pendingPush.values()]
  _pendingPush.clear()
  for (const note of notes) remoteUpsert(note)
}

function scheduleRemoteUpsert(note) {
  if (!getUser()?.id) return
  const now = Date.now()
  if (_pendingPush.size === 0) _oldestPendingAt = now
  _pendingPush.set(note.id, note)
  // A plain trailing debounce would starve: autosave fires every ~400ms while
  // someone types, resetting the timer each time, so a long writing session
  // would never reach the server. Cap the wait so a push always lands.
  const delay = Math.min(REMOTE_PUSH_DELAY_MS, Math.max(0, REMOTE_PUSH_MAX_WAIT_MS - (now - _oldestPendingAt)))
  clearTimeout(_pushTimer)
  _pushTimer = setTimeout(flushRemoteUpserts, delay)
}

// A pending push must never outlive the note it belongs to, or a delete would be
// undone by an upsert that was still in the queue.
function cancelPendingPush(id) {
  _pendingPush.delete(id)
}

// Don't sit on unsent edits when the tab goes away. `visibilitychange` is the
// reliable one (`beforeunload` often gets no chance to finish an async call),
// and it also covers tab-switching, which is when people usually stop typing.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushRemoteUpserts()
  })
  window.addEventListener('pagehide', flushRemoteUpserts)
}

async function remoteDelete(id) {
  const userId = getUser()?.id
  if (!userId) return
  try {
    const { error } = await supabase.from(REMOTE_TABLE).delete().eq('id', id).eq('user_id', userId)
    if (error) throw error
  } catch (err) {
    console.warn('[notebook] remote delete failed:', err?.message)
  }
}

// Pull remote notes newer than (or missing from) the local store, then push
// any local notes the remote doesn't have yet or is behind on. Safe to call
// repeatedly (e.g. on every notebook page mount) — a no-op once both sides
// agree. Returns { synced: false } when signed out or the fetch failed.
export async function syncWithRemote() {
  const userId = getUser()?.id
  if (!userId) return { synced: false }

  try {
    const { data, error } = await supabase.from(REMOTE_TABLE).select('*').eq('user_id', userId)
    if (error) throw error

    const remoteRows = data || []
    const remoteById = new Map(remoteRows.map((row) => [row.id, rowToNote(row)]))

    const store = readStore()
    const merged = { ...store }
    let changed = false
    for (const [id, remoteNote] of remoteById) {
      const local = merged[id]
      if (!local || (remoteNote.updatedAt || 0) > (local.updatedAt || 0)) {
        merged[id] = remoteNote
        changed = true
      }
    }
    if (changed) writeStore(merged)

    const toPush = Object.values(merged).filter((note) => {
      const remote = remoteById.get(note.id)
      return !remote || (note.updatedAt || 0) > (remote.updatedAt || 0)
    })
    for (const note of toPush) await remoteUpsert(note)

    return { synced: true }
  } catch (err) {
    console.warn('[notebook] sync failed:', err?.message)
    return { synced: false }
  }
}

// Pull a single note by id directly from Supabase (bypassing the local-store
// merge above) — used when a note is opened by id but isn't in this browser's
// localStorage yet, e.g. a link followed on a device that hasn't synced.
export async function fetchNoteRemote(id) {
  const userId = getUser()?.id
  if (!userId) return null
  try {
    const { data, error } = await supabase.from(REMOTE_TABLE).select('*').eq('id', id).eq('user_id', userId).maybeSingle()
    if (error) throw error
    if (!data) return null
    const note = rowToNote(data)
    writeStore({ ...readStore(), [note.id]: note })
    return note
  } catch (err) {
    console.warn('[notebook] remote fetch failed:', err?.message)
    return null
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
  const store = { ...readStore(), [note.id]: note }
  writeStore(store)
  remoteUpsert(note)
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
  // Debounced: this is the autosave path and runs on a keystroke cadence.
  if (ok) scheduleRemoteUpsert(next)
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

// Put a deleted note back exactly as it was — same id, same timestamps, so
// wiki-links and backlinks pointing at it resolve again. This is what the
// "Undo" on the delete toast calls; `createNote` can't be used because it mints
// a new id, which would silently orphan every link to the note.
export function restoreNote(note) {
  const clean = normalizeNote(note)
  if (!clean?.id) return null
  const ok = writeStore({ ...readStore(), [clean.id]: clean })
  if (ok) remoteUpsert(clean)
  return ok ? clean : null
}

export function deleteNote(id) {
  // Don't mutate the object readStore() may be caching — clone without `id`.
  const { [id]: _removed, ...rest } = readStore()
  const ok = writeStore(rest)
  if (ok) {
    cancelPendingPush(id)
    remoteDelete(id)
  }
  return ok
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
  const importedNotes = []
  for (const note of clean) {
    const id = mode === 'merge' && next[note.id] ? newId('note') : note.id
    next[id] = { ...note, id }
    importedNotes.push(next[id])
  }
  const ok = writeStore(next)
  if (ok) for (const note of importedNotes) remoteUpsert(note)
  return { imported: ok ? importedNotes.length : 0, ok }
}

// ── search, folders & tags ───────────────────────────────────────────────────
// Flattening every note's body into a lower-cased search string is the expensive
// part of a search, and the dashboard searches on every keystroke. readStore()
// hands back the same note objects until the store actually changes, so a
// WeakMap keyed on the note lets a whole search session reuse one pass — and
// entries drop out on their own once a note object is replaced.
const _haystacks = new WeakMap()

function noteHaystack(note) {
  const cached = _haystacks.get(note)
  if (cached !== undefined) return cached

  const parts = [note.title, note.folder, ...(note.tags || [])]
  for (const b of note.content || []) {
    if (b.type === 'text') parts.push(b.markdown)
    else if (b.type === 'code') parts.push(b.code, b.framework)
    else if (b.type === 'circuit') parts.push(b.name, b.source)
  }
  const hay = parts.join('\n').toLowerCase()
  _haystacks.set(note, hay)
  return hay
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
