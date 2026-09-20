// Every guided experiment carries a predict-then-check prompt, and each prompt
// is well formed: 2 to 4 options, the answer is one of them, plain voice.
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const contentBase = join(here, '..', '..', '..', 'backend', 'content')
const LEVELS = ['beginner', 'intermediate', 'hardware', 'advance', 'research']

const experiments = []
for (const level of LEVELS) {
  for (const file of readdirSync(join(contentBase, level)).filter(f => f.endsWith('.json'))) {
    const lesson = JSON.parse(readFileSync(join(contentBase, level, file), 'utf-8'))
    for (const e of lesson.guided_experiments || []) experiments.push({ lesson: lesson.id, ...e })
  }
}

describe('guided experiment predictions', () => {
  it('finds the corpus', () => {
    expect(experiments.length).toBeGreaterThan(50)
  })

  it.each(experiments.map(e => [`${e.lesson}/${e.id}`, e]))('%s has a well-formed predict block', (_name, e) => {
    const p = e.predict
    expect(p, 'missing predict').toBeTruthy()
    expect(typeof p.question).toBe('string')
    expect(p.options.length).toBeGreaterThanOrEqual(2)
    expect(p.options.length).toBeLessThanOrEqual(4)
    expect(new Set(p.options).size).toBe(p.options.length)
    expect(p.options).toContain(p.answer)
    expect(typeof p.explanation).toBe('string')
    for (const s of [p.question, p.explanation, ...p.options]) expect(s).not.toContain('—')
  })
})
