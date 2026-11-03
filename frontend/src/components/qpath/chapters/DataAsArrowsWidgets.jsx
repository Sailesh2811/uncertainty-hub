import { useId, useState } from 'react'
import { SCALE, encode, encode3, encodeSeparate, probZeroAt, scaleSeparates } from '../../../lib/qpathLearn'
import { probs } from '../../../lib/qpathTwoQubits'
import { probsByPattern } from '../../../lib/qpathMany'
import BarsN from '../player/BarsN'
import LevelBars from '../player/LevelBars'
import QubitDial from '../player/QubitDial'
import { AmpBars } from './TwoQubitsWidgets'

// The interactive figures of the machine-learning track, chapter 1. The
// steps themselves are in DataAsArrows.jsx. Every number comes from
// lib/qpathLearn.js: a number becomes an arrow at SCALE degrees per unit,
// two numbers become two arrows (four bars), three become eight bars.

function Slider({ id, label, value, onChange, min = 0, max = 10, step = 1, unit = '' }) {
  return (
    <div className="qpc-range">
      <label htmlFor={id}>
        {label}: <output>{value}{unit}</output>
      </label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  )
}

/* ── 1. A number becomes an arrow ────────────────────────── */
export function NumberToArrow({ complete, need = 6 }) {
  const id = useId()
  const [x, setX] = useState(3)
  const [seen, setSeen] = useState(() => new Set([3]))
  function onChange(v) {
    setX(v)
    const next = new Set(seen).add(v)
    setSeen(next)
    if (next.size >= need && next.has(0) && next.has(10)) complete()
  }
  const ok = seen.size >= need && seen.has(0) && seen.has(10)
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <QubitDial angle={encode(x)} shadows odds label={`The arrow for the number ${x}`} />
        <div className="qpc-panel">
          <Slider id={`${id}-x`} label="The number" value={x} onChange={onChange} />
          <p className="qpc-readout" aria-live="polite">
            <span>{x} times {SCALE} degrees is <b>{encode(x)} degrees</b></span>
          </p>
          <p className="qpc-caption">
            {ok ? 'Every number from 0 to 10 has its own arrow, from flat along |0⟩ to straight up along |1⟩.' : `Load ${need} different numbers, 0 and 10 among them: ${seen.size} so far.`}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 2. Two numbers, two arrows ──────────────────────────── */
export function TwoNumbers({ complete, want = '11', atLeast = 0.6 }) {
  const id = useId()
  const [xy, setXy] = useState([3, 4])
  const state = encodeSeparate(xy[0], xy[1])
  const p = probs(state)
  const index = parseInt(want, 2)
  const hit = p[index] >= atLeast
  function set(i, v) {
    const next = xy.map((a, j) => (j === i ? v : a))
    setXy(next)
    if (probs(encodeSeparate(next[0], next[1]))[index] >= atLeast) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-two-dials">
        <div>
          <p className="qpc-twin-name">First number: {xy[0]}</p>
          <QubitDial angle={encode(xy[0])} odds label={`First arrow, for ${xy[0]}`} />
        </div>
        <div>
          <p className="qpc-twin-name">Second number: {xy[1]}</p>
          <QubitDial angle={encode(xy[1])} odds label={`Second arrow, for ${xy[1]}`} />
        </div>
      </div>
      <Slider id={`${id}-x`} label="First number" value={xy[0]} onChange={(v) => set(0, v)} />
      <Slider id={`${id}-y`} label="Second number" value={xy[1]} onChange={(v) => set(1, v)} />
      <p className="qpc-goal">Goal: the pattern <b>{want}</b> at <b>{Math.round(atLeast * 100)}% or more</b></p>
      <AmpBars state={state} label="The two numbers as four bars" />
      <p className="qpc-caption">
        {hit ? `Found: ${want} is at ${Math.round(p[index] * 100)}%. Both arrows lean towards |1⟩, so the bar for 11 is the product of two big shadows.` : `${want} is at ${Math.round(p[index] * 100)}%. The bar for 11 is the |1⟩ shadow of the first arrow times the |1⟩ shadow of the second.`}
      </p>
    </div>
  )
}

/* ── 4. Two numbers with the same shadow ─────────────────── */
export function SameShadow({ complete, scale = 18, fixed = 3 }) {
  const id = useId()
  const [b, setB] = useState(0)
  const pa = probZeroAt(fixed, scale)
  const same = (v) => v !== fixed && Math.abs(probZeroAt(v, scale) - pa) < 0.005
  function onChange(v) {
    setB(v)
    if (same(v)) complete()
  }
  const pb = probZeroAt(b, scale)
  return (
    <div className="qpc-stack">
      <div className="qpc-two-dials">
        <div>
          <p className="qpc-twin-name">The number {fixed}, at {scale} degrees per unit</p>
          <QubitDial angle={encode(fixed, scale)} shadows odds label={`The arrow for ${fixed}, at ${scale} degrees per unit`} />
        </div>
        <div>
          <p className="qpc-twin-name">Your number: {b}</p>
          <QubitDial angle={encode(b, scale)} shadows odds label={`The arrow for ${b}, at ${scale} degrees per unit`} />
        </div>
      </div>
      <Slider id={`${id}-b`} label="Your number" value={b} onChange={onChange} />
      <p className="qpc-goal">Goal: a number other than {fixed} with the <b>same chance of 0</b> ({Math.round(pa * 100)}%)</p>
      <p className="qpc-caption">
        {same(b)
          ? `Found: ${b} sits at ${scale * b} degrees, the mirror image of ${scale * fixed} degrees, and a measurement cannot tell the two apart.`
          : `${b} gives ${Math.round(pb * 100)}% chance of 0.`}
      </p>
    </div>
  )
}

/* ── 5. Pick the scale ───────────────────────────────────── */
export function ScalePicker({ complete, classA = [1, 2, 3, 4], classB = [6, 7, 8, 9], high = 0.55, low = 0.45 }) {
  const id = useId()
  const [scale, setScale] = useState(4)
  const ok = scaleSeparates(scale, classA, classB, high, low)
  function onChange(v) {
    setScale(v)
    if (scaleSeparates(v, classA, classB, high, low)) complete()
  }
  const items = [
    ...classA.map((x) => ({ key: `a${x}`, label: `A ${x}`, value: probZeroAt(x, scale), state: probZeroAt(x, scale) >= high ? undefined : 'dim' })),
    ...classB.map((x) => ({ key: `b${x}`, label: `B ${x}`, value: probZeroAt(x, scale), state: probZeroAt(x, scale) <= low ? undefined : 'dim' })),
  ]
  return (
    <div className="qpc-stack">
      <Slider id={`${id}-scale`} label="Degrees per unit" value={scale} onChange={onChange} min={1} max={20} />
      <p className="qpc-goal">
        Goal: every <b>A</b> number at <b>{Math.round(high * 100)}% or more</b> chance of 0, every <b>B</b> number at <b>{Math.round(low * 100)}% or less</b>
      </p>
      <LevelBars items={items} max={1} format={(v) => `${Math.round(v * 100)}%`} label={`Chance of 0 for each number at ${scale} degrees per unit`} />
      <p className="qpc-caption">
        {ok
          ? `At ${scale} degrees per unit the two classes sit on opposite sides of the H mirror. A bar drawn faint is one that misses its target.`
          : 'A bar drawn faint misses its target. Too few degrees and nothing moves; too many and the arrows wrap round.'}
      </p>
    </div>
  )
}

/* ── 7. Three numbers, eight bars ────────────────────────── */
export function ThreeFeatures({ complete, want = '101', atLeast = 0.3 }) {
  const id = useId()
  const [xs, setXs] = useState([2, 3, 4])
  const state = encode3(xs)
  const byPattern = probsByPattern(state)
  const top = Object.entries(byPattern).sort((a, b) => b[1] - a[1])[0]
  const hit = (s) => {
    const p = probsByPattern(s)
    const best = Object.entries(p).sort((a, b) => b[1] - a[1])[0]
    return best[0] === want && best[1] >= atLeast
  }
  function set(i, v) {
    const next = xs.map((a, j) => (j === i ? v : a))
    setXs(next)
    if (hit(encode3(next))) complete()
  }
  return (
    <div className="qpc-stack">
      <Slider id={`${id}-0`} label="First number" value={xs[0]} onChange={(v) => set(0, v)} />
      <Slider id={`${id}-1`} label="Second number" value={xs[1]} onChange={(v) => set(1, v)} />
      <Slider id={`${id}-2`} label="Third number" value={xs[2]} onChange={(v) => set(2, v)} />
      <p className="qpc-goal">Goal: <b>{want}</b> the most likely pattern, at <b>{Math.round(atLeast * 100)}% or more</b></p>
      <BarsN state={state} label="Three numbers as eight bars" />
      <p className="qpc-caption">
        {hit(state)
          ? `Found: ${want} at ${Math.round(byPattern[want] * 100)}%. First and third lean to |1⟩, the second to |0⟩.`
          : `The most likely pattern is ${top[0]} at ${Math.round(top[1] * 100)}%.`}
      </p>
    </div>
  )
}
