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

const here = dirname(fileURLToPath(import.meta.url))
// The lesson JSON is served by the backend and is the source of truth for
// which lessons exist — see scripts/check-roster.mjs.
const contentBase = join(here, '..', '..', '..', 'backend', 'content')
const LEVELS = ['beginner', 'intermediate', 'advance', 'research']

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

  it.each(LESSONS)('renders non-empty MDX for $level/$id', ({ lesson }) => {
    const source = buildLessonTheorySource(lesson)
    expect(typeof source).toBe('string')
    expect(source.trim().length).toBeGreaterThan(0)
  })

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
