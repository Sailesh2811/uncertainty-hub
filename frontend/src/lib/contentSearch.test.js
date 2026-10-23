import { describe, it, expect } from 'vitest'
import { normalize, tokenize, matches, resultLabel } from './contentSearch.js'

describe('normalize', () => {
  it('lowercases and reduces punctuation to spaces', () => {
    expect(normalize('Deutsch-Jozsa')).toBe('deutsch jozsa')
  })

  it('deletes apostrophes instead of spacing them', () => {
    // Spacing would split the title into "grover" + "s", which the common
    // query "grovers" then fails to match.
    expect(normalize("Grover's Search")).toBe('grovers search')
    expect(normalize('Grover’s Search')).toBe('grovers search')
  })

  it('strips accents so a plain keyboard still matches', () => {
    expect(normalize('Schrödinger')).toBe('schrodinger')
  })

  it('survives null and undefined', () => {
    expect(normalize(null)).toBe('')
    expect(normalize(undefined)).toBe('')
  })
})

describe('tokenize', () => {
  it('returns no tokens for an empty or punctuation-only query', () => {
    expect(tokenize('')).toEqual([])
    expect(tokenize('   ')).toEqual([])
    expect(tokenize('---')).toEqual([])
  })

  it('splits on whitespace and punctuation alike', () => {
    expect(tokenize('deutsch-jozsa oracle')).toEqual(['deutsch', 'jozsa', 'oracle'])
  })
})

describe('matches', () => {
  const title = 'Quantum Teleportation Protocol'
  const blurb = 'Move a state across a channel using entanglement.'

  it('an empty query matches everything, so an empty box filters nothing', () => {
    expect(matches(tokenize(''), title)).toBe(true)
  })

  it('matches on a word prefix', () => {
    expect(matches(tokenize('tele'), title)).toBe(true)
    expect(matches(tokenize('quant tele'), title)).toBe(true)
  })

  it('ANDs the tokens, so an unrelated extra word fails the match', () => {
    expect(matches(tokenize('teleportation grover'), title)).toBe(false)
  })

  it('searches across every field it is given', () => {
    expect(matches(tokenize('entanglement'), title, blurb)).toBe(true)
  })

  it('ignores an apostrophe the reader did not type', () => {
    expect(matches(tokenize('grovers'), "Grover's Search")).toBe(true)
    expect(matches(tokenize('grover'), "Grover's Search")).toBe(true)
  })

  it('does not match mid-word, so two letters still narrow', () => {
    // "um" appears inside "Quantum" but prefixes no word of it.
    expect(matches(tokenize('um'), title)).toBe(false)
  })

  it('skips empty fields without matching them', () => {
    expect(matches(tokenize('tele'), title, null, undefined, '')).toBe(true)
  })
})

describe('resultLabel', () => {
  it('singularises one and pluralises the rest', () => {
    expect(resultLabel(1, 'lesson')).toBe('1 lesson')
    expect(resultLabel(3, 'lesson')).toBe('3 lessons')
  })

  it('names the empty case rather than printing a zero', () => {
    expect(resultLabel(0, 'lesson')).toBe('Nothing found')
  })

  it('takes an irregular plural', () => {
    expect(resultLabel(2, 'match', 'matches')).toBe('2 matches')
  })
})
