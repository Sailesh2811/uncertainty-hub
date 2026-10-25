/**
 * @vitest-environment jsdom
 *
 * The trash: deleted notes, and getting one back.
 *
 * What is worth pinning here is everything whose failure is quiet. A trash that
 * loses half a note, shows a note that is actually open, offers one the purge
 * has already claimed, or reports "nothing deleted" when the request failed all
 * look fine on screen and are all wrong.
 *
 *   1. A restored note is whole. Its metadata and its body survive in two
 *      different tables and only this module knows that, so a restore that
 *      silently drops the folder, the tags or the body is the failure mode.
 *   2. The list is what can actually be restored: not notes already live again,
 *      not notes past the retention window.
 *   3. Empty, signed out and failed are three different answers.
 *   4. A purge cannot reach a live note.
 *
 * jsdom: the note store is localStorage.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

let currentUser = { id: 'user-1' }
let tables = { notebook_notes: [], notebook_note_versions: [] }
// The next query fails. `failTable` aims it: purging walks versions then the
// row, and a test about the row delete must not be answered by the version one.
let failNext = null
let failTable = null

function makeQuery(table) {
  const preds = []
  let op = 'select'
  let sort = null
  let cap = null

  function run() {
    if (failNext && (failTable === null || failTable === table)) {
      const error = failNext
      failNext = null
      failTable = null
      return { data: null, error }
    }
    let rows = tables[table].filter((r) => preds.every((p) => p(r)))
    if (sort) {
      rows = [...rows].sort((a, b) =>
        sort.asc ? String(a[sort.col]).localeCompare(String(b[sort.col]))
          : String(b[sort.col]).localeCompare(String(a[sort.col])),
      )
    }
    if (op === 'delete') {
      const doomed = new Set(rows)
      tables[table] = tables[table].filter((r) => !doomed.has(r))
      return { data: null, error: null }
    }
    if (cap != null) rows = rows.slice(0, cap)
    return { data: rows, error: null }
  }

  const api = {
    select: () => api,
    delete: () => { op = 'delete'; return api },
    eq: (col, val) => { preds.push((r) => r[col] === val); return api },
    in: (col, vals) => { preds.push((r) => vals.includes(r[col])); return api },
    // The only form used: .not('deleted_at', 'is', null) === "is set".
    not: (col) => { preds.push((r) => r[col] != null); return api },
    order: (col, opts) => { sort = { col, asc: opts?.ascending !== false }; return api },
    limit: (n) => { cap = n; return api },
    upsert: (row) => {
      const i = tables[table].findIndex((r) => r.id === row.id)
      if (i >= 0) tables[table][i] = { ...tables[table][i], ...row }
      else tables[table].push({ ...row })
      return Promise.resolve({ data: null, error: null })
    },
    update: (patch) => {
      const runner = {
        eq: (col, val) => { preds.push((r) => r[col] === val); return runner },
        then: (resolve) => {
          for (const r of tables[table].filter((x) => preds.every((p) => p(x)))) Object.assign(r, patch)
          return Promise.resolve({ data: null, error: null }).then(resolve)
        },
      }
      return runner
    },
    then: (resolve) => Promise.resolve(run()).then(resolve),
  }
  return api
}

vi.mock('../auth.js', () => ({
  getUser: () => currentUser,
  getSupabase: async () => ({ from: (table) => makeQuery(table) }),
}))

// Storage lives behind the Supabase storage API, which this harness does not
// model. Purging assets is retention's contract, already covered there.
vi.mock('./assets.js', () => ({
  deleteNoteAssets: async () => ({ deleted: 0 }),
}))

const { listTrash, restoreFromTrash, purgeFromTrash, emptyTrash, daysLeft } = await import('./trash.js')
const { getNote, listNotes } = await import('./notebookStore.js')
const { TOMBSTONE_RETENTION_DAYS } = await import('./retention.js')

const DAY = 24 * 60 * 60 * 1000

function tombstone(over = {}) {
  return {
    id: 'note-1',
    user_id: 'user-1',
    title: 'Bell states',
    folder: 'Entanglement',
    tags: ['bell', 'two-qubit'],
    pinned: true,
    template_type: 'study',
    attached_to: { kind: 'lesson', id: 'entanglement' },
    content: [], // blanked by remoteDelete; the body lives in a version row
    created_at: new Date(Date.now() - 10 * DAY).toISOString(),
    deleted_at: new Date(Date.now() - 2 * DAY).toISOString(),
    ...over,
  }
}

function snapshot(over = {}) {
  return {
    id: 1,
    note_id: 'note-1',
    user_id: 'user-1',
    title: 'Bell states',
    content: [{ id: 'b1', type: 'text', markdown: 'Four maximally entangled states.' }],
    reason: 'pre-delete',
    created_at: new Date(Date.now() - 2 * DAY).toISOString(),
    ...over,
  }
}

let warnSpy

beforeEach(() => {
  localStorage.clear()
  currentUser = { id: 'user-1' }
  tables = { notebook_notes: [], notebook_note_versions: [] }
  failNext = null
  failTable = null
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('daysLeft', () => {
  it('counts whole days left in the retention window', () => {
    const now = Date.now()
    expect(daysLeft(now, now)).toBe(TOMBSTONE_RETENTION_DAYS)
    expect(daysLeft(now - 29 * DAY, now)).toBe(1)
  })

  it('never goes below zero once the window has passed', () => {
    const now = Date.now()
    expect(daysLeft(now - (TOMBSTONE_RETENTION_DAYS + 5) * DAY, now)).toBe(0)
  })
})

describe('listTrash', () => {
  it('lists tombstoned notes newest first, with the time they have left', async () => {
    tables.notebook_notes = [
      tombstone({ id: 'older', deleted_at: new Date(Date.now() - 9 * DAY).toISOString() }),
      tombstone({ id: 'newer', deleted_at: new Date(Date.now() - 1 * DAY).toISOString() }),
    ]

    const { notes, error, signedIn } = await listTrash()

    expect(error).toBeNull()
    expect(signedIn).toBe(true)
    expect(notes.map((n) => n.id)).toEqual(['newer', 'older'])
    expect(notes[0].daysLeft).toBe(TOMBSTONE_RETENTION_DAYS - 1)
    expect(notes[0].folder).toBe('Entanglement')
    expect(notes[0].tags).toEqual(['bell', 'two-qubit'])
  })

  it('leaves out a note that is live again here', async () => {
    // The delete was undone from the toast, so the note is open and whole. A
    // row the pull has not caught up with must not list it as deleted too.
    const { createNote } = await import('./notebookStore.js')
    const live = createNote({ title: 'Back already' })
    tables.notebook_notes = [tombstone({ id: live.id })]

    const { notes } = await listTrash()
    expect(notes).toEqual([])
  })

  it('leaves out a note the purge has already claimed', async () => {
    // The purge runs once per browser per day, so a row can outlive the window.
    // It cannot be restored, so it is not offered.
    tables.notebook_notes = [
      tombstone({ deleted_at: new Date(Date.now() - (TOMBSTONE_RETENTION_DAYS + 1) * DAY).toISOString() }),
    ]

    const { notes, error } = await listTrash()
    expect(error).toBeNull()
    expect(notes).toEqual([])
  })

  it('says it is signed out rather than reporting an empty trash', async () => {
    // Nothing was ever sent, so nothing is held. That is a different sentence
    // from "you have deleted nothing".
    currentUser = null
    expect(await listTrash()).toEqual({ notes: [], error: null, signedIn: false })
  })

  it('reports a failure instead of an empty trash', async () => {
    failNext = { message: 'network down' }
    const { notes, error } = await listTrash()
    expect(notes).toEqual([])
    expect(error).toBe('network down')
    expect(warnSpy).toHaveBeenCalled()
  })
})

describe('restoreFromTrash', () => {
  it('brings the note back whole, under its original id', async () => {
    tables.notebook_notes = [tombstone()]
    tables.notebook_note_versions = [snapshot()]

    const { notes } = await listTrash()
    const { note, error, emptied } = await restoreFromTrash(notes[0])

    expect(error).toBeNull()
    expect(emptied).toBe(false)
    // The id is the point: anything linking to this note resolves again.
    expect(note.id).toBe('note-1')
    expect(getNote('note-1')).not.toBeNull()
    // Metadata from the tombstone, body from the version row.
    expect(note.folder).toBe('Entanglement')
    expect(note.tags).toEqual(['bell', 'two-qubit'])
    expect(note.pinned).toBe(true)
    expect(note.attachedTo).toMatchObject({ kind: 'lesson', id: 'entanglement' })
    expect(note.content[0].markdown).toBe('Four maximally entangled states.')
  })

  it('revives the remote row rather than leaving it tombstoned', async () => {
    tables.notebook_notes = [tombstone()]
    tables.notebook_note_versions = [snapshot()]

    const { notes } = await listTrash()
    await restoreFromTrash(notes[0])
    // remoteUpsert is debounced off the restore path; flush the microtasks and
    // the timer it schedules.
    await vi.waitFor(() => {
      expect(tables.notebook_notes[0].deleted_at).toBeNull()
    })
  })

  it('takes the newest snapshot when a note has several', async () => {
    tables.notebook_notes = [tombstone()]
    tables.notebook_note_versions = [
      snapshot({
        id: 1,
        reason: 'pre-import',
        created_at: new Date(Date.now() - 9 * DAY).toISOString(),
        content: [{ id: 'b0', type: 'text', markdown: 'stale' }],
      }),
      snapshot({ id: 2 }),
    ]

    const { notes } = await listTrash()
    const { note } = await restoreFromTrash(notes[0])
    expect(note.content[0].markdown).toBe('Four maximally entangled states.')
  })

  it('restores the metadata and says so when no body was kept', async () => {
    // Worth more than nothing, and the caller must be able to tell the reader
    // that the page is blank on purpose rather than let it look like a snapshot
    // that worked.
    tables.notebook_notes = [tombstone()]

    const { notes } = await listTrash()
    const { note, emptied } = await restoreFromTrash(notes[0])

    expect(emptied).toBe(true)
    expect(note.title).toBe('Bell states')
    expect(note.folder).toBe('Entanglement')
    expect(note.content).toHaveLength(1)
  })

  it('does not half-restore a note whose body could not be read', async () => {
    tables.notebook_notes = [tombstone()]
    const { notes } = await listTrash()
    failNext = { message: 'read failed' }

    const { note, error } = await restoreFromTrash(notes[0])
    expect(note).toBeNull()
    expect(error).toBe('read failed')
    expect(listNotes()).toEqual([])
  })
})

describe('purgeFromTrash', () => {
  it('removes the row, for good', async () => {
    tables.notebook_notes = [tombstone()]
    tables.notebook_note_versions = [snapshot()]

    expect(await purgeFromTrash('note-1')).toBe(true)
    expect(tables.notebook_notes).toEqual([])
    expect(tables.notebook_note_versions).toEqual([])
  })

  it('cannot reach a live note', async () => {
    // The filter is `deleted_at is not null`. Without it a bad id on this path
    // would delete a note the user is working in, with no tombstone and no undo.
    tables.notebook_notes = [tombstone({ deleted_at: null })]

    await purgeFromTrash('note-1')
    expect(tables.notebook_notes).toHaveLength(1)
  })

  it('reports a failure rather than claiming the note is gone', async () => {
    tables.notebook_notes = [tombstone()]
    failNext = { message: 'nope' }
    failTable = 'notebook_notes'
    expect(await purgeFromTrash('note-1')).toBe(false)
    expect(tables.notebook_notes).toHaveLength(1)
  })
})

describe('emptyTrash', () => {
  it('counts what actually went', async () => {
    tables.notebook_notes = [tombstone({ id: 'a' }), tombstone({ id: 'b' })]
    expect(await emptyTrash(['a', 'b'])).toBe(2)
    expect(tables.notebook_notes).toEqual([])
  })
})
