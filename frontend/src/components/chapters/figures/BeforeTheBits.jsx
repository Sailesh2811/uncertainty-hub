import { useState } from 'react'
import BlochBars from './BlochBars.jsx'
import { circuitOf, run } from './registerMath.js'
import { prepare, PAIR, BELL_MEAS, blochOf } from './teleport.js'

/**
 * Fig. — what Bob has before the two bits arrive, which is nothing.
 *
 * This is the figure that answers the word teleportation. Alice's measurement
 * happens, and at that instant Bob's qubit is described by one of four states
 * rather than by any particular one. What can he see?
 *
 * Nothing that depends on the state being sent. His reduced state is maximally
 * mixed, exactly, at every setting of the two dials. The Bloch bars sit at
 * zero and stay there.
 *
 * That is the whole no faster than light argument, and it is the same one
 * chapter 7 made about the qubit in transit. It also explains why the protocol
 * cannot be finished early: there is nothing in Bob's hands to finish until
 * two ordinary classical bits have travelled to him at ordinary speed.
 */

export default function BeforeTheBits() {
  const [theta, setTheta] = useState(63)
  const [phi, setPhi] = useState(40)

  const t = (theta * Math.PI) / 180
  const p = (phi * Math.PI) / 180
  const want = blochOf(t, p)

  const result = run(circuitOf(3, [...prepare(t, p), ...PAIR, ...BELL_MEAS]))
  const bob = result.reducedStates[2]
  const len = Math.hypot(bob.x, bob.y, bob.z)

  return (
    <div className="fig8-panel fig-btb">
      <div className="fig-btb-dials">
        <label className="fig8-slider">
          <span>The state Alice is sending, θ = <b>{theta}°</b></span>
          <input type="range" min="0" max="180" step="1" value={theta} onChange={(e) => setTheta(Number(e.target.value))} aria-valuetext={`theta ${theta} degrees, Bob's arrow length ${len.toFixed(3)}`} />
        </label>
        <label className="fig8-slider">
          <span>and φ = <b>{phi}°</b></span>
          <input type="range" min="0" max="360" step="1" value={phi} onChange={(e) => setPhi(Number(e.target.value))} aria-label={`The state Alice is sending, and φ = ${phi}°`} aria-valuetext={`phi ${phi} degrees, Bob's arrow length ${len.toFixed(3)}`} />
        </label>
      </div>

      <div className="fig-btb-pair">
        <BlochBars vector={want} label="What Alice is sending" />
        <BlochBars
          vector={bob}
          label="What Bob's qubit looks like, before the bits arrive"
          note="Move either dial. These three bars do not move."
        />
      </div>

      <dl className="fig8-readout">
        <div>
          <dt>Length of Bob&apos;s arrow</dt>
          <dd className="is-key">{len.toFixed(6)}</dd>
        </div>
        <div>
          <dt>Which means</dt>
          <dd>a fair coin in every basis</dd>
        </div>
        <div>
          <dt>Information about the state available to Bob</dt>
          <dd>none</dd>
        </div>
      </dl>

      <p className="fig8-verdict is-on">
        Drag both dials over their whole range. Alice&apos;s bars sweep through
        every state there is and Bob&apos;s stay flat at zero, exactly. Nothing
        has arrived, nothing can be extracted, and the protocol is stuck until
        two classical bits travel to him the ordinary way.
      </p>

      <p className="fig8-note">
        This is the same fact the Superdense Coding lesson used: half of an entangled pair is
        maximally mixed, and no operation on the other half can change that.
        Here it is doing the work of ruling out faster than light signalling.
      </p>
    </div>
  )
}
