/**
 * JSX drops a line break, and the whitespace around it, when the break sits
 * next to a tag. So prose written as
 *
 *     ...is derived in
 *     <LessonLink id="electrons_in_solids" />. Here
 *
 * renders as "is derived inElectrons in Solids. Here", with the lesson name
 * glued to the word before it. The 2026-11 lesson passes found 37 of these
 * across 16 chapters. The fix is an explicit `{' '}` at the end of the line.
 * This test holds every chapter to it, in both directions: a word before a
 * link on the next line, and a link followed by a word on the next line.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const chapters = readdirSync(here).filter((f) => f.endsWith('.jsx') && !f.endsWith('.test.jsx'))

function gluedLinks(source) {
  const lines = source.split(/\r?\n/)
  const found = []
  for (let i = 0; i < lines.length - 1; i += 1) {
    const a = lines[i]
    const b = lines[i + 1].trimStart()
    const aTrim = a.trim()
    const wordBefore = b.startsWith('<LessonLink')
      && /[A-Za-z0-9,;:)]$/.test(a)
      && !aTrim.endsWith('>')
      && !/^(<|\{|\/\/|\*)/.test(aTrim)
    const wordAfter = /(<LessonLink[^>]*\/>|<\/LessonLink>)$/.test(aTrim) && /^[A-Za-z(]/.test(b)
    // A closing inline tag (optionally with trailing punctuation) that ends a
    // line, with the next line starting on a word: JSX drops the break and
    // glues them ("ferromagnetic</b>⏎coupling" renders "ferromagneticcoupling",
    // "band</b>,⏎with" renders "band,with"). The fix is `{' '}` at the line end.
    const closeTagGlue = /<\/(b|em|i|sup|sub)>[.,;:)]?$/.test(aTrim)
      && /^[A-Za-z]/.test(b)
      && !aTrim.endsWith("{' '}")
    if (wordBefore || wordAfter || closeTagGlue) {
      found.push(`line ${i + 1}: …${aTrim.slice(-40)} ⏎ ${b.slice(0, 40)}`)
    }
  }
  return found
}

describe('a LessonLink never sticks to the word beside it', () => {
  it('finds chapters to check', () => {
    expect(chapters.length).toBeGreaterThan(50)
  })

  for (const file of chapters) {
    it(file, () => {
      const source = readFileSync(join(here, file), 'utf8')
      expect(gluedLinks(source), `add {' '} at the line break`).toEqual([])
    })
  }
})
