import { useState } from 'react'
import { circuitOf, run, labelOf } from './registerMath.js'

/**
 * Fig. — a three qubit gate, built out of two qubit gates, checked by hand.
 *
 * The Toffoli gate flips its target when both controls are 1. Hardware has no
 * such instruction: real machines offer one and two qubit gates and nothing
 * else. So a compiler takes the Toffoli you wrote and emits fifteen gates, six
 * of them CNOTs, and this figure is that emission with a truth table attached.
 *
 * Two things make it worth a part rather than a footnote. It is the concrete
 * form of universality, which is otherwise an abstract claim: a small gate set
 * reaches everything, and here is one case where you can watch it happen. And
 * the cost is the reason T counts are quoted for fault tolerant algorithms,
 * because the T gates in this list are the expensive ones once error
 * correction is involved.
 *
 * The truth table is computed from the decomposition rather than written down,
 * so a reader can flip the controls and watch the fifteen gates reproduce the
 * one gate on every input.
 */

const TD = -Math.PI / 4

/* The textbook decomposition. T-dagger is written as RZ(-pi/4): the engine has
   no TDG gate, and the two differ only by a global phase, which nothing in the
   circuit or in any later measurement can see. */
const DECOMP = [
  ['H', [2]],
  ['CX', [2], [1]],
  ['RZ', [2], [], TD],
  ['CX', [2], [0]],
  ['T', [2]],
  ['CX', [2], [1]],
  ['RZ', [2], [], TD],
  ['CX', [2], [0]],
  ['T', [1]],
  ['T', [2]],
  ['H', [2]],
  ['CX', [1], [0]],
  ['T', [0]],
  ['RZ', [1], [], TD],
  ['CX', [1], [0]],
]

const glyph = ([type, targets, controls]) => {
  const t = type === 'RZ' ? 'T†' : type
  const wire = `q${targets[0]}`
  return controls?.length ? `${t} ${wire} from q${controls[0]}` : `${t} ${wire}`
}

const prep = (a, b) => [...(a ? [['X', [0]]] : []), ...(b ? [['X', [1]]] : [])]

/** Where the amplitude ends up, as a label, for a basis input. */
function outcomeOf(steps) {
  const result = run(circuitOf(3, steps))
  let best = 0
  let bestP = 0
  result.statevector.forEach((z, i) => {
    const p = z.re * z.re + z.im * z.im
    if (p > bestP) { bestP = p; best = i }
  })
  return { label: labelOf(best, 3), certain: bestP > 0.999 }
}

export default function ToffoliBuild() {
  const [step, setStep] = useState(DECOMP.length)
  const [a, setA] = useState(1)
  const [b, setB] = useState(1)

  const shown = DECOMP.slice(0, step)
  const live = outcomeOf([...prep(a, b), ...shown])
  const target = outcomeOf([...prep(a, b), ['CCX', [2], [0, 1]]])
  const matches = step === DECOMP.length && live.label === target.label

  const rows = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([ca, cb]) => ({
    ca,
    cb,
    one: outcomeOf([...prep(ca, cb), ['CCX', [2], [0, 1]]]).label,
    many: outcomeOf([...prep(ca, cb), ...DECOMP]).label,
  }))

  return (
    <div className="fig6-panel fig-toff">
      <div className="fig6-chips">
        <span className="fig6-label is-inline">Controls</span>
        {[[0, 0], [0, 1], [1, 0], [1, 1]].map(([ca, cb]) => (
          <button
            key={`${ca}${cb}`}
            type="button"
            className={`fig6-chip${a === ca && b === cb ? ' is-active' : ''}`}
            onClick={() => { setA(ca); setB(cb) }}
          >
            q0={ca}, q1={cb}
          </button>
        ))}
      </div>

      <div className="fig-toff-list">
        {DECOMP.map((g, i) => (
          <span key={i} className={`fig-toff-gate${i < step ? ' is-done' : ''}${g[2]?.length ? ' is-two' : ''}`}>
            <em>{i + 1}</em>
            {glyph(g)}
          </span>
        ))}
      </div>

      <div className="fig6-chips">
        <button
          type="button"
          className="fig6-btn"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
        >
          Back
        </button>
        <span className="fig6-counter">Gate {step} of {DECOMP.length}</span>
        <button
          type="button"
          className="fig6-btn is-primary"
          onClick={() => setStep((s) => Math.min(DECOMP.length, s + 1))}
          disabled={step === DECOMP.length}
        >
          Next
        </button>
      </div>

      <dl className="fig6-readout">
        <div>
          <dt>Where the register is now</dt>
          <dd className="is-key">{live.certain ? `|${live.label}⟩` : 'in a superposition, mid decomposition'}</dd>
        </div>
        <div>
          <dt>Where one Toffoli would put it</dt>
          <dd>|{target.label}⟩</dd>
        </div>
      </dl>

      <table className="fig6-table fig-toff-table">
        <thead>
          <tr>
            <th scope="col">q0</th>
            <th scope="col">q1</th>
            <th scope="col">One Toffoli</th>
            <th scope="col">These fifteen gates</th>
            <th scope="col">Agree?</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.ca}${r.cb}`} className={r.ca && r.cb ? 'is-flip' : ''}>
              <th scope="row">{r.ca}</th>
              <td>{r.cb}</td>
              <td>|{r.one}⟩</td>
              <td>|{r.many}⟩</td>
              <td className="is-key">{r.one === r.many ? 'yes' : 'no'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="fig6-readout">
        <div>
          <dt>Gates in total</dt>
          <dd>{DECOMP.length}</dd>
        </div>
        <div>
          <dt>Two qubit gates</dt>
          <dd className="is-key">{DECOMP.filter((g) => g[2]?.length).length}</dd>
        </div>
        <div>
          <dt>T and T† gates</dt>
          <dd>{DECOMP.filter((g) => g[0] === 'T' || g[0] === 'RZ').length}</dd>
        </div>
      </dl>

      <p className={`fig6-verdict${matches ? ' is-on' : ''}`}>
        {matches
          ? 'The fifteen gates agree with the one gate on every input, and the middle rows show the register passing through states no Toffoli would ever produce on the way. This is what universality looks like in practice: hardware rarely has the gate you want, and a compiler pays for it in depth.'
          : 'Step forward and watch the register wander. Only the last gate brings it back to something the Toffoli would have produced.'}
      </p>
    </div>
  )
}
