import { useMemo, useState } from 'react'
import {
  chainFidelity,
  purifyLadder,
  PURIFY_THRESHOLD,
  CLASSICAL_TELEPORT_BOUND,
  SEGMENT_OPTIONS,
  teleportFidelity,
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
 * One line on this figure is worth more than the numbers. Purification has a
 * fixed point at exactly one half, below which every round makes the pair
 * worse. The same line decides teleportation: a Werner pair of fidelity F
 * teleports at (2F + 1)/3, which passes the classical two thirds exactly when
 * F passes one half. (This figure used to compare F itself to two thirds,
 * which called pairs between one half and two thirds useless when they are
 * not.) The table carries the teleported fidelity beside each round.
 */

const ROUNDS = 4

export default function NetFidelity() {
  const [f0, setF0] = useState(0.95)
  const [segments, setSegments] = useState(8)

  const arrived = useMemo(() => chainFidelity(f0, segments), [f0, segments])
  const ladder = useMemo(() => purifyLadder(arrived, ROUNDS), [arrived])

  const teleported = teleportFidelity(arrived)
  const usable = teleported > CLASSICAL_TELEPORT_BOUND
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
          <dt>Teleports at (2F + 1)/3, classical best {CLASSICAL_TELEPORT_BOUND.toFixed(3)}</dt>
          <dd className={usable ? 'is-key' : 'is-bad'}>{teleported.toFixed(4)}</dd>
        </div>
      </dl>
      <SettledReadout text={`F0 ${f0.toFixed(3)}, ${segments} segments: fidelity on arrival ${arrived.toFixed(4)}, teleports at ${teleported.toFixed(4)}, ${repairable ? 'repairable and better than any classical strategy' : 'below the purification threshold and no better than a classical guess'}.`} />

      <table className="fig12-table fig-net-purify-table">
        <thead>
          <tr>
            <th>Round</th>
            <th>Fidelity</th>
            <th>Teleports at</th>
            <th>Raw pairs</th>
          </tr>
        </thead>
        <tbody>
          {ladder.map((row) => {
            const beats = teleportFidelity(row.fidelity) > CLASSICAL_TELEPORT_BOUND
            return (
              <tr key={row.round} className={beats ? 'is-current' : ''}>
                <th scope="row">{row.round}</th>
                <td className={beats ? 'is-key' : 'is-neg'}>{row.fidelity.toFixed(4)}</td>
                <td>{teleportFidelity(row.fidelity).toFixed(4)}</td>
                <td>{row.pairs.toFixed(1)}</td>
              </tr>
            )
          })}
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
        the other. The line that matters is computed here rather than drawn
        on: purification has a fixed point at exactly F = 1/2, and a pair of
        fidelity F teleports at (2F + 1)/3, which beats the classical 2/3 that
        Quantum Teleportation derived exactly when F is above 1/2. For these
        pairs the two lines are one line.
      </p>
    </div>
  )
}
