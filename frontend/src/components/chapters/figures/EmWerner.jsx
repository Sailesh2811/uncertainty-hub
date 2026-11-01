import { useState } from 'react'
import {
  werner, concurrence, fidelityPhiPlus, chshMax, witnessValue, WERNER_ENTANGLED, WERNER_CHSH, WERNER_LOCAL_MODEL,
} from '../../../lib/info/entanglementMeasures.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { scales, svgStyle, path } from './deShared.js'

/**
 * Fig. - the Werner pair and its three thresholds.
 *
 * v |Φ+⟩⟨Φ+| + (1 − v) I/4. Solid: the concurrence max(0, (3v − 1)/2).
 * Dashed: S/2√2, the largest CHSH value scaled so the local limit 2 sits at
 * 1/√2. Marks: v = 1/3, where entanglement starts; v = 1/2, up to which
 * Werner's local model explains every projective measurement; v = 1/√2,
 * where the CHSH inequality starts to fail.
 */

const W = 280
const H = 170
const s = scales({ W, H, x0: 0, x1: 1, y0: 0, y1: 1 })
const cCurve = path((v) => Math.max(0, (3 * v - 1) / 2), 0, 1, s.sx, s.sy, 100)
const sCurve = path((v) => v, 0, 1, s.sx, s.sy, 2)
const MARKS = [
  { v: WERNER_ENTANGLED, t: '1/3' },
  { v: WERNER_LOCAL_MODEL, t: '1/2' },
  { v: WERNER_CHSH, t: '1/√2' },
]

function verdict(v) {
  if (v <= WERNER_ENTANGLED + 1e-9) return 'separable'
  if (v <= WERNER_CHSH + 1e-9) return 'entangled, no CHSH violation'
  return 'entangled, violates CHSH'
}

export default function EmWerner() {
  const [v, setV] = useState(0.6)
  const rho = werner(v)
  const C = concurrence(rho)
  const F = fidelityPhiPlus(rho)
  const S = chshMax(rho)
  const Wv = witnessValue(rho)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>v</span>
          <input type="range" min="0" max="1" step="0.05" value={v} onChange={(e) => setV(Number(e.target.value))}
            aria-label="Werner visibility" aria-valuetext={v.toFixed(2)} />
          <b>{v.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Werner pair at visibility ${v.toFixed(2)}: concurrence ${C.toFixed(3)}, largest CHSH value ${S.toFixed(3)}, ${verdict(v)}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="v" />
        {MARKS.map((m) => (
          <g key={m.t}>
            <line x1={s.sx(m.v)} y1={s.top} x2={s.sx(m.v)} y2={s.bottom} stroke="var(--border-strong)" strokeDasharray="2 3" />
            <text x={s.sx(m.v)} y={s.top + 8} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{m.t}</text>
          </g>
        ))}
        <line x1={s.left} y1={s.sy(WERNER_CHSH)} x2={s.right} y2={s.sy(WERNER_CHSH)} stroke="var(--border)" />
        <path d={sCurve} fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="5 3" />
        <path d={cCurve} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(v)} y1={s.top} x2={s.sx(v)} y2={s.bottom} stroke="var(--signal)" strokeWidth="1.5" />
        <text x={s.right - 2} y={s.sy(0.86)} fontSize="8" textAnchor="end" fill="var(--text-secondary)">S/2√2</text>
        <text x={s.right - 2} y={s.sy(0.62)} fontSize="8" textAnchor="end" fill="var(--ch-accent-text)">C</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Concurrence: <b>{C.toFixed(3)}</b></span>
        <span>Fidelity F: <b>{F.toFixed(3)}</b></span>
        <span>Witness ½ − F: <b>{Wv < -5e-4 ? '−' : ''}{Math.abs(Wv).toFixed(3)}</b></span>
        <span>Largest S: <b>{S.toFixed(3)}</b></span>
        <span>Verdict: <b>{verdict(v)}</b></span>
      </p>
      <SettledReadout text={`Visibility ${v.toFixed(2)}: concurrence ${C.toFixed(3)}, largest CHSH ${S.toFixed(3)}, ${verdict(v)}.`} />
    </div>
  )
}
