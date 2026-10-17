import { useState } from 'react'
import { circuitOf, run, labelOf } from './registerMath.js'
import { qftOfBasis, phaseDegrees, magnitude } from './fourier.js'

/**
 * Fig. — what the transform actually does to a basis state.
 *
 * The chapter has to establish one fact before anything else, and it is a fact
 * about where the answer lives rather than about what the answer is: every
 * output amplitude has the same magnitude, so the whole result is in the
 * phases. A reader who has not seen that will spend the rest of the chapter
 * looking for a probability distribution that is never going to appear.
 *
 * So the figure draws dials, not bars, and prints the magnitude next to them
 * so it can be watched refusing to move. Raising x fans the arrows out; the
 * number of complete turns they make across the register is exactly x, which
 * is the closest thing the transform has to a picture of itself.
 *
 * Numbers come from running the real circuit from lib/quantum/qft.js on the
 * project simulator, not from the closed form. The chapter test checks the two
 * agree, which is what lets the later figures use whichever is cheaper.
 */
export default function PhaseWheel() {
  const [n, setN] = useState(3)
  const [x, setX] = useState(1)

  const size = 2 ** n
  const value = Math.min(x, size - 1)
  const amps = run(circuitOf(n, qftOfBasis(value, n))).statevector

  const cells = Array.from({ length: size }, (_, k) => ({
    k,
    label: labelOf(k, n),
    deg: phaseDegrees(amps[k]),
    mag: magnitude(amps[k]),
  }))

  const flat = 1 / Math.sqrt(size)
  const uniform = cells.every((c) => Math.abs(c.mag - flat) < 1e-9)

  return (
    <div className="fig10-panel fig-qft-wheel">
      <label className="fig10-slider">
        <span>Qubits n = <b>{n}</b>, so N = <b>{size}</b> basis states</span>
        <input
          type="range"
          min="1"
          max="4"
          value={n}
          onChange={(e) => {
            const next = Number(e.target.value)
            setN(next)
            setX((v) => Math.min(v, 2 ** next - 1))
          }}
          aria-valuetext={`n ${n} qubits, N ${size} basis states`}
        />
      </label>

      <label className="fig10-slider">
        <span>Input x = <b>{value}</b>, written |{labelOf(value, n)}&#10217;</span>
        <input
          type="range"
          min="0"
          max={size - 1}
          value={value}
          onChange={(e) => setX(Number(e.target.value))}
          aria-valuetext={`x ${value}, ket ${labelOf(value, n)}, ${value} turns across the register`}
        />
      </label>

      <div className="fig-qft-dials">
        {cells.map((cell) => (
          <div className="fig-qft-dial" key={cell.k}>
            <span className="fig-qft-dial-name">|{cell.label}&#10217;</span>
            <svg viewBox="-17 -17 34 34" aria-hidden="true">
              <circle className="fig-qft-dial-ring" cx="0" cy="0" r="15" />
              <line
                className="fig-qft-dial-hand"
                x1="0"
                y1="0"
                x2={(Math.cos((cell.deg * Math.PI) / 180 - Math.PI / 2) * 13).toFixed(1)}
                y2={(Math.sin((cell.deg * Math.PI) / 180 - Math.PI / 2) * 13).toFixed(1)}
              />
              <circle className="fig-qft-dial-pin" cx="0" cy="0" r="2" />
            </svg>
            <span className="fig-qft-dial-deg">{Math.round(cell.deg)}&#176;</span>
          </div>
        ))}
      </div>

      <dl className="fig10-readout">
        <div>
          <dt>Turns across the register</dt>
          <dd className="is-key">{value}</dd>
        </div>
        <div>
          <dt>Magnitude of every amplitude</dt>
          <dd>{flat.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Are they all equal</dt>
          <dd className={uniform ? 'is-key' : 'is-bad'}>{uniform ? 'yes, every one' : 'no'}</dd>
        </div>
        <div>
          <dt>Probability of each outcome</dt>
          <dd>{(100 / size).toFixed(1)}%</dd>
        </div>
      </dl>

      <p className="fig10-verdict is-on">
        {value === 0
          ? 'At x = 0 every phase is zero and every arrow points the same way. This is what n plain Hadamards already give, and it is the only input for which that is true.'
          : `The arrows advance by a fixed step from one basis state to the next, and they complete exactly ${value} full turn${value > 1 ? 's' : ''} between |${labelOf(0, n)}> and the end of the register. That count is the input.`}
      </p>

      <p className="fig10-note">
        Nothing in the heights changed and nothing ever will: the magnitude is
        1 over root N for every output, for every input. Measuring here in the
        computational basis gives a uniformly random answer no matter what x
        was, which is the first thing to understand about the transform and the
        subject of part 07.
      </p>
    </div>
  )
}
