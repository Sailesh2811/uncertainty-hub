import { useId, useMemo, useState } from 'react'
import { bondCurve, curveMinimum, foldFactorKcal, kcal } from '../../../lib/qpathMolecules'
import Plot from '../player/Plot'

// The interactive figures of the Molecules and drugs track, chapter 4. The
// steps themselves are in FromEnergyToADrug.jsx. The H2 bond stands in for
// a drug touching its target: binding is the energy together minus the
// energy apart, two shapes are two points on the same curve, and the fold
// factor is how many times more often warmth leaves a molecule in the lower
// of two states. Every number is lib/qpathMolecules.js over
// lib/quantum/h2Vqe.js; energies are in kcal/mol here, the unit chemists
// rank drugs in.

const fmtK = (v, digits = 1) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(digits)}`

function useCurve() {
  return useMemo(() => {
    const curve = bondCurve()
    return { curve, xs: curve.map((r) => r.R), min: curveMinimum(curve) }
  }, [])
}

/* ── 1. Binding is together minus apart ──────────────────── */
export function ContactCurve({ complete }) {
  const id = useId()
  const { curve, xs, min } = useCurve()
  const ys = useMemo(() => curve.map((r) => kcal(r.binding)), [curve])
  const [i, setI] = useState(curve.length - 1)
  const row = curve[i]
  const apart = curve.at(-1)
  const hit = row.R === min.R
  function onChange(e) {
    const v = Number(e.target.value)
    setI(v)
    if (curve[v].R === min.R) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor={id}>Distance between the atoms</label>
        <input id={id} type="range" min={0} max={curve.length - 1} step={1} value={i} onChange={onChange} />
        <output htmlFor={id}>{row.R.toFixed(2)} Å</output>
      </div>
      <Plot
        xs={xs}
        ys={ys}
        here={row.R}
        yMin={-140}
        yMax={220}
        xTicks={[0.3, 1.4, 2.5]}
        xLabel="Å"
        yLabel="binding, kcal/mol"
        yFormat={(v) => String(Math.round(v))}
        label="Binding energy against distance"
      />
      <p className="qpc-readout" aria-live="polite">
        <span>Together: <b>{fmtK(kcal(row.exact), 0)}</b></span>
        <span>Apart: <b>{fmtK(kcal(apart.exact), 0)}</b></span>
        <span>Binding: <b>{fmtK(kcal(row.binding))} kcal/mol</b></span>
      </p>
      <p className="qpc-caption">
        {hit ? 'The strongest contact: the lowest binding energy on the curve.' : 'Find the distance where the binding is lowest.'}
      </p>
    </div>
  )
}

/* ── 3. Two shapes, one curve ────────────────────────────── */
export function TwoShapes({ complete, wantA = 0.75, wantB = 1.1, tolerance = 0.025 }) {
  const idA = useId()
  const idB = useId()
  const { curve, xs } = useCurve()
  const last = curve.length - 1
  const [a, setA] = useState(last)
  const [b, setB] = useState(last)
  const rowA = curve[a]
  const rowB = curve[b]
  const ok = (ia, ib) => Math.abs(curve[ia].R - wantA) <= tolerance && Math.abs(curve[ib].R - wantB) <= tolerance
  function change(which, v) {
    const ia = which === 'a' ? v : a
    const ib = which === 'b' ? v : b
    if (which === 'a') setA(v)
    else setB(v)
    if (ok(ia, ib)) complete()
  }
  const ys = useMemo(() => curve.map((r) => kcal(r.exact)), [curve])
  const marks = rowA.R === rowB.R ? [{ x: rowA.R, label: 'A, B' }] : [{ x: rowA.R, label: 'A' }, { x: rowB.R, label: 'B' }]
  const gap = kcal(rowB.exact - rowA.exact)
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor={idA}>Shape A</label>
        <input id={idA} type="range" min={0} max={last} step={1} value={a} onChange={(e) => change('a', Number(e.target.value))} />
        <output htmlFor={idA}>{rowA.R.toFixed(2)} Å</output>
      </div>
      <div className="qpc-range">
        <label htmlFor={idB}>Shape B</label>
        <input id={idB} type="range" min={0} max={last} step={1} value={b} onChange={(e) => change('b', Number(e.target.value))} />
        <output htmlFor={idB}>{rowB.R.toFixed(2)} Å</output>
      </div>
      <Plot
        xs={xs}
        ys={ys}
        marks={marks}
        yMin={-720}
        yMax={-370}
        xTicks={[0.3, 1.4, 2.5]}
        xLabel="Å"
        yLabel="energy, kcal/mol"
        yFormat={(v) => String(Math.round(v))}
        label="Energy against distance, with shapes A and B marked"
      />
      <p className="qpc-goal">Goal: A at <b>{wantA.toFixed(2)} Å</b>, B at <b>{wantB.toFixed(2)} Å</b></p>
      <p className="qpc-readout" aria-live="polite">
        <span>B minus A: <b>{fmtK(gap)} kcal/mol</b></span>
        <span>{gap > 0 ? 'A is lower' : gap < 0 ? 'B is lower' : 'A tie'}</span>
      </p>
    </div>
  )
}

/* ── 4. How often the lower one wins ─────────────────────── */
const GAPS = Array.from({ length: 51 }, (_, i) => i / 10)

export function FoldFactor({ complete, low = 90, high = 115 }) {
  const id = useId()
  const [i, setI] = useState(10)
  const gap = GAPS[i]
  const ratio = foldFactorKcal(gap)
  const ys = useMemo(() => GAPS.map((g) => foldFactorKcal(g)), [])
  const hit = ratio >= low && ratio <= high
  function onChange(e) {
    const v = Number(e.target.value)
    setI(v)
    const r = foldFactorKcal(GAPS[v])
    if (r >= low && r <= high) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor={id}>Energy gap between two states</label>
        <input id={id} type="range" min={0} max={GAPS.length - 1} step={1} value={i} onChange={onChange} />
        <output htmlFor={id}>{gap.toFixed(1)} kcal/mol</output>
      </div>
      <Plot
        xs={GAPS}
        ys={ys}
        here={gap}
        logY
        yMin={1}
        yMax={1e4}
        xTicks={[0, 2.5, 5]}
        xLabel="kcal/mol"
        yLabel="times more often"
        yFormat={(v) => Math.round(v).toLocaleString('en-GB')}
        label="How many times more often the lower state is found"
      />
      <p className="qpc-readout" aria-live="polite">
        <span>The lower state is found <b>{ratio < 10 ? ratio.toFixed(1) : Math.round(ratio).toLocaleString('en-GB')}</b> times as often as the higher</span>
      </p>
      <p className="qpc-caption">{hit ? 'About a hundred to one.' : 'Goal: find the gap that makes it about a hundred to one.'}</p>
    </div>
  )
}

/* ── 7. The pipeline ─────────────────────────────────────── */
const PIPELINE = [
  { key: 'screen', text: 'Screen thousands of candidates with fast, rough scores' },
  { key: 'refine', text: 'Refine the best few dozen with accurate energies' },
  { key: 'test', text: 'Make a handful and test them in the lab' },
]
const SHOWN = ['test', 'screen', 'refine']

export function OrderPipeline({ complete }) {
  const [placed, setPlaced] = useState([])
  const [wrong, setWrong] = useState(null)
  function pick(key) {
    if (placed.includes(key)) return
    if (PIPELINE[placed.length].key !== key) {
      setWrong(key)
      return
    }
    const next = [...placed, key]
    setPlaced(next)
    setWrong(null)
    if (next.length === PIPELINE.length) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-cards" role="group" aria-label="Steps of a drug search, tap them in order">
        {SHOWN.map((key) => {
          const card = PIPELINE.find((c) => c.key === key)
          const at = placed.indexOf(key)
          return (
            <button
              key={key}
              type="button"
              className={`qpc-card${at >= 0 ? ' is-placed' : ''}${wrong === key ? ' is-wrong' : ''}`}
              onClick={() => pick(key)}
              aria-label={`${card.text}${at >= 0 ? `, placed ${at + 1}` : ''}`}
            >
              <span>{card.text}</span>
              <span className="qpc-card-num" aria-hidden="true">{at >= 0 ? at + 1 : ''}</span>
            </button>
          )
        })}
      </div>
      <div aria-live="polite">
        {wrong && <p className="qpc-feedback is-wrong"><b>Not that one yet.</b> Which step can afford to look at the most candidates?</p>}
        {placed.length === PIPELINE.length && <p className="qpc-feedback is-right"><b>In order.</b> Cheap and wide first, accurate and narrow next, the lab last.</p>}
      </div>
    </div>
  )
}
