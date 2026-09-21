/**
 * @vitest-environment jsdom
 *
 * Backfilling images out of existing notes.
 *
 * This pass runs unprompted when the notebook mounts, uploads in the
 * background, and then writes the user's notes. Three things make that safe,
 * and each is pinned below:
 *
 *   1. It never writes over an edit made while it was running. Uploads take
 *      seconds; the user is typing the whole time. A block they touched keeps
 *      their text, embedded image and all, and is retried next visit.
 *
 *   2. It writes only when something actually moved. Every write bumps
 *      `updatedAt` and pushes the note to every other device, so a no-op pass
 *      that wrote anyway would turn housekeeping into sync traffic on load.
 *
 *   3. It stays out of the way. Signed out it does nothing (base64 is the
 *      correct storage for that user, not a backlog), it caps how much it does
 *      per pass, and it never throws — an unhandled rejection on page load over
 *      background housekeeping is not a trade worth making.
 *
 * jsdom, because the note store underneath is a localStorage wrapper.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

let currentUser = { id: 'user-1' }
let uploadCount = 0
let failAllUploads = false
// Resolvers for in-flight uploads, so a test can hold the pass mid-flight and
// edit a note underneath it — which is the race that matters here.
let gate = null

vi.mock('../auth.js', () => ({
  getUser: () => currentUser,
  getSupabase: async () => ({
    storage: {
      from: () => ({
        upload: async (path) => {
          if (gate) await gate.promise
          if (failAllUploads) return { data: null, error: { message: 'nope' } }
          uploadCount += 1
          return { data: { path }, error: null }
        },
        getPublicUrl: (path) => ({
          data: { publicUrl: `https://proj.supabase.co/storage/v1/object/public/notebook-assets/${path}` },
        }),
        list: async () => ({ data: [], error: null }),
        remove: async () => ({ data: [], error: null }),
      }),
    },
  }),
}))

const { createNote, getNote, updateNote } = await import('./notebookStore.js')
const { migrateEmbeddedImages } = await import('./assetMigration.js')

const PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

// A data URI of roughly `kb` kilobytes of valid base64. The 1x1 PNG used
// elsewhere is *shorter* than the Supabase URL that replaces it, so migrating it
// frees nothing — an artefact of a one-pixel fixture, not of the code. Anything
// a user actually pastes is orders of magnitude bigger than a ~110-char URL.
function bigImageDataUrl(kb = 200) {
  const bytes = new Uint8Array(kb * 1024)
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = i % 256
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return `data:image/png;base64,${btoa(binary)}`
}

function noteWithImage(title = 'With an image') {
  return createNote({
    title,
    content: [{ id: `b-${title}`, type: 'text', markdown: `Notes\n\n![shot](${PNG_DATA_URL})` }],
  })
}

function openGate() {
  let resolve
  const promise = new Promise((r) => { resolve = r })
  gate = { promise, release: () => { gate = null; resolve() } }
  return gate
}

beforeEach(() => {
  localStorage.clear()
  currentUser = { id: 'user-1' }
  uploadCount = 0
  failAllUploads = false
  gate = null
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('when there is nothing to do', () => {
  it('stays silent with no notes carrying embedded images', async () => {
    createNote({ title: 'Plain', content: [{ id: 'b1', type: 'text', markdown: 'just words' }] })

    const result = await migrateEmbeddedImages()

    // `ran: false` is what tells the caller not to toast. Reporting "moved 0
    // images" on every load would be worse than saying nothing.
    expect(result.ran).toBe(false)
    expect(uploadCount).toBe(0)
  })

  it('does nothing when signed out', async () => {
    noteWithImage()
    currentUser = null

    expect((await migrateEmbeddedImages()).ran).toBe(false)
    expect(uploadCount).toBe(0)
  })
})

describe('the happy path', () => {
  it('rewrites the note and reports what moved', async () => {
    const note = noteWithImage()

    const result = await migrateEmbeddedImages()

    expect(result.ran).toBe(true)
    expect(result.uploaded).toBe(1)
    expect(result.notesTouched).toBe(1)

    const saved = getNote(note.id)
    expect(saved.content[0].markdown).not.toContain('data:image')
    expect(saved.content[0].markdown).toContain('https://proj.supabase.co/')
    expect(saved.content[0].markdown.startsWith('Notes')).toBe(true)
  })

  it('frees the localStorage the base64 was occupying', async () => {
    createNote({
      title: 'Screenshot',
      content: [{ id: 'b1', type: 'text', markdown: `![shot](${bigImageDataUrl(200)})` }],
    })
    const before = localStorage.getItem('qcb.notebook.notes').length

    const result = await migrateEmbeddedImages()

    // The entire point of the phase. If this is zero, the bytes did not
    // actually leave the browser.
    expect(result.freedBytes).toBeGreaterThan(0)
    expect(localStorage.getItem('qcb.notebook.notes').length).toBeLessThan(before / 10)
  })

  it('leaves the note alone when every upload fails', async () => {
    const note = noteWithImage()
    const before = getNote(note.id).updatedAt
    failAllUploads = true

    const result = await migrateEmbeddedImages()

    expect(result.notesTouched).toBe(0)
    expect(getNote(note.id).content[0].markdown).toContain('data:image')
    // No write means no `updatedAt` bump, which means no push to other devices.
    expect(getNote(note.id).updatedAt).toBe(before)
  })
})

describe('racing the user', () => {
  it('does not overwrite a block edited while the upload was in flight', async () => {
    const note = noteWithImage()
    const held = openGate()

    const pass = migrateEmbeddedImages()
    // The user types while the upload is still going.
    updateNote(note.id, {
      content: [{ id: `b-With an image`, type: 'text', markdown: 'I rewrote this entirely' }],
    })
    held.release()
    await pass

    // Their text wins. Losing a sentence to background housekeeping the user
    // never asked for would be the worst possible outcome of this feature.
    expect(getNote(note.id).content[0].markdown).toBe('I rewrote this entirely')
  })

  it('skips a note deleted while the pass was running', async () => {
    const note = noteWithImage()
    const held = openGate()

    const pass = migrateEmbeddedImages()
    localStorage.setItem('qcb.notebook.notes', JSON.stringify({})) // vanished underneath
    held.release()

    await expect(pass).resolves.toBeTruthy() // no throw
    expect(getNote(note.id)).toBeNull() // and not resurrected
  })

  it('refuses to run two passes at once', async () => {
    noteWithImage()
    const held = openGate()

    const first = migrateEmbeddedImages()
    const second = await migrateEmbeddedImages() // while the first is mid-flight

    // Two concurrent passes would upload the same image twice, and the second
    // would write a stale note body over the first's rewrite.
    expect(second.ran).toBe(false)
    held.release()
    await first
    expect(uploadCount).toBe(1)
  })
})

describe('staying out of the way', () => {
  it('caps how much it does in one pass', async () => {
    for (let i = 0; i < 30; i += 1) noteWithImage(`Shot ${i}`)

    const result = await migrateEmbeddedImages()

    // A notebook full of screenshots should not fire thirty requests the moment
    // the dashboard mounts. The rest is picked up next visit.
    expect(result.uploaded).toBeLessThanOrEqual(25)
    expect(result.uploaded).toBeGreaterThan(0)
  })

  it('finishes the backlog across repeated passes', async () => {
    for (let i = 0; i < 30; i += 1) noteWithImage(`Shot ${i}`)

    await migrateEmbeddedImages()
    await migrateEmbeddedImages()

    const stillEmbedded = Object.values(JSON.parse(localStorage.getItem('qcb.notebook.notes')))
      .filter((n) => JSON.stringify(n.content).includes('data:image'))
    expect(stillEmbedded).toHaveLength(0)
  })

  it('never rejects, however badly storage misbehaves', async () => {
    noteWithImage()
    failAllUploads = true
    await expect(migrateEmbeddedImages()).resolves.toBeTruthy()
  })
})
