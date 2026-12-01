import { useState } from 'react'
import { applyGateN, measureAllN, patternsN, probsN, signFlip, uniformN, zerosN } from '../../../lib/qpathMany'
import { hPieces } from '../../../lib/qpathQubit'
import BarsN from '../player/BarsN'
import { Outcome } from '../player/Counts'
import { ProgramStripN } from '../player/GateLabN'
import SignedBars from '../player/SignedBars'

// The interactive figures of Q-Path chapter 14, one per step that needs one.
// The steps themselves (copy, order, tasks) are in AnsweredInOneTry.jsx.
// The box is lib/qpathMany.js::signFlip, which writes the box's answer as a
// sign on each input's bar; the H gates are applyGateN; the pieces figure
// is lib/qpathQubit.js::hPieces on the arrow the box leaves behind. No
// number here is typed in.

const RAD = Math.PI / 180

/** The four rules a one-input box can hold: its answer on 0 and on 1. */
const RULES = [
  { key: 'zero', name: 'Always 0', kind: 'constant', ones: [] },
  { key: 'one', name: 'Always 1', kind: 'constant', ones: ['0', '1'] },
  { key: 'same', name: 'Same', kind: 'balanced', ones: ['1'] },
  { key: 'opposite', name: 'Opposite', kind: 'balanced', ones: ['0'] },
]

/** The eight rules a two-input box can hold and still keep the promise. */
const RULES2 = [
  { key: 'zero', name: 'Always 0', kind: 'constant', ones: [] },
  { key: 'one', name: 'Always 1', kind: 'constant', ones: ['00', '01', '10', '11'] },
  { key: 'first0', name: 'First bit is 0', kind: 'balanced', ones: ['00', '01'] },
  { key: 'first1', name: 'First bit is 1', kind: 'balanced', ones: ['10', '11'] },
  { key: 'second0', name: 'Second bit is 0', kind: 'balanced', ones: ['00', '10'] },
  { key: 'second1', name: 'Second bit is 1', kind: 'balanced', ones: ['01', '11'] },
  { key: 'agree', name: 'Bits agree', kind: 'balanced', ones: ['00', '11'] },
  { key: 'differ', name: 'Bits differ', kind: 'balanced', ones: ['01', '10'] },
]

const answerOf = (rule, input) => (rule.ones.includes(input) ? 1 : 0)
const kindName = (kind) => (kind === 'constant' ? 'Constant' : 'Balanced')

/** H on every qubit of an n-qubit state. */
function hAll(state, n) {
  let s = state
  for (let q = 0; q < n; q++) s = applyGateN(s, { kind: 'H', on: q })
  return s
}

/** The one-try program on n inputs: H on all, the box, H on all. */
function oneTry(n, rule) {
  return hAll(signFlip(hAll(zerosN(n), n), rule.ones), n)
}

function RulePicker({ rules, value, onChange, label }) {
  return (
    <div className="qpc-picker" role="group" aria-label={label}>
      {rules.map((r) => (
        <button key={r.key} type="button" className={`qpc-gate-btn${value === r.key ? ' is-on' : ''}`} aria-pressed={value === r.key} onClick={() => onChange(r.key)}>
          {r.name}
        </button>
      ))}
    </div>
  )
}

function RuleChecklist({ rules, seen, what }) {
  return (
    <ul className="qpc-checklist">
      {rules.map((r) => (
        <li key={r.key} className={seen.has(r.key) ? 'is-done' : ''}>
          {r.name} ({r.kind}) {what}<span className="sr-only">{seen.has(r.key) ? ' (done)' : ''}</span>
        </li>
      ))}
    </ul>
  )
}

/* ── 1. The hidden rule, asked twice ─────────────────────── */
export function HiddenRule({ complete, rule = null }) {
  const [hidden] = useState(() => RULES.find((r) => r.key === rule) ?? RULES[Math.floor(Math.random() * RULES.length)])
  const [answers, setAnswers] = useState({})
  const [guess, setGuess] = useState(null)
  const asked = Object.keys(answers).length
  const solved = guess === hidden.kind
  function ask(x) {
    if (answers[x] !== undefined) return
    setAnswers({ ...answers, [x]: answerOf(hidden, x) })
  }
  function classify(kind) {
    if (solved) return
    setGuess(kind)
    if (kind === hidden.kind) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-strip" role="group" aria-label="The box, asked with each input">
        {['0', '1'].map((x) => (
          <span key={x} className={`qpc-strip-cell${answers[x] === undefined ? ' is-dim' : ''}`}>
            in {x} → out {answers[x] === undefined ? '?' : answers[x]}
          </span>
        ))}
      </div>
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={() => ask('0')} disabled={answers['0'] !== undefined}>Ask with 0</button>
        <button type="button" className="btn-primary" onClick={() => ask('1')} disabled={answers['1'] !== undefined}>Ask with 1</button>
      </div>
      <p className="qpc-readout" aria-live="polite">
        <span>Questions asked: <b>{asked}</b></span>
      </p>
      <p className="qpc-goal">Goal: say whether the hidden rule is <b>constant</b> or <b>balanced</b></p>
      <div className="qpc-picker" role="group" aria-label="Your classification">
        {['constant', 'balanced'].map((k) => (
          <button key={k} type="button" className={`qpc-gate-btn${guess === k ? ' is-on' : ''}`} aria-pressed={guess === k} disabled={asked < 2 || solved} onClick={() => classify(k)}>
            {kindName(k)}
          </button>
        ))}
      </div>
      {asked < 2 && <p className="qpc-caption">Ask with both inputs before you decide.</p>}
      {guess !== null && !solved && (
        <p className="qpc-feedback is-wrong"><b>Not quite.</b> Constant means the same answer on both inputs. Balanced means one 0 and one 1.</p>
      )}
      {solved && (
        <p className="qpc-feedback is-right"><b>Right.</b> The rule was {hidden.name.toLowerCase()}, which is {hidden.kind}. It took two questions to be sure.</p>
      )}
    </div>
  )
}

/* ── 3. The box writes its answer as a sign ──────────────── */
export function BoxAsSign({ complete }) {
  const [key, setKey] = useState(null)
  const [seen, setSeen] = useState(() => new Set())
  const rule = RULES.find((r) => r.key === key) ?? null
  const spread = uniformN(1)
  const state = rule ? signFlip(spread, rule.ones) : spread
  const p = probsN(state)
  function pick(k) {
    setKey(k)
    const next = new Set(seen).add(k)
    setSeen(next)
    if (next.size === RULES.length) complete()
  }
  return (
    <div className="qpc-stack">
      <RulePicker rules={RULES} value={key} onChange={pick} label="The rule in the box" />
      <BarsN state={state} marked={rule ? rule.ones : []} label={rule ? `The qubit after the ${rule.name.toLowerCase()} box` : 'The qubit before the box'} />
      <p className="qpc-caption">
        {rule
          ? `Where the ${rule.name.toLowerCase()} rule answers 1, the box turned the bar negative (the dashed outline). Chance of 0: ${Math.round(p[0] * 100)} per cent, chance of 1: ${Math.round(p[1] * 100)} per cent. The box moved no chance.`
          : 'Both inputs at once: one bar for 0 and one for 1, equal and positive. Pick a rule to see what the box writes.'}
      </p>
      <RuleChecklist rules={RULES} seen={seen} what="seen" />
    </div>
  )
}

/* ── 4. One try: H, the box, H, measure ──────────────────── */
const PROGRAM = [{ label: 'H' }, { label: 'The box' }, { label: 'H' }, { label: 'Measure' }]

export function OneTry({ complete }) {
  const [key, setKey] = useState(RULES[0].key)
  const [results, setResults] = useState({})
  const [runs, setRuns] = useState(0)
  const rule = RULES.find((r) => r.key === key)
  const state = oneTry(1, rule)
  const seen = new Set(Object.keys(results))
  function run() {
    const { pattern } = measureAllN(state)
    const next = { ...results, [key]: pattern }
    setResults(next)
    setRuns(runs + 1)
    if (Object.keys(results).length < RULES.length && Object.keys(next).length === RULES.length) complete()
  }
  const read = results[key] ?? null
  return (
    <div className="qpc-stack">
      <RulePicker rules={RULES} value={key} onChange={setKey} label="The rule in the box" />
      <ProgramStripN gates={PROGRAM} start={'|0⟩'} label="The one-try program" />
      <BarsN state={state} label="The qubit after the second H, before measuring" />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={run}>Run once</button>
      </div>
      <Outcome value={read} n={runs} />
      <p className="qpc-readout" aria-live="polite">
        <span>Questions asked of the box: <b>1</b></span>
        {read !== null && <span>Read {read}, so the rule is <b>{read === '0' ? 'constant' : 'balanced'}</b></span>}
      </p>
      <RuleChecklist rules={RULES} seen={seen} what="run" />
    </div>
  )
}

/* ── 6. The pieces the second H adds ─────────────────────── */
function PiecesBars({ angle }) {
  const p = hPieces(angle)
  const group = (title, g) => (
    <div className="qpc-pieces-group">
      <p className="qpc-pieces-title">{title}</p>
      <SignedBars
        label={title}
        showChance={false}
        items={[
          { key: 'from |0⟩', label: 'from |0⟩', value: g.fromZero, tone: 'zero' },
          { key: 'from |1⟩', label: 'from |1⟩', value: g.fromOne, tone: 'one' },
          { key: 'sum', label: 'sum', value: g.sum },
        ]}
      />
    </div>
  )
  return (
    <div className="qpc-pieces">
      {group('Pieces to 0', p.to0)}
      {group('Pieces to 1', p.to1)}
    </div>
  )
}

export function PiecesOfRules({ complete }) {
  const [key, setKey] = useState(RULES[0].key)
  const [seen, setSeen] = useState(() => new Set([RULES[0].key]))
  const rule = RULES.find((r) => r.key === key)
  const after = signFlip(uniformN(1), rule.ones)
  const angle = Math.atan2(after[1], after[0]) / RAD
  const p = hPieces(angle)
  function pick(k) {
    setKey(k)
    const next = new Set(seen).add(k)
    setSeen(next)
    const kinds = new Set([...next].map((x) => RULES.find((r) => r.key === x).kind))
    if (kinds.size === 2) complete()
  }
  return (
    <div className="qpc-stack">
      <RulePicker rules={RULES} value={key} onChange={pick} label="The rule in the box" />
      <BarsN state={after} marked={rule.ones} label={`The qubit after the ${rule.name.toLowerCase()} box`} />
      <PiecesBars angle={angle} />
      <p className="qpc-caption">
        {rule.kind === 'constant'
          ? `Constant: the two bars carry the same sign, so the pieces to 0 agree and add to ${p.to0.sum >= 0 ? '' : '−'}1, and the pieces to 1 cancel. The answer is 0 for certain.`
          : `Balanced: the two bars carry different signs, so the pieces to 0 cancel and the pieces to 1 add to ${p.to1.sum >= 0 ? '' : '−'}1. The answer is 1 for certain.`}
      </p>
    </div>
  )
}

/* ── 7. A box with two inputs ────────────────────────────── */
const PROGRAM2 = [{ label: 'H on both' }, { label: 'The box' }, { label: 'H on both' }, { label: 'Measure both' }]

export function TwoInputBox({ complete }) {
  const [key, setKey] = useState(RULES2[0].key)
  const [results, setResults] = useState({})
  const [runs, setRuns] = useState(0)
  const rule = RULES2.find((r) => r.key === key)
  const state = oneTry(2, rule)
  const read = results[key] ?? null
  function run() {
    const { pattern } = measureAllN(state)
    const next = { ...results, [key]: pattern }
    setResults(next)
    setRuns(runs + 1)
    const kindsOf = (o) => new Set(Object.keys(o).map((k) => RULES2.find((r) => r.key === k).kind)).size
    if (kindsOf(results) < 2 && kindsOf(next) === 2) complete()
  }
  return (
    <div className="qpc-stack">
      <RulePicker rules={RULES2} value={key} onChange={setKey} label="The rule in the two-input box" />
      <div className="qpc-strip" role="img" aria-label={`The ${rule.name.toLowerCase()} rule: ${patternsN(2).map((x) => `${x} gives ${answerOf(rule, x)}`).join(', ')}`}>
        {patternsN(2).map((x) => (
          <span key={x} className={`qpc-strip-cell${answerOf(rule, x) ? ' is-period' : ''}`}>
            in {x} → out {answerOf(rule, x)}
          </span>
        ))}
      </div>
      <ProgramStripN gates={PROGRAM2} start={'|00⟩'} label="The one-try program on two inputs" />
      <BarsN state={state} label="The two qubits after the second H, before measuring" />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={run}>Run once</button>
      </div>
      <Outcome value={read} n={runs} />
      <p className="qpc-readout" aria-live="polite">
        <span>Inputs: <b>4</b></span>
        <span>Questions asked of the box: <b>1</b></span>
        {read !== null && <span>Read {read}, so the rule is <b>{read === '00' ? 'constant' : 'balanced'}</b></span>}
      </p>
      <p className="qpc-caption">
        Run one constant rule and one balanced rule. Classically this box takes up to three questions: two answers that agree could still be a balanced rule.
      </p>
    </div>
  )
}
