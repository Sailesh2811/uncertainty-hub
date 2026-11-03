import { useId, useMemo, useState } from 'react'
import { deepSlope, dialWave, slopeUnderShots, typicalSlope, waveAt } from '../../../lib/qpathLearn'
import Counts from '../player/Counts'
import LevelBars from '../player/LevelBars'
import Plot from '../player/Plot'

// The interactive figures of the machine-learning track, chapter 4. The
// steps themselves are in TheFlatLandscape.jsx. The circuits are the random
// layered circuits of lib/quantum/plateau.js (through lib/qpathLearn.js):
// one dial's wave, the typical slope over many random circuits as the qubits
// grow, the same slope read with a finite number of shots, and the global
// score against a one-qubit score on shallow circuits. Slopes are computed
// values (ink); right and wrong signs out of measured runs are counts.

const signed = (v, digits = 2) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(digits)}`
const slopeText = (v) => (v >= 0.1 ? v.toFixed(2) : v.toFixed(3))

function Picker({ label, options, value, onChange, format = String }) {
  return (
    <div className="qpc-picker" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" className={`qpc-gate-btn${value === o ? ' is-on' : ''}`} aria-pressed={value === o} onClick={() => onChange(o)}>
          {format(o)}
        </button>
      ))}
    </div>
  )
}

/* ── 1. One dial's wave ──────────────────────────────────── */
export function DialWave({ complete, seed = 1, need = 10 }) {
  const id = useId()
  const wave = useMemo(() => dialWave(seed), [seed])
  const xs = useMemo(() => Array.from({ length: 25 }, (_, i) => 15 * i), [])
  const ys = useMemo(() => xs.map((t) => waveAt(wave, t)), [xs, wave])
  const [t, setT] = useState(0)
  const [seen, setSeen] = useState(() => new Set([0]))
  function onChange(v) {
    setT(v)
    const next = new Set(seen).add(v)
    setSeen(next)
    if (!seen.has(v) && next.size === need) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor={`${id}-t`}>
          The first dial: <output>{t} degrees</output>
        </label>
        <input id={`${id}-t`} type="range" min={0} max={360} step={15} value={t} onChange={(e) => onChange(Number(e.target.value))} />
      </div>
      <Plot xs={xs} ys={ys} here={t} visited={seen} yMin={-1} yMax={1} xLabel="degrees" yLabel="score" yFormat={(v) => signed(v, 1)} label="The score against the first dial" />
      <p className="qpc-caption">
        {seen.size >= need
          ? `A smooth wave, from ${signed(Math.min(...ys))} to ${signed(Math.max(...ys))}. On two qubits the landscape has real hills to walk down.`
          : `Score ${signed(waveAt(wave, t))}. Visit ${need} dial settings: ${seen.size} so far.`}
      </p>
    </div>
  )
}

/* ── 2. Grow the circuit ─────────────────────────────────── */
export function GrowIt({ complete, sizes = [2, 4, 6, 8], layers = 16, samples = 120, random = Math.random }) {
  const [slopes, setSlopes] = useState({})
  function grow(n) {
    if (slopes[n] !== undefined) return
    const next = { ...slopes, [n]: typicalSlope(n, layers, samples, random).global }
    setSlopes(next)
    if (sizes.every((s) => next[s] !== undefined)) complete()
  }
  const items = sizes.map((n) => ({ key: String(n), label: `${n} qubits`, value: slopes[n] ?? 0, state: slopes[n] === undefined ? 'dim' : undefined }))
  return (
    <div className="qpc-stack">
      <div className="qpc-picker" role="group" aria-label="Qubits in the circuit">
        {sizes.map((n) => (
          <button key={n} type="button" className={`qpc-gate-btn${slopes[n] !== undefined ? ' is-on' : ''}`} aria-pressed={slopes[n] !== undefined} onClick={() => grow(n)}>
            {n} qubits
          </button>
        ))}
      </div>
      <LevelBars items={items} max={0.4} format={(v) => (v ? slopeText(v) : '·')} label={`Typical slope at ${layers} layers`} />
      <p className="qpc-caption">
        {sizes.every((s) => slopes[s] !== undefined)
          ? `Each two qubits more, the typical slope roughly halves: ${sizes.map((n) => slopeText(deepSlope(n))).join(', ')} is what theory says for a deep random circuit.`
          : `Each press builds ${samples} random circuits of ${layers} layers and measures how steep the first dial's slope typically is.`}
      </p>
    </div>
  )
}

/* ── 4. The slope under shots ────────────────────────────── */
export function SlopeUnderShots({ complete, sizes = [2, 4, 6, 8], shotOptions = [10, 100, 1000], circuits = 20, need = 3, random = Math.random }) {
  const [n, setN] = useState(2)
  const [shots, setShots] = useState(100)
  const [result, setResult] = useState(null)
  const [tried, setTried] = useState(() => new Set())
  const ok = (s) => s.size >= need && [...s].some((k) => k.startsWith('8,'))
  function measure() {
    setResult({ n, shots, ...slopeUnderShots(n, shots, { circuits, rng: random }) })
    const next = new Set(tried).add(`${n},${shots}`)
    setTried(next)
    if (ok(next) && !ok(tried)) complete()
  }
  return (
    <div className="qpc-stack">
      <Picker label="Qubits" options={sizes} value={n} onChange={setN} format={(v) => `${v} qubits`} />
      <Picker label="Shots per run" options={shotOptions} value={shots} onChange={setShots} format={(v) => `${v} shots`} />
      <div className="qpc-actions">
        <button type="button" className="btn-primary" onClick={measure}>Measure {circuits} circuits</button>
      </div>
      <Counts
        rows={[
          { key: 'right sign', n: result?.right ?? 0 },
          { key: 'wrong sign', n: result?.wrong ?? 0 },
        ]}
        label={result ? `${result.n} qubits at ${result.shots} shots` : 'Slopes measured'}
      />
      <p className="qpc-caption" aria-live="polite">
        {result
          ? `${result.right} of ${circuits} slopes read with the right sign. Theory expects ${Math.round(result.expected * 100)} per cent at ${result.n} qubits and ${result.shots} shots; 50 per cent is a coin toss.`
          : `Try three settings, one of them at 8 qubits: ${tried.size} so far.`}
      </p>
      {result && !ok(tried) && <p className="qpc-caption">Settings tried: {tried.size} of {need}{[...tried].some((k) => k.startsWith('8,')) ? '' : ', none at 8 qubits yet'}.</p>}
    </div>
  )
}

/* ── 6. Shallow circuits and a local score ───────────────── */
export function ShallowCompare({ complete, n = 8, depths = [1, 4, 16], samples = 120, random = Math.random }) {
  const [layers, setLayers] = useState(16)
  const [seen, setSeen] = useState(() => new Set([16]))
  const slopes = useMemo(() => typicalSlope(n, layers, samples, random), [n, layers, samples, random])
  function pick(L) {
    setLayers(L)
    const next = new Set(seen).add(L)
    setSeen(next)
    if (!seen.has(L) && next.size === depths.length) complete()
  }
  return (
    <div className="qpc-stack">
      <Picker label="Layers" options={depths} value={layers} onChange={pick} format={(v) => `${v} ${v === 1 ? 'layer' : 'layers'}`} />
      <LevelBars
        items={[
          { key: 'global', label: 'Every qubit asked', value: slopes.global },
          { key: 'local', label: 'One qubit asked', value: slopes.local },
        ]}
        max={0.6}
        format={slopeText}
        label={`Typical slope at ${n} qubits and ${layers} ${layers === 1 ? 'layer' : 'layers'}`}
      />
      <p className="qpc-caption">
        {seen.size === depths.length
          ? `At one layer the score that asks one qubit keeps a slope near 0.5, while the score that asks all ${n} has almost none. Deeper, the all-qubit score stays flat and the one-qubit score starts to shrink.`
          : `Compare the two scores at every depth: ${seen.size} of ${depths.length} depths seen.`}
      </p>
    </div>
  )
}
