import { useState } from 'react'
import { bytesFor, humanBytes } from './registerMath.js'

/**
 * Fig. — where a classical simulator stops, in bytes.
 *
 * Chapter 3 made the point that a register holds 2^n amplitudes and let the
 * reader watch the count double. That is the right first pass. This one puts
 * units on it, because "exponential" is a word people nod at and 18 petabytes
 * is a number they can picture.
 *
 * The landmarks are chosen to be checkable rather than dramatic. A laptop is a
 * real machine, the largest supercomputers really do sit around a petabyte of
 * memory, and the crossing point in between is why the interesting hardware
 * demonstrations of the last few years have all been in the forties and
 * fifties of qubits.
 *
 * One honest caveat is on screen, because leaving it out would be the kind of
 * overclaim the rest of this course spends its time removing: many useful
 * circuits are not hard to simulate at all. The wall is a limit on the general
 * case, not a guarantee that any particular circuit is beyond a classical
 * machine.
 */

const LANDMARKS = [
  { at: 16 * 2 ** 30, label: 'A good laptop, 16 GB' },
  { at: 1e15, label: 'A large supercomputer, about a petabyte' },
  { at: 1e21, label: 'Every hard drive made in a year' },
]

const MAX_N = 70

export default function SimulationWall() {
  const [n, setN] = useState(30)
  const bytes = bytesFor(n)

  // A log scale, because the whole subject of the figure is that the linear
  // one is unreadable after about twenty qubits.
  const frac = (b) => Math.min(1, Math.max(0, Math.log10(b) / Math.log10(bytesFor(MAX_N))))

  const passed = LANDMARKS.filter((l) => bytes >= l.at)
  const nextUp = LANDMARKS.find((l) => bytes < l.at)

  return (
    <div className="fig6-panel fig-wall">
      <label className="fig6-slider">
        <span>Qubits, n = <b>{n}</b></span>
        <input type="range" min="1" max={MAX_N} step="1" value={n} onChange={(e) => setN(Number(e.target.value))} aria-valuetext={`n ${n} ${n === 1 ? 'qubit' : 'qubits'}, ${humanBytes(bytes)} of memory`} />
      </label>

      <div className="fig6-chips">
        {[10, 20, 30, 40, 50, 60].map((v) => (
          <button
            key={v}
            type="button"
            className={`fig6-chip${n === v ? ' is-active' : ''}`}
            aria-pressed={n === v}
            onClick={() => setN(v)}
          >
            {v}
          </button>
        ))}
      </div>

      <div className="fig-wall-scale">
        {LANDMARKS.map((l) => (
          <span key={l.label} className="fig-wall-mark" style={{ left: `${frac(l.at) * 100}%` }}>
            <em>{l.label}</em>
          </span>
        ))}
        <span className="fig-wall-track">
          <span className="fig-wall-fill" style={{ width: `${frac(bytes) * 100}%` }} />
        </span>
      </div>

      <dl className="fig6-readout">
        <div>
          <dt>Amplitudes</dt>
          <dd>{n <= 40 ? (2 ** n).toLocaleString() : (2 ** n).toExponential(2)}</dd>
        </div>
        <div>
          <dt>Memory to hold them</dt>
          <dd className="is-key">{humanBytes(bytes)}</dd>
        </div>
        <div>
          <dt>Adding one more qubit costs</dt>
          <dd>another {humanBytes(bytes)}</dd>
        </div>
      </dl>

      <p className="fig6-note">
        At 16 bytes per amplitude, which is two double precision numbers, and
        counting only the state itself.
      </p>

      <p className={`fig6-verdict${passed.length ? ' is-on' : ''}`}>
        {passed.length === 0
          ? `Comfortable. ${humanBytes(bytes)} fits anywhere, and the sandbox in this course runs up to twelve qubits in a browser tab.`
          : `Past ${passed[passed.length - 1].label.toLowerCase()}.${nextUp ? ` Next stop is ${nextUp.label.toLowerCase()}.` : ' There is nothing left to compare it to.'} Note what the last row says: every extra qubit doubles the bill, so the wall is not approached gradually, it is hit.`}
      </p>

      <p className="fig6-note">
        This is the cost of storing a general state. Plenty of useful circuits
        never make a general state and are easy to simulate however many qubits
        they use, which is why a qubit count on its own says nothing about
        whether a machine has done anything hard.
      </p>
    </div>
  )
}
