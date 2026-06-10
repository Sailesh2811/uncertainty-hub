import { normalizeQuantumText } from './quantumText.js'

export const KATEX_MACROS = {
  '\\ket': '\\left|#1\\right\\rangle',
  '\\bra': '\\left\\langle#1\\right|',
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
  ['₂', '_2'],
  ['₃', '_3'],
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

  // Matrices: convert [[a,b], [c,d]] into \begin{bmatrix} ... \end{bmatrix}
  text = text.replace(/\[\s*\[(.*?)\]\s*\]/g, (match, inner) => {
    const rows = inner.split(/\s*\]\s*,\s*\[\s*/)
    const latexRows = rows.map(row => row.split(/\s*,\s*/).join(' & '))
    return `\\begin{bmatrix} ${latexRows.join(' \\\\ ')} \\end{bmatrix}`
  })

  // Fractions: convert (A + B) / C into \frac{A}{C}
  text = text.replace(/\(([^)]+)\)\s*\/\s*([^\s+=\-]+)/g, '\\frac{$1}{$2}')

  text = text.replace(/\|([^|]+?)\s*\\rangle/g, '\\ket{$1}')
  text = text.replace(/\\langle\s*([^|]+?)\|/g, '\\bra{$1}')
  text = text.replace(/\\Phi\s*([+-])/g, '\\Phi^{$1}')
  text = text.replace(/\\Psi\s*([+-])/g, '\\Psi^{$1}')
  text = text.replace(/\\sqrt\s*([A-Za-z0-9]+)/g, '\\sqrt{$1}')
  text = text.replace(/\\to\s+([A-Za-z][A-Za-z\s-]*)$/g, (_, label) => `\\to \\text{${label.trim()}}`)
  text = text.replace(/\s+\/\s+/g, ' / ')

  return text
}
