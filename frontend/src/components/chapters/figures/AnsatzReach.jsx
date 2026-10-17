import { useMemo, useState } from 'react'
import { ANSATZE, GROUND, GROUND_ANGLE, ansatzById, energyOf } from './vqe.js'

/**
 * Fig. — what an ansatz can reach, and what happens when it cannot reach the
 * answer.
 *
 * The word ansatz makes this sound like a technical choice. It is not. The
 * circuit fixes the set of states that can ever be prepared, and the optimiser
 * can only choose from inside that set. If the ground state is not in it, then
 * the best answer the algorithm can return is wrong, and nothing about the run
 * says so: the energy still falls, the optimiser still converges, and the
 * number it reports is still a valid upper bound.
 *
 * Two one-parameter families make that concrete without any hand waving.
 * Ry(theta)|0> sweeps the circle of the Bloch sphere that the ground state of
 * H = Z + 0.6 X sits on, so it reaches it exactly. Rx(theta)|0> sweeps a
 * different circle on which <X> is zero everywhere, so the X term contributes
 * nothing at any angle and the family bottoms out at -1.000 against a true
 * answer of -1.166.
 *
 * The energies come from the project's statevector engine through vqe.js, one
 * circuit per Pauli term, so the curve drawn is the curve the machine would
 * report.
 */

const W = 340
const H = 150
const PAD = 26
const T_MAX = 2 * Math.PI
const E_TOP = 1.3
const E_BOTTOM = -1.3

const xPix = (t) => PAD + (t / T_MAX) * (W - 2 * PAD)
const yPix = (e) => PAD + (1 - (e - E_BOTTOM) / (E_TOP - E_BOTTOM)) * (H - 2 * PAD)

export default function AnsatzReach() {
  const [id, setId] = useState('ry')
  const [theta, setTheta] = useState(1.2)

  const ansatz = ansatzById(id)
  const curves = useMemo(() => Object.fromEntries(ANSATZE.map((a) => [
    a.id,
    Array.from({ length: 121 }, (_, i) => {
      const t = (i / 120) * T_MAX
      return `${xPix(t).toFixed(1)},${yPix(energyOf(a.id, t)).toFixed(1)}`
    }).join(' '),
  ])), [])

  const here = energyOf(id, theta)
  const shortfall = ansatz.best - GROUND

  return (
    <div className="fig12-panel fig-vqe-reach">
      <div className="fig12-chips" role="group" aria-label="Which ansatz to use">
        {ANSATZE.map((a) => (
          <button
            key={a.id}
            type="button"
            className={`fig12-chip${a.id === id ? ' is-active' : ''}`}
            onClick={() => setId(a.id)}
          >
            {a.label}
          </button>
        ))}
      </div>

      <svg className="fig-vqe-reach-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Energy against the ansatz angle, with the true ground energy drawn across it">
        <line className="fig12-axis is-faint" x1={PAD} y1={yPix(0)} x2={W - PAD} y2={yPix(0)} />
        <line className="fig-vqe-ground" x1={PAD} y1={yPix(GROUND)} x2={W - PAD} y2={yPix(GROUND)} />
        <text className="fig12-axis-label" x={W - PAD} y={yPix(GROUND) + 12} textAnchor="end">
          true ground {GROUND.toFixed(3)}
        </text>

        {/* the family not selected, kept faint so the two can be compared */}
        {ANSATZE.filter((a) => a.id !== id).map((a) => (
          <polyline key={a.id} className="fig-vqe-curve is-ghost" points={curves[a.id]} />
        ))}
        <polyline className="fig-vqe-curve" points={curves[id]} />

        <line
          className="fig-vqe-cursor"
          x1={xPix(theta)}
          y1={PAD - 8}
          x2={xPix(theta)}
          y2={H - PAD + 8}
        />
        <circle className="fig-vqe-energy-dot" cx={xPix(theta)} cy={yPix(here)} r="5" />

        <text className="fig12-axis-label" x={PAD} y={H - 6}>theta = 0</text>
        <text className="fig12-axis-label" x={W - PAD} y={H - 6} textAnchor="end">theta = 2 pi</text>
      </svg>

      <label className="fig12-slider">
        <span>theta = <b>{theta.toFixed(2)}</b> rad, energy <b>{here.toFixed(4)}</b></span>
        <input
          type="range"
          min="0"
          max={T_MAX.toFixed(3)}
          step="0.01"
          value={theta}
          onChange={(e) => setTheta(Number(e.target.value))}
          aria-valuetext={`theta ${theta.toFixed(2)} radians, energy ${here.toFixed(4)}`}
        />
      </label>

      <dl className="fig12-readout">
        <div>
          <dt>Best this family can do</dt>
          <dd className={ansatz.reaches ? 'is-key' : 'is-bad'}>{ansatz.best.toFixed(4)}</dd>
        </div>
        <div>
          <dt>True ground energy</dt>
          <dd>{GROUND.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Shortfall, whatever the optimiser does</dt>
          <dd className={ansatz.reaches ? 'is-key' : 'is-bad'}>{shortfall.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Best angle</dt>
          <dd>{ansatz.bestAngle.toFixed(3)} rad</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${ansatz.reaches ? ' is-on' : ' is-warn'}`}>
        {ansatz.reaches
          ? `Ry sweeps the circle the ground state lies on, so the curve touches the ground line at theta = ${GROUND_ANGLE.toFixed(3)}. Here the optimiser can find the exact answer.`
          : 'Rx sweeps a circle on which the X term contributes nothing at any angle, so the curve never reaches the ground line. The optimiser will still converge, still report an upper bound, and still be 0.166 too high.'}
      </p>

      <p className="fig12-note">
        {ansatz.note} Nothing in a real run tells you which of these two
        situations you are in, because the true ground energy is the thing you
        were trying to compute. That is why ansatz design is built from what is
        known about the system rather than from a generic circuit.
      </p>
    </div>
  )
}
