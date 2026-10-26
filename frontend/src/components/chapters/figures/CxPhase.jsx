import { useState } from 'react'
import { relativePhaseState, withGlobalPhase, outcomeProbs, plusProb, add, fmt, fmtC } from '../../../lib/toolkit/complexNumbers.js'
import { CxAxes, CxArrow } from './CxPlaneKit.jsx'
import { svgStyle, SIZE } from './cxPlaneUtils.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - global phase against relative phase.
 *
 * The state has two amplitudes, α = e^{iθ}/√2 and β = e^{iθ}e^{iφ}/√2. The
 * global phase θ turns both arrows together; the relative phase φ turns β
 * alone. The bars are three probabilities: |α|², |β|², and |α + β|²/2, the
 * one a measurement after a Hadamard gate reads. Only φ moves any bar.
 */

const R = 1.2

export default function CxPhase() {
  const [theta, setTheta] = useState(0)
  const [phi, setPhi] = useState(0)
  const amps = withGlobalPhase(relativePhaseState(phi), theta)
  const [alpha, beta] = amps
  const [p0, p1] = outcomeProbs(amps)
  const pp = plusProb(amps)
  const bars = [
    { k: '|α|²', v: p0 },
    { k: '|β|²', v: p1 },
    { k: '|α + β|²/2', v: pp },
  ]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Global phase θ</span>
          <input type="range" min="0" max="360" step="15" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Global phase theta" aria-valuetext={`${theta} degrees`} />
          <b>{theta}°</b>
        </label>
        <label className="fig-dm-slider">
          <span>Relative phase φ</span>
          <input type="range" min="0" max="360" step="15" value={phi} onChange={(e) => setPhi(Number(e.target.value))}
            aria-label="Relative phase phi" aria-valuetext={`${phi} degrees`} />
          <b>{phi}°</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} style={svgStyle('14rem')} role="img"
        aria-label={`alpha is ${fmtC(alpha)} and beta is ${fmtC(beta)}. The probabilities are ${fmt(p0)}, ${fmt(p1)} and ${fmt(pp)}.`}>
        <CxAxes R={R} unitCircle ticks={false} />
        <CxArrow R={R} to={alpha} label="α" />
        <CxArrow R={R} to={beta} color="var(--text-secondary)" label="β" />
        <CxArrow R={R} from={alpha} to={add(alpha, beta)} color="var(--text-muted)" width={1.2} dashed />
      </svg>

      <div className="fig-dm-eigs">
        {bars.map(({ k, v }) => (
          <div key={k} className="fig-dm-eig">
            <span className="fig-dm-eig-key">{k}</span>
            <span className="fig-dm-eig-track">
              <span className="fig-dm-eig-fill" style={{ width: `${v * 100}%`, left: 0 }} />
            </span>
            <b>{fmt(v)}</b>
          </div>
        ))}
      </div>

      <p className="fig-dm-readout">
        <span>α = <b>{fmtC(alpha)}</b></span>
        <span>β = <b>{fmtC(beta)}</b></span>
      </p>
      <SettledReadout text={`Global phase ${theta}, relative phase ${phi} degrees: probabilities ${fmt(p0)}, ${fmt(p1)} and ${fmt(pp)}.`} />
    </div>
  )
}
