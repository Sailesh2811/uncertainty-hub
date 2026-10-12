import { Children, Fragment } from 'react'

import { segmentInlineMath } from '../lib/quantumText.js'
import MathText from './MathText.jsx'

// Explicit LaTeX between dollar signs, as the research briefs write it. The
// opening `$` must be followed by a non-space and the closing one preceded by
// one and not followed by a digit, so a price such as "$5 and $10" stays prose.
const DELIMITED_MATH = /\$([^$\s](?:[^$]*[^$\s])?)\$(?!\d)/g

function renderString(value, keyPrefix) {
  // Delimited math is already LaTeX: hand it to KaTeX untouched (`raw`), and
  // leave only the prose between spans to the word-by-word heuristic, which
  // would otherwise split a formula at its spaces and print the dollars.
  if (value.includes('$')) {
    const out = []
    let last = 0
    let n = 0
    for (const match of value.matchAll(DELIMITED_MATH)) {
      if (match.index > last) out.push(...renderPlain(value.slice(last, match.index), `${keyPrefix}-${n}`))
      out.push(<MathText key={`${keyPrefix}-tex-${n}`} value={match[1]} raw />)
      last = match.index + match[0].length
      n += 1
    }
    if (n) {
      if (last < value.length) out.push(...renderPlain(value.slice(last), `${keyPrefix}-${n}`))
      return out
    }
  }
  return renderPlain(value, keyPrefix)
}

function renderPlain(value, keyPrefix) {
  const leadingSpace = value.match(/^\s+/)?.[0] || ''
  const trailingSpace = value.match(/\s+$/)?.[0] || ''
  const normalizedValue = value.trim()

  if (!normalizedValue) return [value]

  const rendered = segmentInlineMath(normalizedValue).map((segment, index) => (
    segment.type === 'math'
      ? <MathText key={`${keyPrefix}-math-${index}`} value={segment.value} />
      : <Fragment key={`${keyPrefix}-text-${index}`}>{segment.value}</Fragment>
  ))

  return [
    leadingSpace && <Fragment key={`${keyPrefix}-leading`}>{leadingSpace}</Fragment>,
    ...rendered,
    trailingSpace && <Fragment key={`${keyPrefix}-trailing`}>{trailingSpace}</Fragment>,
  ].filter(Boolean)
}

export function MathContent({ children, value }) {
  const content = value ?? children

  return Children.map(content, (child, index) => {
    if (typeof child === 'string' || typeof child === 'number') {
      return renderString(String(child), `segment-${index}`)
    }

    return child
  })
}

export default function RichMathText({
  as: Component = 'span',
  children,
  value,
  ...props
}) {
  return (
    <Component {...props}>
      <MathContent value={value}>{children}</MathContent>
    </Component>
  )
}
