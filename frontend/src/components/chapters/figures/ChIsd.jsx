import { useState } from 'react'
import { prangeLog2, patternsLog2 } from '../../../lib/pqc/codeHash.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - how much work decoding takes without the secret.
 *
 * For a code of length n = 3488 over GF(2^12) (k = n − 12t), log₂ of the
 * number of weight-t error patterns (the naive search) and of Prange's
 * expected number of guesses, against t. The dotted line marks 128, the
 * size of an AES-128 key search, for scale.
 */

const W = 300
const H = 170
const N = 3488
const M = 12

export default function ChIsd() {
  const [t, setT] = useState(64)
  const k = (tt) => N - M * tt
  const s = scales({ W, H, padL: 34, x0: 8, x1: 128, y0: 0, y1: 500 })
  const pr = prangeLog2(N, k(t), t)
  const pt = patternsLog2(N, t)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Errors t" value={t} min={8} max={128} step={4} onChange={setT} aria="Number of errors t" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`At t = ${t}: about 2 to the ${pt.toFixed(0)} error patterns, and Prange's method needs about 2 to the ${pr.toFixed(0)} guesses.`}>
        <Axes s={s} xTicks={[8, 32, 64, 96, 128]} yTicks={[0, 128, 250, 500]} xLabel="errors t" yLabel="log₂ of work" />
        <line x1={s.left} y1={s.sy(128)} x2={s.right} y2={s.sy(128)} stroke="var(--border-strong)" strokeDasharray="2 3" />
        <path d={path((x) => patternsLog2(N, Math.round(x)), 8, 128, s.sx, s.sy, 120)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d={path((x) => prangeLog2(N, k(Math.round(x)), Math.round(x)), 8, 128, s.sx, s.sy, 120)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(t)} y1={s.top} x2={s.sx(t)} y2={s.bottom} stroke="var(--border-strong)" />
        <circle cx={s.sx(t)} cy={s.sy(pr)} r="3" fill="var(--signal)" />
        <text x={s.left + 4} y={s.sy(128) - 3} fontSize="8" fill="var(--text-muted)">128</text>
        <text x={s.right - 2} y={s.top + 10} fontSize="8" textAnchor="end" fill="var(--text-secondary)">all patterns (dashed)</text>
        <text x={s.right - 2} y={s.top + 21} fontSize="8" textAnchor="end" fill="var(--ch-accent)">Prange</text>
      </svg>
      <p className="fig-dm-readout">
        <span>k = <b>{k(t)}</b></span>
        <span>Patterns: <b>2<sup>{pt.toFixed(1)}</sup></b></span>
        <span>Prange: <b>2<sup>{pr.toFixed(1)}</sup></b> guesses</span>
      </p>
      <SettledReadout text={`t = ${t}: Prange needs about 2 to the ${pr.toFixed(1)} guesses.`} />
    </div>
  )
}
