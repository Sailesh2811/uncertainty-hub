import { useState } from 'react'
import { FIBRES, vNumber, V_CUTOFF, cutoffWavelength, modeCount, modeFieldDiameter } from '../../../lib/comm/fibres.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num, whole } from './nlShared.js'

/**
 * Fig. - The V number against wavelength.
 *
 * V = (2πa/λ) NA falls as the wavelength grows. Below the line V = 2.405 a
 * step-index fibre carries one mode. The single-mode preset crosses the line
 * at its cut-off wavelength; the multimode presets stay far above it.
 */

const LAMBDAS = [0.85, 1.31, 1.55]
const W = 280
const H = 160

export default function FbVNumber() {
  const [key, setKey] = useState('smf')
  const [lambda, setLambda] = useState(1.55)
  const f = FIBRES[key]
  const V = vNumber(f.a, lambda, f.NA)
  const single = V < V_CUTOFF
  const top = key === 'smf' ? 4 : Math.ceil(vNumber(f.a, 0.8, f.NA) / 10) * 10
  const s = scales({ W, H, padL: 26, padR: 10, padT: 8, padB: 26, x0: 0.8, x1: 1.7, y0: 0, y1: top })
  const lc = cutoffWavelength(f.a, f.NA)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Fibre" options={Object.entries(FIBRES).map(([k, v]) => ({ value: k, label: v.name }))} value={key} onChange={setKey} />
        <Chips label="Wavelength" options={LAMBDAS.map((l) => ({ value: l, label: `${Math.round(l * 1000)} nm` }))} value={lambda} onChange={setLambda} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`${f.name} at ${Math.round(lambda * 1000)} nanometres: V is ${num(V, 2)}, so it is ${single ? 'single-mode' : 'multimode'}.`}>
        <Axes s={s} xTicks={[0.8, 1.1, 1.4, 1.7]} fmtX={(t) => `${Math.round(t * 1000)}`} yTicks={[0, top / 2, top]} xLabel="λ (nm)" yLabel="V" />
        {V_CUTOFF < top && (
          <>
            <line x1={s.left} y1={s.sy(V_CUTOFF)} x2={s.right} y2={s.sy(V_CUTOFF)} stroke="var(--text-secondary)" strokeDasharray="4 3" />
            <text x={s.right} y={s.sy(V_CUTOFF) - 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">2.405</text>
          </>
        )}
        <path d={path((l) => vNumber(f.a, l, f.NA), 0.8, 1.7, s.sx, s.sy, 120, 0, top)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        {V <= top && <circle cx={s.sx(lambda)} cy={s.sy(V)} r="3.5" fill="var(--signal)" />}
      </svg>
      <p className="fig-dm-readout">
        <span>V: <b>{num(V, 2)}</b></span>
        <span><b>{single ? 'Single-mode' : `About ${whole(modeCount(V))} modes`}</b></span>
        <span>Cut-off wavelength: <b>{whole(lc * 1000)} nm</b></span>
        {single && <span>Mode field diameter: <b>{num(modeFieldDiameter(f.a, V), 1)} µm</b></span>}
      </p>
    </div>
  )
}
