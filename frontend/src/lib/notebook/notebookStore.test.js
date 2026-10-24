/**
 * @vitest-environment jsdom
 *
 * Notebook sync — the contracts that make local-first safe.
 *
 * The store's job is to lose nothing. Three failure modes are cheap to
 * reintroduce and expensive to notice in production, so each is pinned here:
 *
 *   1. A delete that comes back. Before tombstones, a local note with no remote
 *      row was read as "never uploaded" and pushed again, so device B's stale
 *      copy resurrected a note device A had deleted. The tombstone tests below
 *      are the regression guard for that specific round trip.
 *
 *   2. A silent overwrite. `updatedAt`-only comparison can pick a winner but
 *      can't tell that both sides moved, so the loser's text vanished with no
 *      trace. The conflict tests assert that both bodies survive.
 *
 *   3. A save that reports success without persisting. `writeStore` returning
 *      false has to reach the caller, or the UI says "Saved" over lost data.
 *
 * jsdom is required: the store *is* a localStorage wrapper.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// ── Supabase double ──────────────────────────────────────────────────────────
// A tiny in-memory stand-in for the `notebook_notes` table. Real enough to
// exercise the query shapes the store actually builds (upsert / update+eq+eq /
// select+eq), and no more.
let remoteRows = []
let currentUser = { id: 'user-1' }
let failNextCall = null

function makeQuery(table) {
  // deleteNote snapshots to history on its way out, so the double has to know
  // about the versions table too.
  if (table === 'notebook_note_versions') return makeVersionsQuery()
  if (table !== 'notebook_notes') throw new Error(`unexpected table ${table}`)
  const filters = {}
  const api = {
    select: () => api,
    eq: (col, val) => {
      filters[col] = val
      return api
    },
    is: (col, val) => {
      filters[col] = val
      return api
    },
    upsert: (row) => {
      if (failNextCall) {
        const err = failNextCall
        failNextCall = null
        return Promise.resolve({ data: null, error: err })
      }
      const i = remoteRows.findIndex((r) => r.id === row.id)
      if (i >= 0) remoteRows[i] = { ...remoteRows[i], ...row }
      else remoteRows.push({ ...row })
      return Promise.resolve({ data: [row], error: null })
    },
    update: (patch) => {
      const runner = {
        eq: (col, val) => {
          filters[col] = val
          return runner
        },
        then: (resolve) => {
          if (failNextCall) {
            const err = failNextCall
            failNextCall = null
            return Promise.resolve({ data: null, error: err }).then(resolve)
          }
          for (const row of remoteRows) {
            if (row.id === filters.id && row.user_id === filters.user_id) Object.assign(row, patch)
          }
          return Promise.resolve({ data: null, error: null }).then(resolve)
        },
      }
      return runner
    },
    maybeSingle: () => {
      const match = remoteRows.find(
        (r) =>
          r.id === filters.id &&
          r.user_id === filters.user_id &&
          (filters.deleted_at !== null || r.deleted_at == null),
      )
      return Promise.resolve({ data: match || null, error: null })
    },
    // Awaiting the builder directly is the "select all for this user" path.
    then: (resolve) => {
      if (failNextCall) {
        const err = failNextCall
        failNextCall = null
        return Promise.resolve({ data: null, error: err }).then(resolve)
      }
      const rows = remoteRows.filter((r) => r.user_id === filters.user_id)
      return Promise.resolve({ data: rows.map((r) => ({ ...r })), error: null }).then(resolve)
    },
  }
  return api
}

// Versions written as a side effect of a delete. Kept separate from remoteRows
// so a test can assert on history without wading through note rows.
let versionRows = []

function makeVersionsQuery() {
  const api = {
    select: () => api,
    eq: () => api,
    order: () => api,
    limit: () => api,
    insert: (row) => {
      versionRows.push(row)
      return Promise.resolve({ data: null, error: null })
    },
    delete: () => {
      const runner = { eq: () => runner, then: (r) => Promise.resolve({ error: null }).then(r) }
      return runner
    },
    then: (resolve) => Promise.resolve({ data: versionRows, error: null }).then(resolve),
  }
  return api
}

vi.mock('../auth.js', () => ({
  getSupabase: async () => ({ from: (table) => makeQuery(table) }),
  getUser: () => currentUser,
}))

const store = await import('./notebookStore.js')
const {
  createNote,
  getNote,
  listNotes,
  updateNote,
  deleteNote,
  restoreNote,
  syncWithRemote,
  fetchNoteRemote,
  exportAllNotes,
  importNotes,
  getStorageInfo,
  getPendingDeleteCount,
  searchNotes,
  getSyncStatus,
  subscribeSyncStatus,
  acknowledgeConflicts,
  CONFLICT_SUFFIX,
} = store

// Write a row the way another device would have.
function seedRemote(row) {
  remoteRows.push({
    user_id: 'user-1',
    title: 'Remote note',
    content: [{ id: 'b1', type: 'text', markdown: 'from the server' }],
    tags: [],
    folder: 'General',
    pinned: false,
    template_type: null,
    deleted_at: null,
    created_at: new Date(1000).toISOString(),
    updated_at: new Date(2000).toISOString(),
    ...row,
  })
}

// `updatedAt` and `syncedAt` are both `Date.now()`, and a test does in a single
// millisecond what a user does over seconds — so a create and the edit after it
// can share a timestamp, which makes a genuinely dirty note look clean. That's
// an artefact of the test's speed, not of the merge rule. A real human edit is
// always at least a millisecond later, so let the clock actually move rather
// than mocking it (a frozen Date.now would strand `vi.waitFor`).
const laterEdit = () => new Promise((resolve) => setTimeout(resolve, 5))

let warnSpy

beforeEach(() => {
  localStorage.clear()
  remoteRows = []
  versionRows = []
  currentUser = { id: 'user-1' }
  failNextCall = null
  acknowledgeConflicts()
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  warnSpy.mockRestore()
})

// ─────────────────────────────────────────────────────────────────────────────
describe('tombstones', () => {
  it('soft-deletes remotely instead of removing the row', async () => {
    const note = createNote({ title: 'Doomed' })
    await syncWithRemote()

    deleteNote(note.id)
    await vi.waitFor(() => {
      const row = remoteRows.find((r) => r.id === note.id)
      expect(row?.deleted_at).toBeTruthy()
    })

    // The body goes with it — a tombstone only needs to say the id is dead, and
    // leaving deleted text on the server outlives the user's belief that it's gone.
    expect(remoteRows.find((r) => r.id === note.id).content).toEqual([])
    expect(getNote(note.id)).toBeNull()
  })

  it('does NOT resurrect a note deleted on another device', async () => {
    // Device B's situation: it holds a local copy, and the server row is a
    // tombstone. The old code saw "local note, no live remote row" and pushed.
    seedRemote({ id: 'note-x', title: 'Deleted elsewhere', updated_at: new Date(2000).toISOString() })
    await syncWithRemote()
    expect(getNote('note-x')).not.toBeNull()

    const row = remoteRows.find((r) => r.id === 'note-x')
    row.deleted_at = new Date(3000).toISOString()
    row.content = []

    const result = await syncWithRemote()

    expect(getNote('note-x')).toBeNull()
    expect(result.deleted).toBe(1)
    // …and it must stay gone across a second pass, which is where a re-push
    // would show up.
    await syncWithRemote()
    expect(getNote('note-x')).toBeNull()
  })

  it('replays a delete made while signed out', async () => {
    const note = createNote({ title: 'Deleted offline' })
    await syncWithRemote()
    expect(remoteRows.find((r) => r.id === note.id)).toBeTruthy()

    currentUser = null
    deleteNote(note.id)
    expect(getPendingDeleteCount()).toBe(1)
    expect(remoteRows.find((r) => r.id === note.id).deleted_at).toBeNull()

    currentUser = { id: 'user-1' }
    await syncWithRemote()

    expect(remoteRows.find((r) => r.id === note.id).deleted_at).toBeTruthy()
    expect(getPendingDeleteCount()).toBe(0)
  })

  it('keeps the local tombstone when the remote delete fails', async () => {
    const note = createNote({ title: 'Delete will fail' })
    await syncWithRemote()

    failNextCall = { message: 'network down' }
    deleteNote(note.id)

    await vi.waitFor(() => expect(warnSpy).toHaveBeenCalled())
    // The delete is real locally; dropping the tombstone would let the next
    // sync pull the note back.
    expect(getPendingDeleteCount()).toBe(1)
    expect(getNote(note.id)).toBeNull()
  })

  it('restores a note past its own tombstone', async () => {
    const note = createNote({ title: 'Undo me' })
    await syncWithRemote()
    const snapshot = getNote(note.id)

    deleteNote(note.id)
    await vi.waitFor(() => expect(remoteRows.find((r) => r.id === note.id).deleted_at).toBeTruthy())

    const back = restoreNote(snapshot)
    expect(back.id).toBe(note.id) // same id, so links keep resolving

    await vi.waitFor(() => expect(remoteRows.find((r) => r.id === note.id).deleted_at).toBeNull())
    expect(getPendingDeleteCount()).toBe(0)

    // The restore must survive a sync: an undo that gets re-deleted by the very
    // next pull is worse than no undo at all.
    await syncWithRemote()
    expect(getNote(note.id)).not.toBeNull()
  })

  it('does not resolve a tombstoned note through fetchNoteRemote', async () => {
    seedRemote({ id: 'note-dead', deleted_at: new Date(3000).toISOString() })
    expect(await fetchNoteRemote('note-dead')).toBeNull()
    expect(getNote('note-dead')).toBeNull()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
describe('conflict detection', () => {
  it('fast-forwards when only the server moved', async () => {
    seedRemote({ id: 'n1', title: 'v1', updated_at: new Date(1000).toISOString() })
    await syncWithRemote()
    expect(getNote('n1').title).toBe('v1')

    const row = remoteRows.find((r) => r.id === 'n1')
    row.title = 'v2'
    row.updated_at = new Date(5000).toISOString()

    const result = await syncWithRemote()
    expect(getNote('n1').title).toBe('v2')
    expect(result.conflicts).toHaveLength(0)
    expect(listNotes()).toHaveLength(1) // no spurious copy
  })

  it('pushes without a conflict when only this device moved', async () => {
    const note = createNote({ title: 'Mine' })
    await syncWithRemote()
    await laterEdit()

    updateNote(note.id, { title: 'Mine, edited' })
    const result = await syncWithRemote()

    expect(result.conflicts).toHaveLength(0)
    expect(remoteRows.find((r) => r.id === note.id).title).toBe('Mine, edited')
    expect(listNotes()).toHaveLength(1)
  })

  it('keeps BOTH versions when the two sides diverge', async () => {
    const note = createNote({ title: 'Shared note' })
    await syncWithRemote() // establishes the watermark on both sides
    await laterEdit()

    // The server moves…
    const row = remoteRows.find((r) => r.id === note.id)
    row.title = 'Edited on the other device'
    row.content = [{ id: 'b9', type: 'text', markdown: 'their words' }]
    row.updated_at = new Date(Date.now() + 60_000).toISOString()

    // …and so does this device, without having seen that.
    updateNote(note.id, { content: [{ id: 'b8', type: 'text', markdown: 'my words' }] })

    const result = await syncWithRemote()

    expect(result.conflicts).toHaveLength(1)

    // Local keeps the id, so wiki-links and backlinks still resolve.
    const mine = getNote(note.id)
    expect(mine.content[0].markdown).toBe('my words')

    // The other side survives beside it — this is the assertion that matters.
    const copy = listNotes().find((n) => n.title.endsWith(CONFLICT_SUFFIX))
    expect(copy).toBeTruthy()
    expect(copy.content[0].markdown).toBe('their words')
    expect(copy.pinned).toBe(false)
  })

  it('does not breed a new copy on every subsequent sync', async () => {
    const note = createNote({ title: 'Shared note' })
    await syncWithRemote()
    await laterEdit()

    const row = remoteRows.find((r) => r.id === note.id)
    row.title = 'Theirs'
    row.updated_at = new Date(Date.now() + 60_000).toISOString()
    updateNote(note.id, { title: 'Mine' })

    await syncWithRemote()
    const afterFirst = listNotes().length

    await syncWithRemote()
    await syncWithRemote()

    // The watermark moved to what the server held, so the same divergence must
    // not re-fire. Without that, a user gets one copy per page load.
    expect(listNotes()).toHaveLength(afterFirst)
  })

  it('falls back to last-writer-wins for notes predating syncedAt', async () => {
    // Simulate an upgrade: a note in localStorage with no watermark at all.
    localStorage.setItem(
      'qcb.notebook.notes',
      JSON.stringify({
        legacy: {
          id: 'legacy',
          title: 'Old local title',
          content: [{ id: 'b', type: 'text', markdown: 'local' }],
          tags: [],
          folder: 'General',
          pinned: false,
          createdAt: 1000,
          updatedAt: 2000,
        },
      }),
    )
    seedRemote({ id: 'legacy', title: 'Newer server title', updated_at: new Date(9000).toISOString() })

    const result = await syncWithRemote()

    // Legacy notes must not each manufacture a conflict copy on first upgrade —
    // that would be a worse first impression than the old silent overwrite.
    expect(result.conflicts).toHaveLength(0)
    expect(getNote('legacy').title).toBe('Newer server title')
    expect(listNotes()).toHaveLength(1)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
describe('sync status', () => {
  it('reports signedOut with nothing pending when there is no user', async () => {
    currentUser = null
    createNote({ title: 'Local' })
    await syncWithRemote()
    expect(getSyncStatus().state).toBe('signedOut')
  })

  it('settles on synced once the server has confirmed everything', async () => {
    createNote({ title: 'A' })
    await syncWithRemote()
    expect(getSyncStatus().state).toBe('synced')
    expect(getSyncStatus().pending).toBe(0)
  })

  // `error` has to outrank `pending` here: the queue is non-empty *because* the
  // call failed, so reporting "Pending" would describe the symptom and hide the
  // cause — and read identically to a sync that is merely slow.
  it('reports error, not pending, when a remote call is rejected', async () => {
    const note = createNote({ title: 'A' })
    await syncWithRemote()
    await laterEdit()

    failNextCall = { message: 'permission denied' }
    updateNote(note.id, { title: 'B' })
    await syncWithRemote()

    expect(getSyncStatus().state).toBe('error')
    expect(getSyncStatus().lastError).toBe('permission denied')
    // The local write is the source of truth and must be untouched by a failed push.
    expect(getNote(note.id).title).toBe('B')
  })

  it('notifies subscribers and stops after unsubscribe', async () => {
    const seen = []
    const unsub = subscribeSyncStatus((s) => seen.push(s.state))
    expect(seen.length).toBeGreaterThan(0)

    createNote({ title: 'A' })
    await syncWithRemote()
    const countWhileSubscribed = seen.length

    unsub()
    createNote({ title: 'B' })
    await syncWithRemote()
    expect(seen).toHaveLength(countWhileSubscribed)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
describe('storage pressure', () => {
  it('grades the footprint into ok / warn / critical', () => {
    expect(getStorageInfo().level).toBe('ok')

    const budget = getStorageInfo().budgetBytes
    // usedBytes counts UTF-16 code units, so a char is 2 bytes.
    localStorage.setItem('qcb.notebook.notes', 'x'.repeat((budget * 0.8) / 2))
    expect(getStorageInfo().level).toBe('warn')

    localStorage.setItem('qcb.notebook.notes', 'x'.repeat((budget * 0.95) / 2))
    expect(getStorageInfo().level).toBe('critical')
  })

  it('reports a failed local write instead of claiming success', () => {
    const note = createNote({ title: 'A' })
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    try {
      // null is the "your work was NOT saved" signal the editor surfaces.
      expect(updateNote(note.id, { title: 'B' })).toBeNull()
    } finally {
      spy.mockRestore()
    }
  })
})

// ─────────────────────────────────────────────────────────────────────────────
describe('export / import watermarks', () => {
  it('strips syncedAt from an export bundle', async () => {
    createNote({ title: 'A' })
    await syncWithRemote()
    const bundle = exportAllNotes()
    expect(bundle.notes[0]).not.toHaveProperty('syncedAt')
  })

  it('uploads imported notes rather than treating them as already synced', async () => {
    const bundle = {
      format: 'qcb.notebook.export@1',
      notes: [
        {
          id: 'imported-1',
          title: 'From a bundle',
          content: [{ id: 'b', type: 'text', markdown: 'hi' }],
          tags: [],
          folder: 'General',
          pinned: false,
          createdAt: 1,
          updatedAt: 2,
          syncedAt: 2, // a stale watermark from the exporting browser
        },
      ],
    }
    const { ok } = importNotes(bundle, { mode: 'merge' })
    expect(ok).toBe(true)

    await vi.waitFor(() => expect(remoteRows.find((r) => r.id === 'imported-1')).toBeTruthy())
  })

  it('tombstones the notes that a replace-import drops', async () => {
    const gone = createNote({ title: 'Will be replaced' })
    await syncWithRemote()

    importNotes({ notes: [{ id: 'fresh', title: 'New world', content: [], tags: [], folder: 'General' }] }, { mode: 'replace' })

    // Without the tombstone the next sync adopts the old note straight back and
    // "replace" quietly behaves like "merge".
    await vi.waitFor(() => expect(remoteRows.find((r) => r.id === gone.id)?.deleted_at).toBeTruthy())
    await syncWithRemote()
    expect(getNote(gone.id)).toBeNull()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
describe('deleting snapshots to history', () => {
  it('captures the note before removing it', async () => {
    // Deliberately in the store rather than at the call sites: the note page,
    // the dashboard and a replace-import all delete, and one that forgot to
    // snapshot would be a silent hole in the safety net.
    const note = createNote({
      title: 'Worth keeping',
      content: [{ id: 'b1', type: 'text', markdown: 'the only copy' }],
    })

    deleteNote(note.id)

    await vi.waitFor(() => expect(versionRows).toHaveLength(1))
    expect(versionRows[0]).toMatchObject({ note_id: note.id, reason: 'pre-delete' })
    // The body has to be the pre-delete content — a snapshot of an empty note
    // would be worse than none, because it looks like a working safety net.
    expect(versionRows[0].content[0].markdown).toBe('the only copy')
  })

  it('records a replace-import as the reason it actually was', async () => {
    const dropped = createNote({ title: 'Replaced away' })

    importNotes({ notes: [{ id: 'fresh', title: 'New', content: [], tags: [], folder: 'General' }] }, { mode: 'replace' })

    await vi.waitFor(() => expect(versionRows).toHaveLength(1))
    expect(versionRows[0]).toMatchObject({ note_id: dropped.id, reason: 'pre-import' })
  })

  it('does not snapshot an id that was never there', async () => {
    deleteNote('no-such-note')
    await new Promise((r) => setTimeout(r, 10))
    expect(versionRows).toHaveLength(0)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
describe('attachments survive the round trip', () => {
  it('pushes attached_to and reads it back', async () => {
    // A field that serializes one way but not the other would silently detach
    // every note the first time it synced — and the note would look fine here
    // while being unattached everywhere else.
    const note = createNote({
      title: 'On entanglement',
      attachedTo: { kind: 'lesson', id: 'entanglement', label: 'Entanglement' },
    })
    await syncWithRemote()

    const row = remoteRows.find((r) => r.id === note.id)
    expect(row.attached_to).toEqual({ kind: 'lesson', id: 'entanglement', label: 'Entanglement' })

    // Now simulate the other device: drop the local copy and pull it back.
    localStorage.setItem('qcb.notebook.notes', JSON.stringify({}))
    await syncWithRemote()

    expect(getNote(note.id).attachedTo).toEqual({
      kind: 'lesson',
      id: 'entanglement',
      label: 'Entanglement',
    })
  })

  it('sends null for an unattached note rather than omitting the column', async () => {
    const note = createNote({ title: 'Unattached' })
    await syncWithRemote()
    expect(remoteRows.find((r) => r.id === note.id).attached_to).toBeNull()
  })

  it('finds a note by what it is attached to', async () => {
    // The label is searchable text: someone looking for their entanglement
    // notes shouldn't have to remember what they titled them.
    createNote({ title: 'Untitled', attachedTo: { kind: 'lesson', id: 'entanglement', label: 'Entanglement' } })
    createNote({ title: 'Something else' })

    expect(searchNotes(listNotes(), 'entanglement')).toHaveLength(1)
  })
})

describe('the note allowance on import and restore', () => {
  let allowanceMod
  beforeEach(async () => {
    allowanceMod = await import('./noteAllowance.js')
  })
  afterEach(() => allowanceMod.setNoteAllowance(null))

  const bundleOf = (n) => ({
    notes: Array.from({ length: n }, (_, i) => ({
      id: `imp-${i}`, title: `Imported ${i}`, content: [], tags: [], folder: 'General', createdAt: 1, updatedAt: 1,
    })),
  })

  it('imports only what the allowance has room for and reports the rest', () => {
    const before = listNotes().length
    allowanceMod.setNoteAllowance(before + 2)
    const { imported, skipped, ok } = importNotes(bundleOf(5), { mode: 'merge' })
    expect(ok).toBe(true)
    expect(imported).toBe(2)
    expect(skipped).toBe(3)
    expect(listNotes().length).toBe(before + 2)
  })

  it('imports everything when no allowance is known', () => {
    const before = listNotes().length
    const { imported, skipped } = importNotes(bundleOf(3), { mode: 'merge' })
    expect(imported).toBe(3)
    expect(skipped).toBe(0)
    expect(listNotes().length).toBe(before + 3)
  })

  it('refuses a restore that would go past the allowance', () => {
    const note = createNote({ title: 'Deleted then undone' })
    deleteNote(note.id)
    allowanceMod.setNoteAllowance(listNotes().length)
    expect(restoreNote(note)).toBeNull()
    allowanceMod.setNoteAllowance(listNotes().length + 1)
    expect(restoreNote(note)?.id).toBe(note.id)
  })
})
