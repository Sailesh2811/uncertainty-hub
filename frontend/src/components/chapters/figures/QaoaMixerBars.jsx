import { useMemo, useState } from 'react'
import { EDGE, probabilities } from './qaoa.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the mixer, turning phase into probability.
 *
 * Figure 3 left every probability at 25%. This figure adds the one thing
 * that was missing: exp(-i beta B), a rotation on every qubit that mixes each
 * amplitude with its neighbours. The two arrows that were spinning at
 * different rates in the last figure now interfere differently as they mix,
 * and that difference is what finally shows up as a probability a reader can
 * measure.
 *
 * Both angles are draggable so the shape of the effect can be explored
 * directly: gamma alone (beta = 0) still does nothing, beta alone (gamma = 0)
 * mixes but has no cut information to work with, and it takes both, in the
 * right combination, to push probability onto 01 and 10.
 */

const LABELS = ['00', '01', '10', '11']

export default function QaoaMixerBars() {
  const [gamma, setGamma] = useState(Math.PI * 0.75)
  const [beta, setBeta] = useState(Math.PI / 8)

  const probs = useMemo(() => {
    const rows = probabilities(EDGE, [gamma], [beta])
    return LABELS.map((label) => rows.find((r) => r.label === label))
  }, [gamma, beta])

  const cutMass = probs.filter((r) => r.cut === 1).reduce((t, r) => t + r.prob, 0)

  return (
    <div className="fig12-panel fig-qaoa-mixer">
      <div className="fig-qaoa-bars" role="img" aria-label="Probability of each of the four bitstrings after one full QAOA layer">
        {probs.map((r) => (
          <div key={r.label} className={`fig-qaoa-bar-col${r.cut === 1 ? ' is-cut' : ''}`}>
            <div className="fig-qaoa-bar-track">
              <div className="fig-qaoa-bar-fill" style={{ height: `${r.prob * 100}%` }} />
            </div>
            <span className="fig-qaoa-bar-value">{(r.prob * 100).toFixed(1)}%</span>
            <span className="fig-qaoa-bar-label">{r.label}</span>
          </div>
        ))}
      </div>

      <label className="fig12-slider">
        <span>gamma = <b>{gamma.toFixed(2)}</b> rad</span>
        <input type="range" min="0" max={(2 * Math.PI).toFixed(2)} step="0.01" value={gamma} onChange={(e) => setGamma(Number(e.target.value))} aria-valuetext={`gamma ${gamma.toFixed(2)} radians`} />
      </label>
      <label className="fig12-slider">
        <span>beta = <b>{beta.toFixed(2)}</b> rad</span>
        <input type="range" min="0" max={(Math.PI / 2).toFixed(2)} step="0.01" value={beta} onChange={(e) => setBeta(Number(e.target.value))} aria-valuetext={`beta ${beta.toFixed(2)} radians`} />
      </label>

      <p className={`fig12-verdict${cutMass > 0.5 ? ' is-on' : ''}`}>
        The two cut states together hold {(cutMass * 100).toFixed(1)}% of the
        probability. Set beta near pi/8 and gamma near 3pi/4 to watch it climb
        to essentially 100%, one layer's whole answer to a one-edge graph.
      </p>
      <SettledReadout text={`The two cut states hold ${(cutMass * 100).toFixed(1)} percent of the probability.`} />

      <p className="fig12-note">
        Set beta to 0 and gamma alone changes nothing, matching the last
        figure. Set gamma to 0 and the bars move a little from the mixer
        alone, but with no cut information in the state there is nothing for
        it to sort: it takes both layers, in the right combination, to prefer
        a cut state over an uncut one.
      </p>
    </div>
  )
}
