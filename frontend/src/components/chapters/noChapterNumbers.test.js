import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'

/**
 * Lessons are named, never numbered. Chapters used to say "Chapter 9 built
 * exactly this", and the number meant a different lesson depending on which
 * scheme the author had in mind (the old track-local cover numbers, or a count
 * over the whole roster), and matched neither the course order nor the cover.
 * A reference is now a <LessonLink id> or the lesson's name in words.
 *
 * Comments are stripped first: they are for whoever edits the file, and keep
 * whatever shorthand helps them.
 */
const dir = fileURLToPath(new URL('.', import.meta.url))
const files = [
  ...readdirSync(dir).filter((f) => /\.jsx?$/.test(f) && !f.includes('.test.')).map((f) => f),
  ...readdirSync(dir + 'figures').filter((f) => /\.jsx?$/.test(f) && !f.includes('.test.')).map((f) => `figures/${f}`),
]

function readerText(src) {
  return src
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1')
}

describe('no numbered chapter references', () => {
  it.each(files)('%s names lessons instead of numbering them', (file) => {
    const text = readerText(readFileSync(dir + file, 'utf8'))
    const hits = text.match(/\b[Cc]hapters? \d+\b|\b(?:[Bb]eginner|[Ii]ntermediate|[Aa]dvanced|[Rr]esearch|[Hh]ardware) chapter \d+\b/g)
    expect(hits).toBeNull()
  })
})
