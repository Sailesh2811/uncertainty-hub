import { useMemo, useState } from 'react'
import {
  chainFidelity,
  purifyLadder,
  PURIFY_THRESHOLD,
  CLASSICAL_TELEPORT_BOUND,
  SEGMENT_OPTIONS,
} from './quantumNetworking.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - what swapping costs in quality, and what buying it back costs in
 * pairs.
 *
 * The previous figure counted pairs and ignored whether they were any good.
 * They are not: every swap mixes two imperfect states and the result is worse
 * than either input, so a chain of thirty two segments arrives with a fidelity
 * no protocol can use. Purification runs the other way, at two pairs consumed
 * per round and a success probability well under one.
 *
 * Two lines on this figure are worth more than the numbers. Purification has
 * a fixed point at exactly one half, below which every round makes the pair
 * worse, and teleportation only beats every classical strategy above two
 * thirds. Between them they say which links are worth repairing.
 */

const ROUNDS = 4

export default function NetFidelity() {
  const [f0, setF0] = useState(0.95)
  const [segments, setSegments] = useState(8)

  const arrived = useMemo(() => chainFidelity(f0, segments), [f0, segments])
  const ladder = useMemo(() => purifyLadder(arrived, ROUNDS), [arrived])

  const usable = arrived > CLASSICAL_TELEPORT_BOUND
  const repairable = arrived > PURIFY_THRESHOLD
  const recovered = ladder[ladder.length - 1]

  return (
    <div className="fig12-panel fig-net-fidelity">
      <label className="fig12-slider">
        <span>Fidelity of one fresh segment F0 = <b>{f0.toFixed(3)}</b></span>
        <input
          type="range"
          min={0.5}
          max={0.999}
          step={0.001}
          value={f0}
          onChange={(e) => setF0(Number(e.target.value))}
          aria-valuetext={`F0 ${f0.toFixed(3)}`}
        />
      </label>

      <div className="fig12-chips">
        <span className="fig12-label is-inline">Segments swapped</span>
        {SEGMENT_OPTIONS.filter((n) => n > 1).map((n) => (
          <button
            key={n}
            type="button"
            className={`fig12-chip${n === segments ? ' is-active' : ''}`}
            onClick={() => setSegments(n)}
          >
            {n}
          </button>
        ))}
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Fidelity on arrival</dt>
          <dd className={usable ? 'is-key' : 'is-bad'}>{arrived.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Purification threshold</dt>
          <dd>{PURIFY_THRESHOLD.toFixed(2)}</dd>
        </div>
        <div>
          <dt>Useful teleportation above</dt>
          <dd>{CLASSICAL_TELEPORT_BOUND.toFixed(3)}</dd>
        </div>
      </dl>
      <SettledReadout text={`F0 ${f0.toFixed(3)}, ${segments} segments: fidelity on arrival ${arrived.toFixed(4)}, ${repairable ? 'repairable' : 'below the purification threshold'}.`} />

      <table className="fig12-table fig-net-purify-table">
        <thead>
          <tr>
            <th>Purification rounds</th>
            <th>Fidelity</th>
            <th>Raw pairs consumed</th>
          </tr>
        </thead>
        <tbody>
          {ladder.map((row) => (
            <tr key={row.round} className={row.fidelity > CLASSICAL_TELEPORT_BOUND ? 'is-current' : ''}>
              <th scope="row">{row.round}</th>
              <td className={row.fidelity > CLASSICAL_TELEPORT_BOUND ? 'is-key' : 'is-neg'}>
                {row.fidelity.toFixed(4)}
              </td>
              <td>{row.pairs.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className={`fig12-verdict${repairable ? ' is-on' : ' is-warn'}`}>
        {repairable
          ? `After ${segments} segments the pair arrives at ${arrived.toFixed(4)}, above the purification threshold, so it can be repaired. Four rounds bring it to ${recovered.fidelity.toFixed(4)} and cost ${recovered.pairs.toFixed(0)} raw pairs for every one that comes out.`
          : `After ${segments} segments the pair arrives at ${arrived.toFixed(4)}, below the purification threshold of one half. Every round of purification now makes it worse rather than better. This link cannot be repaired at the far end; it has to be built better or cut into shorter pieces.`}
      </p>

      <p className="fig12-note">
        Read the last column against the previous figure. A repeater chain
        producing one pair per second, feeding four rounds of purification at{' '}
        {recovered.pairs.toFixed(0)} raw pairs each, delivers a usable pair
        every {recovered.pairs.toFixed(0)} seconds. Rate and fidelity are not
        two separate problems that can be solved separately; buying one spends
        the other. The two lines that matter are computed here rather than
        drawn on: purification has a fixed point at exactly F = 1/2, and
        teleportation beats every classical strategy only above F = 2/3, the
        number the teleportation chapter derived.
      </p>
    </div>
  )
}
