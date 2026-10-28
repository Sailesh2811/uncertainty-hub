import { useMemo, useState } from 'react'
import { porterThomasRun, porterThomasTail } from '../../../lib/quantum/complexityClasses.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - Porter-Thomas statistics of a random circuit.
 *
 * The bars are the histogram of y = 2^n p over all 2^n outputs of one seeded
 * random circuit (the brickwork of lib/research/rcsXeb.js, read through
 * porterThomasRun). The dashed curve is the exponential law e^(−y). Shallow
 * circuits pile probability on a few strings; deep ones spread it out the way
 * the law says, which is the anticoncentration the hardness argument needs.
 */

const NS = [6, 8, 10, 12]
const W = 300
const H = 160
const PAD = 30
const YMAX = 6
const DMAX = 1.1

export default function CcPorterThomas() {
  const [n, setN] = useState(12)
  const [depth, setDepth] = useState(20)
  const r = useMemo(() => porterThomasRun(n, depth, 1), [n, depth])
  const { centers, observed, theory, width } = r.hist
  const sx = (y) => PAD + ((W - PAD - 10) * y) / YMAX
  const sy = (d) => H - PAD - ((H - PAD - 12) * Math.min(d, DMAX)) / DMAX
  const bw = sx(width) - sx(0)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Qubits n">
          {NS.map((v) => (
            <button key={v} type="button" className={`fig-dm-chip${n === v ? ' is-on' : ''}`} aria-pressed={n === v} onClick={() => setN(v)}>n = {v}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Depth</span>
          <input type="range" min="1" max="20" step="1" value={depth} onChange={(e) => setDepth(Number(e.target.value))}
            aria-label="Circuit depth" aria-valuetext={String(depth)} />
          <b>{depth}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ width: '100%', maxWidth: '22rem', display: 'block', margin: '0 auto' }}
        aria-label={`Histogram of 2 to the n times p for ${n} qubits at depth ${depth}, against e to the minus y. Fraction above 2: ${r.above2.toFixed(3)}; the law gives 0.135.`}>
        <line x1={PAD} y1={H - PAD} x2={W - 10} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={12} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {Array.from(centers, (c, i) => (
          <rect key={i} x={sx(c - width / 2) + 0.5} y={sy(observed[i])} width={Math.max(0, bw - 1)} height={H - PAD - sy(observed[i])}
            fill="var(--ch-accent)" opacity="0.75" />
        ))}
        <polyline fill="none" stroke="var(--text-primary)" strokeWidth="1.5" strokeDasharray="4 3"
          points={Array.from(centers, (c, i) => `${sx(c)},${sy(theory[i])}`).join(' ')} />
        {[0, 1, 2, 4, 6].map((t) => (
          <text key={t} x={sx(t)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        {[0, 0.5, 1].map((t) => (
          <text key={t} x={PAD - 4} y={sy(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={(W + PAD) / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">y = 2ⁿ p</text>
        <text x={W - 12} y={24} fontSize="9" textAnchor="end" fill="var(--text-muted)">dashed: e<tspan dy="-4" fontSize="7">−y</tspan></text>
      </svg>

      <p className="fig-dm-readout">
        <span>Fraction with 2ⁿ p &gt; 2 <b>{r.above2.toFixed(3)}</b> (law {porterThomasTail(2).toFixed(3)})</span>
        <span>Fraction &gt; 1 <b>{r.above1.toFixed(3)}</b> (law {porterThomasTail(1).toFixed(3)})</span>
        <span>2ⁿ Σp² <b>{r.Z.toFixed(3)}</b> (law 2)</span>
      </p>
      <SettledReadout text={`${n} qubits, depth ${depth}: ${r.above1.toFixed(3)} of outputs have 2 to the n times p above 1, against 0.368 for the law; the second moment is ${r.Z.toFixed(3)} against 2.`} />
    </div>
  )
}
