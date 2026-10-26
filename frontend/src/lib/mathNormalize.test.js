/**
 * normalizeToLatex — repairing the notation in lesson JSON before KaTeX sees it.
 *
 * The content was authored as a mix of Unicode maths, mojibake left by a bad
 * encoding round-trip, and half-written LaTeX. This function is what makes it
 * renderable. Its failure mode is not a crash: it is a formula that renders
 * cleanly and says something different from what the author wrote, which is
 * the one kind of bug a reader has no way to detect.
 */

import { describe, expect, it } from 'vitest'
import { KATEX_MACROS, normalizeToLatex } from './mathNormalize.js'

describe('input handling', () => {
  it('returns an empty string for nothing', () => {
    expect(normalizeToLatex('')).toBe('')
    expect(normalizeToLatex(null)).toBe('')
    expect(normalizeToLatex(undefined)).toBe('')
  })

  it('leaves plain LaTeX alone', () => {
    expect(normalizeToLatex('\\alpha + \\beta')).toBe('\\alpha + \\beta')
  })
})

describe('Unicode maths', () => {
  it('converts Greek letters', () => {
    expect(normalizeToLatex('α + β')).toBe('\\alpha  + \\beta')
    expect(normalizeToLatex('θ')).toBe('\\theta')
  })

  it('converts operators and relations', () => {
    expect(normalizeToLatex('A ⊗ B')).toContain('\\otimes')
    expect(normalizeToLatex('x ≈ y')).toContain('\\approx')
    expect(normalizeToLatex('a ≤ b')).toContain('\\le')
  })

  it('converts sub- and superscripts', () => {
    expect(normalizeToLatex('q₀')).toBe('q_0')
    expect(normalizeToLatex('2ⁿ'.replace('ⁿ', '²'))).toBe('2^2')
  })

  it('repairs mojibake left by a bad encoding round-trip', () => {
    // "Î±" is UTF-8 alpha read as Latin-1. It is all over the lesson JSON.
    expect(normalizeToLatex('Î±')).toBe('\\alpha')
    expect(normalizeToLatex('âŠ—')).toBe('\\otimes')
  })
})

describe('bra-ket notation', () => {
  it('rewrites a pipe-and-rangle ket into the \\ket macro', () => {
    expect(normalizeToLatex('|0\\rangle')).toBe('\\ket{0}')
    expect(normalizeToLatex('|ψ⟩')).toBe('\\ket{\\psi}')
  })

  it('rewrites a bra', () => {
    // The trailing space is the macro-name delimiter the replacement table
    // adds; LaTeX ignores it, so it is asserted rather than trimmed away.
    expect(normalizeToLatex('⟨ψ|')).toBe('\\bra{\\psi }')
  })

  it('ships the macros KaTeX needs to render what it produced', () => {
    // The output above is only valid because these are passed to KaTeX; a
    // renderer that forgets them shows a red \ket everywhere.
    expect(KATEX_MACROS['\\ket']).toContain('\\rangle')
    expect(KATEX_MACROS['\\bra']).toContain('\\langle')
  })
})

describe('fractions', () => {
  it('converts a simple slash into a fraction', () => {
    expect(normalizeToLatex('a/b')).toBe('\\frac{a}{b}')
  })

  it('keeps an exponent inside the denominator', () => {
    // The regression the source comments call out: stopping at the base turned
    // pi/2^{k-1} into (pi/2)^{k-1}, which is a different number.
    expect(normalizeToLatex('π/2^{k-1}')).toBe('\\frac{\\pi}{2^{k-1}}')
    expect(normalizeToLatex('N/2^n')).toBe('\\frac{N}{2^n}')
  })

  it('never takes an exponent as the numerator', () => {
    // |α|^2/2 rendered as |α|^{2/2} and 2^n/2 as 2^{n/2}, different numbers.
    expect(normalizeToLatex(String.raw`e^{-|\alpha|^2/2}`)).toBe(String.raw`e^{-|\alpha|^2/2}`)
    expect(normalizeToLatex('2^n/2')).toBe('2^n/2')
    expect(normalizeToLatex('x^12/3')).toBe('x^12/3')
    expect(normalizeToLatex('p_k/2')).toBe('p_k/2')
  })

  it('converts a radical denominator', () => {
    expect(normalizeToLatex('1/√2')).toBe('\\frac{1}{\\sqrt{2}}')
  })

  it('converts a parenthesised numerator over a radical', () => {
    expect(normalizeToLatex('(|0⟩ + |1⟩)/√2')).toBe('\\frac{\\ket{0}  + \\ket{1}}{\\sqrt{2}}')
  })
})

describe('functions and matrices', () => {
  it('escapes trig function names so they set upright', () => {
    expect(normalizeToLatex('cos(θ/2)')).toContain('\\cos(')
    expect(normalizeToLatex('sin(x)')).toContain('\\sin(')
  })

  it('does not double-escape an already-escaped function', () => {
    expect(normalizeToLatex('\\cos(x)')).not.toContain('\\\\cos')
  })

  it('converts a nested-array literal into a bmatrix', () => {
    const latex = normalizeToLatex('[[1, 0], [0, -1]]')

    expect(latex).toContain('\\begin{bmatrix}')
    expect(latex).toContain('1 & 0')
    expect(latex).toContain('\\\\')
    expect(latex).toContain('\\end{bmatrix}')
  })
})

describe('Bell state labels', () => {
  it('lifts a trailing sign into a superscript', () => {
    // "Φ+" is the name of a state, not Phi plus something.
    expect(normalizeToLatex('Φ+')).toBe('\\Phi^{+}')
    expect(normalizeToLatex('Ψ-')).toBe('\\Psi^{-}')
  })
})

describe('HTML entities', () => {
  it('decodes the entities lessonContent.js escaped on the way in', () => {
    // renderProseWithMath escapes braces and angle brackets so MDX will not
    // read them as markup; they have to come back before KaTeX runs.
    expect(normalizeToLatex('\\frac&#123;1&#125;&#123;2&#125;')).toBe('\\frac{1}{2}')
    expect(normalizeToLatex('a &lt; b')).toContain('<')
  })
})
