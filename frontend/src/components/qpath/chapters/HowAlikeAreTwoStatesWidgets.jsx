import { useId, useState } from 'react'
import { SCALE, VOTE_TRAIN, encode, encodeLinked, encodeSeparate, similarity1, similarity2, voteScore } from '../../../lib/qpathLearn'
import { normalize, sample } from '../../../lib/qpathQubit'
import Counts from '../player/Counts'
import LevelBars from '../player/LevelBars'
import QubitDial from '../player/QubitDial'
import SignedBars from '../player/SignedBars'
import { AmpBars } from './TwoQubitsWidgets'

// The interactive figures of the machine-learning track, chapter 3. The
// steps themselves are in HowAlikeAreTwoStates.jsx. A similarity (a kernel)
// is the squared overlap of two states: cos squared of the angle between two
// arrows, or for two qubits the square of the sum of the products of their
// bars. A machine estimates it by encoding one point, undoing the other and
// counting the zeros. Every number comes from lib/qpathLearn.js; counts are
// measured answers and go through Counts.

const pct = (v) => `${Math.round(v * 100)}%`

function Slider({ id, label, value, onChange, min = 0, max = 10, step = 1, unit = '' }) {
  return (
    <div className="qpc-range">
      <label htmlFor={id}>
        {label}: <output>{value < 0 ? `−${-value}` : value}{unit}</output>
      </label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  )
}

/* ── 1. How alike are two arrows ─────────────────────────── */
export function OverlapDial({ complete, fixed = 20, want = 0.5, tolerance = 0.02 }) {
  const id = useId()
  const [a, setA] = useState(80)
  const s = similarity1(a, fixed)
  const hit = (v) => Math.abs(similarity1(v, fixed) - want) <= tolerance
  function onChange(v) {
    setA(v)
    if (hit(v)) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <QubitDial angle={a} ghost={fixed} label={`Your arrow at ${a} degrees, the fixed one at ${fixed} degrees`} />
        <div className="qpc-panel">
          <p className="qpc-goal">Goal: a similarity of <b>{pct(want)}</b></p>
          <Slider id={`${id}-a`} label="Your arrow" value={a} onChange={onChange} min={-89} max={90} unit=" degrees" />
          <LevelBars items={[{ key: 'sim', label: 'Similarity', value: s }]} max={1} format={pct} label="How alike the two arrows are" height={80} />
          <p className="qpc-caption">
            {hit(a)
              ? `Found: ${Math.abs(a - fixed)} degrees apart, and cos squared of 45 degrees is one half.`
              : `The arrows are ${Math.abs(a - fixed)} degrees apart. The faint arrow is fixed at ${fixed} degrees.`}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 2. Measure it: encode, undo, count zeros ────────────── */
export function MeasureOverlap({ complete, shots = 100, need = 3, random = Math.random }) {
  const id = useId()
  const [xy, setXy] = useState([2, 6])
  const [counts, setCounts] = useState(null)
  const [pairs, setPairs] = useState(() => new Set())
  const [x, y] = xy
  const after = normalize(SCALE * x - SCALE * y)
  const ok = (ps) => ps.size >= need && [...ps].some((k) => k.split(',')[0] === k.split(',')[1])
  function setOne(i, v) {
    setXy(xy.map((a, j) => (j === i ? v : a)))
    setCounts(null)
  }
  function run() {
    setCounts(sample(after, shots, random))
    const next = new Set(pairs).add(`${x},${y}`)
    setPairs(next)
    if (ok(next) && !ok(pairs)) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-dial-layout">
        <QubitDial angle={after} ghost={encode(x)} odds label={`Encode ${x}, then undo ${y}: the arrow at ${after} degrees`} />
        <div className="qpc-panel">
          <Slider id={`${id}-x`} label="Encode" value={x} onChange={(v) => setOne(0, v)} />
          <Slider id={`${id}-y`} label="Then undo" value={y} onChange={(v) => setOne(1, v)} />
          <p className="qpc-readout">
            <span>Turn up by {SCALE * x}, back by {SCALE * y}: similarity <b>{pct(similarity1(encode(x), encode(y)))}</b></span>
          </p>
          <div className="qpc-actions">
            <button type="button" className="btn-primary" onClick={run}>Ask {shots} copies</button>
          </div>
          <Counts zeros={counts?.zeros ?? 0} ones={counts?.ones ?? 0} label={`Encode ${x}, undo ${y}, ${shots} answers`} />
          <p className="qpc-caption">
            {ok(pairs)
              ? 'The share of zeros is the similarity, give or take the wobble of a hundred tosses. Equal numbers come back to |0⟩ every time.'
              : `Measure three different pairs, one with the two numbers equal: ${pairs.size} pairs so far.`}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ── 4. The kernel vote ──────────────────────────────────── */
export function KernelVote({ complete, train = VOTE_TRAIN }) {
  const id = useId()
  const [x, setX] = useState(2)
  const score = voteScore(x, train)
  const tie = (v) => Math.abs(voteScore(v, train)) < 1e-9
  function onChange(v) {
    setX(v)
    if (tie(v)) complete()
  }
  const items = train.map((t) => ({
    key: `${t.label > 0 ? 'A' : 'B'}${t.x}`,
    label: `${t.label > 0 ? 'A' : 'B'} ${t.x}`,
    value: t.label * similarity1(encode(x), encode(t.x)),
  }))
  return (
    <div className="qpc-stack">
      <Slider id={`${id}-x`} label="The new number" value={x} onChange={onChange} step={0.5} />
      <SignedBars items={items} showChance={false} label={`The votes for ${x}: class A up, class B down`} />
      <p className="qpc-readout" aria-live="polite">
        <span>Total vote <b>{score < -1e-9 ? '−' : score > 1e-9 ? '+' : ''}{Math.abs(score).toFixed(2)}</b>: {tie(x) ? 'a tie' : score > 0 ? 'class A' : 'class B'}</span>
      </p>
      <p className="qpc-goal">Goal: find the number where the vote is a <b>tie</b></p>
      <p className="qpc-caption">
        {tie(x)
          ? 'Found: 5, halfway between the classes. Every A vote is matched by a B vote of the same size.'
          : 'Each training number votes for its class, as strongly as its arrow is like the new one.'}
      </p>
    </div>
  )
}

/* ── 6. Two kernels ──────────────────────────────────────── */
export function TwoKernels({ complete, gap = 0.3, origin = [0, 0] }) {
  const id = useId()
  const [xy, setXy] = useState([0, 0])
  const sepOrigin = encodeSeparate(origin[0], origin[1])
  const linOrigin = encodeLinked(origin[0], origin[1])
  const sims = (p) => ({
    sep: similarity2(encodeSeparate(p[0], p[1]), sepOrigin),
    lin: similarity2(encodeLinked(p[0], p[1]), linOrigin),
  })
  const s = sims(xy)
  const hit = (p) => {
    const t = sims(p)
    return Math.abs(t.sep - t.lin) >= gap
  }
  function setOne(i, v) {
    const next = xy.map((a, j) => (j === i ? v : a))
    setXy(next)
    if (hit(next)) complete()
  }
  return (
    <div className="qpc-stack">
      <Slider id={`${id}-x`} label="First feature" value={xy[0]} onChange={(v) => setOne(0, v)} />
      <Slider id={`${id}-y`} label="Second feature" value={xy[1]} onChange={(v) => setOne(1, v)} />
      <div className="qpc-twins">
        <div className="qpc-twin">
          <p className="qpc-twin-name">Separate arrows</p>
          <AmpBars state={encodeSeparate(xy[0], xy[1])} label={`The point (${xy[0]}, ${xy[1]}), separate encoding`} />
        </div>
        <div className="qpc-twin">
          <p className="qpc-twin-name">Linked by a CNOT</p>
          <AmpBars state={encodeLinked(xy[0], xy[1])} label={`The point (${xy[0]}, ${xy[1]}), linked encoding`} />
        </div>
      </div>
      <LevelBars
        items={[
          { key: 'sep', label: 'Separate', value: s.sep },
          { key: 'lin', label: 'Linked', value: s.lin },
        ]}
        max={1}
        format={pct}
        height={90}
        label={`Similarity of (${xy[0]}, ${xy[1]}) to (${origin[0]}, ${origin[1]}) under each encoding`}
      />
      <p className="qpc-goal">Goal: a point where the two kernels differ by <b>{pct(gap)} or more</b></p>
      <p className="qpc-caption">
        {hit(xy)
          ? `Found: ${pct(s.sep)} against ${pct(s.lin)}. Same data, same question, two different answers to how alike.`
          : `The two similarities to (${origin[0]}, ${origin[1]}) differ by ${pct(Math.abs(s.sep - s.lin))}.`}
      </p>
    </div>
  )
}
