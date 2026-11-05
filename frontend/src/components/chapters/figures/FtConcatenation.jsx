import { useMemo, useState } from 'react'
import {
  concatLadder,
  concatQubits,
  levelsNeeded,
  CONCAT_THRESHOLD,
} from './faultTolerance.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the threshold theorem, as a ladder you can climb.
 *
 * The theorem is usually met as a sentence: below some threshold, arbitrarily
 * long computations are possible at polylogarithmic overhead. The sentence is
 * hard to feel. The ladder is not. Drag p below 10^-4 and every extra level
 * squares the error rate while multiplying the qubit count by seven, so the
 * error column falls off a cliff and the qubit column does not. Drag p above
 * 10^-4 and the same two columns both run the wrong way, which is the
 * threshold doing its work in the only direction that matters.
 */

const TARGET = 1e-15

const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' }
const toSup = (n) => String(n).split('').map((c) => SUP[c] || c).join('')

function sci(value) {
  if (value === 0) return '0'
  if (value >= 1e-3 && value < 1e5) return value.toPrecision(3)
  const exponent = Math.floor(Math.log10(value))
  const mantissa = value / 10 ** exponent
  return `${mantissa.toFixed(1)} × 10${toSup(exponent)}`
}

function spoken(value) {
  if (value === 0) return '0'
  if (value >= 1e-3 && value < 1e5) return value.toPrecision(3)
  const exponent = Math.floor(Math.log10(value))
  const mantissa = value / 10 ** exponent
  return `${mantissa.toFixed(1)} times 10 to the ${exponent}`
}

export default function FtConcatenation() {
  // The slider moves in log space: a linear one would spend most of its
  // travel in a region where nothing changes.
  const [logP, setLogP] = useState(-5)
  const p = 10 ** logP

  const rows = useMemo(() => concatLadder(p, 5), [p])
  const below = p < CONCAT_THRESHOLD
  const needed = levelsNeeded(p, TARGET)

  return (
    <div className="fig12-panel fig-ft-concat">
      <label className="fig12-slider">
        <span>
          Physical error rate p = <b>{sci(p)}</b>
        </span>
        <input
          type="range"
          min={-6}
          max={-3}
          step={0.05}
          value={logP}
          onChange={(e) => setLogP(Number(e.target.value))}
          aria-valuetext={`p ${spoken(p)}`}
        />
      </label>

      <table className="fig12-table fig-ft-concat-table">
        <thead>
          <tr>
            <th>Levels</th>
            <th>Logical error rate</th>
            <th>Physical qubits per logical qubit</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.level} className={row.level === needed ? 'is-current' : ''}>
              <th scope="row">{row.level}</th>
              <td className={row.rate < p ? 'is-key' : 'is-neg'}>{sci(row.rate)}</td>
              <td>{concatQubits(row.level).toLocaleString('en-US')}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="fig12-readout">
        <div>
          <dt>Threshold for this scheme</dt>
          <dd>{sci(CONCAT_THRESHOLD)}</dd>
        </div>
        <div>
          <dt>Levels to reach {sci(TARGET)}</dt>
          <dd className={needed === null ? 'is-bad' : 'is-key'}>
            {needed === null ? 'unreachable' : needed}
          </dd>
        </div>
        <div>
          <dt>Qubits that costs</dt>
          <dd className={needed === null ? 'is-bad' : ''}>
            {needed === null ? 'no number works' : concatQubits(needed).toLocaleString('en-US')}
          </dd>
        </div>
      </dl>
      <SettledReadout
        text={needed === null
          ? `p ${spoken(p)}: at or above threshold, no number of levels reaches the target.`
          : `p ${spoken(p)}: ${needed} levels, ${concatQubits(needed).toLocaleString('en-US')} physical qubits per logical qubit.`}
      />

      <p className={`fig12-verdict${below ? ' is-on' : ' is-warn'}`}>
        {below
          ? `Below threshold. Each level squares the effective error rate and multiplies the qubit count by seven, so ${needed} levels and ${concatQubits(needed ?? 0).toLocaleString('en-US')} physical qubits per logical qubit buy an error rate of ${sci(TARGET)}. That is the threshold theorem: the accuracy improves doubly exponentially in the level while the cost only grows exponentially.`
          : 'At or above threshold. Every level of encoding now makes things worse, because a level 1 block has more components that can fail than the single qubit it replaced. Adding qubits here is not slow progress, it is progress in the wrong direction.'}
      </p>

      <p className="fig12-note">
        The threshold quoted here, 10⁻⁴, is the one that goes with
        concatenating the Steane code, and it is a hundred times stricter than
        the surface code chapter's 10⁻². That gap is the reason the field
        moved. Concatenation pays for its extra level with a full round of
        encoding on every qubit and every gate, so the machinery has many more
        places to fail; the surface code buys its distance by growing one flat
        patch, and its checks stay local while it does.
      </p>
    </div>
  )
}
