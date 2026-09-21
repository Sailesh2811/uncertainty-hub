/**
 * @vitest-environment jsdom
 *
 * Share links for lab reports.
 *
 * The contract that matters most here is the *opposite* of most of this
 * codebase's notebook modules: publish and revoke throw, they do not swallow.
 * That is lib/savedCode.js's rule rather than lib/progress.js's, and for the
 * same reason — someone who believes they published a report will send the link
 * to other people, and someone who believes they revoked one believes it is now
 * dead. Being quietly wrong about either is a promise broken in front of an
 * audience.
 *
 * Reads swallow and warn, because a failed lookup should leave the menu working
 * rather than break the note.
 *
 * jsdom: needs crypto.getRandomValues and window.location.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

let currentUser = { id: 'user-1' }
let rows = []
let failNext = null

function makeQuery() {
  const filters = {}
  const api = {
    select: () => api,
    eq: (col, val) => { filters[col] = val; return api },
    upsert: (row) => {
      if (failNext) {
        const error = failNext
        failNext = null
        return Promise.resolve({ error })
      }
      const i = rows.findIndex((r) => r.slug === row.slug)
      if (i >= 0) rows[i] = { ...rows[i], ...row }
      else rows.push({ ...row, created_at: new Date().toISOString() })
      return Promise.resolve({ error: null })
    },
    delete: () => {
      const runner = {
        eq: (col, val) => { filters[col] = val; return runner },
        then: (resolve) => {
          if (failNext) {
            const error = failNext
            failNext = null
            return Promise.resolve({ error }).then(resolve)
          }
          rows = rows.filter((r) => !(r.slug === filters.slug && r.user_id === filters.user_id))
          return Promise.resolve({ error: null }).then(resolve)
        },
      }
      return runner
    },
    maybeSingle: () => {
      if (failNext) {
        const error = failNext
        failNext = null
        return Promise.resolve({ data: null, error })
      }
      const match = rows.find((r) =>
        Object.entries(filters).every(([k, v]) => r[k] === v),
      )
      return Promise.resolve({ data: match || null, error: null })
    },
  }
  return api
}

vi.mock('../auth.js', () => ({
  getUser: () => currentUser,
  getSupabase: async () => ({ from: () => makeQuery() }),
}))

const {
  publishShare,
  revokeShare,
  getShare,
  fetchShared,
  shareUrl,
  MAX_SHARE_BYTES,
} = await import('./sharing.js')

const note = (over = {}) => ({
  id: 'note-1',
  title: 'CHSH run',
  content: [{ id: 'b1', type: 'text', markdown: '# CHSH run\n\n## Result\n\nS = 2.7' }],
  ...over,
})

beforeEach(() => {
  currentUser = { id: 'user-1' }
  rows = []
  failNext = null
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('publishShare', () => {
  it('stores the projected report, not the raw note', async () => {
    // Pre-projecting is what stops a later change to the projection rules from
    // retroactively rearranging something someone already shared.
    const { slug, url } = await publishShare(note())

    expect(rows).toHaveLength(1)
    const stored = rows[0].report
    expect(stored.sections.map((s) => s.key)).toContain('result')
    expect(stored.title).toBe('CHSH run')
    expect(url).toContain(slug)
  })

  it('mints an unguessable slug', async () => {
    const a = await publishShare(note({ id: 'a' }))
    const b = await publishShare(note({ id: 'b' }))

    expect(a.slug).not.toBe(b.slug)
    expect(a.slug).toHaveLength(22)
    // No lookalike characters: these get read aloud and retyped.
    expect(a.slug).toMatch(/^[a-hjkmnp-z2-9]+$/)
  })

  it('re-publishing keeps the same slug, so a sent link keeps working', async () => {
    const first = await publishShare(note())
    const again = await publishShare(note({ title: 'CHSH run, revised' }), first.slug)

    expect(again.slug).toBe(first.slug)
    expect(rows).toHaveLength(1)
    expect(rows[0].title).toBe('CHSH run, revised')
  })

  it('throws rather than failing quietly', async () => {
    // The whole point of this module's error policy. A publish that silently
    // did nothing hands the user a link they will send to other people.
    failNext = { message: 'permission denied' }
    await expect(publishShare(note())).rejects.toThrow(/permission denied/)
    expect(rows).toHaveLength(0)
  })

  it('refuses without a session', async () => {
    currentUser = null
    await expect(publishShare(note())).rejects.toThrow(/sign in/i)
  })

  it('refuses an oversized report with a reason the user can act on', async () => {
    // Execution plots are base64 PNGs on the note — generated output, never
    // covered by the phase-2 upload path — so a figure-heavy report can get
    // genuinely large. Postgres would take it; a phone would show a blank page.
    const huge = note({
      content: [
        {
          id: 'c1',
          type: 'code',
          framework: 'qiskit',
          code: 'plot()',
          lastResult: { output: '', images: ['A'.repeat(MAX_SHARE_BYTES + 10)] },
        },
      ],
    })

    await expect(publishShare(huge)).rejects.toThrow(/too large/i)
    expect(rows).toHaveLength(0)
  })
})

describe('revokeShare', () => {
  it('removes the row so the link stops resolving', async () => {
    const { slug } = await publishShare(note())

    await revokeShare(slug)

    expect(rows).toHaveLength(0)
    expect(await fetchShared(slug)).toBeNull()
  })

  it('throws when the revoke fails', async () => {
    // Believing a link is dead when it is still live is the entire risk here.
    const { slug } = await publishShare(note())
    failNext = { message: 'network down' }

    await expect(revokeShare(slug)).rejects.toThrow(/network down/)
  })
})

describe('getShare', () => {
  it('reports an existing link for a note', async () => {
    const { slug } = await publishShare(note())
    expect((await getShare('note-1')).slug).toBe(slug)
  })

  it('returns null for an unshared note', async () => {
    expect(await getShare('note-1')).toBeNull()
  })

  it('swallows a failed lookup instead of breaking the note', async () => {
    // Opposite policy to publish, deliberately: an unreachable lookup should
    // leave the menu offering "Share", not blow up the page.
    failNext = { message: 'offline' }
    await expect(getShare('note-1')).resolves.toBeNull()
  })
})

describe('fetchShared', () => {
  it('reads a report with no session at all', async () => {
    // The public select policy in migration 011 is what makes a share link a
    // share link — the viewer usually has no account here.
    const { slug } = await publishShare(note())
    currentUser = null

    const shared = await fetchShared(slug)

    expect(shared.title).toBe('CHSH run')
    expect(shared.report.sections.length).toBeGreaterThan(0)
  })

  it('returns null for an unknown slug rather than throwing', async () => {
    expect(await fetchShared('nope')).toBeNull()
    expect(await fetchShared('')).toBeNull()
  })
})

describe('shareUrl', () => {
  it('builds an absolute URL on the current origin', () => {
    expect(shareUrl('abc')).toBe(`${window.location.origin}/notebook/shared/abc`)
  })
})
