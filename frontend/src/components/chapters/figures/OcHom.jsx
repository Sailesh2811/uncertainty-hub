import { useState } from 'react'
import { homCoincidence, homDipWidth } from '../../../lib/optics/coherence.js'
import { svgStyle, scales, path, signed } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './ocShared.js'

/**
 * Fig. - the Hong-Ou-Mandel dip: the chance that two photons leave a 50:50
 * beam splitter by different ports, against the delay between them.
 * Gaussian wavepackets of rms duration σ = 0.5 ps; D is how alike the
 * photons are in every other way.
 */

const W = 300
const H = 160
const SIGMA = 0.5

export default function OcHom() {
  const [D, setD] = useState(1)
  const s = scales({ W, H, x0: -2, x1: 2, y0: 0, y1: 0.55 })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Indistinguishability D" value={D} min={0} max={1} step={0.1} onChange={setD} aria="Indistinguishability D" show={(v) => v.toFixed(1)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Coincidence probability against delay. At zero delay ${fmt(homCoincidence(0, SIGMA, D), 3)}, far away 0.5. Dip full width ${fmt(homDipWidth(SIGMA), 3)} picoseconds.`}>
        <Axes s={s} xTicks={[-2, -1, 0, 1, 2]} yTicks={[0, 0.25, 0.5]} xLabel="delay (ps)" yLabel="P(coincidence)" fmtX={(v) => signed(v)} fmtY={(v) => v.toFixed(2)} />
        <path d={path((t) => homCoincidence(t, SIGMA, D), -2, 2, s.sx, s.sy, 300)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.left} y1={s.sy(0.25)} x2={s.right} y2={s.sy(0.25)} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={s.right} y={s.sy(0.25) - 3} fontSize="7.5" textAnchor="end" fill="var(--text-muted)">best a classical field can do</text>
      </svg>
      <p className="fig-dm-readout">
        <span>At zero delay: <b>{fmt(homCoincidence(0, SIGMA, D), 3)}</b></span>
        <span>Far from zero: <b>0.500</b></span>
        <span>Dip width: <b>{fmt(homDipWidth(SIGMA), 3)} ps</b></span>
      </p>
      <SettledReadout text={`Indistinguishability ${D.toFixed(1)}: coincidence probability at zero delay ${fmt(homCoincidence(0, SIGMA, D), 3)}.`} />
    </div>
  )
}
