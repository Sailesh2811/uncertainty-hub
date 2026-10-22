import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { READING_MINUTES, readingTime } from './lessonMeta.js'
import { TRACKS } from './lessons.js'

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8')

// The same count lessonMeta.js documents: reader text at 160 words a minute
// plus a minute and a half per figure. Rough on purpose; it only has to notice
// a chapter that grew or shrank by a quarter.
function estimate(file) {
  const src = read(`../components/chapters/${file}.jsx`)
  const body = src.slice(src.indexOf('return ('))
  const text = body
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ')
    .replace(/<[A-Za-z][^>]*?>/g, (tag) => ' ' + [...tag.matchAll(/(?:title|caption|question|answer|claim|truth|lede|label)="([^"]*)"/g)].map((m) => m[1]).join(' ') + ' ')
    .replace(/<\/[^>]+>/g, ' ')
  const words = (text.match(/[A-Za-z][A-Za-z'’-]+/g) || []).length
  const figures = (body.match(/<Figure\b/g) || []).length
  return words / 160 + figures * 1.5
}

const registry = read('../components/chapters/chapterRegistry.js')
const FILES = Object.fromEntries(
  [...registry.matchAll(/([a-z_]+): lazy\(\(\) => import\('\.\/([A-Za-z]+)\.jsx'\)/g)].map((m) => [m[1], m[2]]),
)
const ROSTER = TRACKS.flatMap((t) => t.lessons.map((l) => l.id))

describe('reading minutes', () => {
  it('has a time for every lesson in the roster, and no stray ids', () => {
    expect(Object.keys(READING_MINUTES).sort()).toEqual([...ROSTER].sort())
    expect(readingTime('qubits_states')).toMatch(/^about \d+ minutes$/)
    expect(readingTime('no_such_lesson')).toBeNull()
  })

  it.each(ROSTER)('keeps %s within a quarter of its chapter length', (id) => {
    const m = estimate(FILES[id])
    expect(READING_MINUTES[id]).toBeGreaterThanOrEqual(Math.floor(m * 0.75))
    expect(READING_MINUTES[id]).toBeLessThanOrEqual(Math.ceil(m * 1.25) + 5)
  })
})
