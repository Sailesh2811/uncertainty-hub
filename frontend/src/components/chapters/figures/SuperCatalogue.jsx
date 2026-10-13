import { useState } from 'react'
import { GATES, KET0, KET1, KETP, KETM, c, apply, probs, name, fmt, carg } from './gateMath.js'

/**
 * Fig. — every state the chapter used, in one frame, with H applied or not.
 *
 * A closing table earns its place only if it can be read two ways, and the
 * toggle is what gives it the second one. Left as it is, the table says what
 * each state would return if measured now, and three of the six rows say the
 * same thing: fifty fifty. Press the button and |+> and |-> separate
 * completely (|+i> needs a Y question, so it stays even), because H asks a different question and the phases the first
 * reading threw away decide the answer.
 *
 * That is the chapter in one control. The column that all looks the same is
 * the probability column, the column that does the work is the phase column,
 * and the gate is what converts the second into the first.
 */

const R2 = Math.SQRT1_2

const ROWS = [
  { label: '|0⟩', psi: KET0 },
  { label: '|1⟩', psi: KET1 },
  { label: '|+⟩', psi: KETP },
  { label: '|−⟩', psi: KETM },
  { label: '|+i⟩', psi: [c(R2), c(0, R2)] },
  { label: 'biased', psi: [c(Math.sqrt(0.8)), c(Math.sqrt(0.2))] },
]

const degOf = (psi) => {
  const d = Math.round(((carg(psi[1]) - carg(psi[0])) * 180) / Math.PI)
  return ((d % 360) + 360) % 360
}

export default function SuperCatalogue() {
  const [withH, setWithH] = useState(false)

  return (
    <div className="fig3-panel fig-cat">
      <div className="fig3-chips" role="group" aria-label="Measure now or after an H">
        <button
          type="button"
          className={`fig3-chip${!withH ? ' is-active' : ''}`}
          onClick={() => setWithH(false)}
        >
          Measure now
        </button>
        <button
          type="button"
          className={`fig3-chip${withH ? ' is-active' : ''}`}
          onClick={() => setWithH(true)}
        >
          Apply H, then measure
        </button>
      </div>

      <table className="fig3-table fig-cat-table">
        <thead>
          <tr>
            <th scope="col">State</th>
            <th scope="col">α</th>
            <th scope="col">β</th>
            <th scope="col">Relative phase</th>
            <th scope="col">P(0)</th>
            <th scope="col">P(1)</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => {
            const out = withH ? apply(GATES.H, row.psi) : row.psi
            const [p0, p1] = probs(out)
            const even = Math.abs(p0 - 0.5) < 0.001
            return (
              <tr key={row.label} className={even ? 'is-even' : ''}>
                <th scope="row">
                  {row.label}
                  {withH && <em>{name(out) ? ` → ${name(out)}` : ' → unnamed state'}</em>}
                </th>
                <td>{fmt(row.psi[0])}</td>
                <td>{fmt(row.psi[1])}</td>
                <td>{degOf(row.psi)}°</td>
                <td className="is-key">{p0.toFixed(2)}</td>
                <td className="is-key">{p1.toFixed(2)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <p className="fig3-verdict">
        {withH
          ? 'The phase column now decides the answer. |+⟩ and |−⟩ had the same probabilities a moment ago and now read a certain 0 and a certain 1, set by the 0° or 180° between their amplitudes. |+i⟩ still reads 0.50: a 90° phase needs a different question.'
          : 'Three rows read 0.50 and 0.50, and by this measurement alone those three states are interchangeable. The phase column is the only thing telling them apart. Now apply an H.'}
      </p>
    </div>
  )
}
