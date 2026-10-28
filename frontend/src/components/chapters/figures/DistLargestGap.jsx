import { useState } from 'react'
import { traceDistance, probabilityOf, ketFromAngles, matAdd, matScale, spectrum } from '../../../lib/quantum/densityMatrix.js'
import { rhoOfState } from './distanceMeasures.js'
import DistStatePicker from './DistStatePicker.jsx'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the trace distance is the largest gap in probability that any
 * measurement outcome can show between the two states.
 *
 * Turn the measurement axis α. The two bars are the probabilities of the +
 * outcome for ρ and for σ, and the gap between them is printed. Over every
 * axis the largest gap is D = ½ Σ |λ| over the eigenvalues of ρ − σ, the
 * difference matrix drawn on the right.
 */

const rad = (d) => (d * Math.PI) / 180

export default function DistLargestGap() {
  const [a, setA] = useState({ theta: 0, len: 1 })
  const [b, setB] = useState({ theta: 0, len: 0 })
  const [alpha, setAlpha] = useState(0)
  const rho = rhoOfState(a)
  const sigma = rhoOfState(b)
  const phi = ketFromAngles(rad(alpha), 0)
  const pr = probabilityOf(rho, phi)
  const ps = probabilityOf(sigma, phi)
  const diff = matAdd(rho, matScale(sigma, -1))
  const [l1, l2] = spectrum(diff)
  const D = traceDistance(rho, sigma)

  return (
    <div className="fig-dm-panel">
      <DistStatePicker name="ρ" value={a} onChange={setA} />
      <DistStatePicker name="σ" value={b} onChange={setB} />
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Axis α</span>
          <input type="range" min="0" max="355" step="5" value={alpha} onChange={(e) => setAlpha(Number(e.target.value))}
            aria-label="Measurement axis alpha" aria-valuetext={`${alpha} degrees`} />
          <b>{alpha}°</b>
        </label>
      </div>

      <div className="fig-dm-outer">
        <div className="fig-dm-eigs" style={{ minWidth: '14rem' }}>
          {[{ k: 'P(+) for ρ', v: pr }, { k: 'P(+) for σ', v: ps }].map(({ k, v }) => (
            <div key={k} className="fig-dm-eig">
              <span className="fig-dm-eig-key">{k}</span>
              <span className="fig-dm-bar"><span style={{ width: `${v * 100}%` }} /></span>
              <b>{v.toFixed(3)}</b>
            </div>
          ))}
        </div>
        <DensityGrid rho={diff} title="ρ − σ" compact />
      </div>

      <p className="fig-dm-readout">
        <span>Gap at this axis: <b>{Math.abs(pr - ps).toFixed(3)}</b></span>
        <span>Eigenvalues of ρ − σ: <b>{l1.toFixed(3)}, {l2.toFixed(3)}</b></span>
        <span>D = ½ Σ |λ|: <b>{D.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`At ${alpha} degrees the two probabilities differ by ${Math.abs(pr - ps).toFixed(3)}. The largest possible gap is the trace distance, ${D.toFixed(3)}.`} />
    </div>
  )
}
