import { useState } from 'react'
import { circuitOf, run, labelOf } from './registerMath.js'
import { qftOfBasis, turnsOnQubit, phaseDegrees } from './fourier.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the identity the whole circuit rests on: the output is not entangled.
 *
 * A sum over 2^n terms with a different phase on each one looks like the most
 * entangled thing in the course. It is the opposite. It factors completely
 * into n independent single qubit states, and that is the only reason a
 * quadratic circuit can produce it.
 *
 * The figure makes the claim checkable rather than stating it. Each qubit's
 * own state is read off the simulator as a reduced state, and the length of
 * its Bloch vector is printed: 1 means the qubit has a state of its own, which
 * is the definition of not being entangled that chapter 5 established. All n
 * of them read 1, at every input.
 *
 * Then the phase on each qubit is shown as a fraction of a turn, because that
 * is what part 04 is about and this figure is where the reader should first
 * notice the pattern: every qubit turns exactly half as far as the one before.
 */
export default function ProductForm() {
  const [n, setN] = useState(3)
  const [x, setX] = useState(5)

  const size = 2 ** n
  const value = Math.min(x, size - 1)
  const result = run(circuitOf(n, qftOfBasis(value, n)))

  // After the swaps the register reads as an ordinary integer, so qubit q of
  // the output corresponds to the product form factor with j = n - 1 - q.
  const wires = Array.from({ length: n }, (_, q) => {
    const r = result.reducedStates[q]
    const length = Math.hypot(r.x, r.y, r.z)
    const j = n - 1 - q
    return {
      q,
      j,
      length,
      turns: turnsOnQubit(value, j),
      deg: ((Math.atan2(r.y, r.x) * 180) / Math.PI + 360) % 360,
    }
  })

  const allPure = wires.every((w) => Math.abs(w.length - 1) < 1e-9)
  const amps = result.statevector

  return (
    <div className="fig10-panel fig-qft-product">
      <label className="fig10-slider">
        <span>Qubits n = <b>{n}</b></span>
        <input
          type="range"
          min="2"
          max="4"
          value={n}
          onChange={(e) => {
            const next = Number(e.target.value)
            setN(next)
            setX((v) => Math.min(v, 2 ** next - 1))
          }}
          aria-valuetext={`n ${n} qubits`}
        />
      </label>

      <label className="fig10-slider">
        <span>Input x = <b>{value}</b></span>
        <input
          type="range"
          min="0"
          max={size - 1}
          value={value}
          onChange={(e) => setX(Number(e.target.value))}
          aria-valuetext={`x ${value}, ket ${labelOf(value, n)}`}
        />
      </label>

      <table className="fig10-table fig-qft-wires">
        <thead>
          <tr>
            <th>wire</th>
            <th>its own phase</th>
            <th>as a fraction of a turn</th>
            <th>Bloch length</th>
          </tr>
        </thead>
        <tbody>
          {wires.map((w) => (
            <tr key={w.q}>
              <th scope="row">q{w.q}</th>
              <td className="is-key">{Math.round(w.deg)} degrees</td>
              <td>{w.turns.toFixed(4)}</td>
              <td className={Math.abs(w.length - 1) < 1e-9 ? 'is-key' : 'is-neg'}>
                {w.length.toFixed(6)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <SettledReadout
        text={`x ${value}: wire phases ${wires.map((w) => `q${w.q} ${Math.round(w.deg)} degrees`).join(', ')}. ${allPure ? 'Every Bloch length is 1.' : 'A wire is shorter than 1.'}`}
      />

      <p className="fig10-label">
        A Bloch length of 1 means the qubit has a state of its own. The entanglement lesson
        used the same reading to detect entanglement, and here it detects none.
      </p>

      <div className="fig-qft-check">
        <p className="fig10-label is-inline">Rebuilt from the wires:</p>
        <ul className="fig10-track">
          {Array.from({ length: Math.min(size, 8) }, (_, k) => {
            let deg = 0
            for (const w of wires) if ((k >> w.q) & 1) deg += w.deg
            const want = phaseDegrees(amps[k])
            const agrees = Math.abs(((deg - want) % 360 + 540) % 360 - 180) < 1e-6
            return (
              <li key={k} className={`fig10-node${agrees ? ' is-done' : ' is-none'}`}>
                |{labelOf(k, n)}&#10217; {Math.round(((deg % 360) + 360) % 360)}&#176;
              </li>
            )
          })}
        </ul>
      </div>

      <p className={`fig10-verdict${allPure ? ' is-on' : ' is-warn'}`}>
        {allPure
          ? 'Every wire has a state of its own, so the output is a plain product and there is no entanglement anywhere in it. Adding the wires’ phases reproduces the phase of each basis state exactly, which is what a product means.'
          : 'A wire came out shorter than 1, which would mean entanglement. That should never happen here.'}
      </p>

      <p className="fig10-note">
        This is the identity everything else follows from. A sum over {size}
        terms, each with its own phase, is really <b>n separate qubits</b>, and
        the phase of any basis state is just the sum of the phases of the wires
        that read 1 in it. Look down the turns column: each wire turns exactly
        half as far as the one above. That halving is the next part.
      </p>
    </div>
  )
}
