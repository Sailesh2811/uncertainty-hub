import { useState } from 'react'
import { GATES, KET0, apply, probs } from './gateMath.js'
import { BASES, distribution, rng, draw } from './measureMath.js'

/**
 * Fig. — the same circuit, with and without a measurement in the middle.
 *
 * Chapter 2 proved that every gate can be undone and put a Trap beside it
 * saying measurement cannot. This is that Trap turned into an experiment, and
 * it is the cleanest demonstration of irreversibility available at this level
 * because the two lanes differ by exactly one thing.
 *
 * Left lane: H then H. The second H undoes the first and the answer is a
 * certain 0, every shot, forever. Right lane: H, measure, H. The measurement
 * changes no probability at the moment it runs, and it destroys the thing the
 * second H needed. The result is a fair coin.
 *
 * The middle readout is the part worth pausing on. Both lanes are 50/50 at the
 * halfway point. A reader who checked only there would conclude the two
 * circuits are the same, and the whole chapter is about why that check is not
 * enough.
 */

const SHOTS = 200

export default function Rewind() {
  const [seed, setSeed] = useState(41)

  // Left: H then H, no measurement anywhere.
  const clean = apply(GATES.H, apply(GATES.H, KET0))
  const [cleanP0] = probs(clean)

  // Right: H, a Z measurement, then H on whatever survived.
  const next = rng(seed)
  const mid = apply(GATES.H, KET0)
  let zeros = 0
  for (let i = 0; i < SHOTS; i += 1) {
    const k = draw(distribution(BASES.z.vectors, mid), next)
    const after = apply(GATES.H, BASES.z.vectors[k])
    const p = probs(after)[0]
    if (next() < p) zeros += 1
  }
  const brokenP0 = zeros / SHOTS

  return (
    <div className="fig4-panel fig-rew">
      <div className="fig-rew-lanes">
        <div className="fig-rew-lane">
          <p className="fig4-label">H, then H</p>
          <ol className="fig-rew-track">
            <li className="fig-rew-node">|0⟩</li>
            <li className="fig-rew-node is-gate">H</li>
            <li className="fig-rew-node is-gate">H</li>
            <li className="fig-rew-node is-read">read</li>
          </ol>
          <p className="fig4-note">Halfway through: an even split.</p>
          <div className="fig4-bars">
            {[cleanP0, 1 - cleanP0].map((p, i) => (
              <div className="fig4-bar-row" key={i}>
                <span className="fig4-bar-key">{i}</span>
                <span className="fig4-bar-track">
                  <span className="fig4-bar-fill" style={{ width: `${p * 100}%` }} />
                </span>
                <span className="fig4-bar-val">{p.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <p className="fig4-note is-good">Certain. The second H undid the first exactly.</p>
        </div>

        <div className="fig-rew-lane is-broken">
          <p className="fig4-label">H, measure, then H</p>
          <ol className="fig-rew-track">
            <li className="fig-rew-node">|0⟩</li>
            <li className="fig-rew-node is-gate">H</li>
            <li className="fig-rew-node is-meas">measure</li>
            <li className="fig-rew-node is-gate">H</li>
            <li className="fig-rew-node is-read">read</li>
          </ol>
          <p className="fig4-note">Halfway through: the same even split.</p>
          <div className="fig4-bars">
            {[brokenP0, 1 - brokenP0].map((p, i) => (
              <div className="fig4-bar-row" key={i}>
                <span className="fig4-bar-key">{i}</span>
                <span className="fig4-bar-track">
                  <span className="fig4-bar-fill" style={{ width: `${p * 100}%` }} />
                </span>
                <span className="fig4-bar-val">{p.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <p className="fig4-note is-bad">A coin flip. The second H had nothing left to work with.</p>
        </div>
      </div>

      <div className="fig4-chips">
        <button type="button" className="fig4-btn" onClick={() => setSeed((s) => s + 1)}>
          Run {SHOTS} more
        </button>
      </div>

      <p className="fig4-verdict is-on">
        One measurement is the only difference between the two lanes, and it
        changed nothing at the moment it ran. It threw away the relative phase
        the second H needed, and no later gate can put that back.
      </p>
    </div>
  )
}
