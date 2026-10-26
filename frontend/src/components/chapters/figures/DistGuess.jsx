import { useState } from 'react'
import { helstrom, successForAxis } from '../../../lib/quantum/densityMatrix.js'
import { blochOfState, rhoOfState, axisAt } from './distanceMeasures.js'
import DistStatePicker from './DistStatePicker.jsx'
import BlochDisc from './BlochDisc.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the guessing game. You are handed ρ or σ, each with probability 1/2,
 * and must say which after one measurement.
 *
 * Choose the two states and your own measurement axis α. Your rule is:
 * measure along α, guess ρ on +, σ on −. Its success rate is
 * ½ + n·(r − s)/4. The best rule, Helstrom's, measures along r − s and
 * succeeds with ½(1 + D), where D is the trace distance. Every number is from
 * lib/quantum/densityMatrix.js.
 */

export default function DistGuess() {
  const [a, setA] = useState({ theta: 0, len: 1 })
  const [b, setB] = useState({ theta: 90, len: 1 })
  const [alpha, setAlpha] = useState(0)
  const rho = rhoOfState(a)
  const sigma = rhoOfState(b)
  const best = helstrom(rho, sigma)
  const mine = successForAxis(rho, sigma, axisAt(alpha))
  const bestAxis = best.axis && Math.hypot(best.axis.x, best.axis.z) > 1e-9 ? best.axis : null

  return (
    <div className="fig-dm-panel">
      <DistStatePicker name="ρ" value={a} onChange={setA} />
      <DistStatePicker name="σ" value={b} onChange={setB} />
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Your axis α</span>
          <input type="range" min="0" max="355" step="5" value={alpha} onChange={(e) => setAlpha(Number(e.target.value))}
            aria-label="Your measurement axis alpha" aria-valuetext={`${alpha} degrees`} />
          <b>{alpha}°</b>
        </label>
      </div>

      <div className="fig-dm-outer">
        <BlochDisc
          label={`ρ and σ in the x-z slice, with your axis at ${alpha} degrees and the best axis`}
          points={[{ r: blochOfState(a), label: 'ρ' }, { r: blochOfState(b), label: 'σ', hollow: true }]}
          axes={[
            { n: axisAt(alpha), label: 'yours' },
            ...(bestAxis ? [{ n: bestAxis, label: 'best', strong: true }] : []),
          ]}
        />
        <div className="fig-dm-eigs" style={{ minWidth: '14rem' }}>
          {[{ k: 'Your rule', v: mine }, { k: 'Best rule', v: best.success }].map(({ k, v }) => (
            <div key={k} className="fig-dm-eig">
              <span className="fig-dm-eig-key">{k}</span>
              <span className="fig-dm-bar"><span style={{ width: `${v * 100}%` }} /></span>
              <b>{v.toFixed(3)}</b>
            </div>
          ))}
        </div>
      </div>

      <p className="fig-dm-readout">
        <span>Trace distance D: <b>{best.distance.toFixed(3)}</b></span>
        <span>Best success ½(1 + D): <b>{best.success.toFixed(3)}</b></span>
        <span>Your success: <b>{mine.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Trace distance ${best.distance.toFixed(3)}. The best rule succeeds with probability ${best.success.toFixed(3)}; measuring along ${alpha} degrees succeeds with ${mine.toFixed(3)}.`} />
    </div>
  )
}
