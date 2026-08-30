import { useState } from 'react'
import { c } from './gateMath.js'
import { BASES, distribution, rng } from './measureMath.js'

/**
 * Fig. — how you find out what a state was, given that looking destroys it.
 *
 * Chapter 1 raised this and left it open: one measurement gives one bit, so
 * how does anyone ever learn α and β? The answer is that you do not learn them
 * from a state. You learn them from many identical copies, measured in three
 * different bases, and what comes back is three averages rather than three
 * numbers read off a dial.
 *
 * The three bases are not a convention. A qubit's state is three numbers on
 * the Bloch sphere, so three questions are the fewest that can pin it down,
 * and each question can only ever return an average because each individual
 * answer is one bit. That is the whole of state tomography, and it is within
 * reach of a beginner precisely because the chapter has already built the
 * pieces.
 *
 * The hidden states are all real, so their y component is genuinely zero. The
 * Y row therefore reads a noisy nothing, which is the most useful row on the
 * panel: it shows what a measurement looks like when the answer is zero, and
 * it shows that you had to ask in order to find out.
 */

const BUDGETS = [30, 120, 600, 3000]

/* Real states in the x-z plane, so the circle below can show the whole truth
   and the reader can check the reconstruction by eye. */
const HIDDEN = [
  { id: 'a', theta: 50 },
  { id: 'b', theta: 90 },
  { id: 'c', theta: 145 },
  { id: 'd', theta: 200 },
]

const ketAt = (deg) => {
  const t = (deg * Math.PI) / 180
  return [c(Math.cos(t / 2)), c(Math.sin(t / 2))]
}

/** The measured average for one basis: +1 for the first answer, −1 for the second. */
function expectation(basis, psi, shots, seed) {
  const probs = distribution(basis.vectors, psi)
  const next = rng(seed)
  let first = 0
  for (let i = 0; i < shots; i += 1) if (next() < probs[0]) first += 1
  return (2 * first) / shots - 1
}

const SIZE = 170
const O = SIZE / 2
const R = 62

export default function Tomography() {
  const [pick, setPick] = useState('a')
  const [budget, setBudget] = useState(120)
  const [seed, setSeed] = useState(31)
  const [revealed, setRevealed] = useState(false)

  const hidden = HIDDEN.find((h) => h.id === pick)
  const psi = ketAt(hidden.theta)
  const per = Math.round(budget / 3)

  const rows = [
    { key: 'x', basis: BASES.x, seed: seed + 11 },
    { key: 'y', basis: BASES.y, seed: seed + 22 },
    { key: 'z', basis: BASES.z, seed: seed + 33 },
  ].map((r) => ({ ...r, value: expectation(r.basis, psi, per, r.seed) }))

  const [ex, ey, ez] = rows.map((r) => r.value)
  const length = Math.hypot(ex, ey, ez)

  const truth = {
    x: Math.sin((hidden.theta * Math.PI) / 180),
    z: Math.cos((hidden.theta * Math.PI) / 180),
  }

  const pt = (x, z) => ({ x: O + x * R, y: O - z * R })
  const est = pt(ex, ez)
  const tru = pt(truth.x, truth.z)
  const miss = Math.hypot(ex - truth.x, ez - truth.z)

  return (
    <div className="fig4-panel fig-tom">
      <div className="fig-tom-controls">
        <div>
          <p className="fig4-label">An unknown state</p>
          <div className="fig4-chips">
            {HIDDEN.map((h) => (
              <button
                key={h.id}
                type="button"
                className={`fig4-chip${h.id === pick ? ' is-active' : ''}`}
                onClick={() => { setPick(h.id); setRevealed(false) }}
              >
                State {h.id.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="fig4-label">Total shots to spend</p>
          <div className="fig4-chips">
            {BUDGETS.map((b) => (
              <button
                key={b}
                type="button"
                className={`fig4-chip${b === budget ? ' is-active' : ''}`}
                onClick={() => setBudget(b)}
              >
                {b.toLocaleString()}
              </button>
            ))}
            <button type="button" className="fig4-btn" onClick={() => setSeed((s) => s + 1)}>
              Run again
            </button>
          </div>
        </div>
      </div>

      <div className="fig-tom-body">
        <div className="fig-tom-rows">
          {rows.map((r) => (
            <div className="fig-tom-row" key={r.key}>
              <span className="fig-tom-name">
                Measure {r.basis.label}
                <em>{per.toLocaleString()} shots</em>
              </span>
              <span className="fig-tom-track">
                <span className="fig-tom-zero" />
                <span
                  className="fig-tom-fill"
                  style={{
                    left: `${50 + Math.min(0, r.value) * 50}%`,
                    width: `${Math.abs(r.value) * 50}%`,
                  }}
                />
              </span>
              <span className="fig-tom-val">{r.value.toFixed(2)}</span>
            </div>
          ))}
        </div>

        <div className="fig-tom-sphere">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`Reconstruction, off by ${miss.toFixed(2)}`}>
            <circle className="fig-axis-ring" cx={O} cy={O} r={R} />
            <line className="fig4-axis is-faint" x1={O - R - 8} y1={O} x2={O + R + 8} y2={O} />
            <line className="fig4-axis is-faint" x1={O} y1={O - R - 8} x2={O} y2={O + R + 8} />
            {revealed && (
              <>
                <line className="fig-tom-true" x1={O} y1={O} x2={tru.x} y2={tru.y} />
                <circle className="fig-tom-true-tip" cx={tru.x} cy={tru.y} r="4" />
              </>
            )}
            <line className="fig-tom-est" x1={O} y1={O} x2={est.x} y2={est.y} />
            <circle className="fig-tom-est-tip" cx={est.x} cy={est.y} r="4.5" />
          </svg>
          <p className="fig4-note">
            {revealed ? 'Faint arrow is the truth, solid arrow is what the shots said.' : 'The arrow is built from the three averages on the left.'}
          </p>
        </div>
      </div>

      <dl className="fig4-readout">
        <div>
          <dt>Reconstructed state</dt>
          <dd>{ex.toFixed(2)} x, {ey.toFixed(2)} y, {ez.toFixed(2)} z</dd>
        </div>
        <div>
          <dt>Its length, which should be 1</dt>
          <dd className="is-key">{length.toFixed(3)}</dd>
        </div>
        {revealed && (
          <div>
            <dt>Off by</dt>
            <dd>{miss.toFixed(3)}</dd>
          </div>
        )}
      </dl>

      <div className="fig4-chips">
        <button type="button" className="fig4-btn" onClick={() => setRevealed((v) => !v)}>
          {revealed ? 'Hide the answer' : 'Reveal the state'}
        </button>
      </div>

      <p className={`fig4-verdict${budget >= 3000 ? ' is-on' : ''}`}>
        {budget >= 3000
          ? 'With a thousand shots per question the arrow lands almost exactly on the state, and its length is almost exactly 1. Nothing here read an amplitude. Three averages did the whole job.'
          : 'Notice the Y row. It hovers around zero and it wobbles, and the only way to find out that it was zero was to spend shots asking. Raise the budget and watch all three rows steady.'}
      </p>
    </div>
  )
}
