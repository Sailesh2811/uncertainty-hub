import { normalizeQuantumText } from './quantumText.js'

export const KATEX_MACROS = {
  '\\ket': '\\left|#1\\right\\rangle',
  '\\bra': '\\left\\langle#1\\right|',
  '\\braket': '\\left\\langle#1\\middle|#2\\right\\rangle',
}

const LATEX_REPLACEMENTS = [
  ['→', '\\to'],
  ['â†’', '\\to'],
  ['√', '\\sqrt'],
  ['âˆš', '\\sqrt'],
  ['⊗', '\\otimes'],
  ['âŠ—', '\\otimes'],
  ['⊕', '\\oplus'],
  ['⊖', '\\ominus'],
  ['≈', '\\approx'],
  ['≅', '\\cong'],
  ['≡', '\\equiv'],
  ['∈', '\\in'],
  ['∉', '\\notin'],
  ['∝', '\\propto'],
  ['∞', '\\infty'],
  ['∓', '\\mp'],
  ['³', '^3'],
  ['â‚‚', '_2'],
  ['â‚ƒ', '_3'],
  ['₀', '_0'],
  ['₁', '_1'],
  ['₂', '_2'],
  ['₃', '_3'],
  ['₄', '_4'],
  ['₅', '_5'],
  ['₆', '_6'],
  ['₇', '_7'],
  ['₈', '_8'],
  ['₉', '_9'],
  ['∏', '\\prod'],
  ['⟨', '\\langle'],
  ['âŸ¨', '\\langle'],
  ['⟩', '\\rangle'],
  ['âŸ©', '\\rangle'],
  ['â‚€', '_0'],
  ['â‚', '_1'],
  ['²', '^2'],
  ['Â²', '^2'],
  ['α', '\\alpha'],
  ['Î±', '\\alpha'],
  ['β', '\\beta'],
  ['Î²', '\\beta'],
  ['γ', '\\gamma'],
  ['Î³', '\\gamma'],
  ['δ', '\\delta'],
  ['Î´', '\\delta'],
  ['ψ', '\\psi'],
  ['Ïˆ', '\\psi'],
  ['Φ', '\\Phi'],
  ['Î¦', '\\Phi'],
  ['Ψ', '\\Psi'],
  ['Î¨', '\\Psi'],
  ['π', '\\pi'],
  ['Σ', '\\sum'],
  ['∑', '\\sum'],
  ['∫', '\\int'],
  ['±', '\\pm'],
  ['≠', '\\neq'],
  ['†', '\\dagger'],
  ['−', '-'],
  ['âˆ’', '-'],
  ['×', '\\times'],
  ['Ã—', '\\times'],
  ['·', '\\cdot'],
  ['Â·', '\\cdot'],
  ['θ', '\\theta'],
  ['φ', '\\phi'],
  ['Φ', '\\Phi'],
  ['Ψ', '\\Psi'],
  ['π', '\\pi'],
  ['∂', '\\partial'],
  ['∇', '\\nabla'],
  ['≤', '\\le'],
  ['≥', '\\ge'],
]

export function normalizeToLatex(value) {
  let text = normalizeQuantumText(value)
  if (!text) return ''

  LATEX_REPLACEMENTS.forEach(([from, to]) => {
    // Multi-letter commands (e.g. \pi, \otimes, \cdot) need a trailing space so
    // they don't glue to a following letter and become an undefined control
    // sequence: "2πi" must become "2\pi i", never "2\pii".
    // \sqrt is excluded: it has dedicated wrapping below that consumes the
    // immediately following token, so it must stay glued to its argument.
    const replacement = /^\\[a-zA-Z]+$/.test(to) && to !== '\\sqrt' ? `${to} ` : to
    text = text.split(from).join(replacement)
  })

  // Parenthesised scripts must use braces, otherwise KaTeX only applies the
  // script to the "(" and the rest spills onto the baseline: a^(r/2) renders as
  // a^( r/2). Convert a^(r/2) -> a^{r/2} and x_(i) -> x_{i} so the whole group
  // is typeset as the exponent/subscript.
  text = text.replace(/([\^_])\(([^()]*)\)/g, '$1{$2}')

  // Matrices: convert [[a,b], [c,d]] into \begin{bmatrix} ... \end{bmatrix}
  text = text.replace(/\[\s*\[(.*?)\]\s*\]/g, (match, inner) => {
    const rows = inner.split(/\s*\]\s*,\s*\[\s*/)
    const latexRows = rows.map(row => row.split(/\s*,\s*/).join(' & '))
    return `\\begin{bmatrix} ${latexRows.join(' \\\\ ')} \\end{bmatrix}`
  })

  // Inner product ⟨a|b⟩ -> \braket{a}{b}. Folding it into a pipe-free macro (no
  // literal | or \rangle left) means the ket/bra/abs passes below cannot grab
  // its delimiters and re-mangle it — which is exactly how |⟨k|ψ⟩|² used to
  // break. Must run before those passes. The [^|⟨⟩] guards keep a three-part
  // sandwich ⟨ψ|P|ψ⟩ out of this rule so it falls through to bra + ket instead.
  text = text.replace(/\\langle\s*([^|⟨⟩]+?)\s*\|\s*([^|⟨⟩]+?)\s*\\rangle/g, '\\braket{$1}{$2}')
  // |⟨a|b⟩|² — give the magnitude bars proper height around the inner product.
  text = text.replace(/\|\s*(\\braket\{[^{}]*\}\{[^{}]*\})\s*\|/g, '\\left|$1\\right|')
  text = text.replace(/\|([^|]+?)\s*\\rangle/g, '\\ket{$1}')
  text = text.replace(/\\langle\s*([^|]+?)\|/g, '\\bra{$1}')
  text = text.replace(/\\Phi\s*([+-])/g, '\\Phi^{$1}')
  text = text.replace(/\\Psi\s*([+-])/g, '\\Psi^{$1}')
  // Wrap sqrt's argument before fractions run so "1/√2" sees \sqrt{2} as one atom.
  // Allow a decimal so "√0.8" becomes \sqrt{0.8}, not \sqrt{0}.8.
  text = text.replace(/\\sqrt\s*\(([^()]*)\)/g, '\\sqrt{$1}')
  text = text.replace(/\\sqrt\s*([A-Za-z0-9]+(?:\.[0-9]+)?)/g, '\\sqrt{$1}')

  text = convertFractions(text)

  text = text.replace(/\\to\s+([A-Za-z][A-Za-z\s-]*)$/g, (_, label) => `\\to \\text{${label.trim()}}`)
  text = text.replace(/\s+\/\s+/g, ' / ')

  return text
}

// A single "atom" that can sit on either side of a division slash: a \frac, a
// \sqrt group, a parenthesised group, a symbol (optionally with a braced
// script), or a number. Kept in sync on both sides of the slash so we only fold
// genuine "atom / atom" divisions into \frac and never touch a stray slash.
const FRACTION_ATOM =
  '(\\\\frac\\{[^{}]*\\}\\{[^{}]*\\}|\\\\sqrt\\{[^{}]*\\}|\\\\[A-Za-z]+|\\([^()]+\\)|[A-Za-z]+(?:\\^\\{[^{}]*\\}|_\\{[^{}]*\\})?|[0-9.]+)'
const FRACTION_RE = new RegExp(`${FRACTION_ATOM}\\s*/\\s*${FRACTION_ATOM}`, 'g')

// Strip one layer of wrapping parens so "(a+b)/c" becomes \frac{a+b}{c}, not
// \frac{(a+b)}{c}. KaTeX renders the fraction bar as the grouping, so the parens
// would be visual noise.
function stripWrappingParens(atom) {
  const trimmed = atom.trim()
  return /^\([^()]+\)$/.test(trimmed) ? trimmed.slice(1, -1).trim() : trimmed
}

// Turns inline slash divisions into proper stacked fractions so students read
// "½" instead of decoding "1/2". Runs twice to catch nested results, then drops
// redundant parens left around a now-stacked single fraction, e.g. (1/√2) → ½.
function convertFractions(text) {
  let next = text
  for (let pass = 0; pass < 2; pass += 1) {
    const replaced = next.replace(
      FRACTION_RE,
      (_, num, den) => `\\frac{${stripWrappingParens(num)}}{${stripWrappingParens(den)}}`,
    )
    if (replaced === next) break
    next = replaced
  }
  return next.replace(/\(\s*(\\frac\{[^{}]*\}\{[^{}]*\})\s*\)/g, '$1')
}
