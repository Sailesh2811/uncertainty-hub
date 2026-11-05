import { useMemo, useState } from 'react'
import { resourceRows, SURFACE_THRESHOLD, patchQubits } from './faultTolerance.js'

/**
 * Fig. - five computations, priced.
 *
 * Only two numbers per row are looked up: how many logical qubits the
 * algorithm needs and how many non-Clifford operations it runs. Everything
 * else is computed here from the surface code error model, so the reader can
 * move the physical error rate and watch the machine grow.
 *
 * The row that checks the rest is RSA-2048. Gidney and Ekera report a code
 * distance of 27 and about twenty million physical qubits for that
 * computation at p = 10^-3. This model, given only their logical qubit and
 * Toffoli counts, independently picks d = 27. The qubit total comes out lower
 * than theirs, at about nine million, and the reason is stated in the note:
 * 2d^2 per logical qubit counts the patch and not the magic state factories
 * or the routing space between patches, which is roughly the missing factor
 * of two.
 */

const RATES = [
  { id: 'p3', label: 'p = 10⁻³', value: 1e-3 },
  { id: 'p4', label: 'p = 10⁻⁴', value: 1e-4 },
  { id: 'p25', label: 'p = 5 × 10⁻³', value: 5e-3 },
]

const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' }
const toSup = (n) => String(n).split('').map((c) => SUP[c] || c).join('')

function bigCount(value) {
  if (value === null) return 'beyond the model'
  if (value < 10000) return Math.round(value).toLocaleString('en-US')
  const exponent = Math.floor(Math.log10(value))
  const mantissa = value / 10 ** exponent
  return `${mantissa.toFixed(1)} × 10${toSup(exponent)}`
}

/** Seconds in whatever unit stops the number being unreadable. */
function duration(seconds) {
  if (seconds === null) return 'beyond the model'
  if (seconds < 60) return `${seconds.toPrecision(2)} s`
  if (seconds < 7200) return `${(seconds / 60).toPrecision(2)} min`
  if (seconds < 172800) return `${(seconds / 3600).toPrecision(2)} hours`
  const years = seconds / 3.15576e7
  if (years < 1) return `${(seconds / 86400).toPrecision(2)} days`
  return `${bigCount(years)} years`
}

export default function FtResources() {
  const [rateId, setRateId] = useState('p3')
  const [open, setOpen] = useState(null)

  const p = RATES.find((r) => r.id === rateId).value
  const rows = useMemo(() => resourceRows(p), [p])
  const current = open === null ? null : rows[open]

  return (
    <div className="fig12-panel fig-ft-resources">
      <div className="fig12-chips">
        <span className="fig12-label is-inline">Physical error rate</span>
        {RATES.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`fig12-chip${r.id === rateId ? ' is-active' : ''}`}
            onClick={() => setRateId(r.id)}
          >
            {r.label}
          </button>
        ))}
      </div>

      <table className="fig12-table fig-ft-resource-table">
        <thead>
          <tr>
            <th>Computation</th>
            <th>Logical qubits</th>
            <th>Distance</th>
            <th>Physical qubits</th>
            <th>Runtime</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={row.id}
              className={i === open ? 'is-current' : ''}
            >
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={i === open} onClick={() => setOpen(i === open ? null : i)}>{row.name}</button>
              </th>
              <td>{row.logicalQubits.toLocaleString('en-US')}</td>
              <td className="is-key">{row.distance ?? 'n/a'}</td>
              <td>{bigCount(row.qubits)}</td>
              <td className={row.seconds !== null && row.seconds > 3.15e9 ? 'is-neg' : ''}>
                {duration(row.seconds)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig12-label">Select a row for where its two input numbers come from.</p>

      {current && (
        <p className="fig12-verdict is-on">
          {current.name}, from {current.source}. The looked-up numbers are{' '}
          {current.logicalQubits.toLocaleString('en-US')} logical qubits and{' '}
          {bigCount(current.toffolis)} non-Clifford operations. At p ={' '}
          {p.toExponential(0)}{' '}
          {current.distance === null
            ? 'no distance the model considers is large enough, because the space-time volume grows faster than the extra distance suppresses it. This computation is not out of reach by a factor; it is out of reach at this error rate.'
            : `the model picks distance ${current.distance}, which is ${patchQubits(current.distance).toLocaleString('en-US')} physical qubits per logical qubit.`}
          {current.published
            ? ` The paper itself reports distance ${current.published.distance} and about ${bigCount(current.published.qubits)} physical qubits in ${duration(current.published.seconds)}.`
            : ' That paper stops at the logical level and quotes no physical total, so there is nothing here to check against.'}
        </p>
      )}

      <p className="fig12-verdict is-warn">
        Read the last two columns against each other. Factoring RSA-2048 and
        searching an AES-128 key need physical qubit counts within a factor of
        three of each other, and their runtimes differ by about sixteen orders
        of magnitude. Whether a computation is out of reach is not answered by
        the qubit count, and a headline that reports only the qubit count has
        reported the wrong half.
      </p>

      <p className="fig12-note">
        The model: a patch fails at about 0.1 (p / {SURFACE_THRESHOLD})<sup>(d+1)/2</sup>{' '}
        per code cycle, the computation occupies logical qubits times cycles of
        space-time volume, and d is the smallest odd distance whose whole volume
        fits inside a failure budget of one half. Physical qubits are 2d² per
        logical qubit and one non-Clifford operation costs d cycles of one
        microsecond. Given only the logical counts, that reproduces Gidney and
        Ekera's distance of 27 for RSA-2048 exactly. It undercounts their qubit
        total because 2d² pays for the patch and not for the magic state
        factories beside it, and it overstates their runtime because they
        consume Toffolis faster than one per d cycles.
      </p>
    </div>
  )
}
