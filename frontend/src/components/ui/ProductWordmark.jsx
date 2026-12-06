import { PRODUCT_NAME } from '../../lib/branding.js'

/**
 * The Uncertainty Hub wordmark, drawn to sit beside the Qaulium AI logo
 * (BrandWordmark.jsx) as one family.
 *
 * The company logo is a wide, rounded, single-weight geometric: a capital,
 * then lower case, strokes cut square, bowls built from one radius. The
 * product name used to be set in the heavy condensed billing face next to it,
 * so the lockup read as two brands. These letters are built to the logo's own
 * measurements, taken off `qaulium-wordmark.png` (79 units tall): cap top at
 * 2, x-height top at 34, baseline at 77, stroke 11, about 12 between letters
 * and 39 between words. Drawn in the same 79-unit box, so giving both marks
 * the same CSS height puts them on one baseline at one weight.
 *
 * Each glyph is a centre-line path stroked at the logo's weight in
 * `currentColor`, so the mark takes the ink of whatever it sits in, like the
 * logo's mask does. The `y` hangs below the box (overflow is visible) rather
 * than growing it, which would shrink every other letter against the logo.
 *
 * It is a picture of words, so it carries the name as its accessible label
 * (WCAG 1.1.1), and voice control can still say what it sees.
 */

const STROKE = 11
const GAP = 12
const SPACE = 39

// [centre-line width, path]. x runs from 0 at the left stem's centre line.
const G = {
  U: [52, 'M0 2V49.5A22 22 0 0 0 22 71.5H30A22 22 0 0 0 52 49.5V2'],
  H: [52, 'M0 2V77M52 2V77M0 39.5H52'],
  n: [50, 'M0 77V59.5A20 20 0 0 1 20 39.5H30A20 20 0 0 1 50 59.5V77'],
  u: [50, 'M0 34V51.5A20 20 0 0 0 20 71.5H30A20 20 0 0 0 50 51.5V34'],
  c: [46, 'M46 39.5H16A16 16 0 0 0 16 71.5H46'],
  e: [50, 'M0 55.5H50A16 16 0 0 0 34 39.5H16A16 16 0 0 0 0 55.5A16 16 0 0 0 16 71.5H47'],
  r: [30, 'M0 77V57.5A18 18 0 0 1 18 39.5H30'],
  t: [34, 'M10 14V55.5A16 16 0 0 0 26 71.5H34M-5.5 39.5H34'],
  a: [50, 'M50 77V55.5A16 16 0 0 0 34 39.5H16A16 16 0 0 0 16 71.5H50'],
  i: [0, 'M0 34V77', { cx: 0, cy: 14, r: 7 }],
  y: [50, 'M0 34V51.5A20 20 0 0 0 20 71.5H50M50 34V77A16 16 0 0 1 34 93H8'],
  b: [50, 'M0 2V55.5A16 16 0 0 0 16 71.5H34A16 16 0 0 0 34 39.5H0'],
}

function layout(text) {
  const glyphs = []
  let x = STROKE / 2
  for (const ch of text) {
    if (ch === ' ') { x += SPACE - GAP; continue }
    const g = G[ch]
    if (!g) continue
    glyphs.push({ ch, x, d: g[1], dot: g[2] })
    x += g[0] + STROKE + GAP
  }
  return { glyphs, width: x - GAP - STROKE / 2 }
}

const MARK = layout(PRODUCT_NAME)

/** @param {{ className?: string }} props */
export default function ProductWordmark({ className = '' }) {
  return (
    <svg
      className={`product-wordmark ${className}`.trim()}
      viewBox={`0 0 ${MARK.width} 79`}
      role="img"
      aria-label={PRODUCT_NAME}
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE}
      strokeLinejoin="round"
    >
      {MARK.glyphs.map((g, i) => (
        <g key={i} transform={`translate(${g.x} 0)`}>
          <path d={g.d} />
          {g.dot && <circle cx={g.dot.cx} cy={g.dot.cy} r={g.dot.r} fill="currentColor" stroke="none" />}
        </g>
      ))}
    </svg>
  )
}
