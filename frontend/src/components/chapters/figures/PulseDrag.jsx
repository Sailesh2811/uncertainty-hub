import { useMemo, useState } from 'react'
import { dragSweep, FIRST_ORDER_BETA } from '../../../lib/quantum/pulses.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - gate error and leakage against the DRAG coefficient β.
 *
 * A Gaussian π pulse at α = −250 MHz with Q(t) = β Ω'(t)/α added on the
 * other phase. Both curves on a log scale. The error (frame-optimised average
 * gate infidelity) has its minimum next to β = −1/2; the leakage has its
 * minimum at β = −1, where the drive has a spectral zero on the 1 to 2
 * transition. The reader picks the gate time and moves β.
 */

const W = 300
const H = 160
const PAD = 30
const BMIN = -1.5
const BMAX = 0.5
const LOG_MIN = -10
const BETAS = Array.from({ length: 41 }, (_, i) => BMIN + ((BMAX - BMIN) * i) / 40)

export default function PulseDrag() {
  const [tg, setTg] = useState(20)
  const [beta, setBeta] = useState(-0.5)
  const sweep = useMemo(() => dragSweep({ alphaMHz: -250, tg, betas: BETAS }), [tg])
  const here = useMemo(() => dragSweep({ alphaMHz: -250, tg, betas: [beta] })[0], [tg, beta])
  const sx = (b) => PAD + ((W - 2 * PAD) * (b - BMIN)) / (BMAX - BMIN)
  const ly = (v) => { const l = Math.min(0, Math.max(LOG_MIN, Math.log10(Math.max(v, 1e-14)))); return 12 + (H - PAD - 12) * (l / LOG_MIN) }
  const line = (k) => sweep.map((r) => `${sx(r.beta).toFixed(1)},${ly(r[k]).toFixed(1)}`).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Gate time">
          {[10, 20].map((t) => (
            <button key={t} type="button" className={`fig-dm-chip${tg === t ? ' is-on' : ''}`} aria-pressed={tg === t} onClick={() => setTg(t)}>t<sub>g</sub> = {t} ns</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>DRAG β</span>
          <input type="range" min={BMIN} max={BMAX} step="0.05" value={beta} onChange={(e) => setBeta(Number(e.target.value))}
            aria-label="DRAG coefficient beta" aria-valuetext={beta.toFixed(2)} />
          <b>{beta < 0 ? `−${(-beta).toFixed(2)}` : beta.toFixed(2)}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 380, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`Gate error and leakage against beta at ${tg} ns. At beta ${beta.toFixed(2)} the error is ${here.error.toExponential(1)} and the leakage ${here.leakage.toExponential(1)}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={12} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        {[-2, -4, -6, -8, -10].map((l) => <text key={l} x={PAD - 3} y={ly(10 ** l) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">10<tspan dy="-3" fontSize="6">{`−${-l}`}</tspan></text>)}
        {[-1.5, -1, -0.5, 0, 0.5].map((b) => <text key={b} x={sx(b)} y={H - PAD + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{b < 0 ? `−${-b}` : b}</text>)}
        <text x={W / 2} y={H - 3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">β</text>
        <line x1={sx(FIRST_ORDER_BETA)} y1={12} x2={sx(FIRST_ORDER_BETA)} y2={H - PAD} stroke="var(--border-strong)" strokeDasharray="3 3" />
        <line x1={sx(-1)} y1={12} x2={sx(-1)} y2={H - PAD} stroke="var(--border-strong)" strokeDasharray="1 3" />
        <polyline points={line('error')} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <polyline points={line('leakage')} fill="none" stroke="var(--signal)" strokeWidth="1.6" strokeDasharray="5 3" />
        <circle cx={sx(beta)} cy={ly(here.error)} r="4" fill="var(--ch-accent)" />
        <circle cx={sx(beta)} cy={ly(here.leakage)} r="3.5" fill="var(--signal)" />
        <text x={W - PAD} y="20" fontSize="8" textAnchor="end" fill="var(--ch-accent-text)">solid: gate error</text>
        <text x={W - PAD} y="30" fontSize="8" textAnchor="end" fill="var(--signal)">dashed: leakage</text>
      </svg>
      <p className="fig-dm-readout">
        <span>error: <b>{here.error.toExponential(2)}</b></span>
        <span>leakage: <b>{here.leakage.toExponential(2)}</b></span>
      </p>
      <SettledReadout text={`Gate time ${tg} nanoseconds, beta ${beta.toFixed(2)}: error ${here.error.toExponential(2)}, leakage ${here.leakage.toExponential(2)}.`} />
    </div>
  )
}
