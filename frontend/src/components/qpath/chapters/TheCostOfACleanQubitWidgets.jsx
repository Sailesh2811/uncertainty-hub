import { useId, useRef, useState } from 'react'
import { P_STEPS, TARGETS, distanceForTarget, patchQubits, surfaceLadder } from '../../../lib/quantum/ftScaling'
import Ladder from '../player/Ladder'
import LevelBars from '../player/LevelBars'

// The interactive figures of Q-Path error-correction chapter 5, one per step
// that needs one. The steps are in TheCostOfACleanQubit.jsx. Every number
// is lib/quantum/ftScaling.js: the rule of thumb p_L = 0.1 (p / 0.01) to the
// power (d + 1) / 2 per round for a patch d wide, 2d squared qubits per
// patch (helpers included), the smallest width that reaches a target, and
// the slider's error rates and the targets. These are computed values, so
// they are drawn in ink.

/** Calls `complete` once, however often the predicate holds afterwards. */
function useOnce(complete) {
  const fired = useRef(false)
  return () => {
    if (fired.current) return
    fired.current = true
    complete?.()
  }
}

const whole = (n) => Math.round(n).toLocaleString('en-US')
/** An error rate as a percentage: 1e-3 is 0.1%. */
const pctOf = (p) => `${Number((p * 100).toPrecision(2))}%`
/** A rate as "1 in N" (rounded to a power of ten, which these all are). */
const oneIn = (r) => (r >= 1 ? 'every round' : `1 in ${whole(1 / r)}`)
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
/** Ten to a whole power, with the power raised: 10⁻³. */
const tenTo = (k) => `10${String(k).split('').map((ch) => SUP[ch]).join('')}`
const POWER_WORDS = { 6: 'a million', 9: 'a billion', 12: 'a trillion', 15: 'a thousand trillion' }
const targetName = (t) => `1 in ${POWER_WORDS[Math.round(-Math.log10(t))] ?? whole(1 / t)}`

function RateSlider({ index, onChange, label = 'Error rate per qubit' }) {
  const uid = useId().replace(/:/g, '')
  return (
    <div className="qpc-range">
      <label htmlFor={`p-${uid}`}>{label}: <output>{pctOf(P_STEPS[index])}</output></label>
      <input id={`p-${uid}`} type="range" min={0} max={P_STEPS.length - 1} step={1} value={index} onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={pctOf(P_STEPS[index])} />
    </div>
  )
}

/* ── 1. How fast the losses fall ─────────────────────────── */
export function RateLadder({ complete, want = 1e-3, start = 1e-2 }) {
  const once = useOnce(complete)
  const [index, setIndex] = useState(() => P_STEPS.indexOf(start))
  const p = P_STEPS[index]
  const rows = surfaceLadder(p)
  function change(i) {
    setIndex(i)
    if (P_STEPS[i] === want) once()
  }
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">Goal: set the error rate to <b>{pctOf(want)}</b></p>
      <RateSlider index={index} onChange={change} />
      <LevelBars
        items={rows.map((r) => ({ key: `d${r.d}`, label: `${r.d} wide`, value: -Math.log10(r.rate) }))}
        format={(v) => (v <= 1e-9 ? '·' : tenTo(-Math.round(v)))}
        label={`Protection of each grid at ${pctOf(p)}, as the power of ten its losses are down by`}
      />
      <table className="qpc-table" aria-label={`Each grid at ${pctOf(p)}`}>
        <thead>
          <tr><th scope="col">Width</th><th scope="col">Qubits</th><th scope="col">Lost rounds</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.d}>
              <th scope="row">{r.d}</th>
              <td>{whole(r.qubits)}</td>
              <td>{oneIn(r.rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ── 2, 4. The width a target needs ──────────────────────── */
export function TargetFinder({ complete, goal, goalText, startP = 1e-3, startTarget = 1e-6 }) {
  const once = useOnce(complete)
  const [index, setIndex] = useState(() => P_STEPS.indexOf(startP))
  const [target, setTarget] = useState(startTarget)
  const p = P_STEPS[index]
  const d = distanceForTarget(p, target)
  function update(i, t) {
    setIndex(i)
    setTarget(t)
    const nd = distanceForTarget(P_STEPS[i], t)
    if (goal(P_STEPS[i], t, nd)) once()
  }
  return (
    <div className="qpc-stack">
      <p className="qpc-goal">Goal: {goalText}</p>
      <div className="qpc-picker" role="group" aria-label="How rarely the clean qubit may be wrong, per round">
        {TARGETS.map((t) => (
          <button key={t} type="button" className={`qpc-gate-btn${target === t ? ' is-on' : ''}`} aria-pressed={target === t} onClick={() => update(index, t)}>
            {targetName(t)}
          </button>
        ))}
      </div>
      <RateSlider index={index} onChange={(i) => update(i, target)} />
      <p className="qpc-readout" aria-label={d === null ? `At ${pctOf(p)}, no width reaches ${targetName(target)}` : `At ${pctOf(p)}, ${targetName(target)} needs width ${d}, ${whole(patchQubits(d))} qubits`}>
        {d === null ? (
          <span><b>No width reaches it.</b></span>
        ) : (
          <>
            <span>Width: <b>{d}</b></span>
            <span>Noisy qubits per clean qubit: <b>{whole(patchQubits(d))}</b></span>
          </>
        )}
      </p>
    </div>
  )
}

/* ── 5, 8. Reveal a bill ─────────────────────────────────── */
export function RevealBars({ complete, items, label, marks = [] }) {
  const once = useOnce(complete)
  function onReveal(count) {
    if (count >= items.length) once()
  }
  return (
    <div className="qpc-stack">
      <Ladder items={items} onReveal={onReveal} label={label} marks={marks} format={whole} />
    </div>
  )
}
