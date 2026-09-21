/**
 * @vitest-environment jsdom
 *
 * Note version history.
 *
 * The contracts worth pinning are the ones whose failure is silent:
 *
 *   1. A snapshot never breaks the thing it was protecting. Every caller is on
 *      a path the user cares about far more than the snapshot — opening a note,
 *      deleting one, restoring one — so `saveVersion` must not throw, ever.
 *
 *   2. An empty history and a failed load are different answers. Returning `[]`
 *      for both is the `getQuizScoresDB` mistake called out in CLAUDE.md, and
 *      here it would tell someone their safety net is empty when it is merely
 *      unreachable.
 *
 *   3. The daily checkpoint fires once a day, and a failure doesn't burn the
 *      day. It marks before awaiting so two tabs can't both write, and clears
 *      the mark on failure so one flaky moment doesn't cost the checkpoint.
 *
 * jsdom: the daily bookkeeping is a localStorage map.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

let currentUser = { id: 'user-1' }
let rows = []
let nextId = 1
let failNext = null

function makeQuery() {
  const filters = {}
  const api = {
    select: () => api,
    eq: (col, val) => { filters[col] = val; return api },
    order: () => api,
    limit: () => api,
    insert: (row) => {
      if (failNext) {
        const error = failNext
        failNext = null
        return Promise.resolve({ data: null, error })
      }
      rows.push({ id: nextId++, created_at: new Date().toISOString(), ...row })
      return Promise.resolve({ data: null, error: null })
    },
    delete: () => {
      const runner = {
        eq: (col, val) => { filters[col] = val; return runner },
        then: (resolve) => {
          if (failNext) {
            const error = failNext
            failNext = null
            return Promise.resolve({ data: null, error }).then(resolve)
          }
          rows = rows.filter(
            (r) => !(r.user_id === filters.user_id && r.note_id === filters.note_id),
          )
          return Promise.resolve({ data: null, error: null }).then(resolve)
        },
      }
      return runner
    },
    // Awaiting the builder is the select path.
    then: (resolve) => {
      if (failNext) {
        const error = failNext
        failNext = null
        return Promise.resolve({ data: null, error }).then(resolve)
      }
      const match = rows
        .filter((r) => r.user_id === filters.user_id && r.note_id === filters.note_id)
        .sort((a, b) => b.id - a.id)
      return Promise.resolve({ data: match, error: null }).then(resolve)
    },
  }
  return api
}

vi.mock('../auth.js', () => ({
  getUser: () => currentUser,
  getSupabase: async () => ({ from: () => makeQuery() }),
}))

const {
  saveVersion,
  maybeSaveDailyVersion,
  listVersions,
  deleteVersionsFor,
  describeReason,
  MAX_VERSIONS_PER_NOTE,
} = await import('./versions.js')

const note = (over = {}) => ({
  id: 'note-1',
  title: 'A note',
  content: [{ id: 'b1', type: 'text', markdown: 'hello' }],
  ...over,
})

let warnSpy

beforeEach(() => {
  localStorage.clear()
  currentUser = { id: 'user-1' }
  rows = []
  nextId = 1
  failNext = null
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('saveVersion', () => {
  it('stores the note body with its reason and owner', async () => {
    expect(await saveVersion(note(), 'manual')).toBe(true)

    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      note_id: 'note-1',
      user_id: 'user-1',
      title: 'A note',
      reason: 'manual',
    })
    expect(rows[0].content[0].markdown).toBe('hello')
  })

  it('does nothing without a session', async () => {
    // Server-side only by design — see the module header. Signed-out users keep
    // the JSON export as their safety net.
    currentUser = null
    expect(await saveVersion(note(), 'manual')).toBe(false)
    expect(rows).toHaveLength(0)
  })

  it('reports failure instead of throwing, and warns', async () => {
    // A snapshot must never break the operation it was protecting: this runs on
    // the delete path, and a rejection there would strand a half-done delete.
    failNext = { message: 'insert denied' }

    await expect(saveVersion(note(), 'pre-delete')).resolves.toBe(false)
    // Silent failure is indistinguishable from working — CLAUDE.md's rule.
    expect(warnSpy).toHaveBeenCalled()
  })
})

describe('maybeSaveDailyVersion', () => {
  it('writes the first time a note is opened on a given day, then stops', async () => {
    expect(await maybeSaveDailyVersion(note())).toBe(true)
    expect(await maybeSaveDailyVersion(note())).toBe(false)
    expect(await maybeSaveDailyVersion(note())).toBe(false)

    expect(rows).toHaveLength(1)
    expect(rows[0].reason).toBe('daily')
  })

  it('tracks each note separately', async () => {
    await maybeSaveDailyVersion(note({ id: 'note-1' }))
    await maybeSaveDailyVersion(note({ id: 'note-2' }))
    expect(rows.map((r) => r.note_id)).toEqual(['note-1', 'note-2'])
  })

  it('does not burn the day when the write fails', async () => {
    failNext = { message: 'offline' }
    expect(await maybeSaveDailyVersion(note())).toBe(false)
    expect(rows).toHaveLength(0)

    // One flaky moment must not cost the whole day's checkpoint.
    expect(await maybeSaveDailyVersion(note())).toBe(true)
    expect(rows).toHaveLength(1)
  })

  it('marks the day before awaiting, so two tabs cannot both write', async () => {
    // Both calls start before either resolves — the exact shape of two tabs
    // opening the same note at once.
    const [a, b] = await Promise.all([
      maybeSaveDailyVersion(note()),
      maybeSaveDailyVersion(note()),
    ])

    expect([a, b].filter(Boolean)).toHaveLength(1)
    expect(rows).toHaveLength(1)
  })

  it('forgets yesterday, so the map cannot grow forever', async () => {
    localStorage.setItem(
      'qcb.notebook.snapshotDays',
      JSON.stringify({ 'old-note': '2020-01-01', 'older-note': '2019-05-05' }),
    )

    await maybeSaveDailyVersion(note())

    const map = JSON.parse(localStorage.getItem('qcb.notebook.snapshotDays'))
    expect(Object.keys(map)).toEqual(['note-1'])
  })

  it('stays out of the way when signed out', async () => {
    currentUser = null
    expect(await maybeSaveDailyVersion(note())).toBe(false)
    expect(rows).toHaveLength(0)
  })
})

describe('listVersions', () => {
  it('returns versions newest first', async () => {
    await saveVersion(note({ title: 'first' }), 'daily')
    await saveVersion(note({ title: 'second' }), 'manual')

    const { versions, error } = await listVersions('note-1')

    expect(error).toBeNull()
    expect(versions.map((v) => v.title)).toEqual(['second', 'first'])
    expect(versions[0].reason).toBe('manual')
  })

  it('distinguishes "no versions" from "could not load"', async () => {
    // The whole reason this returns an object rather than an array. A history
    // panel that says "no earlier versions" on a failed request is telling the
    // user their safety net is empty when it isn't.
    const empty = await listVersions('note-1')
    expect(empty).toEqual({ versions: [], error: null })

    failNext = { message: 'network down' }
    const failed = await listVersions('note-1')
    expect(failed.versions).toEqual([])
    expect(failed.error).toBe('network down')
  })

  it('asks for no more than the retention limit', async () => {
    // Kept in step with the trim trigger in migration 009; fetching more than
    // the database keeps would just be wasted rows on the wire.
    expect(MAX_VERSIONS_PER_NOTE).toBe(20)
  })

  it('is empty and quiet when signed out', async () => {
    currentUser = null
    expect(await listVersions('note-1')).toEqual({ versions: [], error: null })
  })
})

describe('deleteVersionsFor', () => {
  it('removes every version of one note and leaves others alone', async () => {
    await saveVersion(note({ id: 'note-1' }), 'daily')
    await saveVersion(note({ id: 'note-1' }), 'manual')
    await saveVersion(note({ id: 'note-2' }), 'daily')

    expect(await deleteVersionsFor('note-1')).toBe(true)
    expect(rows.map((r) => r.note_id)).toEqual(['note-2'])
  })
})

describe('describeReason', () => {
  it('gives every stored reason a human label', () => {
    // The list-item label. "restore this" is a very different decision for a
    // routine checkpoint than for the state right before a delete.
    for (const r of ['daily', 'manual', 'pre-restore', 'pre-delete', 'pre-conflict', 'pre-import']) {
      expect(describeReason(r)).not.toBe('Snapshot') // i.e. it has a real label
    }
    expect(describeReason('something-new')).toBe('Snapshot') // graceful fallback
  })
})
