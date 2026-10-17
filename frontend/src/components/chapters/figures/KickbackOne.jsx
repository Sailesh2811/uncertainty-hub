import { useState } from 'react'
import { countingProbs, kickedPhases } from './qpe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the whole algorithm, at n = 1.
 *
 * A one qubit counting register is the smallest thing that deserves the name
 * phase estimation, and it is worth building because every part of the full
 * circuit is already present: a Hadamard to open, one controlled-U, a
 * Hadamard to close. On one qubit the inverse transform is just that closing
 * Hadamard, which is a useful thing to have seen before part 06 claims the
 * general case.
 *
 * There are two readings on screen and the pair is the point. The dial is
 * where the control ended up after the kickback, taken from the simulator's
 * own reduced state: it sits on the equator at angle phi, so its probabilities
 * are still fifty fifty and nothing is measurable yet. The bars underneath are
 * what the closing Hadamard turns that angle into.
 *
 * Sweep phi and watch the two disagree about what is happening. The dial turns
 * smoothly all the way round. The bars swing from certain 0 to certain 1 and
 * back, and at phi = 0.25 and 0.75 they are level, which is the sharpest way
 * to see that one counting qubit buys exactly one bit.
 */
export default function KickbackOne() {
  const [phi, setPhi] = useState(0.125)

  const probs = countingProbs(phi, 1)
  const [control] = kickedPhases(phi, 1)
  const bit = probs[1].p > probs[0].p ? 1 : 0
  const decided = Math.abs(probs[1].p - probs[0].p) > 1e-6

  return (
    <div className="fig11-panel">
      <label className="fig11-slider">
        <span>phi = <b>{phi.toFixed(3)}</b> of a turn</span>
        <input
          type="range"
          min="0"
          max="0.999"
          step="0.001"
          value={phi}
          onChange={(e) => setPhi(Number(e.target.value))}
          aria-valuetext={`phi ${phi.toFixed(3)} of a turn`}
        />
      </label>

      <div className="fig-qpe-two">
        <div className="fig-qpe-side">
          <p className="fig11-label">The control, after the controlled-U</p>
          <svg viewBox="-60 -60 120 120" className="fig-qpe-dial" role="img" aria-label="Control qubit phase">
            <circle className="fig-qpe-dial-ring" cx="0" cy="0" r="46" />
            <line className="fig-qpe-dial-axis" x1="-52" y1="0" x2="52" y2="0" />
            <line className="fig-qpe-dial-axis" x1="0" y1="-52" x2="0" y2="52" />
            <line
              className="fig-qpe-dial-hand"
              x1="0"
              y1="0"
              x2={(Math.cos(control.turns * 2 * Math.PI) * 44).toFixed(2)}
              y2={(-Math.sin(control.turns * 2 * Math.PI) * 44).toFixed(2)}
            />
            <circle className="fig-qpe-dial-pin" cx="0" cy="0" r="3" />
          </svg>
          <p className="fig11-note">
            Angle on the equator: <b>{control.turns.toFixed(3)}</b> turns. Length of the
            vector: {control.radius.toFixed(3)}, so the qubit is still pure and
            still fifty fifty on a plain measurement.
          </p>
        </div>

        <div className="fig-qpe-side">
          <p className="fig11-label">After the closing Hadamard</p>
          <div className="fig-qpe-bars is-pair">
            {probs.map(({ k, p }) => (
              <div className="fig-qpe-bar-col" key={k}>
                <div className="fig-qpe-bar-track">
                  <span
                    className={`fig-qpe-bar${k === bit && decided ? ' is-peak' : ''}`}
                    style={{ height: `${p * 100}%` }}
                  />
                </div>
                <span className="fig-qpe-bar-tick">{k}</span>
              </div>
            ))}
          </div>
          <p className="fig11-note">
            P(0) = <b>{(probs[0].p * 100).toFixed(1)}%</b>, P(1) = <b>{(probs[1].p * 100).toFixed(1)}%</b>.
          </p>
        </div>
      </div>

      <dl className="fig11-readout">
        <div>
          <dt>Eigenstate qubit</dt>
          <dd>Still |1⟩, exactly as it went in</dd>
        </div>
        <div>
          <dt>Phase written on the control</dt>
          <dd className="is-key">{control.turns.toFixed(3)} turns, which is phi</dd>
        </div>
        <div>
          <dt>Bit the register reports</dt>
          <dd className={decided ? 'is-key' : 'is-bad'}>{decided ? bit : 'a coin toss'}</dd>
        </div>
      </dl>
      <SettledReadout text={`phi ${phi.toFixed(3)}: P(0) ${(probs[0].p * 100).toFixed(1)} percent, P(1) ${(probs[1].p * 100).toFixed(1)} percent. ${decided ? `The bit reads ${bit}.` : 'A coin toss.'}`} />

      <p className={`fig11-verdict${decided ? ' is-on' : ' is-warn'}`}>
        {decided
          ? `One counting qubit answers one question: is phi nearer 0 or nearer 0.5? Here it says ${bit}, with ${(Math.max(probs[0].p, probs[1].p) * 100).toFixed(1)} percent confidence.`
          : 'At phi = 0.25 and phi = 0.75 the two bars are level. The single bit is exactly undecided, because phi sits halfway between the only two values one qubit can hold.'}
      </p>

      <p className="fig11-note">
        Notice what was spent. The eigenvector was needed, it was used, and it
        came back unchanged, so the same copy can be handed to the next counting
        qubit. Part 04 does exactly that.
      </p>
    </div>
  )
}
