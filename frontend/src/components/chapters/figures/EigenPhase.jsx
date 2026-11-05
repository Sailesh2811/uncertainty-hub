import { useState } from 'react'
import { KNOWN_GATES } from './qpe.js'

/**
 * Fig. — the number the chapter is about, on gates the reader already owns.
 *
 * "Estimate the eigenvalue of a unitary" is a sentence that sounds like it
 * belongs to a different course. It does not, and the fastest way to show that
 * is to point at Z, S and T. Each of them leaves |1⟩ exactly where it is and
 * multiplies it by a phase, so each of them already is an eigenvalue problem,
 * and the reader has been applying them since chapter 2.
 *
 * The dial is the whole idea. A unitary cannot stretch or shrink its
 * eigenvector, so the eigenvalue has magnitude 1 and the only thing left to
 * know about it is where on the circle it sits. One number between 0 and 1,
 * measured in turns. That is phi.
 *
 * The last row is put there on purpose. A third of a turn is a perfectly
 * ordinary phase and no register of any size can write it down exactly, which
 * is the fact parts 07 and 08 are built on.
 */
export default function EigenPhase() {
  const [pick, setPick] = useState(1)
  const gate = KNOWN_GATES[pick]
  const turns = gate.phase
  const degrees = turns * 360

  return (
    <div className="fig11-panel">
      <div className="fig11-chips" role="group" aria-label="Which unitary">
        {KNOWN_GATES.map((g, i) => (
          <button
            key={g.name}
            type="button"
            className={`fig11-chip${i === pick ? ' is-active' : ''}`}
            onClick={() => setPick(i)}
          >
            {g.name}
          </button>
        ))}
      </div>

      <div className="fig-qpe-eigen">
        <svg viewBox="-60 -60 120 120" className="fig-qpe-dial" role="img" aria-label={`Phase of ${gate.name}`}>
          <circle className="fig-qpe-dial-ring" cx="0" cy="0" r="46" />
          <line className="fig-qpe-dial-axis" x1="-52" y1="0" x2="52" y2="0" />
          <line className="fig-qpe-dial-axis" x1="0" y1="-52" x2="0" y2="52" />
          <line
            className="fig-qpe-dial-hand"
            x1="0"
            y1="0"
            x2={(Math.cos(turns * 2 * Math.PI) * 44).toFixed(2)}
            y2={(-Math.sin(turns * 2 * Math.PI) * 44).toFixed(2)}
          />
          <circle className="fig-qpe-dial-pin" cx="0" cy="0" r="3" />
          <text className="fig-qpe-dial-tick" x="50" y="12">1</text>
        </svg>

        <dl className="fig11-readout">
          <div>
            <dt>The equation</dt>
            <dd>{gate.name} |1⟩ = e<sup>2πiφ</sup> |1⟩</dd>
          </div>
          <div>
            <dt>Eigenvector</dt>
            <dd>|1⟩, unchanged by the gate</dd>
          </div>
          <div>
            <dt>Eigenvalue</dt>
            <dd>e<sup>i {gate.angle}</sup>, on the unit circle</dd>
          </div>
          <div>
            <dt>phi, in turns</dt>
            <dd className="is-key">{turns.toFixed(4)}, which is {degrees.toFixed(1)} degrees</dd>
          </div>
        </dl>
      </div>

      <p className="fig11-note">{gate.note}</p>

      <p className={`fig11-verdict${gate.bits ? ' is-on' : ' is-warn'}`}>
        {gate.bits
          ? `A ${gate.bits}-qubit counting register writes phi = ${turns.toFixed(4)} exactly, so the algorithm returns it with certainty.`
          : 'phi = 0.3333 is not k over any power of two, so no counting register can write it exactly. The algorithm returns the nearest value it can hold, and part 08 is about how often that is good enough.'}
      </p>

      <p className="fig11-note">
        Every one of these is unitary, so none of them can stretch its
        eigenvector. That is the reason phi is the only unknown: the eigenvalue
        has magnitude 1 by force, and a point on the unit circle is one number.
      </p>
    </div>
  )
}
