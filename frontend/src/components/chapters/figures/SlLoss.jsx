import { useState } from 'react'
import { maxSurvivingDb, rFromDb, survivingDb } from '../../../lib/sensing/lightStates.js'
import { scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './slShared.js'

/**
 * Fig. - how much squeezing survives a loss.
 *
 * x axis: the fraction η of the light that reaches the detector. Curves: the
 * squeezing left, in dB, for 3, 6 and 10 dB injected. The dashed curve is
 * the ceiling 10 log10(1/(1 − η)) that even perfect squeezing cannot beat.
 * The marker follows the η slider on the 6 dB curve.
 */

const W = 300
const H = 160
const INJECTED = [3, 6, 10]

export default function SlLoss() {
  const [eta, setEta] = useState(0.6)
  const s = scales({ W, H, x0: 0, x1: 1, y0: 0, y1: 12 })
  const at6 = survivingDb(rFromDb(6), eta)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="η" value={eta} min={0.1} max={1} step={0.05} onChange={setEta} aria="Detection efficiency eta" show={(v) => v.toFixed(2)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
        aria-label={`At efficiency ${eta.toFixed(2)}, 6 decibels injected leaves ${fmt(at6)} decibels; the ceiling is ${fmt(maxSurvivingDb(eta))}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 3, 6, 9, 12]} xLabel="η, fraction kept" yLabel="squeezing left (dB)"
          fmtX={(v) => v.toFixed(1)} />
        <path d={path((e) => maxSurvivingDb(Math.min(e, 0.999)), 0, 0.94, s.sx, s.sy, 200, 0, 12)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
        {INJECTED.map((db) => (
          <g key={db}>
            <path d={path((e) => survivingDb(rFromDb(db), e), 0, 1, s.sx, s.sy)} fill="none"
              stroke={db === 6 ? 'var(--ch-accent)' : 'var(--text-secondary)'} strokeWidth={db === 6 ? 2 : 1.2} />
            <text x={s.sx(1) - 2} y={s.sy(db) - 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">{db} dB in</text>
          </g>
        ))}
        <circle cx={s.sx(eta)} cy={s.sy(at6)} r="3.5" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>6 dB in, left: <b>{fmt(at6)} dB</b></span>
        <span>10 dB in, left: <b>{fmt(survivingDb(rFromDb(10), eta))} dB</b></span>
        <span>Ceiling: <b>{eta >= 1 ? 'none' : `${fmt(maxSurvivingDb(eta))} dB`}</b></span>
      </p>
      <SettledReadout text={`Efficiency ${eta.toFixed(2)}: 6 decibels in leaves ${fmt(at6)}; ceiling ${eta >= 1 ? 'none' : fmt(maxSurvivingDb(eta))}.`} />
    </div>
  )
}
