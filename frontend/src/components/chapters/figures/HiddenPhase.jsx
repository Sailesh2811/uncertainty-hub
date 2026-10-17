import { useState } from 'react'
import { applyChannel, NAMED_STATES, probZero } from './noise.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the phase flip on |+>, read in two bases.
 *
 * Drag the error probability. The Z basis bars never move: the state's rz is
 * zero to begin with and stays zero, so P(0) is one half at every p. The X
 * basis bars do move, because a phase flip pushes rx from +1 toward -1, and
 * that is exactly the collapse of the coherence the chapter is naming.
 *
 * The point of the figure is that a histogram in the wrong basis lies about
 * whether the state is damaged. It is not that the measurement is broken.
 * The state has the same probability of reading 0 and 1 in the Z basis
 * because rz never changed, and it does not have the same properties in the
 * X basis because rx did.
 */

function Bars({ label, p0 }) {
  const p1 = 1 - p0
  return (
    <div className="fig-nm-bars">
      <p className="fig-nm-bars-title">{label}</p>
      {[p0, p1].map((v, i) => (
        <div className="fig-nm-bar" key={i}>
          <span className="fig-nm-bar-key">{i}</span>
          <span className="fig-nm-bar-track">
            <span className="fig-nm-bar-fill" style={{ width: `${v * 100}%` }} />
          </span>
          <span className="fig-nm-bar-val">{v.toFixed(2)}</span>
        </div>
      ))}
    </div>
  )
}

export default function HiddenPhase() {
  const [p, setP] = useState(0.5)
  const r = applyChannel('phase_flip', p, NAMED_STATES['|+>'])
  const pZ = probZero(r, 'Z')
  const pX = probZero(r, 'X')

  return (
    <div className="fig-nm-panel">
      <label className="fig-nm-slider">
        <span>Phase-flip probability on |+⟩</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={p}
          onChange={(e) => setP(Number(e.target.value))}
          aria-label="Phase-flip probability"
          aria-valuetext={`p ${p.toFixed(2)}`}
        />
        <b>{p.toFixed(2)}</b>
      </label>

      <div className="fig-nm-two">
        <Bars label="Z basis (0 vs 1)" p0={pZ} />
        <Bars label="X basis (+ vs −)" p0={pX} />
      </div>
      <SettledReadout text={`p ${p.toFixed(2)}: Z basis P(0) ${pZ.toFixed(2)}, X basis P(+) ${pX.toFixed(2)}.`} />

      <p className="fig-nm-note">
        Z basis: P(0) stays at <b>{pZ.toFixed(2)}</b> at every p. X basis: P(+)
        falls from 1 toward 0. Same state, same channel, two very different
        stories.
      </p>
    </div>
  )
}
