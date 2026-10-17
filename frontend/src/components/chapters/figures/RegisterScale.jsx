import { useState } from 'react'

/**
 * Fig. — how many amplitudes a register holds, and how many you get to read.
 *
 * Two numbers grow at wildly different rates here, and putting them next to
 * each other is the entire figure. The count of amplitudes doubles with every
 * qubit added. The count of numbers a measurement hands back does not: it is
 * one outcome, always, however large the register is.
 *
 * The Measure button is deliberately blunt. It picks one bar, lights it, and
 * greys out every other bar in the register, because that is what actually
 * happens. A reader who has watched twelve qubits worth of amplitudes collapse
 * to a single twelve bit string has a much harder time believing that the
 * machine handed them all four thousand answers.
 */

const MAX_DRAWN = 64

export default function RegisterScale() {
  const [n, setN] = useState(3)
  const [shot, setShot] = useState(null)

  const size = 2 ** n
  const amp = 1 / Math.sqrt(size)
  const p = 1 / size
  const drawn = Math.min(size, MAX_DRAWN)

  return (
    <div className="fig3-panel fig-reg">
      <label className="fig3-slider">
        <span>
          Qubits n = <b>{n}</b>
        </span>
        <input
          type="range"
          min="1"
          max="12"
          step="1"
          value={n}
          onChange={(e) => { setN(Number(e.target.value)); setShot(null) }}
          aria-valuetext={`n ${n} ${n === 1 ? 'qubit' : 'qubits'}, ${size.toLocaleString()} amplitudes`}
        />
      </label>

      <dl className="fig3-readout fig-reg-readout">
        <div>
          <dt>Amplitudes in the state</dt>
          <dd>{size.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Each amplitude</dt>
          <dd>{amp.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Each probability</dt>
          <dd>{p < 0.0001 ? p.toExponential(1) : p.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Outcomes one measurement returns</dt>
          <dd className="is-key">1</dd>
        </div>
      </dl>

      <div
        className={`fig-reg-grid${shot === null ? '' : ' is-collapsed'}`}
        style={{ '--cols': drawn }}
      >
        {Array.from({ length: drawn }, (_, i) => (
          <span key={i} className={`fig-reg-cell${shot === i ? ' is-hit' : ''}`} />
        ))}
      </div>
      {size > drawn && (
        <p className="fig-reg-more">
          Showing {drawn} of {size.toLocaleString()} bars. Every one of them is the same height.
        </p>
      )}

      <div className="fig3-chips">
        <button
          type="button"
          className="fig3-btn"
          onClick={() => setShot(Math.floor(Math.random() * drawn))}
        >
          Measure the register
        </button>
        <button type="button" className="fig3-btn" onClick={() => setShot(null)} disabled={shot === null}>
          Prepare it again
        </button>
      </div>

      <p className={`fig3-verdict${shot === null ? '' : ' is-on'}`} aria-live="polite">
        {shot === null
          ? `An even superposition over ${size.toLocaleString()} basis states. Every bar is the same height, because every outcome is equally likely.`
          : `One outcome came back, and the other ${(size - 1).toLocaleString()} amplitudes are gone. Preparing the state again does not recover them: it builds a fresh state that will collapse just as completely.`}
      </p>
    </div>
  )
}
