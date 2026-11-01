import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'
import { Pow10 } from './snShared.jsx'
import { fmt, linLog } from './qnShared.js'
import { plateauPoint, PLATEAU_NS, PLATEAU } from '../../../lib/ml/qnn.js'

/**
 * Fig. - the variance of one gradient over 200 random angle sets, against
 * the number of qubits, for circuits of RY rotations and CZ links. Deep
 * means 3n layers; shallow means 2. Global reads ⟨Z0 Z1 ... Z(n−1)⟩;
 * local reads ⟨Z0⟩. The log axis turns an exponential fall into a line.
 */

const W = 300
const H = 180
const SERIES = [
  { depth: 'deep', cost: 'global', label: 'deep, global', stroke: 'var(--ch-accent)', dash: '' },
  { depth: 'deep', cost: 'local', label: 'deep, local', stroke: 'var(--ch-accent)', dash: '4 3' },
  { depth: 'shallow', cost: 'global', label: 'shallow, global', stroke: 'var(--text-secondary)', dash: '' },
  { depth: 'shallow', cost: 'local', label: 'shallow, local', stroke: 'var(--text-secondary)', dash: '4 3' },
]

export default function QnPlateau() {
  const s = linLog({ W, H, x0: 1.6, x1: 6.4, y0: 0.01, y1: 1 })
  const pts = SERIES.map((r) => PLATEAU_NS.map((n) => [n, plateauPoint(n, r.depth, r.cost)]))
  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Gradient variance against qubits. ${SERIES.map((r, i) => `${r.label}: ${fmt(pts[i][0][1], 3)} at 2 qubits, ${fmt(pts[i][pts[i].length - 1][1], 4)} at 6`).join('; ')}.`}>
        <line x1={s.left} y1={s.bottom} x2={s.right} y2={s.bottom} stroke="var(--border-strong)" />
        <line x1={s.left} y1={s.top} x2={s.left} y2={s.bottom} stroke="var(--border-strong)" />
        {[-2, -1, 0].map((e) => <Pow10 key={e} x={s.left - 4} y={s.sy(10 ** e) + 3} e={e} anchor="end" />)}
        {PLATEAU_NS.map((n) => <text key={n} x={s.sx(n)} y={s.bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{n}</text>)}
        <text x={s.right} y={s.bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">qubits n</text>
        <text x={s.left + 4} y={s.top + 7} fontSize="8" fill="var(--text-secondary)">gradient variance</text>
        {SERIES.map((r, i) => (
          <g key={r.label}>
            <polyline fill="none" stroke={r.stroke} strokeWidth="2" strokeDasharray={r.dash}
              points={pts[i].map(([n, v]) => `${s.sx(n).toFixed(1)},${s.sy(v).toFixed(1)}`).join(' ')} />
            {pts[i].map(([n, v]) => <circle key={n} cx={s.sx(n)} cy={s.sy(v)} r="2.2" fill={r.stroke} />)}
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        {SERIES.map((r, i) => (
          <span key={r.label}>{r.label}: <b>{fmt(pts[i][0][1], 3)} → {fmt(pts[i][pts[i].length - 1][1], 4)}</b></span>
        ))}
      </p>
      <p className="fig-dm-readout"><span>Solid: global cost. Dashed: local cost. Accent: deep ({PLATEAU.samples} samples each). Grey: shallow.</span></p>
      <SettledReadout text="Gradient variance from 2 to 6 qubits for four circuit families." />
    </div>
  )
}
