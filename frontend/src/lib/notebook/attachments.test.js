/**
 * @vitest-environment jsdom
 *
 * Notes attached to a lesson or a project.
 *
 * The contract that carries the most weight is `resolveAttachment`, because it
 * is the *only* thing standing between a renamed or removed lesson and a note
 * carrying a chip that links to a 404.
 *
 * The phase-4 plan wanted a static `check:roster` guard for this instead. That
 * isn't implementable: attachments live in per-user rows and check:roster is a
 * static pass over files in the repo — it cannot see anyone's notes. So the
 * check happens at render time, and these tests are what make that trustworthy.
 *
 * jsdom: the note store underneath is a localStorage wrapper.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../auth.js', () => ({
  getUser: () => null, // signed out: no sync, no versions, just the local store
  supabase: { from: () => { throw new Error('should not reach the network') } },
}))

const { LESSON_TITLES } = await import('../lessons.js')
const { createNote } = await import('./notebookStore.js')
const {
  resolveAttachment,
  notesAttachedTo,
  attachmentTargets,
  lessonNoteSeed,
  projectNoteSeed,
} = await import('./attachments.js')

// A real id from the roster, so the test moves with the product rather than
// pinning a string that could quietly stop existing.
const REAL_LESSON = 'entanglement'

beforeEach(() => {
  localStorage.clear()
})

describe('resolveAttachment', () => {
  it('resolves a lesson to its live title and route', () => {
    const view = resolveAttachment({ kind: 'lesson', id: REAL_LESSON, label: 'whatever' })

    expect(view.resolved).toBe(true)
    expect(view.href).toBe(`/lesson/${REAL_LESSON}`)
    expect(view.label).toBe(LESSON_TITLES[REAL_LESSON])
  })

  it('prefers the live title over the stored one, so a rename shows through', () => {
    // The stored label is a snapshot from when the note was attached. For
    // lessons we can do better, and should: the note should say what the lesson
    // is called now, not what it was called then.
    const view = resolveAttachment({ kind: 'lesson', id: REAL_LESSON, label: 'Old Name' })
    expect(view.label).toBe(LESSON_TITLES[REAL_LESSON])
    expect(view.label).not.toBe('Old Name')
  })

  it('degrades a removed lesson to a label with no link', () => {
    // The whole point. A lesson dropped from the roster must not leave notes
    // pointing at a 404 — but the label is still worth showing, because it is
    // the note's own record of what it was about.
    const view = resolveAttachment({ kind: 'lesson', id: 'deleted_lesson', label: 'Retired Topic' })

    expect(view.resolved).toBe(false)
    expect(view.href).toBeNull()
    expect(view.label).toBe('Retired Topic')
  })

  it('falls back to the id when a removed lesson has no stored label', () => {
    const view = resolveAttachment({ kind: 'lesson', id: 'deleted_lesson' })
    expect(view.label).toBe('deleted_lesson')
    expect(view.href).toBeNull()
  })

  it('takes a project slug at face value', () => {
    // Project titles live in the Projects page's data blob, which the notebook
    // has no cheap way to read — hence the stored label, and hence no roster
    // check for this kind.
    const view = resolveAttachment({ kind: 'project', id: 'shor-factoring-rsa', label: 'Shor' })
    expect(view).toMatchObject({ resolved: true, href: '/projects/shor-factoring-rsa', label: 'Shor' })
  })

  it('returns null for anything malformed', () => {
    expect(resolveAttachment(null)).toBeNull()
    expect(resolveAttachment({})).toBeNull()
    expect(resolveAttachment({ kind: 'lesson' })).toBeNull()
    expect(resolveAttachment({ id: 'x' })).toBeNull()
  })
})

describe('the store normalizes what it keeps', () => {
  it('accepts a well-formed attachment', () => {
    const note = createNote({ attachedTo: { kind: 'lesson', id: REAL_LESSON, label: 'E' } })
    expect(note.attachedTo).toEqual({ kind: 'lesson', id: REAL_LESSON, label: 'E' })
  })

  it('rejects an unknown kind or a missing id', () => {
    // Mirrors the CHECK constraint in migration 010. A half-formed value would
    // render as a chip with no label pointing nowhere; unattached is always a
    // valid state, so there's never a reason to keep a broken one.
    expect(createNote({ attachedTo: { kind: 'lesson' } }).attachedTo).toBeNull()
    expect(createNote({ attachedTo: { kind: 'spaceship', id: 'x' } }).attachedTo).toBeNull()
    expect(createNote({ attachedTo: 'lesson:entanglement' }).attachedTo).toBeNull()
    expect(createNote({}).attachedTo).toBeNull()
  })
})

describe('finding attached notes', () => {
  it('returns only the notes attached to one target', () => {
    const a = createNote({ title: 'A', attachedTo: { kind: 'lesson', id: REAL_LESSON, label: 'E' } })
    createNote({ title: 'B', attachedTo: { kind: 'lesson', id: 'qubits_states', label: 'Q' } })
    createNote({ title: 'C' })
    // Same id, different kind — must not collide.
    createNote({ title: 'D', attachedTo: { kind: 'project', id: REAL_LESSON, label: 'P' } })

    const found = notesAttachedTo('lesson', REAL_LESSON)
    expect(found.map((n) => n.id)).toEqual([a.id])
  })

  it('is empty rather than throwing when asked for nothing', () => {
    expect(notesAttachedTo(null, null)).toEqual([])
    expect(notesAttachedTo('lesson', '')).toEqual([])
  })
})

describe('attachmentTargets', () => {
  it('groups notes by target with a count, sorted by label', () => {
    const notes = [
      { attachedTo: { kind: 'lesson', id: REAL_LESSON, label: 'E' } },
      { attachedTo: { kind: 'lesson', id: REAL_LESSON, label: 'E' } },
      { attachedTo: { kind: 'project', id: 'a-project', label: 'A Project' } },
      { attachedTo: null },
      {},
    ]

    const targets = attachmentTargets(notes)

    expect(targets).toHaveLength(2)
    expect(targets.map((t) => t.label)).toEqual([...targets.map((t) => t.label)].sort())
    const lesson = targets.find((t) => t.kind === 'lesson')
    expect(lesson.count).toBe(2)
    expect(lesson.key).toBe(`lesson:${REAL_LESSON}`)
  })

  it('keeps a removed lesson in the list, unresolved', () => {
    // Otherwise those notes become unreachable from the dashboard's grouping —
    // filed under a heading that silently stopped being rendered.
    const targets = attachmentTargets([
      { attachedTo: { kind: 'lesson', id: 'gone', label: 'Gone' } },
    ])
    expect(targets).toHaveLength(1)
    expect(targets[0].resolved).toBe(false)
  })
})

describe('seeds', () => {
  it('gives a lesson note its title, a link back, and prompts', () => {
    // The reason to start a note here rather than in the notebook is that the
    // context comes with it. Without these it's a blank page with a chip.
    const seed = lessonNoteSeed(REAL_LESSON)

    expect(seed.attachedTo).toEqual({
      kind: 'lesson',
      id: REAL_LESSON,
      label: LESSON_TITLES[REAL_LESSON],
    })
    const markdown = seed.content[0].markdown
    expect(markdown).toContain(LESSON_TITLES[REAL_LESSON])
    expect(markdown).toContain(`/lesson/${REAL_LESSON}`)
    expect(markdown).toContain('## What I understood')
  })

  it('still produces something usable for an unknown lesson id', () => {
    const seed = lessonNoteSeed('not_a_lesson')
    expect(seed.content[0].markdown).toContain('not_a_lesson')
    expect(seed.attachedTo.id).toBe('not_a_lesson')
  })

  it('puts a project’s starter code in a runnable block, not a fenced snippet', () => {
    // A snippet would have to be copied into the Compiler to do anything. This
    // is the moment the notebook and the workspace stop being separate features.
    const seed = projectNoteSeed(
      { slug: 'shor-factoring-rsa', title: 'Shor', summary: 'Factor things.' },
      { code: 'print("hi")' },
    )

    const codeBlocks = seed.content.filter((b) => b.type === 'code')
    expect(codeBlocks).toHaveLength(1)
    expect(codeBlocks[0].code).toBe('print("hi")')
    expect(codeBlocks[0].framework).toBe('qiskit')

    expect(seed.content[0].markdown).toContain('Factor things.')
    expect(seed.content[0].markdown).toContain('/projects/shor-factoring-rsa')
    // Result/Interpretation follow the code, so the note reads in the order the
    // work actually happens.
    expect(seed.content.at(-1).markdown).toContain('## Result')
  })

  it('omits the code block when the lab has no starter code', () => {
    const seed = projectNoteSeed({ slug: 'p', title: 'P', summary: 'S' })
    expect(seed.content.filter((b) => b.type === 'code')).toHaveLength(0)
    // …and the prose still carries the full structure.
    expect(seed.content[0].markdown).toContain('## Result')
    expect(seed.content[0].markdown).toContain('## Interpretation')
  })

  it('leaves attachedTo null for a project with no slug', () => {
    // Better unattached than attached to nothing: the store would reject it
    // anyway, and a chip with no target is worse than no chip.
    expect(projectNoteSeed({ title: 'Slugless' }).attachedTo).toBeNull()
  })
})
