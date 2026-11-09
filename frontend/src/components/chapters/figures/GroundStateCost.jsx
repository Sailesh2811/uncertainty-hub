import { useState } from 'react'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the number VQE is after, and what it costs to get it the honest way.
 *
 * A reader arrives knowing that quantum computers are supposed to help with
 * chemistry and not knowing what the actual computation is. It is one number:
 * the smallest eigenvalue of a matrix. That is worth saying plainly before any
 * quantum mechanics arrives, because it is also what makes the difficulty
 * concrete. The matrix has one row per configuration of the electrons, so it
 * has 2^n rows for n spin orbitals, and it doubles with every orbital added.
 *
 * The figure is a slider over n with the size written out three ways: the
 * dimension, the memory one dense vector of that length needs, and how that
 * compares to something the reader can picture. Nothing here is quantum. The
 * point is that the wall is reached at around fifty orbitals, which is a small
 * molecule, and that is the whole motivation for the chapter.
 */

const BYTES_PER_AMPLITUDE = 16

function humanBytes(bytes) {
  const units = ['bytes', 'kB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
  let value = bytes
  let unit = 0
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000
    unit += 1
  }
  if (unit === units.length - 1 && value >= 1000) return `${value.toExponential(1)} ${units[unit]}`
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`
}

const LANDMARKS = [
  { upTo: 20, what: 'A laptop does this without noticing.' },
  { upTo: 30, what: 'A workstation, with care about memory.' },
  { upTo: 40, what: 'A large cluster, and the state vector alone fills it.' },
  { upTo: 50, what: 'Past every machine that has ever been built.' },
  { upTo: 999, what: 'Past every machine that could be built out of the matter available.' },
]

const MOLECULES = [
  { n: 4, name: 'H2 in a minimal basis', note: 'Small enough that the exact answer is a textbook exercise.' },
  { n: 12, name: 'LiH in a minimal basis', note: 'Still routine for a classical computer.' },
  { n: 20, name: 'Water, modest basis', note: 'Heavy but done every day with approximate methods.' },
  { n: 50, name: 'A transition metal active site', note: 'The standard example of a case exact methods cannot reach.' },
]

export default function GroundStateCost() {
  const [n, setN] = useState(12)

  const dimension = 2 ** n
  const bytes = dimension * BYTES_PER_AMPLITUDE
  const landmark = LANDMARKS.find((l) => n <= l.upTo)

  return (
    <div className="fig12-panel fig-vqe-cost">
      <label className="fig12-slider">
        <span>Spin orbitals n = <b>{n}</b></span>
        <input
          type="range"
          min="2"
          max="60"
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          aria-valuetext={`n ${n} spin orbitals`}
        />
      </label>

      <dl className="fig12-readout">
        <div>
          <dt>Matrix dimension</dt>
          <dd className="is-key">2<sup>{n}</sup> = {dimension.toLocaleString('en-US')}</dd>
        </div>
        <div>
          <dt>One state vector, dense</dt>
          <dd className={n >= 45 ? 'is-bad' : ''}>{humanBytes(bytes)}</dd>
        </div>
        <div>
          <dt>Eigenvalues in the matrix</dt>
          <dd>{dimension.toLocaleString('en-US')}, and one of them is wanted</dd>
        </div>
        <div>
          <dt>Adding one orbital</dt>
          <dd>doubles all of the above</dd>
        </div>
      </dl>
      <SettledReadout text={`${n} orbitals: matrix dimension ${dimension.toLocaleString('en-US')}, one state vector takes ${humanBytes(bytes)}.`} />

      <p className={`fig12-verdict${n >= 45 ? ' is-warn' : ' is-on'}`}>{landmark.what}</p>

      <table className="fig12-table fig-vqe-mol">
        <thead>
          <tr><th>System</th><th>Orbitals</th><th>Where it sits</th></tr>
        </thead>
        <tbody>
          {MOLECULES.map((m) => (
            <tr key={m.name} className={n === m.n ? 'is-current' : ''}>
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={n === m.n} onClick={() => setN(m.n)}>{m.name}</button>
              </th>
              <td className="is-key">{m.n}</td>
              <td>{m.note}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig12-label">Select a row to move the slider to it.</p>

      <p className="fig12-note">
        Chemists do not actually build this matrix. Approximate methods get
        useful answers for most molecules at a tiny fraction of the cost, and
        they are very good. The cases that motivate quantum computers are the
        ones where those approximations are known to fail, and where the exact
        method is the only alternative and is out of reach.
      </p>
    </div>
  )
}
