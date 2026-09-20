/**
 * buildLessonTheorySource — lesson JSON to MDX.
 *
 * This is the largest and least visible file in the app: it turns hand-written
 * JSON into an MDX string that LessonContentRenderer compiles at runtime. A
 * mistake here does not throw at build time. It reaches the learner as
 * "This section could not be displayed due to a formatting error", or worse,
 * as silently missing content that nobody notices because nobody re-reads
 * every lesson.
 *
 * Two layers of test:
 *   1. A corpus check that compiles the generated MDX for every real lesson in
 *      backend/content. This is the one that catches the escaping bugs, since
 *      the failure mode is always some character in the JSON that MDX reads as
 *      markup.
 *   2. Unit checks for the branch selection and the escaping rules themselves.
 */

import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { compile } from '@mdx-js/mdx'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { describe, expect, it } from 'vitest'

import { buildLessonTheorySource } from './lessonContent.js'
import { CHAPTER_LESSON_IDS } from '../components/chapters/chapterRegistry.js'

const here = dirname(fileURLToPath(import.meta.url))
// The lesson JSON is served by the backend and is the source of truth for
// which lessons exist — see scripts/check-roster.mjs.
const contentBase = join(here, '..', '..', '..', 'backend', 'content')
const LEVELS = ['beginner', 'intermediate', 'hardware', 'advance', 'research']

function loadLessons() {
  const lessons = []
  for (const level of LEVELS) {
    for (const file of readdirSync(join(contentBase, level))) {
      if (!file.endsWith('.json')) continue
      const lesson = JSON.parse(readFileSync(join(contentBase, level, file), 'utf-8'))
      lessons.push({ level, id: file.replace(/\.json$/, ''), lesson })
    }
  }
  return lessons
}

const LESSONS = loadLessons()

/**
 * Lessons rendered by a hand-built chapter instead of by this pipeline. Their
 * JSON deliberately has no `theory` block, so "renders non-empty MDX" is not
 * true of them and should not be — but everything else here still is, because
 * their quiz and simulation strings go through the same escaping.
 */
const CHAPTERED = new Set(CHAPTER_LESSON_IDS)
const GENERATED = LESSONS.filter((l) => !CHAPTERED.has(l.id))

/** The same plugin set LessonContentRenderer evaluates with. */
function compileMdx(source) {
  return compile(source, {
    remarkPlugins: [remarkGfm, remarkMath],
    rehypePlugins: [rehypeKatex],
  })
}

describe('the real lesson corpus', () => {
  it('found lessons to check', () => {
    // Guards against the suite quietly passing because the content path moved.
    expect(LESSONS.length).toBeGreaterThan(10)
  })

  it('accounts for every lesson, as generated or as a chapter', () => {
    // The two sets must cover the corpus. A chapter id that no longer matches
    // a lesson would otherwise silently exempt nothing, and a lesson whose
    // theory was deleted without a chapter would silently lose its content.
    expect(GENERATED.length + CHAPTERED.size).toBe(LESSONS.length)
    for (const id of CHAPTERED) {
      expect(LESSONS.some((l) => l.id === id), `chapter "${id}" has no lesson`).toBe(true)
    }
  })

  it.each(GENERATED)('renders non-empty MDX for $level/$id', ({ lesson }) => {
    const source = buildLessonTheorySource(lesson)
    expect(typeof source).toBe('string')
    expect(source.trim().length).toBeGreaterThan(0)
  })

  it.each(LESSONS.filter((l) => CHAPTERED.has(l.id)))(
    'has no leftover generated theory for the chaptered lesson $level/$id',
    ({ lesson }) => {
      // The prose blocks the chapter rewrote must be gone from the JSON. If
      // they came back, whoever restored them would be editing content no
      // reader ever sees — and the day someone removed the chapter, two
      // divergent versions of the lesson would both be live.
      //
      // The generated source is deliberately *not* asserted empty: the
      // guided experiments still live in the JSON, are still the source of
      // truth for the lab, and still go through this builder. They are just
      // not rendered as theory.
      expect(lesson.theory).toBeUndefined()
      expect(lesson.examples).toBeUndefined()
      expect(lesson.common_mistakes).toBeUndefined()
    },
  )

  it.each(LESSONS)('compiles the MDX for $level/$id', async ({ lesson }) => {
    // The check that actually matters: an unescaped `<` or a stray `{` in the
    // JSON becomes a compile error the learner sees as an error card.
    await expect(compileMdx(buildLessonTheorySource(lesson))).resolves.toBeDefined()
  })

  it.each(LESSONS)('leaves no unresolved mojibake in $level/$id', ({ lesson }) => {
    // The JSON has been through at least one bad encoding round-trip (see the
    // repair table in mathNormalize.js). Anything still reading as UTF-8
    // misinterpreted as Latin-1 is content that renders as garbage.
    const source = buildLessonTheorySource(lesson)
    expect(source).not.toMatch(/[ÃÂ]\u0080|â€|Ã¢â‚¬/)
  })

  it('is deterministic', () => {
    // The renderer caches compiled output keyed by the source string, so an
    // unstable source would defeat the cache on every render.
    const { lesson } = LESSONS[0]
    expect(buildLessonTheorySource(lesson)).toBe(buildLessonTheorySource(lesson))
  })
})

describe('input the renderer can actually be handed', () => {
  it('returns a string for null rather than throwing', () => {
    // TheorySection passes `lesson ?? { theory, examples }`, so a lesson that
    // failed to load arrives here as an empty object.
    expect(typeof buildLessonTheorySource(null)).toBe('string')
    expect(typeof buildLessonTheorySource(undefined)).toBe('string')
    expect(typeof buildLessonTheorySource({})).toBe('string')
  })

  it('produces nothing at all for an empty lesson', () => {
    expect(buildLessonTheorySource({}).trim()).toBe('')
  })
})

describe('escaping', () => {
  it('escapes angle brackets that would otherwise open a JSX tag', async () => {
    const source = buildLessonTheorySource({
      theory: { introduction: 'Compare the <bra| and the |ket> notation.' },
    })

    expect(source).not.toMatch(/<bra/)
    await expect(compileMdx(source)).resolves.toBeDefined()
  })

  it('escapes braces that would otherwise open a JSX expression', async () => {
    const source = buildLessonTheorySource({
      theory: { introduction: 'The set {0, 1} has two elements.' },
    })

    await expect(compileMdx(source)).resolves.toBeDefined()
  })

  it('survives a stray backslash in prose', async () => {
    const source = buildLessonTheorySource({
      theory: { introduction: 'A path like C:\\temp is not LaTeX.' },
    })

    await expect(compileMdx(source)).resolves.toBeDefined()
  })
})

describe('math handling', () => {
  it('lifts an explicit LaTeX formula into a Formula card', () => {
    const source = buildLessonTheorySource({
      theory: { math: '\\ket{\\psi} = \\alpha\\ket{0} + \\beta\\ket{1}' },
    })

    expect(source).toMatch(/<Formula/)
  })

  it('keeps a sentence as prose even when it mentions notation', () => {
    const source = buildLessonTheorySource({
      theory: { introduction: 'A qubit can be in state |0> or state |1>.' },
    })

    // The whole sentence must not become one giant formula card.
    expect(source).not.toMatch(/^<Formula/)
    expect(source).toMatch(/qubit/)
  })
})

describe('track selection', () => {
  it('uses the research renderer for research lessons', () => {
    // The research branch turns `why_it_matters` into a callout; the generic
    // fallback has no notion of it and would drop the sentence entirely.
    const lesson = {
      level: 'research',
      overview: {
        content: 'An overview.',
        why_it_matters: 'Because the threshold theorem depends on it.',
      },
    }

    expect(buildLessonTheorySource(lesson)).toMatch(/threshold theorem/)
  })

  it('prefers a lesson-supplied MDX source over anything it would generate', () => {
    // Some lessons ship their own MDX. Regenerating over the top would discard
    // hand-authored formatting, so the direct source has to win outright.
    const source = buildLessonTheorySource({
      theory: {
        mdx: '## Hand written\n\nExactly this.',
        introduction: 'Generated instead.',
      },
    })

    expect(source).toMatch(/Hand written/)
    expect(source).not.toMatch(/Generated instead/)
  })
})

describe('sections that are easy to drop silently', () => {
  it('renders prerequisites and learning objectives when there is no theory block', () => {
    const source = buildLessonTheorySource({
      prerequisites: ['Linear algebra'],
      learning_objectives: ['Explain superposition'],
    })

    expect(source).toMatch(/Prerequisites/)
    expect(source).toMatch(/Linear algebra/)
    expect(source).toMatch(/Learning Objectives/)
    expect(source).toMatch(/Explain superposition/)
  })

  it('renders a nested group instead of dropping it', () => {
    // The regression the code comments call out: a nested object under an
    // intuition/comparison key used to vanish without a trace.
    const source = buildLessonTheorySource({
      theory: {
        intuition: {
          comparison_classical: {
            classical: 'Requires N/2 lookups on average.',
            quantum: 'Requires about sqrt(N) queries.',
          },
        },
      },
    })

    expect(source).toMatch(/lookups/)
    expect(source).toMatch(/queries/)
  })
})
