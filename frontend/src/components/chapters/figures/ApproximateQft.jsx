import { useState } from 'react'
import { circuitOf, run } from './registerMath.js'
import SettledReadout from './SettledReadout'
import {
  prepareSteps, approximateSteps, approximateCount, analyticQft, fidelity, qftProgram,
  rotationOrder,
} from './fourier.js'

/**
 * Fig. — dropping the rotations too small to matter.
 *
 * The exact circuit asks for a rotation of pi over 2^(k-1) between every pair
 * of wires. At k = 10 that is about a third of a degree, and at the register
 * sizes Shor's algorithm needs it goes far below anything real hardware can
 * apply. A gate whose effect is smaller than the error of applying it is worse
 * than useless, so in practice the fine rotations are simply left out.
 *
 * What makes this worth a figure rather than a sentence is that the cost is
 * measurable and small. The reader sets a cutoff, and the figure reports both
 * halves of the trade at once: how many gates were saved, and the worst
 * fidelity over every input at that cutoff. Fidelity is computed against the
 * analytic transform, which is the definition rather than another circuit.
 *
 * Worst case over all inputs rather than the fidelity at one x, because an
 * approximation that is excellent on most inputs and poor on one is not an
 * approximation anybody can use, and picking a single x would hide that.
 */
export default function ApproximateQft() {
  const [n, setN] = useState(5)
  const [cutoff, setCutoff] = useState(3)

  const size = 2 ** n
  const cut = Math.min(cutoff, n)
  const steps = approximateSteps(n, cut)
  const counts = approximateCount(n, cut)

  let worst = 1
  let worstX = 0
  for (let x = 0; x < size; x += 1) {
    const got = run(circuitOf(n, [...prepareSteps(x, n), ...steps])).statevector
    const f = fidelity(got, analyticQft(x, n))
    if (f < worst) { worst = f; worstX = x }
  }

  const dropped = qftProgram(n).filter((op) => op.kind === 'CP' && rotationOrder(op) > cut)
  const finestKept = (180 / 2 ** (cut - 1)).toFixed(cut > 6 ? 3 : 2)

  return (
    <div className="fig10-panel fig-qft-approx">
      <label className="fig10-slider">
        <span>Qubits n = <b>{n}</b></span>
        <input
          type="range"
          min="3"
          max="6"
          value={n}
          onChange={(e) => {
            const next = Number(e.target.value)
            setN(next)
            setCutoff((c) => Math.min(c, next))
          }}
          aria-valuetext={`n ${n} qubits`}
        />
      </label>

      <label className="fig10-slider">
        <span>
          Keep rotations down to <b>R{cut}</b>, and drop everything finer
        </span>
        <input
          type="range"
          min="2"
          max={n}
          value={cut}
          onChange={(e) => setCutoff(Number(e.target.value))}
          aria-valuetext={`Keep down to R${cut}, smallest angle ${finestKept} degrees`}
        />
      </label>

      <dl className="fig10-readout">
        <div>
          <dt>Gates kept</dt>
          <dd className="is-key">{counts.kept} of {counts.total}</dd>
        </div>
        <div>
          <dt>Rotations dropped</dt>
          <dd>{counts.dropped}</dd>
        </div>
        <div>
          <dt>Smallest angle still applied</dt>
          <dd>{finestKept} degrees</dd>
        </div>
        <div>
          <dt>Worst fidelity, over every input</dt>
          <dd className={worst > 0.99 ? 'is-key' : 'is-bad'}>{worst.toFixed(6)}</dd>
        </div>
      </dl>
      <SettledReadout text={`Gates kept ${counts.kept} of ${counts.total}, worst fidelity ${worst.toFixed(6)}`} />

      <div className="fig-qft-drops">
        {dropped.length === 0 ? (
          <p className="fig10-label">Nothing dropped. This is the exact transform.</p>
        ) : (
          <>
            <p className="fig10-label">Dropped, as too small to be worth applying:</p>
            <ul className="fig10-track">
              {dropped.map((op) => (
                <li key={op.i} className="fig10-node is-none">
                  {op.label} q{op.target} from q{op.partner}
                  <em> {((op.angle * 180) / Math.PI).toFixed(2)}°</em>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <p className={`fig10-verdict${worst > 0.99 ? ' is-on' : ' is-warn'}`}>
        {counts.dropped === 0 && 'The exact circuit. Every rotation down to the finest is applied, and the transform is perfect.'}
        {counts.dropped > 0 && worst > 0.99 && `${counts.dropped} gate${counts.dropped > 1 ? 's' : ''} removed and the worst case over all ${size} inputs is still ${worst.toFixed(4)}. The removed rotations were too small to change the answer.`}
        {counts.dropped > 0 && worst <= 0.99 && `Cut too far. The worst input is x = ${worstX}, at fidelity ${worst.toFixed(4)}. The rotations being dropped now carry real information about the coarse structure of x, not just its last few digits.`}
      </p>

      <p className="fig10-note">
        Keeping rotations only down to about R at log n turns the count from
        about n squared into about <b>n log n</b>, with an error that stays
        below any fixed bound. On hardware this is not a compromise: the dropped
        gates were smaller than the machine's own error, so removing them makes
        the result better rather than worse.
      </p>
    </div>
  )
}
