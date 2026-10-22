import { useState } from 'react'
import { kickedPhases, countingProbs, qpeProgram } from './qpe.js'
import { turnsOnQubit } from './fourier.js'

/**
 * Fig. — the register is already a Fourier transform, so run one backwards.
 *
 * Part 06 makes one claim and this figure is the evidence for it. After the
 * kickbacks, counting qubit q sits at angle 2^q times phi. Chapter 10 showed
 * that the QFT of a number k puts qubit q at angle k over 2^(n-q). Set phi to
 * k over 2^n and those are the same number, digit for digit.
 *
 * So nothing needs to be invented for the readout. The register is holding the
 * Fourier transform of the answer, and the way to undo a transform is to apply
 * its inverse, which chapter 10 already built and lib/quantum/qft.js already
 * owns.
 *
 * The top row is measured from the simulator and the bottom row is computed
 * from chapter 10's formula. They are two independent routes to the same
 * angles, which is why they are drawn one above the other rather than
 * described as equal in a sentence.
 */
export default function DecodeStep() {
  const n = 3
  const size = 2 ** n
  const [k, setK] = useState(3)
  const [decoded, setDecoded] = useState(false)

  const phi = k / size
  const program = qpeProgram(phi, n)
  const beforeDecode = program.filter((op) => op.stage !== 'decode').length

  const measured = kickedPhases(phi, n)
  const probs = countingProbs(phi, n, decoded ? program.length : beforeDecode)
  const peak = Math.max(...probs.map((p) => p.p))

  const rows = Array.from({ length: n }, (_, i) => {
    const q = n - 1 - i
    return {
      q,
      kicked: measured[q].turns,
      fourier: turnsOnQubit(k, n - 1 - q),
    }
  })

  const agree = rows.every((r) => Math.abs(((r.kicked - r.fourier) % 1 + 1.5) % 1 - 0.5) < 1e-9)

  return (
    <div className="fig11-panel">
      <label className="fig11-slider">
        <span>
          Answer k = <b>{k}</b>, so phi = k over {size} = <b>{phi.toFixed(3)}</b>, and the
          register should end up reading <b>{k.toString(2).padStart(n, '0')}</b>
        </span>
        <input
          type="range"
          min="0"
          max={size - 1}
          value={k}
          onChange={(e) => { setK(Number(e.target.value)); setDecoded(false) }}
          aria-valuetext={`k ${k}, phi ${phi.toFixed(3)}, register should read ${k.toString(2).padStart(n, '0').split('').join(' ')}`}
        />
      </label>

      <table className="fig11-table">
        <thead>
          <tr>
            <th scope="col">Wire</th>
            <th scope="col">Angle after the kickbacks</th>
            <th scope="col">Angle in the QFT of k</th>
            <th scope="col">Dials</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.q}>
              <th scope="row">q{row.q}</th>
              <td className="is-key">{row.kicked.toFixed(4)}</td>
              <td>{row.fourier.toFixed(4)}</td>
              <td>
                <span className="fig-qpe-dial-pair">
                  {[row.kicked, row.fourier].map((turns, i) => (
                    <svg viewBox="-15 -15 30 30" className="fig-qpe-mini-dial" key={i} aria-hidden="true">
                      <circle className="fig-qpe-dial-ring" cx="0" cy="0" r="13" />
                      <line
                        className="fig-qpe-dial-hand"
                        x1="0"
                        y1="0"
                        x2={(Math.cos(turns * 2 * Math.PI) * 11).toFixed(1)}
                        y2={(-Math.sin(turns * 2 * Math.PI) * 11).toFixed(1)}
                      />
                      <circle className="fig-qpe-dial-pin" cx="0" cy="0" r="1.8" />
                    </svg>
                  ))}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className={`fig11-verdict${agree ? ' is-on' : ' is-warn'}`}>
        {agree
          ? 'Every pair of dials points the same way. The counting register is holding the Fourier transform of k, which means the readout problem was solved in the QFT lesson.'
          : 'The dials disagree, which would mean the kickback and the transform are not the same construction.'}
      </p>

      <div className="fig11-chips" role="group" aria-label="Before or after the inverse transform">
        <button
          type="button"
          className={`fig11-chip${!decoded ? ' is-active' : ''}`}
          onClick={() => setDecoded(false)}
        >
          Before the inverse QFT
        </button>
        <button
          type="button"
          className={`fig11-chip${decoded ? ' is-active' : ''}`}
          onClick={() => setDecoded(true)}
        >
          After the inverse QFT
        </button>
      </div>

      <div className="fig-qpe-bars" role="img" aria-label="Counting register distribution">
        {probs.map((entry) => (
          <div className="fig-qpe-bar-col" key={entry.k}>
            <div className="fig-qpe-bar-track">
              <span
                className={`fig-qpe-bar${decoded && entry.k === k ? ' is-peak' : ''}`}
                style={{ height: `${(entry.p / Math.max(peak, 1e-9)) * 100}%` }}
              />
            </div>
            <span className="fig-qpe-bar-tick">{entry.k.toString(2).padStart(n, '0')}</span>
          </div>
        ))}
      </div>

      <p className={`fig11-verdict${decoded ? ' is-on' : ' is-warn'}`}>
        {decoded
          ? `All the probability is on ${k.toString(2).padStart(n, '0')}. The inverse transform turned n angles into one number, and a single measurement now returns it.`
          : 'Every outcome is equally likely, at one in eight. The answer is present in the register and completely unreadable, because it is stored in phases.'}
      </p>

      <p className="fig11-note">
        This is the sentence to keep: the kickback writes phi as a Fourier
        transform, and the inverse transform is what reads it. Phase estimation
        is not a use of the QFT, it is the QFT run backwards over a register
        that was built to be its output.
      </p>
    </div>
  )
}
