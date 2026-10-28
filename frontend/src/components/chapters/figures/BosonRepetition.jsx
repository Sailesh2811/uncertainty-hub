import { useMemo, useState } from 'react'
import { catRepetition } from '../../../lib/quantum/bosonic.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. 8: a toy concatenation. d cat qubits in a repetition code against
 * phase flips, κt = 0.01 of loss per cycle. The repetition code suppresses
 * phase flips but does nothing for bit flips, which are modelled as
 * e^{−2|α|²} per cat per cycle and add d times. The total has a minimum in
 * |α|²: too small and bit flips win, too large and phase flips do.
 */

const W = 300
const H = 160
const L = 36
const R = 10
const T = 10
const B = 28
const XMAX = 10
const sx = (n) => L + (W - L - R) * (n / XMAX)
const sy = (p) => {
  const l = Math.max(-5, Math.log10(Math.max(p, 1e-12)))
  return T + (H - B - T) * (-l / 5)
}
const NS = Array.from({ length: 20 }, (_, i) => 0.5 * (i + 1))

export default function BosonRepetition() {
  const [d, setD] = useState(5)
  const rows = useMemo(() => NS.map((n) => catRepetition({ nbar: n, kappaT: 0.01, d })), [d])
  const best = rows.reduce((b, r, i) => (r.total < rows[b].total ? i : b), 0)
  const path = rows.map((r, i) => `${i ? 'L' : 'M'} ${sx(NS[i]).toFixed(1)} ${sy(r.total).toFixed(1)}`).join(' ')
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Repetition code length d">
          {[1, 3, 5, 7].map((v) => (
            <button key={v} type="button" className={`fig-dm-chip${d === v ? ' is-on' : ''}`} aria-pressed={d === v} onClick={() => setD(v)}>d = {v}</button>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`Repetition code of ${d} cats: lowest logical error ${rows[best].total.toExponential(2)} at |α|² ${NS[best]}.`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border)" />
        <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--border)" />
        {[0, -1, -2, -3, -4, -5].map((e) => (
          <text key={e} x={L - 4} y={sy(10 ** e) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{e === 0 ? '1' : `1e−${-e}`}</text>
        ))}
        {[0, 2, 4, 6, 8, 10].map((v) => (
          <text key={v} x={sx(v)} y={H - B + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <path d={path} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(NS[best])} cy={sy(rows[best].total)} r="4" fill="var(--ch-accent)" />
        <text x={sx(NS[best])} y={sy(rows[best].total) + 14} fontSize="8" textAnchor="middle" fill="var(--ch-accent-text)">best</text>
        <text x={(L + W) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">mean photon number |α|² per cat</text>
      </svg>
      <p className="fig-dm-readout">
        <span>best |α|² <b>{NS[best]}</b></span>
        <span>logical error there <b>{rows[best].total.toExponential(2).replace('-', '−')}</b></span>
        <span>one bare cat at the same |α|² <b>{rows[best].pZ.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`d ${d}: lowest logical error ${rows[best].total.toExponential(2)} at |α|² ${NS[best]}.`} />
    </div>
  )
}
