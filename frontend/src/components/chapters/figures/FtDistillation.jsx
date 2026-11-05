import { useMemo, useState } from 'react'
import {
  distillLadder,
  distillRoundsNeeded,
  DISTILL_INPUTS,
  DISTILL_FIXED_POINT,
} from './faultTolerance.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - fifteen noisy states in, one clean state out.
 *
 * This is the figure that prices the missing gate. The recursion is
 * p -> 35 p^3, so the interesting behaviour is entirely in the cube: at
 * p = 10^-3 one round already reaches 3.5 x 10^-8 and two rounds reach
 * 10^-21, which is far below anything an algorithm needs. Distillation is not
 * the expensive part because it converges slowly. It converges absurdly fast.
 * It is expensive because each round costs a factor of fifteen in states, and
 * because a real algorithm wants billions of the output.
 *
 * Push the slider past 0.169 and the protocol inverts: 35p^3 is larger than p
 * there, so every round makes the state worse. That fixed point is computed,
 * not drawn on.
 */

const TARGET = 1e-12

const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' }
const toSup = (n) => String(n).split('').map((c) => SUP[c] || c).join('')

function sci(value) {
  if (value === 0) return '0'
  if (value >= 1e-3 && value < 1) return value.toPrecision(3)
  const exponent = Math.floor(Math.log10(value))
  const mantissa = value / 10 ** exponent
  return `${mantissa.toFixed(1)} × 10${toSup(exponent)}`
}

function spoken(value) {
  if (value === 0) return '0'
  if (value >= 1e-3 && value < 1) return value.toPrecision(3)
  const exponent = Math.floor(Math.log10(value))
  const mantissa = value / 10 ** exponent
  return `${mantissa.toFixed(1)} times 10 to the ${exponent}`
}

export default function FtDistillation() {
  const [logP, setLogP] = useState(-3)
  const p = 10 ** logP

  const rows = useMemo(() => distillLadder(p, 3), [p])
  const rounds = distillRoundsNeeded(p, TARGET)
  const works = p < DISTILL_FIXED_POINT

  return (
    <div className="fig12-panel fig-ft-distill">
      <label className="fig12-slider">
        <span>
          Raw magic state error rate p = <b>{sci(p)}</b>
        </span>
        <input
          type="range"
          min={-4}
          max={-0.5}
          step={0.05}
          value={logP}
          onChange={(e) => setLogP(Number(e.target.value))}
          aria-valuetext={`p ${spoken(p)}`}
        />
      </label>

      <table className="fig12-table fig-ft-distill-table">
        <thead>
          <tr>
            <th>Rounds</th>
            <th>Error rate out</th>
            <th>Raw states spent per output</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.round} className={row.round === rounds ? 'is-current' : ''}>
              <th scope="row">{row.round}</th>
              <td className={row.rate < p || row.round === 0 ? 'is-key' : 'is-neg'}>
                {sci(row.rate)}
              </td>
              <td>{row.cost.toLocaleString('en-US')}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="fig12-readout">
        <div>
          <dt>Inputs per output, per round</dt>
          <dd>{DISTILL_INPUTS}</dd>
        </div>
        <div>
          <dt>Rounds to reach {sci(TARGET)}</dt>
          <dd className={rounds === null ? 'is-bad' : 'is-key'}>
            {rounds === null ? 'never' : rounds}
          </dd>
        </div>
        <div>
          <dt>Protocol fixed point</dt>
          <dd className={works ? '' : 'is-bad'}>{DISTILL_FIXED_POINT.toFixed(3)}</dd>
        </div>
      </dl>
      <SettledReadout
        text={rounds === null
          ? `p ${spoken(p)}: no number of rounds reaches the target.`
          : `p ${spoken(p)}: ${rounds} ${rounds === 1 ? 'round' : 'rounds'} to reach the target.`}
      />

      <p className={`fig12-verdict${works ? ' is-on' : ' is-warn'}`}>
        {works
          ? `Two rounds and ${(DISTILL_INPUTS ** 2).toLocaleString('en-US')} raw states buy an output far cleaner than any algorithm in this chapter needs. The cube in 35p³ is why: the output only fails when three of the fifteen inputs conspire.`
          : `Above 0.169 the recursion runs backwards, because 35p³ is now larger than p. Feeding this protocol states this noisy makes them worse with every round. A distillation factory is not a way to fix arbitrarily bad hardware; it needs states that are already fairly good.`}
      </p>

      <p className="fig12-note">
        Two limits worth naming. The output can never be cleaner than the
        logical error rate of the Clifford gates running the protocol, since
        those gates can fail too, so distilling past the code's own error rate
        buys nothing. And every state consumed is a state some patch of surface
        code had to hold and route, which is why published resource estimates
        spend a large share of the whole machine on the factories rather than
        on the computation.
      </p>
    </div>
  )
}
