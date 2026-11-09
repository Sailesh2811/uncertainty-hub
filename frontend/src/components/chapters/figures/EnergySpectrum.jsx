import { useState } from 'react'
import { EIGENVALUES, GROUND, GROUND_ANGLE, energy, energyFromOverlaps, overlaps } from './vqe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the variational principle, as an average rather than as an inequality.
 *
 * "E(theta) is greater than or equal to E0" is usually presented as a fact to
 * accept. It is not hard to see once the energy is drawn as what it actually
 * is: a weighted average of the eigenvalues of H, with the weights being how
 * much of each eigenstate the trial state contains. An average of numbers can
 * never fall below the smallest of them. That is the whole proof, and it is
 * visible in one picture.
 *
 * So the figure draws the two eigenvalues as levels, the trial state's overlap
 * with each as a stacked bar, and the resulting energy as a marker that slides
 * between the levels and touches the lower one only when the whole weight sits
 * there. The reader drags theta and watches the marker refuse to go below the
 * bottom line.
 *
 * The energy shown is computed from the overlaps, not from the closed form,
 * and the readout prints the closed form beside it. They agree to every digit
 * shown, which is the point of printing both.
 */

const W = 320
const H = 190
const PAD_X = 58
const PAD_Y = 22
const E_TOP = 1.35
const E_BOTTOM = -1.35

const yPix = (e) => PAD_Y + (1 - (e - E_BOTTOM) / (E_TOP - E_BOTTOM)) * (H - 2 * PAD_Y)

export default function EnergySpectrum() {
  const [theta, setTheta] = useState(0.9)

  const [p0, p1] = overlaps(theta)
  const fromOverlaps = energyFromOverlaps(theta)
  const closedForm = energy(theta)
  const atGround = Math.abs(theta - GROUND_ANGLE) < 0.02

  return (
    <div className="fig12-panel fig-vqe-spectrum">
      <label className="fig12-slider">
        <span>Trial angle theta = <b>{theta.toFixed(2)}</b> rad</span>
        <input
          type="range"
          min="0"
          max={(2 * Math.PI).toFixed(3)}
          step="0.01"
          value={theta}
          onChange={(e) => setTheta(Number(e.target.value))}
          aria-valuetext={`theta ${theta.toFixed(2)} radians`}
        />
      </label>

      <svg className="fig-vqe-spectrum-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The two energy levels of the Hamiltonian, with the trial energy between them">
        {/* the two eigenvalues */}
        {EIGENVALUES.map((value, i) => (
          <g key={value}>
            <line
              className={`fig-vqe-level${i === 0 ? ' is-ground' : ''}`}
              x1={PAD_X}
              y1={yPix(value)}
              x2={W - 14}
              y2={yPix(value)}
            />
            <text className="fig12-axis-label" x={PAD_X - 6} y={yPix(value) + 3} textAnchor="end">
              {value.toFixed(3)}
            </text>
            <text className="fig12-axis-label" x={W - 14} y={yPix(value) - 5} textAnchor="end">
              {i === 0 ? 'ground state' : 'excited state'}
            </text>
          </g>
        ))}

        {/* the stacked overlap bar */}
        <rect
          className="fig-vqe-weight is-excited"
          x={PAD_X + 6}
          y={yPix(EIGENVALUES[1])}
          width="26"
          height={Math.max(1, (yPix(EIGENVALUES[0]) - yPix(EIGENVALUES[1])) * p1)}
        />
        <rect
          className="fig-vqe-weight is-ground"
          x={PAD_X + 6}
          y={yPix(EIGENVALUES[1]) + (yPix(EIGENVALUES[0]) - yPix(EIGENVALUES[1])) * p1}
          width="26"
          height={Math.max(1, (yPix(EIGENVALUES[0]) - yPix(EIGENVALUES[1])) * p0)}
        />

        {/* the energy itself */}
        <line
          className="fig-vqe-energy-line"
          x1={PAD_X + 40}
          y1={yPix(fromOverlaps)}
          x2={W - 14}
          y2={yPix(fromOverlaps)}
        />
        <circle className="fig-vqe-energy-dot" cx={PAD_X + 40} cy={yPix(fromOverlaps)} r="5" />
        <text className="fig-vqe-energy-text" x={PAD_X + 52} y={yPix(fromOverlaps) - 7}>
          E(theta) = {fromOverlaps.toFixed(4)}
        </text>
      </svg>

      <p className="fig12-label">
        The bar is the trial state split between the two eigenstates:{' '}
        <b>{(p0 * 100).toFixed(1)} percent</b> ground, {(p1 * 100).toFixed(1)} percent excited.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>As a weighted average</dt>
          <dd>{p0.toFixed(3)} x ({EIGENVALUES[0].toFixed(3)}) + {p1.toFixed(3)} x {EIGENVALUES[1].toFixed(3)}</dd>
        </div>
        <div>
          <dt>Which comes to</dt>
          <dd className="is-key">{fromOverlaps.toFixed(4)}</dd>
        </div>
        <div>
          <dt>From the closed form</dt>
          <dd>{closedForm.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Above the ground energy by</dt>
          <dd className={atGround ? 'is-key' : ''}>{(fromOverlaps - GROUND).toFixed(4)}</dd>
        </div>
      </dl>
      <SettledReadout text={`${(p0 * 100).toFixed(1)} percent ground, ${(p1 * 100).toFixed(1)} percent excited. Energy ${fromOverlaps.toFixed(4)}, above the ground energy by ${(fromOverlaps - GROUND).toFixed(4)}`} />

      <p className={`fig12-verdict${atGround ? ' is-on' : ''}`}>
        {atGround
          ? 'All the weight is on the ground state, so the average is the ground energy exactly. This is the best any trial state can do, and it is what the optimiser is looking for.'
          : 'Some weight sits on the excited state, and that weight pulls the average up. No setting of theta can push the marker below the lower line, because an average of two numbers is never smaller than the smaller one.'}
      </p>

      <p className="fig12-note">
        A real Hamiltonian has 2<sup>n</sup> levels rather than two, and the argument does
        not change. The energy is still an average over the whole spectrum with
        weights that add to one, so it still cannot fall below the lowest level.
        That is what makes every VQE answer an upper bound, and it is why a
        lower number is always a better one.
      </p>
    </div>
  )
}
