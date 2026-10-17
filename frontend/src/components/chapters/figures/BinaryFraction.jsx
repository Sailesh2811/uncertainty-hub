import { useState } from 'react'
import { turnsOnQubit, binaryFraction } from './fourier.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — where each wire's rotation comes from, digit by digit.
 *
 * The last figure showed each wire turning half as far as the one above it and
 * left the reader to wonder why. The answer is the one piece of notation this
 * chapter needs: the phase on a wire is a binary fraction of x, and which
 * digits it includes is decided by which wire it is.
 *
 * The coarsest wire sees only the last bit of x, so it turns by 0.something in
 * binary, which is either no turn or half a turn. The next sees the last two
 * bits, so quarter turns become possible. The finest sees all of them.
 *
 * That is also, read the other way, exactly the circuit: a Hadamard writes the
 * leading digit and each controlled rotation adds one more digit from a less
 * significant qubit. So this figure is doing double duty, and part 05 refers
 * back to it rather than deriving the circuit from scratch.
 *
 * The dial and the digits sit side by side because the whole point is that
 * they are the same number written two ways.
 */
export default function BinaryFraction() {
  const [n, setN] = useState(3)
  const [x, setX] = useState(5)

  const size = 2 ** n
  const value = Math.min(x, size - 1)

  const rows = Array.from({ length: n }, (_, j) => ({
    j,
    wire: n - 1 - j,
    digits: binaryFraction(value, n, j),
    turns: turnsOnQubit(value, j),
    bitsUsed: j + 1,
  }))

  const bits = value.toString(2).padStart(n, '0')

  return (
    <div className="fig10-panel fig-qft-fraction">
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
        <span>
          Input x = <b>{value}</b>, which in binary is <b>{bits}</b>
        </span>
        <input
          type="range"
          min="0"
          max={size - 1}
          value={value}
          onChange={(e) => setX(Number(e.target.value))}
          aria-valuetext={`x ${value}, binary ${bits.split('').join(' ')}`}
        />
      </label>

      <ul className="fig-qft-frac-rows">
        {rows.map((row) => (
          <li className="fig-qft-frac-row" key={row.j}>
            <span className="fig-qft-frac-wire">q{row.wire}</span>

            <span className="fig-qft-frac-digits">
              {row.digits.split('').map((ch, i) => (
                <span key={i} className={ch === '.' ? 'is-point' : 'is-digit'}>{ch}</span>
              ))}
            </span>

            <span className="fig-qft-frac-turns">{row.turns.toFixed(4)} turns</span>

            <svg viewBox="-15 -15 30 30" className="fig-qft-frac-dial" aria-hidden="true">
              <circle className="fig-qft-dial-ring" cx="0" cy="0" r="13" />
              <line
                className="fig-qft-dial-hand"
                x1="0"
                y1="0"
                x2={(Math.cos(row.turns * 2 * Math.PI - Math.PI / 2) * 11).toFixed(1)}
                y2={(Math.sin(row.turns * 2 * Math.PI - Math.PI / 2) * 11).toFixed(1)}
              />
              <circle className="fig-qft-dial-pin" cx="0" cy="0" r="1.8" />
            </svg>

            <span className="fig-qft-frac-note">
              uses the last {row.bitsUsed} bit{row.bitsUsed > 1 ? 's' : ''} of x
            </span>
          </li>
        ))}
      </ul>
      <SettledReadout text={rows.map((row) => `q${row.wire} ${row.turns.toFixed(4)} turns`).join(', ')} />

      <p className="fig10-label">
        Read a row as a binary fraction: 0.1 is a half turn, 0.01 is a quarter,
        0.101 is five eighths.
      </p>

      <dl className="fig10-readout">
        <div>
          <dt>Coarsest wire</dt>
          <dd>Sees 1 bit, so it can only point up or down</dd>
        </div>
        <div>
          <dt>Finest wire</dt>
          <dd className="is-key">Sees all {n} bits, so it resolves 1 part in {size}</dd>
        </div>
        <div>
          <dt>Each wire against the one above</dt>
          <dd>Half the rotation, one more digit</dd>
        </div>
      </dl>

      <p className="fig10-verdict is-on">
        Every wire holds the same number x, written to a different number of
        binary places. The coarse wires carry the rough size of x and the fine
        wires carry its detail, which is why the transform is a change of basis
        rather than a computation: nothing was worked out, x was rewritten.
      </p>

      <p className="fig10-note">
        Now read it as a construction rather than a description. To build the
        row for a wire you would write the first digit, then add the second,
        then the third. A Hadamard writes the first digit. A controlled
        rotation from a less significant qubit adds one more. That is the
        circuit, and part 05 does exactly this.
      </p>
    </div>
  )
}
