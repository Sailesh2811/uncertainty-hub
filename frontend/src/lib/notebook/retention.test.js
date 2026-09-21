/**
 * @vitest-environment jsdom
 *
 * Retiring tombstones, and the asset cleanup that rides with it.
 *
 * This closes the gap migration 008 left open on purpose: deleted notes keep
 * their images because an undo that comes back with everything broken is worse
 * than an orphaned file. Past the retention window the note is unrecoverable by
 * any device, so the row, its images and its history all go.
 *
 * Two properties matter more than the rest:
 *
 *   1. Assets are deleted BEFORE the row. The row is the only record of the id;
 *      delete it first and a failure orphans files nothing can ever find again.
 *      The safe ordering can only leave a retryable tombstone behind.
 *
 *   2. Nothing inside the retention window is touched. This deletes user data
 *      permanently, and the window is what other devices rely on to learn about
 *      the delete at all — retire a tombstone too early and a stale device
 *      re-uploads the note, which is the resurrection bug 007 exists to prevent.
 *
 * jsdom: the once-a-day throttle is a localStorage key.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

let currentUser = { id: 'user-1' }
let noteRows = []
let deletedRowIds = []
let failSelect = null
let failRowDelete = false
// Ordered log of everything the pass did, so the test can assert on sequence
// rather than just on end state.
let callLog = []

function makeNotesQuery() {
  const filters = {}
  const api = {
    select: () => api,
    eq: (col, val) => { filters[col] = val; return api },
    not: () => api,
    lt: (col, val) => { filters.before = val; return api },
    delete: () => {
      const runner = {
        eq: (col, val) => { filters[col] = val; return runner },
        then: (resolve) => {
          if (failRowDelete) {
            return Promise.resolve({ error: { message: 'delete denied' } }).then(resolve)
          }
          callLog.push(`row:${filters.id}`)
          deletedRowIds.push(filters.id)
          noteRows = noteRows.filter((r) => r.id !== filters.id)
          return Promise.resolve({ error: null }).then(resolve)
        },
      }
      return runner
    },
    then: (resolve) => {
      if (failSelect) {
        const error = failSelect
        failSelect = null
        return Promise.resolve({ data: null, error }).then(resolve)
      }
      const match = noteRows.filter(
        (r) => r.user_id === filters.user_id && r.deleted_at && r.deleted_at < filters.before,
      )
      return Promise.resolve({ data: match.map(({ id }) => ({ id })), error: null }).then(resolve)
    },
  }
  return api
}

vi.mock('../auth.js', () => ({
  getUser: () => currentUser,
  getSupabase: async () => ({ from: () => makeNotesQuery() }),
}))

vi.mock('./assets.js', () => ({
  deleteNoteAssets: async (noteId) => {
    callLog.push(`assets:${noteId}`)
    return { deleted: 2 }
  },
}))

vi.mock('./versions.js', () => ({
  deleteVersionsFor: async (noteId) => {
    callLog.push(`versions:${noteId}`)
    return true
  },
}))

const { purgeExpiredTombstones, TOMBSTONE_RETENTION_DAYS } = await import('./retention.js')

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString()

beforeEach(() => {
  localStorage.clear()
  currentUser = { id: 'user-1' }
  noteRows = []
  deletedRowIds = []
  failSelect = null
  failRowDelete = false
  callLog = []
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('what gets retired', () => {
  it('retires a tombstone past the window, with its assets and history', async () => {
    noteRows = [{ id: 'old', user_id: 'user-1', deleted_at: daysAgo(TOMBSTONE_RETENTION_DAYS + 5) }]

    const result = await purgeExpiredTombstones()

    expect(result).toMatchObject({ ran: true, purged: 1, assetsDeleted: 2 })
    expect(deletedRowIds).toEqual(['old'])
    expect(callLog).toContain('versions:old')
  })

  it('leaves a recent tombstone alone', async () => {
    // The window is what an offline device relies on to learn about the delete.
    // Retire it early and that device sees a note the server has never heard of
    // and re-uploads it — the resurrection bug 007 exists to prevent.
    noteRows = [{ id: 'fresh', user_id: 'user-1', deleted_at: daysAgo(3) }]

    const result = await purgeExpiredTombstones()

    expect(result.purged).toBe(0)
    expect(deletedRowIds).toEqual([])
    expect(callLog).toEqual([])
  })

  it('never touches a live note', async () => {
    noteRows = [{ id: 'alive', user_id: 'user-1', deleted_at: null }]
    await purgeExpiredTombstones()
    expect(deletedRowIds).toEqual([])
  })

  it('deletes assets and versions BEFORE the row', async () => {
    // The row is the only record of the id. Delete it first and a failure
    // orphans files that nothing can ever locate again; this ordering can only
    // leave a tombstone that the next pass retries.
    noteRows = [{ id: 'old', user_id: 'user-1', deleted_at: daysAgo(60) }]

    await purgeExpiredTombstones()

    expect(callLog).toEqual(['assets:old', 'versions:old', 'row:old'])
  })

  it('keeps the tombstone when the row delete fails', async () => {
    noteRows = [{ id: 'old', user_id: 'user-1', deleted_at: daysAgo(60) }]
    failRowDelete = true

    const result = await purgeExpiredTombstones()

    expect(result.purged).toBe(0)
    expect(result.ran).toBe(false)
    expect(noteRows).toHaveLength(1) // still there, retried next time
  })
})

describe('staying out of the way', () => {
  it('runs at most once per day per browser', async () => {
    noteRows = [{ id: 'old', user_id: 'user-1', deleted_at: daysAgo(60) }]

    await purgeExpiredTombstones()
    callLog = []
    const second = await purgeExpiredTombstones()

    expect(second.ran).toBe(false)
    expect(callLog).toEqual([])
  })

  it('can be forced past the throttle', async () => {
    noteRows = [
      { id: 'a', user_id: 'user-1', deleted_at: daysAgo(60) },
      { id: 'b', user_id: 'user-1', deleted_at: daysAgo(60) },
    ]

    await purgeExpiredTombstones() // retires both
    noteRows = [{ id: 'c', user_id: 'user-1', deleted_at: daysAgo(60) }]

    const forced = await purgeExpiredTombstones({ force: true })
    expect(forced.purged).toBe(1)
  })

  it('does not spend the day on a failed query', async () => {
    noteRows = [{ id: 'old', user_id: 'user-1', deleted_at: daysAgo(60) }]
    failSelect = { message: 'network down' }

    expect((await purgeExpiredTombstones()).ran).toBe(false)

    // The throttle mark is only set once the query succeeds, so a single failed
    // request must not cost a whole day of cleanup.
    const retry = await purgeExpiredTombstones()
    expect(retry.purged).toBe(1)
  })

  it('does nothing signed out, and never throws', async () => {
    currentUser = null
    await expect(purgeExpiredTombstones()).resolves.toMatchObject({ ran: false })

    currentUser = { id: 'user-1' }
    noteRows = [{ id: 'old', user_id: 'user-1', deleted_at: daysAgo(60) }]
    failSelect = { message: 'boom' }
    await expect(purgeExpiredTombstones()).resolves.toMatchObject({ ran: false })
  })

  it('keeps a month-long window', async () => {
    // Long enough that a device offline for a few weeks still learns about the
    // delete before the tombstone disappears.
    expect(TOMBSTONE_RETENTION_DAYS).toBeGreaterThanOrEqual(30)
  })
})
