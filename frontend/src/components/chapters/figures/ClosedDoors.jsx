import { useState } from 'react'
import BlochBars from './BlochBars.jsx'
import { blochOf, CLASSICAL_FIDELITY, SAMPLE_STATES } from './teleport.js'

/**
 * Fig. — the two obvious ways to move a state, and why both are closed.
 *
 * The protocol only looks clever once the reader has felt the problem, and the
 * problem is that the two things anyone would try first are both ruled out by
 * results they already have.
 *
 * Measure it and send the answer: chapter 4 showed a measurement returns one
 * bit and replaces the state with the answer. The figure runs that strategy
 * and reports the fidelity, which averages 2/3 over the sphere and is exactly
 * as bad as it looks for a state near the equator.
 *
 * Copy it and send the copy: chapter 4 proved no machine can. There is nothing
 * to simulate, so that door is drawn shut rather than measured.
 *
 * The third row is what the chapter is about, and it is deliberately left
 * empty until the reader has seen the first two fail.
 */

const STRATEGIES = [
  {
    id: 'measure',
    label: 'Measure it and send the result',
    note: 'Alice measures her qubit in the 0 or 1 question, sends the one bit she got, and Bob prepares that state. It is the only thing classical physics allows, and the measurement lesson already said what it costs.',
  },
  {
    id: 'copy',
    label: 'Copy it and send the copy',
    note: 'There is no machine that copies an unknown state. The measurement lesson proved it from linearity alone, so this is not a hard engineering problem, it is a closed door.',
  },
]

/** Measure along z, send the bit, prepare that basis state. */
function measureAndResend(theta) {
  const p0 = Math.cos(theta / 2) ** 2
  // Outcome 0 leaves Bob with |0>, whose overlap with |psi> is p0; outcome 1
  // leaves him with |1>. Averaging over the two outcomes gives the fidelity
  // for this particular state.
  return p0 * p0 + (1 - p0) * (1 - p0)
}

export default function ClosedDoors() {
  const [pick, setPick] = useState('measure')
  const [stateId, setStateId] = useState('|+>')

  const strategy = STRATEGIES.find((s) => s.id === pick)
  const sample = SAMPLE_STATES.find((s) => s.id === stateId)
  const want = blochOf(sample.theta, sample.phi)

  // What Bob is left holding, averaged over Alice's two outcomes. It is a
  // mixture rather than a pure state, and its Bloch vector is the z axis
  // shrunk onto whatever the measurement could see.
  const got = { x: 0, y: 0, z: Math.cos(sample.theta) }
  const fid = pick === 'measure' ? measureAndResend(sample.theta) : null

  return (
    <div className="fig8-panel fig-doors">
      <div className="fig8-chips" role="group" aria-label="Strategy">
        {STRATEGIES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`fig8-chip${s.id === pick ? ' is-active' : ''}`}
            onClick={() => setPick(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {pick === 'measure' && (
        <>
          <div className="fig8-chips">
            <span className="fig8-label is-inline">The state to move</span>
            {SAMPLE_STATES.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`fig8-chip${s.id === stateId ? ' is-active' : ''}`}
                onClick={() => setStateId(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="fig-doors-pair">
            <BlochBars vector={want} label="What Alice had" />
            <BlochBars
              vector={got}
              ghost={want}
              label="What Bob ends up with"
              note="The faint bars are the target."
            />
          </div>

          <dl className="fig8-readout">
            <div>
              <dt>Fidelity for this state</dt>
              <dd className="is-key">{fid.toFixed(3)}</dd>
            </div>
            <div>
              <dt>Averaged over all states</dt>
              <dd>{CLASSICAL_FIDELITY.toFixed(3)}</dd>
            </div>
            <div>
              <dt>What a perfect transfer scores</dt>
              <dd>1.000</dd>
            </div>
          </dl>

          <p className={`fig8-verdict${fid > 0.999 ? '' : ' is-warn'}`}>
            {fid > 0.999
              ? 'This particular state survives, because it happens to be one of the two answers the measurement can give. Try any of the others and the transfer falls apart.'
              : `The x and y bars are gone entirely and the z bar is all that survived. Fidelity ${fid.toFixed(2)}, and no amount of care improves it: the measurement asked one question and everything the state knew about the other two axes went with the answer.`}
          </p>
        </>
      )}

      {pick === 'copy' && (
        <div className="fig-doors-shut">
          <p className="fig-doors-shut-title">No such machine exists</p>
          <p className="fig8-note">
            The measurement lesson built a copier, defined it on |0⟩ and on |1⟩, and watched
            linearity decide what it must do to |+⟩. What it produces is an
            entangled pair rather than two copies. That is a theorem, so there
            is nothing here to measure and nothing to improve.
          </p>
        </div>
      )}

      <p className="fig8-note">{strategy.note}</p>

      <p className="fig8-verdict is-on">
        Both doors are shut, and they are shut by results the reader already
        has. Teleportation gets through anyway, and the rest of this chapter is
        how.
      </p>
    </div>
  )
}
