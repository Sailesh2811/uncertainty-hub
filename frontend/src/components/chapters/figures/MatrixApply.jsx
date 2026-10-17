import { useState } from 'react'
import { GATES, apply, probs, fmt, ket, name, c } from './gateMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the multiplication, with every product written out.
 *
 * This is the one figure in the chapter that is not trying to build an
 * intuition. It is trying to remove an excuse. "Applying a gate is a matrix
 * times a vector" is a sentence readers nod at and then cannot execute, and
 * the knowledge check at the end asks them to execute it.
 *
 * So the four products are printed as products, live, and the reader can drag
 * the input state until the arithmetic stops being surprising. The top row and
 * the bottom row are shown separately because that separation is the thing
 * people get wrong: the new alpha depends on the old beta, which is exactly
 * the sentence a reader who thinks of a gate as "changing the 0 part" cannot
 * say.
 */

const CHOICES = ['X', 'Z', 'H', 'S']

export default function MatrixApply() {
  const [gate, setGate] = useState('H')
  const [theta, setTheta] = useState(0)

  const rad = (theta * Math.PI) / 180
  const psi = [c(Math.cos(rad / 2)), c(Math.sin(rad / 2))]
  const U = GATES[gate]
  const out = apply(U, psi)
  const [p0, p1] = probs(out)
  const alias = name(out)

  const term = (u, x) => `(${fmt(u)})(${fmt(x)})`

  return (
    <div className="fig-mx">
      <div className="fig-mx-controls">
        <div className="fig-mx-picker">
          {CHOICES.map((g) => (
            <button
              key={g}
              type="button"
              className={`fig-mx-pick${g === gate ? ' is-active' : ''}`}
              onClick={() => setGate(g)}
            >
              {g}
            </button>
          ))}
        </div>
        <label className="fig-mx-slider">
          <span>
            Input state, tilted to <b>θ = {theta}°</b>
          </span>
          <input
            type="range"
            min="0"
            max="180"
            step="1"
            value={theta}
            onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Input state, tilted to theta"
            aria-valuetext={`theta ${theta} degrees`}
          />
        </label>
      </div>

      <div className="fig-mx-equation">
        <span className="fig-mx-name">{gate}</span>
        <span className="fig-mx-grid" aria-label={`${gate} matrix`}>
          <b>{fmt(U[0][0])}</b><b>{fmt(U[0][1])}</b>
          <b>{fmt(U[1][0])}</b><b>{fmt(U[1][1])}</b>
        </span>
        <span className="fig-mx-col">
          <b>{fmt(psi[0])}</b>
          <b>{fmt(psi[1])}</b>
        </span>
        <span className="fig-mx-eq">=</span>
        <span className="fig-mx-col is-out">
          <b>{fmt(out[0])}</b>
          <b>{fmt(out[1])}</b>
        </span>
      </div>

      <ol className="fig-mx-rows">
        <li>
          <span className="fig-mx-row-label">Top row, the new α</span>
          <span className="fig-mx-row-work">
            {term(U[0][0], psi[0])} + {term(U[0][1], psi[1])} = <b>{fmt(out[0])}</b>
          </span>
        </li>
        <li>
          <span className="fig-mx-row-label">Bottom row, the new β</span>
          <span className="fig-mx-row-work">
            {term(U[1][0], psi[0])} + {term(U[1][1], psi[1])} = <b>{fmt(out[1])}</b>
          </span>
        </li>
      </ol>

      <p className="fig-mx-out">
        |ψ′⟩ = {ket(out)}
        {alias && <span className="fig-mx-alias">that is {alias}</span>}
      </p>
      <p className="fig-mx-check">
        P(0) = {p0.toFixed(2)}, P(1) = {p1.toFixed(2)}, and they still add to{' '}
        <b>{(p0 + p1).toFixed(2)}</b>. Drag the slider as far as you like and
        pick any of the four gates above. That total never moves.
      </p>
      <SettledReadout text={`${gate} on theta ${theta} degrees: P(0) ${p0.toFixed(2)}, P(1) ${p1.toFixed(2)}, total ${(p0 + p1).toFixed(2)}.`} />
    </div>
  )
}
