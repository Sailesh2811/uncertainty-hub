import { useState } from 'react'
import { bscCapacity, hammingBitError, repetitionError } from '../../../lib/info/coding.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { Pow10 } from './snShared.jsx'
import { scales, svgStyle } from './deShared.js'

/**
 * Fig. - rate against decoded bit error for codes on one BSC.
 *
 * Accent dots: repetition codes of length 1, 3, 5, 7 and 9 (rate 1/n, error
 * from majority vote). Cyan dot: the Hamming [7,4] code (rate 4/7). The
 * dashed line is the capacity 1 − h(p). The error axis is a log scale from
 * 10^−6 to 1. Repetition pushes the error down only by driving the rate to
 * zero; the theorem promises any error at any rate left of the line.
 */

const W = 280
const H = 160
const LO = -6
const s = scales({ W, H, padL: 34, x0: 0, x1: 1, y0: LO, y1: 0 })
const lg = (v) => Math.max(LO, Math.log10(Math.max(v, 1e-12)))
const REPS = [1, 3, 5, 7, 9]

export default function CcRateError() {
  const [p, setP] = useState(0.1)
  const C = bscCapacity(p)
  const ham = hammingBitError(p)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Flip p" value={p} min={0.01} max={0.3} step={0.01} onChange={setP} aria="Flip probability" show={(v) => v.toFixed(2)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`At flip probability ${p.toFixed(2)}: capacity ${C.toFixed(3)}. Repetition 3 error ${repetitionError(3, p).toExponential(2)}, Hamming error ${ham.toExponential(2)}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} xLabel="rate R, bits per use" fmtX={(v) => v.toFixed(1)} />
        {[0, -2, -4, -6].map((e) => <Pow10 key={e} x={s.left - 4} y={s.sy(e) + 3} e={e === 0 ? '0' : `−${-e}`} anchor="end" />)}
        <line x1={s.sx(C)} x2={s.sx(C)} y1={s.top} y2={s.bottom} stroke="var(--text-muted)" strokeDasharray="3 3" />
        <text x={s.sx(C) + 3} y={s.top + 8} fontSize="8" fill="var(--text-secondary)">C</text>
        {REPS.map((n) => (
          <g key={n}>
            <circle cx={s.sx(1 / n)} cy={s.sy(lg(repetitionError(n, p)))} r="3.5" fill="var(--ch-accent)" />
            <text x={s.sx(1 / n) + 5} y={s.sy(lg(repetitionError(n, p))) - 3} fontSize="7" fill="var(--text-muted)">{`R${n}`}</text>
          </g>
        ))}
        <circle cx={s.sx(4 / 7)} cy={s.sy(lg(ham))} r="4" fill="var(--signal)" />
        <text x={s.sx(4 / 7) + 5} y={s.sy(lg(ham)) - 3} fontSize="7" fill="var(--signal)">H74</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Capacity: <b>{C.toFixed(3)}</b></span>
        <span>Repetition 3: <b>{repetitionError(3, p).toPrecision(3)}</b></span>
        <span>Hamming [7,4]: <b>{ham.toPrecision(3)}</b></span>
      </p>
      <SettledReadout text={`p ${p.toFixed(2)}: capacity ${C.toFixed(3)}, repetition 3 error ${repetitionError(3, p).toPrecision(3)}, Hamming error ${ham.toPrecision(3)}.`} />
    </div>
  )
}
