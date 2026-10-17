import { useState } from 'react'
import { circuitOf, run } from './registerMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the phase is there, and looking straight at it shows nothing.
 *
 * This is the obstacle the whole algorithm exists to get around, and it is
 * worth making the reader watch it fail once. Take the eigenvector, apply U as
 * many times as you like, and measure. The answer is |1⟩ every time, at 100
 * percent, for every phase. Nothing about phi reaches the counter.
 *
 * The reason is chapter 1's: a phase in front of the whole state is global,
 * and the Born rule squares it away. e^(2 pi i phi) has magnitude 1, so the
 * probabilities are untouched.
 *
 * The right hand column is the fix, in its smallest form. Put one extra qubit
 * in |+⟩ and let U act only on the |1⟩ branch of it. Now the phase sits
 * between two branches of one state rather than in front of all of it, and a
 * Hadamard turns that difference into a probability. Both columns are real
 * simulations of the circuits named underneath them, which is why the left one
 * can be trusted when it refuses to move.
 */
const PHASES = [0, 1 / 8, 1 / 4, 1 / 3, 1 / 2, 3 / 4]

export default function InvisiblePhase() {
  const [pick, setPick] = useState(2)
  const [power, setPower] = useState(1)
  const phi = PHASES[pick]
  const theta = 2 * Math.PI * phi * power

  // Left: the eigenvector on its own, hit with U^power.
  const alone = run(circuitOf(1, [['X', 0], ['RZ', [0], [], theta]]))
  const aloneOne = alone.statevector[1]
  const aloneProb = aloneOne.re * aloneOne.re + aloneOne.im * aloneOne.im

  // Right: one control in |+⟩, a controlled-U^power, then a Hadamard.
  const withControl = run(circuitOf(2, [
    ['X', 1],
    ['H', 0],
    ['CP', [1], [0], theta],
    ['H', 0],
  ]))
  const controlOne = [1, 3].reduce((sum, i) => {
    const amp = withControl.statevector[i]
    return sum + amp.re * amp.re + amp.im * amp.im
  }, 0)

  return (
    <div className="fig11-panel">
      <div className="fig11-chips" role="group" aria-label="Which phase">
        {PHASES.map((p, i) => (
          <button
            key={p}
            type="button"
            className={`fig11-chip${i === pick ? ' is-active' : ''}`}
            onClick={() => setPick(i)}
          >
            phi = {p.toFixed(4)}
          </button>
        ))}
      </div>

      <label className="fig11-slider">
        <span>Applications of U: <b>{power}</b></span>
        <input
          type="range"
          min="1"
          max="8"
          value={power}
          onChange={(e) => setPower(Number(e.target.value))}
          aria-valuetext={`${power} ${power === 1 ? 'application' : 'applications'} of U`}
        />
      </label>

      <SettledReadout text={`${power} applications of U: eigenvector reads 1 with ${(aloneProb * 100).toFixed(1)} percent; control reads 1 with ${(controlOne * 100).toFixed(1)} percent.`} />

      <div className="fig-qpe-two">
        <div className="fig-qpe-side">
          <p className="fig11-label">Measure the eigenvector itself</p>
          <div className="fig-qpe-meter">
            <span className="fig-qpe-meter-fill is-flat" style={{ width: `${aloneProb * 100}%` }} />
          </div>
          <p className="fig11-note">
            P(read 1) = <b>{(aloneProb * 100).toFixed(1)}%</b>. Circuit: X to make the
            eigenvector, then a Z rotation of {power} x 2 pi phi, which is the
            phase gate U up to a factor in front.
          </p>
          <p className="fig11-verdict is-warn">
            It does not move. Change phi, change the power, it stays at 100
            percent, because the phase is in front of the whole state and
            squaring removes it.
          </p>
        </div>

        <div className="fig-qpe-side">
          <p className="fig11-label">Measure a control qubit instead</p>
          <div className="fig-qpe-meter">
            <span className="fig-qpe-meter-fill" style={{ width: `${controlOne * 100}%` }} />
          </div>
          <p className="fig11-note">
            P(control reads 1) = <b>{(controlOne * 100).toFixed(1)}%</b>. Circuit: X on the
            eigenstate, H, controlled-P, H.
          </p>
          <p className="fig11-verdict is-on">
            This one answers. The value is sin squared of pi times {power} phi,
            so the reading changes the moment phi does.
          </p>
        </div>
      </div>

      <p className="fig11-note">
        Same phase, same gate, two places to point the detector. The difference
        is not the physics, it is whether the phase is global or relative. Part
        03 takes the right hand circuit apart and shows why the eigenvector
        comes out of it untouched.
      </p>
    </div>
  )
}
