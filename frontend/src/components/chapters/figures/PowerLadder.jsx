import { useState } from 'react'
import { kickedPhases, binaryDigits, bestEstimate, isExact } from './qpe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — why the powers are powers of two.
 *
 * One counting qubit gave one bit. The obvious next move is to add more
 * counting qubits, and the question this figure answers is what each of them
 * should be made to do.
 *
 * Give every counting qubit the same controlled-U and every one of them ends
 * at the same angle, so n qubits repeat one bit n times. Give counting qubit j
 * the operation U applied 2^j times and its angle is 2^j times phi, wrapped
 * back into one turn. Doubling the angle is a left shift of a binary fraction,
 * so each wire is looking at phi one digit further down.
 *
 * The digits column is the payoff and is worth reading twice, because the
 * direction surprises people. The wire that applies U once holds the whole of
 * phi, to every digit the register can carry. The wire that applies it 2^(n-1)
 * times has had all but the last digit shifted out of view, so it holds only
 * that last digit. Together the wires are holding phi written in binary, one
 * digit per wire, which is precisely the product state chapter 10 called the
 * QFT of a number.
 *
 * The reading is in the opposite order, and the swaps at the end of the
 * inverse transform are what put it there. That is worth showing rather than
 * hiding: the register reads as an ordinary binary integer, and no wire has to
 * end up holding the digit its own phase started with.
 *
 * The turns are read from the simulator's reduced states, not from the
 * formula, so the claim is being checked rather than restated.
 */
export default function PowerLadder() {
  const [n, setN] = useState(3)
  const [phi, setPhi] = useState(0.375)

  const measured = kickedPhases(phi, n)
  const estimate = bestEstimate(phi, n)
  const exact = isExact(phi, n)
  const readout = estimate.k.toString(2).padStart(n, '0')

  // Wire q holds phi with its first q digits shifted away, so its leading
  // digit is digit q + 1 of phi. Digits are taken from the value the register
  // will actually report rather than from phi itself, so the table and the
  // reading underneath it cannot disagree when phi is not representable.
  const digits = readout
  const rows = Array.from({ length: n }, (_, q) => ({
    q,
    applications: 2 ** q,
    turns: measured[q].turns,
    fraction: `0.${digits.slice(q)}`,
    digit: digits[q],
    place: q + 1,
  }))

  return (
    <div className="fig11-panel">
      <label className="fig11-slider">
        <span>Counting qubits n = <b>{n}</b></span>
        <input
          type="range"
          min="2"
          max="5"
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          aria-valuetext={`n ${n} counting qubits`}
        />
      </label>

      <label className="fig11-slider">
        <span>
          phi = <b>{phi.toFixed(3)}</b>, which in binary is <b>{binaryDigits(phi, Math.max(n, 6))}</b>
        </span>
        <input
          type="range"
          min="0"
          max="0.999"
          step="0.001"
          value={phi}
          onChange={(e) => setPhi(Number(e.target.value))}
          aria-valuetext={`phi ${phi.toFixed(3)}`}
        />
      </label>

      <table className="fig11-table">
        <thead>
          <tr>
            <th scope="col">Wire</th>
            <th scope="col">Applications of U</th>
            <th scope="col">Angle written, in turns</th>
            <th scope="col">Dial</th>
            <th scope="col">Which digits of phi it holds</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.q}>
              <th scope="row">q{row.q}</th>
              <td>U<sup>{row.applications}</sup></td>
              <td className="is-key">{row.turns.toFixed(4)}</td>
              <td>
                <svg viewBox="-15 -15 30 30" className="fig-qpe-mini-dial" aria-hidden="true">
                  <circle className="fig-qpe-dial-ring" cx="0" cy="0" r="13" />
                  <line
                    className="fig-qpe-dial-hand"
                    x1="0"
                    y1="0"
                    x2={(Math.cos(row.turns * 2 * Math.PI) * 11).toFixed(1)}
                    y2={(-Math.sin(row.turns * 2 * Math.PI) * 11).toFixed(1)}
                  />
                  <circle className="fig-qpe-dial-pin" cx="0" cy="0" r="1.8" />
                </svg>
              </td>
              <td>{row.fraction}, leading digit <b>{row.digit}</b></td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="fig11-readout">
        <div>
          <dt>Register reads</dt>
          <dd className="is-key">{readout}, which is {estimate.k} over {2 ** n}</dd>
        </div>
        <div>
          <dt>That value is</dt>
          <dd>{estimate.value.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Error against phi</dt>
          <dd className={exact ? 'is-key' : ''}>{estimate.error.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Total applications of U</dt>
          <dd>{2 ** n - 1}</dd>
        </div>
      </dl>
      <SettledReadout
        text={`Register reads ${readout}, which is ${estimate.k} over ${2 ** n}, error ${estimate.error.toFixed(4)}.`}
      />

      <p className={`fig11-verdict${exact ? ' is-on' : ' is-warn'}`}>
        {exact
          ? `phi = ${phi.toFixed(3)} needs at most ${n} binary digits, so the wires hold it exactly and the reading is certain.`
          : `phi = ${phi.toFixed(3)} needs more than ${n} binary digits. The wires hold the first ${n} of them, the rest of phi has nowhere to go, and part 08 is about what that costs.`}
      </p>

      <p className="fig11-note">
        Read the leading digits down the rows, from the wire that applies U once
        to the wire that applies it {2 ** (n - 1)} times, and you have spelled
        out phi. Nothing has been measured to get there. Every angle in the
        table is a phase, which is still invisible, and part 05 is about the
        step that turns the set of them into a number.
      </p>
    </div>
  )
}
