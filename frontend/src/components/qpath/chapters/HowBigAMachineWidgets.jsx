import { useId, useMemo, useState } from 'react'
import { ESTIMATES, cleanRun, logicalQubits, machineBill, sayCount } from '../../../lib/qpathMolecules'
import Ladder from '../player/Ladder'
import LevelBars from '../player/LevelBars'
import Plot from '../player/Plot'

// The interactive figures of the Molecules and drugs track, chapter 5. The
// steps themselves are in HowBigAMachine.jsx. Every count is
// lib/qpathMolecules.js: logical qubits are two per orbital plus the
// workspace of the 2021 FeMoco plan, the physical bill is the surface code
// heuristic of lib/quantum/ftScaling.js, and the published estimates are
// orders of magnitude, with their papers named in the chapter's fine print.

/* ── 1. Orbitals to logical qubits ───────────────────────── */
export function OrbitalsToQubits({ complete, need = ESTIMATES.lee2021.orbitals, max = 100 }) {
  const id = useId()
  const [n, setN] = useState(10)
  const q = logicalQubits(n)
  const top = logicalQubits(max).total
  function onChange(e) {
    const v = Number(e.target.value)
    setN(v)
    if (v >= need) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor={id}>Orbitals in the iron site</label>
        <input id={id} type="range" min={2} max={max} step={1} value={n} onChange={onChange} />
        <output htmlFor={id}>{n} orbitals</output>
      </div>
      <LevelBars
        label="Logical qubits"
        max={top}
        format={(v) => sayCount(v)}
        items={[
          { key: 'register', label: 'Molecule', value: q.register },
          { key: 'workspace', label: 'Workspace', value: q.workspace },
          { key: 'total', label: 'Total', value: q.total },
        ]}
      />
      <p className="qpc-readout" aria-live="polite">
        <span>Two per orbital: <b>{sayCount(q.register)}</b></span>
        <span>Total logical qubits: <b>{sayCount(q.total)}</b></span>
      </p>
    </div>
  )
}

/* ── 3. The price of a good qubit ────────────────────────── */
const ERRORS = [
  { p: 1e-3, label: '1 in 1,000' },
  { p: 5e-4, label: '1 in 2,000' },
  { p: 1e-4, label: '1 in 10,000' },
]
const TARGETS = [
  { t: 1e-9, label: '1 in a billion' },
  { t: 1e-12, label: '1 in a trillion' },
  { t: 1e-15, label: '1 in a thousand trillion' },
]

export function PatchPicker({ complete, logical = ESTIMATES.lee2021.logical, wantP = 1e-3, wantT = 1e-12 }) {
  const [p, setP] = useState(1e-4)
  const [t, setT] = useState(1e-9)
  const bill = machineBill(logical, p, t)
  function choose(np, nt) {
    setP(np)
    setT(nt)
    if (np === wantP && nt === wantT) complete()
  }
  return (
    <div className="qpc-stack">
      <p className="qpc-caption">Each physical qubit and gate goes wrong:</p>
      <div className="qpc-picker" role="group" aria-label="Physical error rate">
        {ERRORS.map((e) => (
          <button key={e.p} type="button" className={`qpc-gate-btn${p === e.p ? ' is-on' : ''}`} aria-pressed={p === e.p} onClick={() => choose(e.p, t)}>
            {e.label}
          </button>
        ))}
      </div>
      <p className="qpc-caption">Each logical qubit may go wrong per round, at most:</p>
      <div className="qpc-picker" role="group" aria-label="Logical error target">
        {TARGETS.map((x) => (
          <button key={x.t} type="button" className={`qpc-gate-btn${t === x.t ? ' is-on' : ''}`} aria-pressed={t === x.t} onClick={() => choose(p, x.t)}>
            {x.label}
          </button>
        ))}
      </div>
      <p className="qpc-readout" aria-live="polite">
        <span>Code size: <b>{bill.d}</b></span>
        <span>Physical qubits per logical one: <b>{sayCount(bill.each)}</b></span>
        <span>Whole machine, {sayCount(logical)} logical: <b>{sayCount(bill.total)}</b></span>
      </p>
      <p className="qpc-goal">Goal: today's typical error, <b>1 in 1,000</b>, and a target of <b>1 in a trillion</b></p>
    </div>
  )
}

/* ── 4. Against what exists ──────────────────────────────── */
export function MachineLadder({ complete }) {
  const plan2021 = machineBill(ESTIMATES.lee2021.logical, 1e-3, 1e-12).total
  const items = [
    { key: 'today', label: 'Largest chips today', value: ESTIMATES.today.physical, note: '(hundreds to a thousand)' },
    { key: 'lee2021', label: 'FeMoco, 2021 plan', value: plan2021, note: '(about 2 to 4 million)' },
    { key: 'reiher2017', label: 'FeMoco, 2017 plan', value: ESTIMATES.reiher2017.physical, note: '(millions to tens of millions)' },
  ]
  return (
    <div className="qpc-stack">
      <Ladder
        items={items}
        min={10}
        max={1e8}
        format={sayCount}
        unit=" qubits"
        onReveal={(count) => { if (count === items.length) complete() }}
        label="Physical qubits, on a scale where each step is ten times more"
      />
    </div>
  )
}

/* ── 6. A clean run ──────────────────────────────────────── */
const GATES = Array.from({ length: 61 }, (_, i) => i * 50)

export function CleanRun({ complete, p = 1e-3, low = 500, high = 900 }) {
  const id = useId()
  const [i, setI] = useState(0)
  const gates = GATES[i]
  const chance = cleanRun(p, gates)
  const ys = useMemo(() => GATES.map((g) => cleanRun(p, g)), [p])
  const hit = gates >= low && gates <= high
  function onChange(e) {
    const v = Number(e.target.value)
    setI(v)
    if (GATES[v] >= low && GATES[v] <= high) complete()
  }
  return (
    <div className="qpc-stack">
      <div className="qpc-range">
        <label htmlFor={id}>Gates in the program</label>
        <input id={id} type="range" min={0} max={GATES.length - 1} step={1} value={i} onChange={onChange} />
        <output htmlFor={id}>{gates.toLocaleString('en-GB')} gates</output>
      </div>
      <Plot
        xs={GATES}
        ys={ys}
        here={gates}
        yMin={0}
        yMax={1}
        xTicks={[0, 1500, 3000]}
        xLabel="gates"
        yLabel="chance of no error"
        label="Chance that every gate goes right"
      />
      <p className="qpc-readout" aria-live="polite">
        <span>Chance of a clean run: <b>{Math.round(chance * 100)}%</b></span>
      </p>
      <p className="qpc-caption">{hit ? 'Around here a clean run is a coin toss.' : 'Goal: find where a clean run is about a coin toss.'}</p>
    </div>
  )
}
