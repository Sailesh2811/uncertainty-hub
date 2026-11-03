import { useMemo, useState } from 'react'
import { measureAllN, patternsN, probsN, productN, uniformN } from '../../../lib/qpathMany'
import BarsN from '../player/BarsN'
import { BitSwitch, PatternGrid } from '../player/Bits'
import QubitDial from '../player/QubitDial'

// The interactive figures of Q-Path chapter 10, one per step that needs one.
// The steps themselves (copy, order, tasks) are in FourShadowsThenEight.jsx.
// Three qubits are eight signed bars, one per pattern, and every number
// here comes from lib/qpathMany.js: productN for three separate arrows,
// uniformN for the even spread, measureAllN for a measurement.

const NAMES = ['First', 'Second', 'Third']

/* ── 1. Three switches, eight patterns ───────────────────── */
export function ThreeSwitches({ complete, n = 3 }) {
  const patterns = useMemo(() => patternsN(n), [n])
  const [bits, setBits] = useState(() => new Array(n).fill(0))
  const [found, setFound] = useState(() => new Set(['0'.repeat(n)]))
  const current = bits.join('')
  function flip(i) {
    const nextBits = bits.map((b, j) => (j === i ? 1 - b : b))
    setBits(nextBits)
    const nextFound = new Set(found).add(nextBits.join(''))
    setFound(nextFound)
    if (nextFound.size === patterns.length) complete()
  }
  return (
    <div className="qpc-center">
      <div className="qpc-switch-row">
        {bits.map((b, i) => (
          <BitSwitch key={i} value={b} size="md" label={`${NAMES[i] ?? `Switch ${i + 1}`} switch`} onToggle={() => flip(i)} />
        ))}
      </div>
      <PatternGrid patterns={patterns} found={found} current={current} />
      <p className="qpc-caption">{found.size} of {patterns.length} patterns found</p>
    </div>
  )
}

/* ── 3. Three arrows make eight bars ─────────────────────── */
export function ThreeDials({ complete, goal, goalText, start = [20, 60, 10] }) {
  const [angles, setAngles] = useState(start)
  const state = productN(angles)
  function set(i, a) {
    const next = angles.map((x, j) => (j === i ? a : x))
    setAngles(next)
    if (goal(probsN(productN(next)))) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-switch-row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
        {angles.map((a, i) => (
          <div key={i} className="qpc-center">
            <p className="qpc-twin-name">{NAMES[i]} qubit</p>
            <QubitDial angle={a} onChange={(v) => set(i, v)} odds label={`${NAMES[i]} arrow, drag to point it`} />
          </div>
        ))}
      </div>
      <p className="qpc-goal">Goal: {goalText}</p>
      <BarsN state={state} label="The three qubits" />
    </div>
  )
}

/* ── 6. Measure the even spread ──────────────────────────── */
export function MeasureSpread({ complete, need = 4, n = 3 }) {
  const start = useMemo(() => uniformN(n), [n])
  const [state, setState] = useState(start)
  const [measured, setMeasured] = useState(null)
  const [seen, setSeen] = useState(() => new Set())
  const [count, setCount] = useState(0)
  function doMeasure() {
    const { index, pattern, after } = measureAllN(state)
    setState(after)
    setMeasured(index)
    setCount(count + 1)
    const next = new Set(seen).add(pattern)
    setSeen(next)
    if (next.size >= need) complete()
  }
  function reset() {
    setState(start)
    setMeasured(null)
  }
  return (
    <div className="qpc-stack">
      <BarsN state={state} measured={measured} label="The three qubits" />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={doMeasure} disabled={measured !== null}>
          Measure all three
        </button>
        <button type="button" className="btn-secondary" onClick={reset} disabled={measured === null}>
          Reset
        </button>
      </div>
      <p className="qpc-caption">
        {measured === null ? 'Each measurement answers with one pattern of three bits.' : `Pattern ${patternsN(n)[measured]}, measurement ${count}. `}
        Patterns seen so far: <span className="qpc-tally">{[...seen].join(' ') || 'none'}</span>
      </p>
    </div>
  )
}

/* ── 7. One more qubit doubles the bars ──────────────────── */
export function DoublingSlider({ complete, start = 1, max = 10, drawUpTo = 4 }) {
  const [n, setN] = useState(start)
  const bars = useMemo(() => patternsN(n).length, [n])
  const steps = useMemo(() => Array.from({ length: n }, (_, i) => patternsN(i + 1).length), [n])
  function onChange(e) {
    const v = Number(e.target.value)
    setN(v)
    if (v >= max) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor="qpc-doubling">Number of qubits</label>
        <input id="qpc-doubling" type="range" min={1} max={max} step={1} value={n} onChange={onChange} />
        <output htmlFor="qpc-doubling">{n} {n === 1 ? 'qubit' : 'qubits'}: {bars} {bars === 1 ? 'bar' : 'bars'}</output>
      </div>
      <div className="qpc-strip" role="img" aria-label={`Bars for 1 to ${n} qubits: ${steps.join(', ')}`}>
        {steps.map((b, i) => (
          <span key={i} className={`qpc-strip-cell${i === n - 1 ? ' is-period' : ''}`}>{b}</span>
        ))}
      </div>
      {n <= drawUpTo ? (
        <BarsN state={uniformN(n)} label={`${n} ${n === 1 ? 'qubit' : 'qubits'} spread evenly`} showChance={false} />
      ) : (
        <p className="qpc-caption">
          {bars} bars is more than fit on this screen. Each one still has its own height and sign, and the machine
          keeps every one of them.
        </p>
      )}
    </div>
  )
}
