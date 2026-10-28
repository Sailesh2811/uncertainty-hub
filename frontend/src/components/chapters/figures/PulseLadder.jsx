import { useMemo, useState } from 'react'
import { gaussianAtTime, squareAtTime, LADDER_TIMES } from '../../../lib/quantum/pulses.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the third level, and leakage against gate time.
 *
 * Left: the transmon's lowest three levels. The drive couples 0 to 1 at
 * strength Ω and 1 to 2 at √2 Ω, and the 1 to 2 transition sits α away from
 * the drive. Right: leakage of a π pulse against its length, square and
 * Gaussian, computed with the three-level propagator, on a log scale.
 */

const ALPHAS = [-200, -250, -340]
const W = 250
const H = 160
const PAD = 30
const TMAX = 40
const LOG_MIN = -6

function curves(alphaMHz) {
  return LADDER_TIMES.map((tg) => ({ tg, ga: gaussianAtTime({ alphaMHz, tg }).leakage, sq: squareAtTime({ alphaMHz, tg }).leakage }))
}

export default function PulseLadder() {
  const [alpha, setAlpha] = useState(-250)
  const rows = useMemo(() => curves(alpha), [alpha])
  const sx = (t) => PAD + ((W - 2 * PAD) * (t - 5)) / (TMAX - 5)
  const ly = (v) => { const l = Math.min(0, Math.max(LOG_MIN, Math.log10(Math.max(v, 1e-12)))); return 12 + (H - PAD - 12) * (l / LOG_MIN) }
  const line = (k) => rows.map((r) => `${sx(r.tg).toFixed(1)},${ly(r[k]).toFixed(1)}`).join(' ')
  const at20 = rows.find((r) => r.tg === 20)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Anharmonicity">
          {ALPHAS.map((a) => (
            <button key={a} type="button" className={`fig-dm-chip${alpha === a ? ' is-on' : ''}`} aria-pressed={alpha === a} onClick={() => setAlpha(a)}>α = −{-a} MHz</button>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', alignItems: 'center' }}>
        <svg viewBox="0 0 130 150" role="img" style={{ maxWidth: 150, width: '100%', display: 'block', margin: '0 auto', flex: '0 0 auto' }}
          aria-label={`Three levels. The drive couples 0 to 1 with strength Omega and 1 to 2 with root 2 Omega, detuned by alpha ${alpha} MHz.`}>
          {[[130, '|0⟩'], [75, '|1⟩'], [30, '|2⟩']].map(([y, l]) => (
            <g key={l}>
              <line x1="20" x2="80" y1={y} y2={y} stroke="var(--text-primary)" strokeWidth="1.6" />
              <text x="86" y={y + 3} fontSize="9" fill="var(--text-secondary)">{l}</text>
            </g>
          ))}
          <line x1="20" x2="80" y1="20" y2="20" stroke="var(--border-strong)" strokeDasharray="3 3" />
          <text x="86" y="23" fontSize="7" fill="var(--text-muted)">no α</text>
          <line x1="40" y1="128" x2="40" y2="78" stroke="var(--ch-accent)" strokeWidth="2" />
          <text x="10" y="106" fontSize="8" fill="var(--ch-accent-text)">Ω</text>
          <line x1="60" y1="73" x2="60" y2="32" stroke="var(--signal)" strokeWidth="2" strokeDasharray="4 2" />
          <text x="63" y="56" fontSize="8" fill="var(--signal)">√2 Ω</text>
          <text x="100" y="40" fontSize="7" fill="var(--text-muted)">α</text>
        </svg>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 320, width: '100%', display: 'block', margin: '0 auto', flex: '1 1 220px' }}
          aria-label={`Leakage of a pi pulse against length at alpha ${alpha} MHz. At 20 ns: square ${at20.sq.toExponential(1)}, Gaussian ${at20.ga.toExponential(1)}.`}>
          <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
          <line x1={PAD} y1={12} x2={PAD} y2={H - PAD} stroke="var(--border)" />
          {[0, -2, -4, -6].map((l) => <text key={l} x={PAD - 3} y={ly(10 ** l) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{l === 0 ? '1' : <>10<tspan dy="-3" fontSize="6">{`−${-l}`}</tspan></>}</text>)}
          {[10, 20, 30, 40].map((t) => <text key={t} x={sx(t)} y={H - PAD + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
          <text x={W / 2} y={H - 3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">gate time (ns)</text>
          <polyline points={line('sq')} fill="none" stroke="var(--text-muted)" strokeWidth="1.6" />
          <polyline points={line('ga')} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
          {rows.map((r) => <circle key={r.tg} cx={sx(r.tg)} cy={ly(r.ga)} r="2.4" fill="var(--ch-accent)" />)}
          <text x={W - PAD} y={ly(at20.sq) - 5} fontSize="8" textAnchor="end" fill="var(--text-muted)">square</text>
          <text x={W - PAD} y={ly(rows[rows.length - 1].ga) - 5} fontSize="8" textAnchor="end" fill="var(--ch-accent-text)">Gaussian</text>
        </svg>
      </div>
      <p className="fig-dm-readout">
        <span>20 ns, square: <b>{at20.sq.toExponential(2)}</b></span>
        <span>20 ns, Gaussian: <b>{at20.ga.toExponential(2)}</b></span>
      </p>
      <SettledReadout text={`Anharmonicity ${alpha} megahertz. At 20 nanoseconds the square pulse leaks ${at20.sq.toExponential(2)} and the Gaussian ${at20.ga.toExponential(2)}.`} />
    </div>
  )
}
