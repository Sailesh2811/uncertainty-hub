import { useState } from 'react'
import { GATES, KET0, KET1, apply, probs, ket, name } from './gateMath.js'

/**
 * Fig. — the two verbs, and the fact that only one of them can be taken back.
 *
 * A reader arriving from chapter 1 knows what a state is and what measuring
 * one costs. They do not yet know that those are not the only two things in
 * the subject, and the usual next sentence ("a gate is a unitary operator")
 * lands as a definition rather than as an answer to a question they were
 * asking.
 *
 * So the figure puts the two verbs on the same strip of buttons and lets the
 * reader discover the asymmetry by pressing them. Gates stack up in a history
 * and Undo walks back through it. Measure also appends to the history, and
 * then Undo refuses, because there is nothing in the state left to walk back
 * to. That refusal is the whole content of the figure and it is worth far more
 * than the sentence it replaces.
 */

const BUTTONS = [
  { key: 'X', label: 'X', hint: 'flip' },
  { key: 'H', label: 'H', hint: 'mix' },
  { key: 'Z', label: 'Z', hint: 'sign' },
]

export default function GateVerbs() {
  // Each entry is either a gate name or the result of a measurement, so the
  // strip below reads as the actual history of what was done to the qubit.
  const [log, setLog] = useState([])
  const [psi, setPsi] = useState(KET0)
  const [collapsed, setCollapsed] = useState(false)

  const [p0, p1] = probs(psi)
  const shortName = name(psi)

  const doGate = (key) => {
    setPsi((s) => apply(GATES[key], s))
    setLog((l) => [...l, { kind: 'gate', key }])
    setCollapsed(false)
  }

  const doMeasure = () => {
    const outcome = Math.random() < p0 ? 0 : 1
    setPsi(outcome === 0 ? KET0 : KET1)
    setLog((l) => [...l, { kind: 'measure', key: String(outcome) }])
    setCollapsed(true)
  }

  // Replay rather than a stack of saved states: the point being made is that
  // a gate history is enough to reconstruct the state, which is only true
  // because gates are reversible. Replay starts after the last measurement,
  // since that is the last moment the state was known for certain.
  const undo = () => {
    const kept = log.slice(0, -1)
    const cut = kept.map((e) => e.kind).lastIndexOf('measure')
    const seed = cut === -1 ? KET0 : kept[cut].key === '0' ? KET0 : KET1
    setLog(kept)
    setPsi(kept.slice(cut + 1).reduce((s, e) => apply(GATES[e.key], s), seed))
    setCollapsed(kept.length > 0 && kept[kept.length - 1].kind === 'measure')
  }

  const reset = () => {
    setLog([])
    setPsi(KET0)
    setCollapsed(false)
  }

  return (
    <div className="fig-verbs">
      <div className="fig-verbs-bar">
        <div className="fig-verbs-group">
          <p className="fig-verbs-group-label">Gates. These can be taken back.</p>
          <div className="fig-verbs-keys">
            {BUTTONS.map((b) => (
              <button
                key={b.key}
                type="button"
                className="fig-verbs-key"
                onClick={() => doGate(b.key)}
              >
                {b.label}
                <em>{b.hint}</em>
              </button>
            ))}
          </div>
        </div>
        <div className="fig-verbs-group is-measure">
          <p className="fig-verbs-group-label">Measurement. This one cannot.</p>
          <div className="fig-verbs-keys">
            <button type="button" className="fig-verbs-key is-measure" onClick={doMeasure}>
              Measure
              <em>look</em>
            </button>
          </div>
        </div>
      </div>

      <div className="fig-verbs-state">
        <p className="fig-verbs-ket">
          |ψ⟩ = {ket(psi)}
          {shortName && <span className="fig-verbs-alias">that is {shortName}</span>}
        </p>
        <div className="fig-verbs-bars">
          {[p0, p1].map((p, i) => (
            <div className="fig-verbs-bar-row" key={i}>
              <span className="fig-verbs-bar-key">{i}</span>
              <span className="fig-verbs-bar-track">
                <span className="fig-verbs-bar-fill" style={{ width: `${p * 100}%` }} />
              </span>
              <span className="fig-verbs-bar-val">{p.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="fig-verbs-history">
        <span className="fig-verbs-history-label">What you did</span>
        <ol className="fig-verbs-chain">
          <li className="fig-verbs-chip is-start">|0⟩</li>
          {log.map((e, i) => (
            <li
              key={`${e.kind}-${i}`}
              className={`fig-verbs-chip${e.kind === 'measure' ? ' is-measure' : ''}`}
            >
              {e.kind === 'measure' ? `read ${e.key}` : e.key}
            </li>
          ))}
        </ol>
        <div className="fig-verbs-actions">
          <button
            type="button"
            className="fig-verbs-undo"
            onClick={undo}
            disabled={collapsed || log.length === 0}
          >
            Undo
          </button>
          <button type="button" className="fig-verbs-undo" onClick={reset} disabled={log.length === 0}>
            Reset
          </button>
        </div>
      </div>

      <p className={`fig-verbs-verdict${collapsed ? ' is-locked' : ''}`}>
        {collapsed
          ? 'Undo is off. The measurement threw away everything the gates had built, and no gate can put it back. Reset and try a different order.'
          : 'Every gate on this strip can be walked backwards, exactly, with no loss. That is not a convenience. It is a requirement, and part 09 says why.'}
      </p>
    </div>
  )
}
