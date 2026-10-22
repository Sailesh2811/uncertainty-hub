import { useState } from 'react'

/**
 * Fig. — the copier, built in three steps, failing on the third.
 *
 * Chapter 1 mentioned no cloning in one sentence and promised a later lesson.
 * This is that lesson, and the proof is short enough to do in full, which
 * matters: a beginner who is told "you cannot copy a qubit" files it as a rule
 * handed down, and a beginner who watches the contradiction appear owns it.
 *
 * The argument needs nothing this course has not already taught. A machine is
 * a gate, a gate acts on sums term by term, and that is the only property
 * used. Define the copier so that it works on |0⟩ and on |1⟩, which anyone can
 * do, then feed it |+⟩ and read what those two definitions force. What comes
 * out is not two copies. It is an entangled pair, which chapter 5 will name.
 *
 * The two rows are shown as four amplitudes each rather than as kets, because
 * the disagreement is in the amplitudes on |01⟩ and |10⟩ and a reader should
 * be able to point at the two cells that differ.
 */

const STEPS = [
  {
    label: 'Define it on |0⟩',
    line: 'A copier must send |0⟩ and a second qubit in |0⟩ to two zeros. Nothing controversial: this is just a CNOT.',
    input: '|0⟩ |0⟩',
    out: [1, 0, 0, 0],
  },
  {
    label: 'Define it on |1⟩',
    line: 'And |1⟩ with a second qubit in |0⟩ must become two ones. Still nothing controversial, and still just a CNOT.',
    input: '|1⟩ |0⟩',
    out: [0, 0, 0, 1],
  },
  {
    label: 'Now feed it |+⟩',
    line: 'Here the two definitions above decide the answer, and you no longer get a say.',
    input: '|+⟩ |0⟩',
    out: [0.707, 0, 0, 0.707],
  },
]

const WANT = [0.5, 0.5, 0.5, 0.5]
const KETS = ['|00⟩', '|01⟩', '|10⟩', '|11⟩']

function Row({ title, values, tone, mark }) {
  return (
    <div className={`fig-clone-row${tone ? ` is-${tone}` : ''}`}>
      <span className="fig-clone-row-title">{title}</span>
      {values.map((v, i) => (
        <span key={i} className={`fig-clone-cell${mark && mark.includes(i) ? ' is-off' : ''}`}>
          <em>{KETS[i]}</em>
          <b>{v.toFixed(2)}</b>
        </span>
      ))}
    </div>
  )
}

export default function NoCloning() {
  const [step, setStep] = useState(0)
  const current = STEPS[step]
  const clash = step === 2

  return (
    <div className="fig4-panel fig-clone">
      <div className="fig4-chips">
        {STEPS.map((s, i) => (
          <button
            key={s.label}
            type="button"
            className={`fig4-chip${i === step ? ' is-active' : ''}`}
            onClick={() => setStep(i)}
          >
            {i + 1}. {s.label}
          </button>
        ))}
      </div>

      <p className="fig-clone-input">
        In: <b>{current.input}</b>
      </p>

      <Row
        title={clash ? 'What linearity forces' : 'What comes out'}
        values={current.out}
        tone="forced"
        mark={clash ? [0, 3] : null}
      />

      {clash && (
        <Row
          title="What copying would need"
          values={WANT}
          tone="wanted"
          mark={[1, 2]}
        />
      )}

      <p className="fig4-note">{current.line}</p>

      <p className={`fig4-verdict${clash ? ' is-on' : ''}`}>
        {clash
          ? 'Two copies of |+⟩ would put 0.50 on all four, including |01⟩ and |10⟩. Linearity puts nothing there at all. No machine can do both, so no machine copies an unknown qubit. What the first row describes is an entangled pair, which is what the entanglement lesson is about.'
          : 'So far so good. Step through to the third case, where the first two definitions stop leaving any freedom.'}
      </p>
    </div>
  )
}
