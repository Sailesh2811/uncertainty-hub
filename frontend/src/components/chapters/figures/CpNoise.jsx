import { useState } from 'react'
import { depolarisedZ } from '../../../lib/programming/frameworks.js'
import { scales, path, svgStyle, signed } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - ⟨Z⟩ of |0⟩ after a depolarising channel of strength p.
 *
 * Both cirq.depolarize(p) and qml.DepolarizingChannel(p) apply X, Y or Z,
 * each with probability p/3, so both frameworks print 1 − 4p/3. The line is
 * that formula; the dot is the chosen p.
 */

const W = 280
const H = 150
const s = scales({ W, H, x0: 0, x1: 0.75, y0: 0, y1: 1.05, padL: 28, padB: 26 })

export default function CpNoise() {
  const [p, setP] = useState(0.1)
  const z = depolarisedZ(p)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="p" value={p} min={0} max={0.75} step={0.05} onChange={setP} aria="Depolarising strength p" show={(v) => v.toFixed(2)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Depolarising strength ${p.toFixed(2)} leaves ⟨Z⟩ = ${z.toFixed(4)}.`}>
        <Axes s={s} xTicks={[0, 0.25, 0.5, 0.75]} yTicks={[0, 0.5, 1]} fmtX={(v) => v.toFixed(2)} fmtY={(v) => signed(v, 1)} xLabel="p" yLabel="⟨Z⟩" />
        <path d={path(depolarisedZ, 0, 0.75, s.sx, s.sy, 20)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <circle cx={s.sx(p)} cy={s.sy(z)} r="4" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>⟨Z⟩ = 1 − 4p/3 = <b>{signed(z, 4)}</b></span>
      </p>
      <SettledReadout text={`p ${p.toFixed(2)}: ⟨Z⟩ ${z.toFixed(4)} in Cirq and in PennyLane.`} />
    </div>
  )
}
