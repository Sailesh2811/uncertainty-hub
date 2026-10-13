import { useState } from 'react'
import { GATES } from './gateMath.js'
import { BELL, applyOn, axis, correlation, marginal, rng } from './twoQubitMath.js'

/**
 * Fig. — everything Alice can do, and the one thing Bob sees.
 *
 * "Entanglement is not a telephone" is the correction every popular account
 * eventually makes, and it is usually made by assertion. It can be shown
 * instead, because the claim is a numerical one: whatever Alice does to her
 * half, Bob's own statistics do not move.
 *
 * So the reader is handed every option Alice has. Do nothing. Apply any gate.
 * Measure in any basis. Bob's two bars sit at 0.50 and 0.50 through all of it,
 * and the shot counter underneath wobbles only as much as shot noise allows.
 *
 * The last row is the important one. The correlation is real and it is
 * perfect, and it becomes visible only in the column that needs both records.
 * That column requires Alice to tell Bob what she got, over an ordinary
 * channel, at ordinary speed.
 */

const SHOTS = 400
const Z = axis(0)
const X = axis(Math.PI / 2)

const ACTIONS = [
  { id: 'nothing', label: 'Do nothing', apply: (p) => p },
  { id: 'x', label: 'Apply X', apply: (p) => applyOn(GATES.X, 'A', p) },
  { id: 'h', label: 'Apply H', apply: (p) => applyOn(GATES.H, 'A', p) },
  { id: 'z', label: 'Apply Z', apply: (p) => applyOn(GATES.Z, 'A', p) },
  { id: 'measZ', label: 'Measure in Z', apply: (p) => p, measures: Z },
  { id: 'measX', label: 'Measure in X', apply: (p) => p, measures: X },
]

export default function NoSignalling() {
  const [pick, setPick] = useState('nothing')
  const [seed, setSeed] = useState(29)

  const action = ACTIONS.find((a) => a.id === pick)
  const psi = action.apply(BELL['Φ+'])

  // Bob's own view, which is a marginal and therefore ignores Alice entirely.
  // Measuring on Alice's side does not change it either: averaging over her
  // outcomes gives back the same two numbers, which is the theorem.
  const bob = marginal(psi, 'B', Z)

  // The joint row does depend on Alice's choice: after X the records are
  // opposite, after H or an X measurement they are unrelated. Alice's record
  // is her own question's answer, so read the correlation in her basis.
  const joint = correlation(psi, action.measures ?? Z, Z)
  const jointText = joint > 0.99
    ? 'Perfectly matched, every single pair'
    : joint < -0.99
      ? 'Perfectly opposite, every single pair'
      : 'No pattern for this choice. Ask the matching question and it returns.'

  const next = rng(seed)
  let ones = 0
  for (let i = 0; i < SHOTS; i += 1) if (next() < bob[1]) ones += 1

  return (
    <div className="fig5-panel fig-sig">
      <div className="fig-sig-cols">
        <div className="fig-sig-col">
          <p className="fig5-label">Alice can do any of these</p>
          <div className="fig5-chips is-stack">
            {ACTIONS.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`fig5-chip${a.id === pick ? ' is-active' : ''}`}
                onClick={() => setPick(a.id)}
              >
                {a.label}
              </button>
            ))}
          </div>
          <p className="fig5-note">
            She holds one half of a Φ+ pair and never communicates with Bob.
          </p>
        </div>

        <div className="fig-sig-col is-bob">
          <p className="fig5-label">What Bob measures, on his half alone</p>
          <div className="fig5-bars">
            {bob.map((v, i) => (
              <div className="fig5-bar-row" key={i}>
                <span className="fig5-bar-key">{i}</span>
                <span className="fig5-bar-track">
                  <span className="fig5-bar-fill" style={{ width: `${v * 100}%` }} />
                </span>
                <span className="fig5-bar-val">{v.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <dl className="fig5-readout">
            <div>
              <dt>Over {SHOTS} pairs</dt>
              <dd>{SHOTS - ones} zeros, {ones} ones</dd>
            </div>
            <div>
              <dt>Bob&apos;s reading</dt>
              <dd className="is-key">a fair coin</dd>
            </div>
          </dl>
          <button type="button" className="fig5-btn" onClick={() => setSeed((s) => s + 1)}>
            Run {SHOTS} more
          </button>
        </div>
      </div>

      <table className="fig5-table fig-sig-table">
        <thead>
          <tr>
            <th scope="col">What is being looked at</th>
            <th scope="col">What it shows</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Alice&apos;s record alone</th>
            <td>A fair coin, whatever Bob does</td>
          </tr>
          <tr>
            <th scope="row">Bob&apos;s record alone</th>
            <td>A fair coin, whatever Alice does</td>
          </tr>
          <tr>
            <th scope="row">Both records, side by side</th>
            <td className="is-key">{jointText}</td>
          </tr>
        </tbody>
      </table>

      <p className="fig5-verdict is-on">
        The correlation lives in the third row, and the third row needs both
        records in one place. Getting them into one place means sending a
        message, and a message travels no faster than light.
      </p>
    </div>
  )
}
