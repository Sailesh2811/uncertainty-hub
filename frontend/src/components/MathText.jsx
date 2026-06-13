import { BlockMath, InlineMath } from 'react-katex'
import 'katex/dist/katex.min.css'

import { normalizeQuantumText } from '../lib/quantumText.js'
import { KATEX_MACROS, normalizeToLatex } from '../lib/mathNormalize.js'

function repairLatex(value) {
  let text = normalizeToLatex(value)

  if (!text) return ''

  text = text
    .replaceAll('&#123;', '{')
    .replaceAll('&#125;', '}')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')

  text = text.replace(/\\ket\s*([A-Za-z0-9+-]+)/g, '\\ket{$1}')
  text = text.replace(/\\bra\s*([A-Za-z0-9+-]+)/g, '\\bra{$1}')

  text = text.replace(/\\begin\s*bmatrix/g, '\\begin{bmatrix}')
  text = text.replace(/\\end\s*bmatrix/g, '\\end{bmatrix}')

  // Note: ket/bra/braket conversion is handled entirely by normalizeToLatex
  // above. Re-running naive |…⟩ / ⟨…| passes here would re-break inner products
  // like |⟨k|ψ⟩|² that normalizeToLatex has already wrapped correctly.

  return text.trim()
}

function readableFallback(value) {
  let text = normalizeQuantumText(value)

  text = text
    .replaceAll('\\alpha', 'α')
    .replaceAll('\\beta', 'β')
    .replaceAll('\\gamma', 'γ')
    .replaceAll('\\delta', 'δ')
    .replaceAll('\\theta', 'θ')
    .replaceAll('\\phi', 'φ')
    .replaceAll('\\psi', 'ψ')
    .replaceAll('\\Psi', 'Ψ')
    .replaceAll('\\Phi', 'Φ')
    .replaceAll('\\rangle', '⟩')
    .replaceAll('\\langle', '⟨')
    .replaceAll('\\cos', 'cos')
    .replaceAll('\\sin', 'sin')
    .replaceAll('\\tan', 'tan')
    .replaceAll('\\quad', '   ')
    .replaceAll('\\,', '')
    .replaceAll('^2', '²')
    .replaceAll('^3', '³')

  text = text.replace(/e\^\{i\\phi\}/g, 'eⁱφ')
  text = text.replace(/e\^\{iφ\}/g, 'eⁱφ')
  text = text.replace(/e\^i\\phi/g, 'eⁱφ')
  text = text.replace(/e\^iφ/g, 'eⁱφ')

  text = text.replaceAll('{', '').replaceAll('}', '')

  text = text.replace(/eⁱφ(?=sin|cos|tan)/g, 'eⁱφ ')
  text = text.replace(/\s+/g, ' ').trim()

  return text
}

export default function MathText({
  value,
  block = false,
  className = '',
  style,
  fallbackClassName = '',
}) {
  const latex = repairLatex(value)
  if (!latex) return null

  const fallback = (
    <span className={fallbackClassName} style={style}>
      {readableFallback(value)}
    </span>
  )

  if (block) {
    return (
      <div className={className} style={style}>
        <BlockMath
          math={latex}
          macros={KATEX_MACROS}
          throwOnError={false}
          renderError={() => fallback}
        />
      </div>
    )
  }

  return (
    <span className={className} style={style}>
      <InlineMath
        math={latex}
        macros={KATEX_MACROS}
        throwOnError={false}
        renderError={() => fallback}
      />
    </span>
  )
}