/**
 * Notebook image assets.
 *
 * What matters here, in order:
 *
 *   1. The upload path is `{user_id}/{note_id}/{uuid}.{ext}`. Migration 008's
 *      storage policies authorise a write by checking the FIRST path segment
 *      against auth.uid(). If that prefix ever changes shape, every upload
 *      starts failing RLS — or worse, stops being confined to the caller.
 *
 *   2. A note that cannot be fully migrated is left readable. Images are
 *      rewritten independently, so one failure must not strand the rest, and
 *      the failed one must stay embedded rather than becoming a broken link.
 *
 *   3. `changed: false` when nothing moved. The caller writes the note on that
 *      flag, and a write bumps `updatedAt` and pushes to every other device —
 *      so a no-op pass that reports `changed` turns background housekeeping
 *      into sync traffic on every page load.
 *
 * Node environment: no DOM here, just bytes and strings.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

let currentUser = { id: 'user-1' }
let uploads = []
let removed = []
let listing = []
let failNextUpload = null

const publicUrlFor = (path) =>
  `https://proj.supabase.co/storage/v1/object/public/notebook-assets/${path}`

vi.mock('../auth.js', () => ({
  getUser: () => currentUser,
  getSupabase: async () => ({
    storage: {
      from: (bucket) => {
        if (bucket !== 'notebook-assets') throw new Error(`unexpected bucket ${bucket}`)
        return {
          upload: async (path, file, options) => {
            if (failNextUpload) {
              const error = failNextUpload
              failNextUpload = null
              return { data: null, error }
            }
            uploads.push({ path, type: file.type, size: file.size, options })
            return { data: { path }, error: null }
          },
          getPublicUrl: (path) => ({ data: { publicUrl: publicUrlFor(path) } }),
          list: async () => ({ data: listing, error: null }),
          remove: async (paths) => {
            removed.push(...paths)
            return { data: paths, error: null }
          },
        }
      },
    },
  }),
}))

const {
  ASSET_BUCKET,
  MAX_UPLOAD_BYTES,
  MAX_EMBED_BYTES,
  isAllowedImageType,
  isDataUrl,
  isAssetUrl,
  uploadImage,
  countEmbeddedImages,
  countInlineBlockImages,
  migrateNoteImages,
  deleteNoteAssets,
} = await import('./assets.js')

// A 1×1 transparent PNG, so the bytes are real and the mime type is honest.
const PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
const PNG_DATA_URL = `data:image/png;base64,${PNG_B64}`

const pngFile = (size = 1024) => {
  const blob = new Blob([new Uint8Array(size)], { type: 'image/png' })
  return blob
}

const textNote = (markdown, id = 'note-1') => ({
  id,
  content: [{ id: 'b1', type: 'text', markdown }],
})

beforeEach(() => {
  currentUser = { id: 'user-1' }
  uploads = []
  removed = []
  listing = []
  failNextUpload = null
})

describe('classification helpers', () => {
  it('recognises embedded and uploaded images', () => {
    expect(isDataUrl(PNG_DATA_URL)).toBe(true)
    expect(isDataUrl('https://example.com/a.png')).toBe(false)
    expect(isAssetUrl(publicUrlFor('user-1/note-1/abc.png'))).toBe(true)
    expect(isAssetUrl('https://example.com/a.png')).toBe(false)
  })

  it('rejects SVG, which migration 008 also excludes', () => {
    // Not a stylistic choice: SVG carries script, and on a public bucket the
    // file is reachable by direct navigation on the storage origin. The client
    // list and the bucket's allowed_mime_types have to agree, or the user picks
    // a file and only learns it is unsupported after the upload fails.
    expect(isAllowedImageType('image/svg+xml')).toBe(false)
    for (const t of ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif']) {
      expect(isAllowedImageType(t)).toBe(true)
    }
  })

  it('lets signed-in uploads be far larger than embedded ones', () => {
    // The gap is the whole point of the phase: embedding spends the shared
    // ~5 MB localStorage budget, uploading does not.
    expect(MAX_UPLOAD_BYTES).toBeGreaterThan(MAX_EMBED_BYTES * 4)
  })
})

describe('uploadImage', () => {
  it('files the object under the caller’s uid, which is what RLS checks', async () => {
    const { url, path } = await uploadImage(pngFile(), 'note-42')

    const [uid, noteId, filename] = path.split('/')
    expect(uid).toBe('user-1') // migration 008: (storage.foldername(name))[1] = auth.uid()
    expect(noteId).toBe('note-42')
    expect(filename).toMatch(/^[0-9a-f-]{36}\.png$/) // uuid — the unguessable part
    expect(url).toBe(publicUrlFor(path))
    expect(ASSET_BUCKET).toBe('notebook-assets')
  })

  it('never overwrites: a colliding uuid is a bug, not a re-save', async () => {
    await uploadImage(pngFile(), 'note-1')
    expect(uploads[0].options.upsert).toBe(false)
  })

  it('gives each image its own path', async () => {
    await uploadImage(pngFile(), 'note-1')
    await uploadImage(pngFile(), 'note-1')
    expect(uploads[0].path).not.toBe(uploads[1].path)
  })

  it('refuses without a session rather than writing somewhere odd', async () => {
    currentUser = null
    await expect(uploadImage(pngFile(), 'note-1')).rejects.toThrow(/not signed in/i)
    expect(uploads).toHaveLength(0)
  })

  it('refuses an unsupported type and an oversized file before the request', async () => {
    const svg = new Blob(['<svg/>'], { type: 'image/svg+xml' })
    await expect(uploadImage(svg, 'note-1')).rejects.toThrow(/unsupported/i)

    await expect(uploadImage(pngFile(MAX_UPLOAD_BYTES + 1), 'note-1')).rejects.toThrow(/10 MB/)
    expect(uploads).toHaveLength(0)
  })

  it('propagates a storage failure so the caller can fall back', async () => {
    // Swallowing this would drop the user's image on the floor: the editor
    // needs to know in order to embed it as base64 instead.
    failNextUpload = { message: 'network down' }
    await expect(uploadImage(pngFile(), 'note-1')).rejects.toThrow(/network down/)
  })
})

describe('migrateNoteImages', () => {
  it('rewrites an embedded image to an uploaded URL, keeping the alt text', async () => {
    const note = textNote(`Before\n\n![my diagram](${PNG_DATA_URL})\n\nAfter`)

    const result = await migrateNoteImages(note)

    expect(result.changed).toBe(true)
    expect(result.uploaded).toBe(1)
    const markdown = result.content[0].markdown
    expect(markdown).toMatch(/^!\[my diagram\]\(https:\/\/proj\.supabase\.co\/.+\.png\)$/m)
    expect(markdown).not.toContain('data:image')
    // Surrounding prose is untouched — this is a targeted replacement, not a
    // re-serialization of the block.
    expect(markdown.startsWith('Before')).toBe(true)
    expect(markdown.trimEnd().endsWith('After')).toBe(true)
    expect(uploads[0].type).toBe('image/png')
  })

  it('uploads the real decoded bytes, not the base64 text', async () => {
    await migrateNoteImages(textNote(`![x](${PNG_DATA_URL})`))
    // atob output is ~3/4 the length of the base64 payload; uploading the
    // string itself would be larger than the source and produce a broken file.
    expect(uploads[0].size).toBeLessThan(PNG_B64.length)
    expect(uploads[0].size).toBeGreaterThan(0)
  })

  it('handles several images in one block', async () => {
    const note = textNote(`![a](${PNG_DATA_URL})\n\n![b](${PNG_DATA_URL})`)
    const result = await migrateNoteImages(note)

    expect(result.uploaded).toBe(2)
    expect(result.content[0].markdown).not.toContain('data:image')
    expect(uploads).toHaveLength(2)
  })

  it('leaves a failed image embedded instead of producing a broken link', async () => {
    const note = textNote(`![a](${PNG_DATA_URL})\n\n![b](${PNG_DATA_URL})`)
    failNextUpload = { message: 'boom' }

    const result = await migrateNoteImages(note)

    expect(result.uploaded).toBe(1)
    expect(result.failed).toBe(1)
    // Partial progress: the one that worked moved, the one that didn't is still
    // an image the user can see. The next pass retries it.
    const markdown = result.content[0].markdown
    expect(markdown).toContain('data:image')
    expect(markdown).toContain('https://proj.supabase.co/')
    expect(result.changed).toBe(true)
  })

  it('reports changed: false when nothing moved', async () => {
    // The caller writes the note on this flag, and a write pushes to every
    // other device. A no-op pass that claimed a change would generate sync
    // traffic on every single page load.
    const clean = await migrateNoteImages(textNote('Just words, and ![a link](https://x/y.png)'))
    expect(clean.changed).toBe(false)
    expect(uploads).toHaveLength(0)

    failNextUpload = { message: 'boom' }
    const allFailed = await migrateNoteImages(textNote(`![a](${PNG_DATA_URL})`))
    expect(allFailed.changed).toBe(false)
    expect(allFailed.failed).toBe(1)
  })

  it('ignores code and circuit blocks', async () => {
    const note = {
      id: 'note-1',
      content: [
        { id: 'b1', type: 'code', framework: 'qiskit', code: `# ![a](${PNG_DATA_URL})` },
        { id: 'b2', type: 'circuit', data: null, name: 'Bell' },
      ],
    }
    const result = await migrateNoteImages(note)
    expect(result.changed).toBe(false)
    expect(uploads).toHaveLength(0)
  })

  it('skips a data URI whose type the bucket would reject', async () => {
    const result = await migrateNoteImages(textNote('![v](data:image/svg+xml;base64,PHN2Zy8+)'))
    expect(result.uploaded).toBe(0)
    expect(result.failed).toBe(1)
    expect(uploads).toHaveLength(0)
  })

  it('counts what is still embedded', () => {
    expect(countEmbeddedImages(textNote(`![a](${PNG_DATA_URL}) ![b](${PNG_DATA_URL})`))).toBe(2)
    expect(countEmbeddedImages(textNote('nothing here'))).toBe(0)
    expect(countEmbeddedImages(null)).toBe(0)
  })
})

describe('deleteNoteAssets', () => {
  it('removes every object under the note’s prefix', async () => {
    listing = [{ name: 'a.png' }, { name: 'b.png' }]

    const { deleted } = await deleteNoteAssets('note-9')

    expect(deleted).toBe(2)
    expect(removed).toEqual(['user-1/note-9/a.png', 'user-1/note-9/b.png'])
  })

  it('does nothing without a session or a note id', async () => {
    currentUser = null
    expect(await deleteNoteAssets('note-9')).toEqual({ deleted: 0 })

    currentUser = { id: 'user-1' }
    expect(await deleteNoteAssets('')).toEqual({ deleted: 0 })
    expect(removed).toHaveLength(0)
  })
})


describe('migrateNoteImages, plots and sketches', () => {
  beforeEach(() => { uploads = []; failNextUpload = null })

  it('lifts a code result plot to { url } and a sketch to its URL', async () => {
    const note = {
      id: 'note-9',
      content: [
        { type: 'code', code: 'x', lastResult: { status: 'ok', images: [PNG_B64, { url: 'https://kept.test/a.png' }] } },
        { type: 'sketch', src: PNG_DATA_URL },
      ],
    }
    expect(countInlineBlockImages(note)).toBe(2)
    const result = await migrateNoteImages(note)
    expect(result.changed).toBe(true)
    expect(result.uploaded).toBe(2)
    const [code, sketch] = result.content
    expect(code.lastResult.images[0].url).toMatch(/notebook-assets\/user-1\/note-9\//)
    expect(code.lastResult.images[1]).toEqual({ url: 'https://kept.test/a.png' })
    expect(sketch.src).toMatch(/^https:\/\/proj\.supabase\.co\//)
    expect(countInlineBlockImages({ content: result.content })).toBe(0)
  })

  it('keeps a plot inline when its upload fails', async () => {
    failNextUpload = new Error('quota')
    const note = { id: 'n', content: [{ type: 'code', lastResult: { images: [PNG_B64] } }] }
    const result = await migrateNoteImages(note)
    expect(result.failed).toBe(1)
    expect(result.content[0].lastResult.images).toEqual([PNG_B64])
  })
})
