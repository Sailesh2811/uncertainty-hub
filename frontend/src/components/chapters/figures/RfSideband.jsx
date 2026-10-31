import { useState } from 'react'
import { PLAN, sidebands, sidebandPowers, corrected, gainFromDb, BENCH_MIXER, calibrate } from '../../../lib/lab/rf.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { db, num } from './rfShared.js'

/**
 * Fig. - The output spectrum of an IQ mixer.
 *
 * The LO at 5.9 GHz, an IF tone of 100 MHz on I and Q, and the two sidebands
 * it can make: the wanted one at 6.0 GHz and the image at 5.8 GHz, drawn in
 * dB relative to the wanted tone (dBc). Three mixers: ideal, the bench mixer
 * with 0.5 dB of gain imbalance and 4° of phase skew (image at −26.9 dBc),
 * and the same mixer after the coarse-grid correction (−53.3 dBc). The LO
 * leakage itself is left out.
 */

const W = 300
const H = 170
const FLOOR = -70

export default function RfSideband() {
  const [k, setK] = useState('bench')
  const g = gainFromDb(BENCH_MIXER.gDb)
  const cal = calibrate(g, BENCH_MIXER.deltaDeg)
  const r = k === 'ideal'
    ? sidebandPowers(1, 0)
    : k === 'bench'
      ? sidebandPowers(g, BENCH_MIXER.deltaDeg)
      : corrected(g, BENCH_MIXER.deltaDeg, cal.cg, cal.cPhi)
  const hasImage = Number.isFinite(r.irrDb)
  const imageDbc = hasImage ? -r.irrDb : FLOOR
  const sb = sidebands(PLAN)
  const left = 34
  const right = W - 10
  const top = 10
  const bottom = H - 30
  const sx = lin(5.7, 6.1, left, right)
  const sy = lin(FLOOR, 0, bottom, top)
  const imageTop = sy(Math.max(FLOOR, imageDbc))
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips
          label="Mixer"
          options={[{ value: 'ideal', label: 'Ideal' }, { value: 'bench', label: 'Bench mixer' }, { value: 'fixed', label: 'Corrected' }]}
          value={k}
          onChange={setK}
        />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Wanted tone at ${num(sb.wanted, 1)} GHz at 0 dBc; image at ${num(sb.image, 1)} GHz ${hasImage ? `at ${num(imageDbc, 1)} dBc` : 'absent'}.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0, -20, -40, -60].map((v) => (
          <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{num(v, 0)}</text>
        ))}
        {[5.8, 5.9, 6.0].map((v) => (
          <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{num(v, 1)}</text>
        ))}
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">power (dBc)</text>
        <text x={right} y={bottom + 24} fontSize="8" textAnchor="end" fill="var(--text-secondary)">frequency (GHz)</text>
        <line x1={sx(PLAN.loGHz)} y1={top + 20} x2={sx(PLAN.loGHz)} y2={bottom} stroke="var(--border-strong)" strokeDasharray="3 3" />
        <text x={sx(PLAN.loGHz)} y={top + 16} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">LO</text>
        <rect x={sx(sb.wanted) - 6} y={sy(0)} width="12" height={bottom - sy(0)} fill="var(--ch-accent, var(--accent))" />
        <text x={sx(sb.wanted) + 10} y={sy(0) + 8} fontSize="8" fill="var(--text-secondary)">wanted</text>
        {hasImage && <rect x={sx(sb.image) - 6} y={imageTop} width="12" height={bottom - imageTop} fill="var(--text-muted)" />}
        <text x={sx(sb.image) - 10} y={hasImage ? imageTop - 3 : bottom - 4} fontSize="8" textAnchor="end" fill="var(--text-secondary)">image</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Wanted: <b>{num(sb.wanted, 1)} GHz</b></span>
        <span>Image: <b>{num(sb.image, 1)} GHz</b></span>
        <span>Image rejection: <b>{db(r.irrDb)}</b></span>
      </p>
    </div>
  )
}
