import { useState } from 'react'
import { DATA_QUBITS, STABILISERS, commutes } from './surfaceCode.js'

/**
 * Fig. — an X-check and a Z-check, and why neighbours never collide.
 *
 * Two families of checks sharing a lattice raises an obvious worry: does
 * measuring one disturb the other? Select any X-type check and any Z-type
 * check and the figure counts how many data qubits they share and whether
 * that overlap is even or odd. It is always even on this lattice, which by
 * the same rule part 8 of the QEC chapter used is exactly the condition for
 * the two checks to commute: measuring one can be done without disturbing
 * what the other would read.
 */

export default function SurfaceCheckerboard() {
  const xChecks = STABILISERS.filter((s) => s.type === 'X')
  const zChecks = STABILISERS.filter((s) => s.type === 'Z')
  const [xId, setXId] = useState(xChecks[0].id)
  const [zId, setZId] = useState(zChecks[0].id)

  const xs = STABILISERS.find((s) => s.id === xId)
  const zs = STABILISERS.find((s) => s.id === zId)
  const shared = xs.qubits.filter((q) => zs.qubits.includes(q))
  const doCommute = commutes(xs.string, zs.string)

  return (
    <div className="fig12-panel fig-surf-checkerboard">
      <div className="fig-surf-pickrow">
        <label className="fig12-slider">
          <span>X-type check</span>
          <select value={xId} onChange={(e) => setXId(e.target.value)}>
            {xChecks.map((s) => (
              <option key={s.id} value={s.id}>{`{${s.qubits.join(',')}}`}</option>
            ))}
          </select>
        </label>
        <label className="fig12-slider">
          <span>Z-type check</span>
          <select value={zId} onChange={(e) => setZId(e.target.value)}>
            {zChecks.map((s) => (
              <option key={s.id} value={s.id}>{`{${s.qubits.join(',')}}`}</option>
            ))}
          </select>
        </label>
      </div>

      <svg
        className="fig-surf-lattice-svg"
        viewBox="0 0 240 240"
        role="img"
        aria-label="One X check and one Z check highlighted on the grid, with the qubits they share marked"
      >
        {DATA_QUBITS.map((dq) => {
          const inX = xs.qubits.includes(dq.id)
          const inZ = zs.qubits.includes(dq.id)
          const cls = inX && inZ ? 'is-both' : inX ? 'is-x' : inZ ? 'is-z' : ''
          return (
            <g key={dq.id}>
              <circle cx={dq.x} cy={dq.y} r="11" className={`fig-surf-data ${cls}`} />
              <text x={dq.x} y={dq.y + 4} className="fig-surf-data-label">{dq.id}</text>
            </g>
          )
        })}
      </svg>

      <dl className="fig12-readout">
        <div>
          <dt>Qubits both checks touch</dt>
          <dd className="is-key">{shared.length === 0 ? 'none' : `{${shared.join(',')}}`}</dd>
        </div>
        <div>
          <dt>Overlap count</dt>
          <dd>{shared.length}, {shared.length % 2 === 0 ? 'even' : 'odd'}</dd>
        </div>
        <div>
          <dt>Do the two checks commute?</dt>
          <dd className={doCommute ? 'is-key' : 'is-bad'}>{doCommute ? 'yes' : 'no'}</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${doCommute ? ' is-on' : ' is-warn'}`}>
        Every pair on this lattice comes out even, so every pair commutes.
        Measuring an X-type check and a Z-type check in either order, or at
        the same time, gives the same two answers. That is what lets a real
        device run every check every round without the checks interfering
        with each other.
      </p>

      <p className="fig12-note">
        This is the same commutation rule the QEC chapter's stabiliser part
        used on Shor's nine qubit code, applied here to checks that only ever
        touch their own small neighbourhood rather than a whole block.
      </p>
    </div>
  )
}
