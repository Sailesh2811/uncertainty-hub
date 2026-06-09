import { BlockMath, InlineMath } from 'react-katex'

import 'katex/dist/katex.min.css'
import { normalizeQuantumText } from '../lib/quantumText.js'
import { KATEX_MACROS, normalizeToLatex } from '../lib/mathNormalize.js'

export default function MathText({
  value,
  block = false,
  className = '',
  style,
  fallbackClassName = '',
}) {
  const latex = normalizeToLatex(value)
  if (!latex) return null

  const fallback = (
    <span className={fallbackClassName} style={style}>
      {normalizeQuantumText(value)}
    </span>
  )

  if (block) {
    return (
      <div className={className} style={style}>
        <BlockMath math={latex} macros={KATEX_MACROS} renderError={() => fallback} />
      </div>
    )
  }

  return (
    <span className={className} style={style}>
      <InlineMath math={latex} macros={KATEX_MACROS} renderError={() => fallback} />
    </span>
  )
}
