import { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'

/**
 * SvgFormula — real KaTeX typesetting inside an SVG <foreignObject>.
 *
 * The lesson heroes are SVG so anime.js can drive their geometry, but SVG <text>
 * can only flatten math to unicode (no fraction bars, radicals, matrices, or
 * properly stacked super/subscripts). This wraps a KaTeX render in a
 * <foreignObject> positioned in the host SVG's own user-unit coordinate system,
 * so a formula sits exactly where a <text> would and `fontSize` matches sibling
 * <text fontSize> values. Use it for anything with a fraction, radical, power,
 * or matrix; leave plain per-frame numbers as <text> (re-rendering KaTeX every
 * frame would be wasteful).
 *
 * Position with the box (x, y, width, height); the formula is centred inside it
 * both ways, so pick a box whose centre matches where you want the math to land.
 */
function katexHtml(tex, display) {
  try {
    return katex.renderToString(tex, {
      displayMode: display,
      throwOnError: false,
      strict: false,
      trust: true,
    })
  } catch {
    return ''
  }
}

export default function SvgFormula({
  x,
  y,
  width,
  height,
  tex,
  color = '#E2E8F0',
  fontSize = 18,
  weight = 400,
  align = 'center', // 'start' | 'center' | 'end'
  display = false,
}) {
  const html = useMemo(() => katexHtml(tex, display), [tex, display])
  const justify = align === 'start' ? 'flex-start' : align === 'end' ? 'flex-end' : 'center'
  return (
    <foreignObject x={x} y={y} width={width} height={height} style={{ overflow: 'visible' }}>
      <div
        xmlns="http://www.w3.org/1999/xhtml"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: justify,
          width: '100%',
          height: '100%',
          color,
          fontSize: `${fontSize}px`,
          fontWeight: weight,
          lineHeight: 1,
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </foreignObject>
  )
}
