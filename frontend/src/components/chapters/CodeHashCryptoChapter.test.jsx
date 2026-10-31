/**
 * @vitest-environment jsdom
 *
 * The chapter test, pointed at Code- and Hash-Based Cryptography.
 *
 * Two groups. The first is the ordinary chapter invariants: every page
 * renders with no em dash, figures are numbered across the whole chapter,
 * the registry and the page list agree, and the JSON keeps what the practice
 * page needs and nothing else. The second pins every number the worked
 * examples, self checks, captions, the recap and the quiz quote, on the same
 * lib/pqc/codeHash.js the figures and the lab draw from.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { render as rtlRender } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import CodeHashCryptoChapter from './CodeHashCryptoChapter.jsx'
import { chapterPagesFor } from './chapterPages.js'
import { lessonPlace } from './useChapterPage.js'
import { CHAPTER_LESSON_IDS } from './chapterRegistry.js'
import { SIZES } from '../../lib/crypto/lwe.js'
import {
  hamEncode, hamSyndrome, hamDecode, str, mcelieceKeygen, mcelieceEncrypt, mcelieceDecrypt, bruteForceAttack,
  hammingParams, CLASSIC_MCELIECE, mcelieceSizes, prangeLog2, patternsLog2, digestBits, lamportKeygen, revealed,
  forgeableFraction, forge, constrainedAfter, lamportSizes, wotsParams, toyLeaves, merkleRoot, authPath,
  merkleSchemeSizes, SLH_DSA, niederreiterBits, short, toyKeyBits,
} from '../../lib/pqc/codeHash.js'

const render = (ui) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>)

window.matchMedia = window.matchMedia || ((q) => ({
  matches: false,
  media: q,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
}))

globalThis.IntersectionObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return [] }
}

const LESSON = 'code_and_hash_cryptography'

const contentPath = () => join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', '..', 'backend', 'content', 'advance', `${LESSON}.json`,
)

const json = () => JSON.parse(readFileSync(contentPath(), 'utf8'))
const fmt = (v) => v.toLocaleString('en-US')

describe('CodeHashCryptoChapter', () => {
  it('renders every page without an em dash in the copy', () => {
    const pages = chapterPagesFor(LESSON)
    expect(pages.filter((p) => !p.practice)).toHaveLength(4)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<CodeHashCryptoChapter page={i} />)
      expect(container.textContent.length).toBeGreaterThan(500)
      expect(container.textContent).not.toContain('—')
      expect(container.textContent).not.toContain('–')
      unmount()
    }
  }, 30000)

  it('numbers its figures across the whole chapter, not per page', () => {
    const seen = []
    const pages = chapterPagesFor(LESSON)
    for (let i = 0; i < pages.length; i += 1) {
      const { container, unmount } = render(<CodeHashCryptoChapter page={i} />)
      const nums = [...container.querySelectorAll('.chapter-figure-bar > span')]
        .map((el) => Number(el.textContent.match(/\d+/)[0]))
      if (!pages[i].practice) expect(nums.length).toBeGreaterThan(0)
      seen.push(...nums)
      unmount()
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  }, 30000)

  it('puts the cover first and the exit, pointing on to isogenies, on the practice page', () => {
    const pages = chapterPagesFor(LESSON)
    const first = render(<CodeHashCryptoChapter page={0} />)
    expect(first.container.textContent).toContain(lessonPlace(LESSON))
    expect(first.container.textContent).toContain('toy that offers no security')
    expect(first.container.textContent).not.toContain('Where this leaves you')
    first.unmount()

    const last = render(<CodeHashCryptoChapter page={pages.length - 1} />)
    expect(last.container.textContent).toContain('Where this leaves you')
    expect(last.container.querySelector('a[href="/lesson/isogeny_and_multivariate"]')).not.toBeNull()
    expect(last.container.querySelector('a[href="/lesson/nist_standards_and_attacks"]')).not.toBeNull()
    expect(last.container.textContent).toContain('Further reading')
    last.unmount()
  })

  it('is registered as a chapter, with a page for every part it renders', () => {
    expect(CHAPTER_LESSON_IDS).toContain(LESSON)
    const declared = chapterPagesFor(LESSON).flatMap((p) => p.parts.map((x) => x.id))
    expect(new Set(declared).size).toBe(declared.length)
    expect(declared).toHaveLength(9)
  })

  it('keeps the JSON to what the practice page needs', () => {
    const raw = readFileSync(contentPath(), 'utf8')
    expect(raw).not.toContain('—')
    expect(raw).not.toContain('–')
    const j = JSON.parse(raw)
    expect(j.id).toBe(LESSON)
    expect(j.level).toBe('advance')
    expect(j.chapter).toMatch(/CodeHashCryptoChapter\.jsx/)
    expect(j.simulation.type).toBe('code_hash_lab')
    expect(j.guided_experiments).toHaveLength(3)
    expect(j.quiz).toHaveLength(7)
    for (const q of j.quiz) expect(q.options).toContain(q.answer)
    for (const key of ['theory', 'summary', 'estimated_time', 'prerequisites', 'applications', 'examples', 'common_mistakes']) {
      expect(j[key]).toBeUndefined()
    }
  })

  it('the quiz keys agree with the module', () => {
    const q = json().quiz
    expect(q[1].answer).toBe(`${fmt(mcelieceSizes(CLASSIC_MCELIECE[0]).pkBytes)} bytes`)
    expect(q[1].options).toContain(`${mcelieceSizes(CLASSIC_MCELIECE[0]).ctBytes} bytes`)
    expect(q[1].options).toContain(`${fmt(mcelieceSizes(CLASSIC_MCELIECE[3]).pkBytes)} bytes`)
    expect(q[1].options).toContain(`${fmt(SIZES.kem.find((x) => x.id === 'mlkem768-ek').bytes)} bytes`)
    expect(q[2].answer).toBe(`${fmt(lamportSizes().sigBytes)} bytes`)
    expect(q[2].options).toContain(`${fmt(lamportSizes().pkBytes)} bytes`)
    expect(q[3].answer).toBe(`About ${constrainedAfter(256, 2)}`)
    expect(q[4].answer).toBe(String(wotsParams(16).len))
    expect(q[4].options).toContain(String(wotsParams(16).len1))
    const m = merkleSchemeSizes(10)
    expect(q[5].answer).toBe(`${fmt(m.signatures)} signatures, ${m.pathBytes / 32} hashes`)
    expect(q[6].explanation).toContain(`${fmt(SLH_DSA[0].sigBytes)} bytes`)
    expect(q[6].explanation).toContain(`${fmt(m.sigBytes)}`)
  })
})

describe('the numbers the chapter quotes', () => {
  it('part 01: 1101 encodes to 1010101; a flip at 5 gives syndrome 101; a flip at 3 gives 011', () => {
    const w = hamEncode(3, [1, 1, 0, 1])
    expect(str(w)).toBe('1010101')
    const r = [...w]
    r[4] ^= 1
    expect(str(r)).toBe('1010001')
    expect(hamSyndrome(3, r)).toBe(5)
    expect(str(hamDecode(3, r).data)).toBe('1101')
    const r3 = [...w]
    r3[2] ^= 1
    expect(hamSyndrome(3, r3)).toBe(3)
  })

  it('part 02: the seed 1 key; 1011 encrypts to 0110101 then 0110001; decrypts via 1010100, syndrome 7, 1101, to 1011', () => {
    const key = mcelieceKeygen(3, 1)
    expect(key.Gpub.map(str)).toEqual(['0101001', '1010110', '0110010', '0101110'])
    expect(key.perm.map((p) => p + 1)).toEqual([7, 1, 3, 4, 2, 6, 5])
    expect(key.G.map(str)).toEqual(['1110000', '1001100', '0101010', '1101001'])
    expect(str(mcelieceEncrypt(key.Gpub, [1, 0, 1, 1], null))).toBe('0110101')
    const c = mcelieceEncrypt(key.Gpub, [1, 0, 1, 1], 4)
    expect(str(c)).toBe('0110001')
    const d = mcelieceDecrypt(key, c)
    expect(str(d.unpermuted)).toBe('1010100')
    expect(d.syndrome).toBe(7)
    expect(str(d.mS)).toBe('1101')
    expect(str(hamEncode(3, d.mS))).toBe('1010101')
    expect(str(d.m)).toBe('1011')
  })

  it('part 03: the toy falls in 6 tries; at most n + 1; Prange 2^142.8 and 2^456.3 patterns at t = 64', () => {
    const key = mcelieceKeygen(3, 1)
    expect(bruteForceAttack(key.Gpub, mcelieceEncrypt(key.Gpub, [1, 0, 1, 1], 4)).tries).toBe(6)
    expect(hammingParams(6).n + 1).toBe(64)
    const { k } = mcelieceSizes(CLASSIC_MCELIECE[0])
    expect(prangeLog2(3488, k, 64)).toBeCloseTo(142.8, 1)
    expect(patternsLog2(3488, 64)).toBeCloseTo(456.3, 1)
    expect(patternsLog2(768, 64)).toBeCloseTo(313.5, 1)
    expect(Math.round(prangeLog2(3488, k, 64))).toBe(143)
    expect(Math.round(patternsLog2(3488, 64))).toBe(456)
  })

  it('part 04: k = 2720, 261,120 and 96 bytes; 220 and 11 times ML-KEM-768; 1,357,824 for 8192128; Niederreiter toy 3 bits', () => {
    const z = mcelieceSizes(CLASSIC_MCELIECE[0])
    expect(z).toEqual({ k: 2720, pkBytes: 261120, ctBytes: 96 })
    const ek = SIZES.kem.find((x) => x.id === 'mlkem768-ek').bytes
    const ct = SIZES.kem.find((x) => x.id === 'mlkem768-ct').bytes
    expect(ek).toBe(1184)
    expect(ct).toBe(1088)
    expect(Math.round(z.pkBytes / ek)).toBe(221)
    expect(Math.floor(z.pkBytes / ek)).toBe(220)
    expect(Math.round(ct / z.ctBytes)).toBe(11)
    expect(mcelieceSizes(CLASSIC_MCELIECE[3])).toEqual({ k: 6528, pkBytes: 1357824, ctBytes: 208 })
    expect(Math.max(...CLASSIC_MCELIECE.map((p) => mcelieceSizes(p).ctBytes))).toBeLessThan(210)
    expect(niederreiterBits(3)).toBe(3)
  })

  it('part 05: Pay Bob 10 digests to 01011111; 8,192 and 16,384 bytes', () => {
    expect(str(digestBits('Pay Bob 10'))).toBe('01011111')
    expect(lamportSizes()).toEqual({ sigBytes: 8192, pkBytes: 16384 })
  })

  it('part 06: rows 1, 6, 7, 8 differ; 1/16; Pay Mallory 41; 1/256 and Pay Mallory 276; 128, 64, 32, 8', () => {
    const a = digestBits('Pay Bob 10')
    const b = digestBits('Pay Bob 20')
    expect(str(b)).toBe('11011000')
    expect(a.map((x, i) => (x !== b[i] ? i + 1 : null)).filter(Boolean)).toEqual([1, 6, 7, 8])
    const key = lamportKeygen(1)
    expect(forgeableFraction(revealed(key, ['Pay Bob 10', 'Pay Bob 20']))).toBe(1 / 16)
    expect(forge(revealed(key, ['Pay Bob 10', 'Pay Bob 20'])).msg).toBe('Pay Mallory 41')
    expect(forgeableFraction(revealed(key, ['Pay Bob 10']))).toBe(1 / 256)
    expect(forge(revealed(key, ['Pay Bob 10'])).msg).toBe('Pay Mallory 276')
    expect([2, 3, 4, 6].map((s) => constrainedAfter(256, s))).toEqual([128, 64, 32, 8])
  })

  it('part 07: w = 16 gives 64 + 3 = 67 chains, 2,144 bytes, 1,005 hashes; w = 256 gives 34, 1,088, 8,670', () => {
    const p = wotsParams(16)
    expect([p.len1, p.len2, p.len, p.sigBytes, p.keygenHashes]).toEqual([64, 3, 67, 2144, 1005])
    expect(Math.floor(Math.log2(64 * 15) / 4) + 1).toBe(3)
    const q = wotsParams(256)
    expect([q.len, q.sigBytes, q.keygenHashes]).toEqual([34, 1088, 8670])
  })

  it('part 08: leaf 5 path 984a2755, 14ad473a, 25976b81 to root 72305523; 1,024 at 2,468 bytes; 1,048,576 at 2,788; 7,856 is about 3.2 times', () => {
    const lv = toyLeaves(3)
    expect(short(merkleRoot(lv))).toBe('72305523')
    expect(authPath(lv, 5).map(short)).toEqual(['984a2755', '14ad473a', '25976b81'])
    expect(merkleSchemeSizes(10)).toEqual({ signatures: 1024, pathBytes: 320, sigBytes: 2468, pkBytes: 32 })
    expect(merkleSchemeSizes(20)).toMatchObject({ signatures: 1048576, sigBytes: 2788 })
    expect(SLH_DSA[0].sigBytes).toBe(7856)
    expect(SLH_DSA[0].sigBytes / merkleSchemeSizes(10).sigBytes).toBeCloseTo(3.2, 1)
    expect(merkleSchemeSizes(3).signatures).toBe(8)
  })

  it('the guided experiments quote the lab', () => {
    const steps = json().guided_experiments.map((e) => e.steps.join(' '))
    expect(steps[0]).toContain(`${toyKeyBits(3).full} bits`)
    expect(steps[0]).toContain(`${toyKeyBits(4).full} bits`)
    expect(steps[0]).toContain(`${fmt(toyKeyBits(6).full)} bits`)
    expect(steps[2]).toContain(`${fmt(merkleSchemeSizes(3).sigBytes)} bytes`)
    expect(steps[2]).toContain(`${fmt(merkleSchemeSizes(10).sigBytes)} bytes`)
    expect(merkleSchemeSizes(10).sigBytes - merkleSchemeSizes(3).sigBytes).toBe(224)
  })
})
