import { useMemo, useState } from 'react'
import {
  Play, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check, Target, Grid3x3, Gauge, Cpu,
} from 'lucide-react'
import {
  TEXTBOOK_T, maxOffDiagonal, hhl, lamHat, clockSweep, cnotCount, noisyOutcomes, zError, sampleRun,
  shotsNeeded, QISKIT_LINE_CX, QISKIT_MCRY_CX,
} from '../../lib/quantum/hhl.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the HHL project (advanced).
//
// The old lab rounded each eigenvalue to its nearest clock level, as if phase
// estimation were exact, and chose C from the true smallest eigenvalue, which the
// circuit cannot know. Both made its numbers wrong: at six clock qubits its
// success rate was 100 to 2000 times the real circuit's, and an ill-conditioned
// system it called 84% faithful is 32% faithful. Its "Run HHL" button played an
// animation over numbers that were already on screen, and its success-against-
// kappa curve mixed two branches of a sweep into one zigzag.
//
// This bench runs the actual circuit through lib/quantum/hhl.js, which matches
// Qiskit's statevector to 1e-15 and shares every convention with the code track
// (clock range 0 to 2pi/t, rotation C / lamHat(y), keep ancilla 1 and clock 0).
// A run samples shots and reads <Z> off the kept ones, because that, not the
// vector x, is what HHL hands back. Three modules:
//
//   1. **System**: A and b, the exact answer, kappa.
//   2. **Clock**: clock qubits, the eigenvalue range it covers, C, and which runs to keep.
//   3. **Hardware**: the circuit, its CNOT count, CNOT error, and the best clock for that device.

const STAGES = [
  { id: 'system', label: 'System' },
  { id: 'clock', label: 'Clock' },
  { id: 'hardware', label: 'Hardware' },
]

const PRESETS = [
  { id: 'textbook', label: 'Textbook', blurb: 'Eigenvalues 2/3 and 4/3, exactly on the clock levels. κ = 2.', a: 1, c: -1 / 3, d: 1, beta: 0 },
  { id: 'offgrid', label: 'Off the grid', blurb: 'Eigenvalues 0.46 and 1.54, between clock levels. κ ≈ 3.3.', a: 1.2, c: 0.5, d: 0.8, beta: 0 },
  { id: 'ill', label: 'Ill-conditioned', blurb: 'Eigenvalues 0.1 and 1.9, and b nearly along the large one. κ = 19.', a: 1, c: 0.9, d: 1, beta: 40 },
]
const SHOT_OPTIONS = [1000, 10000, 100000]
const CLOCK_SIZES = [2, 3, 4, 5, 6]
const NOISE_STEP = 0.01

const f2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : '·')
const f3 = (v) => (Number.isFinite(v) ? v.toFixed(3) : '·')
const pct = (v, d = 1) => `${(v * 100).toFixed(d)}%`
const signed = (v, d = 3) => {
  const r = Number(v.toFixed(d))
  return r === 0 ? (0).toFixed(d) : `${r > 0 ? '+' : '−'}${Math.abs(r).toFixed(d)}`
}
const floor2 = (v) => Math.floor(v * 100 + 1e-9) / 100
const near = (p, q) => Math.abs(p - q) < 1e-6

/* The clock after phase estimation: one bar per clock value, the ancilla's turn above each. */
function ClockChart({ run, top }) {
  const W = 380
  const H = 196
  const padL = 30
  const padR = 12
  const padT = 30
  const padB = 38
  const N = run.N
  const bw = (W - padL - padR) / N
  const y = (p) => padT + (1 - p) * (H - padT - padB)
  const xOfLam = (lam) => padL + ((lam % top) / top) * N * bw + bw / 2
  const every = Math.ceil(N / 8)
  const turn = run.f.map((v, i) => `${(padL + (i + 0.5) * bw).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="hhl-chart" role="img" aria-label="Probability of each clock value after phase estimation, the ancilla turn for each value, and where the true eigenvalues sit">
      <line className="hhl-axis-line" x1={padL} y1={y(0)} x2={W - padR} y2={y(0)} />
      <line className="hhl-grid" x1={padL} y1={y(1)} x2={W - padR} y2={y(1)} />
      <line className="hhl-grid" x1={padL} y1={y(0.5)} x2={W - padR} y2={y(0.5)} />
      <text className="hhl-axis" x={padL - 4} y={y(0) + 3} textAnchor="end">0</text>
      <text className="hhl-axis" x={padL - 4} y={y(0.5) + 3} textAnchor="end">½</text>
      <text className="hhl-axis" x={padL - 4} y={y(1) + 3} textAnchor="end">1</text>
      {run.clock.map((p, i) => (
        <rect key={i} className="hhl-bar" x={padL + i * bw + bw * 0.14} y={y(p)} width={bw * 0.72} height={Math.max(0, y(0) - y(p))} />
      ))}
      <polyline className="hhl-turn" points={turn} />
      {run.f.map((v, i) => <circle key={i} className="hhl-turn-dot" cx={padL + (i + 0.5) * bw} cy={y(v)} r={N > 32 ? 1.6 : 2.4} />)}
      {run.lam.map((lam, j) => {
        const x = xOfLam(lam)
        const wrapped = lam >= top
        return (
          <g key={j}>
            <line className={`hhl-eig${wrapped ? ' is-wrapped' : ''}`} x1={x} y1={padT - 6} x2={x} y2={y(0)} />
            <text className={`hhl-eig-label${wrapped ? ' is-wrapped' : ''}`} x={Math.min(W - padR - 2, Math.max(padL + 2, x))} y={padT - 10} textAnchor={x > W - 60 ? 'end' : x < padL + 40 ? 'start' : 'middle'}>
              λ{j === 0 ? '₁' : '₂'} {f2(lam)}{wrapped ? ' wraps' : ''}
            </text>
          </g>
        )
      })}
      {run.clock.map((_, i) => (i % every === 0 ? (
        <text key={i} className="hhl-axis" x={padL + (i + 0.5) * bw} y={y(0) + 12} textAnchor="middle">{N > 16 ? i : f2(lamHat(i, run.n, run.t))}</text>
      ) : null))}
      <text className="hhl-axis" x={W - padR} y={H - 6} textAnchor="end">{N > 16 ? 'clock value y' : 'eigenvalue λ(y)'}</text>
    </svg>
  )
}

/* The circuit: |b>, phase estimation, the multiplexed turn, the uncompute, and what is read. */
function HHLCircuit({ n, rule }) {
  const rowH = 26
  const rows = n + 2 // b, clock 0..n-1, ancilla
  const y = (r) => 16 + r * rowH
  const labels = ['b', ...Array.from({ length: n }, (_, j) => `c${j}`), 'a']
  const cols = []
  let x = 38
  cols.push({ kind: 'box', row: 0, x: x + 16, w: 32, label: 'RY' })
  x += 40
  cols.push({ kind: 'h', x: x + 11 })
  x += 30
  for (let j = 0; j < n; j++) {
    cols.push({ kind: 'cu', x: x + 18, ctrl: j + 1, pow: 2 ** j })
    x += 42
  }
  cols.push({ kind: 'span', from: 1, to: n, x: x + 20, w: 40, label: 'QFT†' })
  x += 50
  cols.push({ kind: 'mux', x: x + 14 })
  x += 38
  cols.push({ kind: 'span', from: 0, to: n, x: x + 22, w: 44, label: 'QPE†' })
  x += 56
  const xM = x + 12
  const W = xM + 60
  const H = y(rows - 1) + 20
  const read = (r) => (r === 0 ? 'Z' : r === rows - 1 ? '= 1' : '= 0')
  return (
    <div className="hhl-circuit" tabIndex={0} role="region" aria-label="HHL circuit, scrolls sideways">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: `${W}px` }} role="img" aria-label={`HHL circuit with ${n} clock qubits: prepare b, phase estimation, a uniformly controlled RY on the ancilla, the inverse phase estimation, then measure`}>
        {labels.map((l, r) => (
          <g key={r}>
            <text className="hhl-circuit-label" x="4" y={y(r) + 4}>{l}</text>
            <line className="hhl-circuit-wire" x1="22" y1={y(r)} x2={xM} y2={y(r)} />
          </g>
        ))}
        {cols.map((c, i) => {
          if (c.kind === 'box') {
            return (
              <g key={i} className="hhl-circuit-gate">
                <rect x={c.x - c.w / 2} y={y(c.row) - 10} width={c.w} height="20" rx="4" />
                <text x={c.x} y={y(c.row) + 4} textAnchor="middle">{c.label}</text>
              </g>
            )
          }
          if (c.kind === 'h') {
            return labels.slice(1, n + 1).map((_, j) => (
              <g key={`${i}-${j}`} className="hhl-circuit-gate">
                <rect x={c.x - 10} y={y(j + 1) - 10} width="20" height="20" rx="4" />
                <text x={c.x} y={y(j + 1) + 4} textAnchor="middle">H</text>
              </g>
            ))
          }
          if (c.kind === 'cu') {
            return (
              <g key={i}>
                <line className="hhl-circuit-link" x1={c.x} y1={y(0) + 10} x2={c.x} y2={y(c.ctrl)} />
                <circle className="hhl-circuit-dot" cx={c.x} cy={y(c.ctrl)} r="4" />
                <g className="hhl-circuit-gate">
                  <rect x={c.x - 17} y={y(0) - 10} width="34" height="20" rx="4" />
                  <text x={c.x} y={y(0) + 4} textAnchor="middle">U{c.pow > 1 && <tspan className="hhl-circuit-pow" dy="-4">{c.pow}</tspan>}</text>
                </g>
              </g>
            )
          }
          if (c.kind === 'span') {
            const top = y(c.from) - 11
            return (
              <g key={i} className="hhl-circuit-gate">
                <rect x={c.x - c.w / 2} y={top} width={c.w} height={y(c.to) + 11 - top} rx="4" />
                <text x={c.x} y={(top + y(c.to) + 11) / 2 + 4} textAnchor="middle">{c.label}</text>
              </g>
            )
          }
          // The uniformly controlled RY: the clock value picks the angle.
          const top = y(1) - 11
          return (
            <g key={i}>
              <line className="hhl-circuit-link" x1={c.x} y1={y(n) + 11} x2={c.x} y2={y(n + 1) - 10} />
              <g className="hhl-circuit-gate">
                <rect x={c.x - 12} y={top} width="24" height={y(n) + 11 - top} rx="4" />
                <text x={c.x} y={(top + y(n) + 11) / 2 + 4} textAnchor="middle">y</text>
                <rect x={c.x - 14} y={y(n + 1) - 10} width="28" height="20" rx="4" />
                <text x={c.x} y={y(n + 1) + 4} textAnchor="middle">RY</text>
              </g>
            </g>
          )
        })}
        {labels.map((_, r) => {
          const off = rule === 'anc' && r > 0 && r < rows - 1
          return (
            <g key={`m${r}`} className={`hhl-circuit-gate hhl-circuit-meter${off ? ' is-off' : ''}`}>
              <rect x={xM - 11} y={y(r) - 10} width="22" height="20" rx="4" />
              <path d={`M ${xM - 6} ${y(r) + 5} A 6 6 0 0 1 ${xM + 6} ${y(r) + 5}`} />
              {!off && (
                <>
                  <line className="hhl-circuit-bit" x1={xM + 11} y1={y(r) - 1.5} x2={xM + 24} y2={y(r) - 1.5} />
                  <line className="hhl-circuit-bit" x1={xM + 11} y1={y(r) + 1.5} x2={xM + 24} y2={y(r) + 1.5} />
                  <text className="hhl-circuit-label" x={xM + 28} y={y(r) + 4}>{read(r)}</text>
                </>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export default function HHLLab({ rng = Math.random }) {
  const [stage, setStage] = useState('system')
  const [sys, setSys] = useState({ a: 1, c: -1 / 3, d: 1, beta: 0 })
  const [n, setN] = useState(2)
  const [top, setTop] = useState(2 * Math.PI / TEXTBOOK_T)
  const [C, setC] = useState(2 / 3)
  const [rule, setRule] = useState('keep')
  const [eps, setEps] = useState(0)
  const [shots, setShots] = useState(10000)
  const [result, setResult] = useState(null)
  const [done, setDone] = useState({ ran: false, clock: false, noisy: false })

  const cMax = maxOffDiagonal(sys.a, sys.d)
  const cEff = Math.max(-cMax, Math.min(cMax, sys.c))
  const t = 2 * Math.PI / top
  const params = useMemo(
    () => ({ a: sys.a, c: cEff, d: sys.d, beta: (sys.beta * Math.PI) / 180, n, t, C }),
    [sys.a, cEff, sys.d, sys.beta, n, t, C],
  )
  const run = useMemo(() => hhl(params), [params])
  const noisy = noisyOutcomes(run, eps, rule)
  const err = zError(run, eps, shots, rule)
  const sweep = useMemo(() => clockSweep(params, eps, shots, rule), [params, eps, shots, rule])
  const best = sweep.reduce((b, r) => (r.rms < b.rms ? r : b))
  const fid = rule === 'keep' ? run.fidKeep : run.fidAnc
  const zIdeal = rule === 'keep' ? run.zKeep : run.zAnc
  const preset = PRESETS.find((p) => near(p.a, sys.a) && near(p.c, cEff) && near(p.d, sys.d) && near(p.beta, sys.beta))
  const lamMin = run.lam[0]

  // Any change to the device throws the last run away.
  const changeSys = (patch) => { setSys((s) => ({ ...s, ...patch })); setResult(null) }
  const changeN = (v) => { setN(v); setResult(null) }
  const changeTop = (v) => { setTop(v); setResult(null) }
  const changeC = (v) => { setC(v); setResult(null) }
  const changeRule = (v) => { setRule(v); setResult(null) }
  const changeEps = (v) => { setEps(v); setResult(null) }

  function doRun(over = {}) {
    const p = { ...params, ...over.params }
    const e = over.eps ?? eps
    const ru = over.rule ?? rule
    const r = hhl(p)
    const s = sampleRun(r, shots, rng, { eps: e, rule: ru })
    setResult(s)
    const f = ru === 'keep' ? r.fidKeep : r.fidAnc
    const onPreset = PRESETS.find((q) => near(q.a, p.a) && near(q.c, p.c) && near(q.d, p.d))
    setDone((dn) => ({
      ran: true,
      clock: dn.clock || (f > 0.99 && !r.wrapped && !r.clipped && onPreset?.id !== 'textbook'),
      noisy: dn.noisy || e > 0,
    }))
  }

  function applyPreset(p, andRun = false) {
    setSys({ a: p.a, c: p.c, d: p.d, beta: p.beta })
    setResult(null)
    if (andRun) doRun({ params: { a: p.a, c: p.c, d: p.d, beta: (p.beta * Math.PI) / 180 } })
  }

  // ── The coach: one next action, read off the current state ──────────────
  const coach = (() => {
    if (run.wrapped) {
      const v = Math.ceil(run.lam[1] * 1.25 * 20) / 20
      return {
        text: `λ₂ = ${f2(run.lam[1])} is above the top of the clock, ${f2(top)}. Its phase λt goes past a full turn (2π) and wraps round, so the clock reads it as a small eigenvalue and HHL divides by the wrong number. The clock must cover every eigenvalue. Widen it. You only need an upper limit on the largest eigenvalue, not its exact value.`,
        cta: { label: `Cover 0 to ${f2(v)} and run`, do: 'top', v },
        jump: 'clock',
      }
    }
    if (!result) {
      return {
        text: `The circuit has four steps. It loads |b⟩. It writes A's eigenvalues onto ${n} clock qubits. It turns an extra qubit (the ancilla) by C/λ(y), which is the division. Then it undoes the clock and measures. Run it ${shots.toLocaleString()} times and read ⟨Z⟩ from the runs it keeps.`,
        cta: { label: `Run ${shots.toLocaleString()} shots`, do: 'run' },
      }
    }
    if (run.clipped) {
      const v = floor2(lamMin)
      return {
        text: `C = ${f2(C)} is above λ₁ = ${f2(lamMin)}. Where the clock reads ${f2(lamMin)} the turn would need a sine of ${f2(C / lamMin)}, which is impossible. It stops at 1, so that part of the answer comes out too small: ⟨Z⟩ reads ${f3(result.z)} against ${f3(run.z)}. C must sit at or below the smallest eigenvalue.`,
        cta: { label: `Set C = ${f2(v)} and run`, do: 'C', v },
        jump: 'clock',
      }
    }
    if (rule === 'anc' && run.fidKeep - run.fidAnc > 0.02) {
      return {
        text: `Reading only the ancilla keeps runs whose clock was left in a wrong value by an inexact estimate: fidelity ${f3(run.fidAnc)}, against ${f3(run.fidKeep)} if you also require the clock to read 0. That filter costs ${pct(1 - run.pKeep / run.pAnc, 0)} of the ancilla-1 runs.`,
        cta: { label: 'Keep only clock 0 and run', do: 'rule' },
        jump: 'clock',
      }
    }
    if (eps === 0 && Math.abs(zIdeal - run.z) > 0.03 && n < 6) {
      // Jump straight to the smallest clock that brings <Z> within 0.03, if one does.
      const v = CLOCK_SIZES.find((m) => {
        if (m <= n) return false
        const r = hhl({ ...params, n: m })
        return Math.abs((rule === 'keep' ? r.zKeep : r.zAnc) - run.z) <= 0.03
      }) ?? n + 1
      return {
        text: `Even with no shot noise ⟨Z⟩ would read ${f3(zIdeal)} against the exact ${f3(run.z)}, at fidelity ${f3(fid)}: a state can be close and still give a number that is off. The clock can only show values ${f2(lamHat(1, n, t))} apart. An eigenvalue between two of them is smeared over several, and HHL then divides by an average of 1/λ(y) over that smear, not by 1/λ. A finer clock narrows the smear.`,
        cta: { label: `Use ${v} clock qubits and run`, do: 'n', v },
        jump: 'clock',
      }
    }
    if (C < 0.6 * lamMin) {
      const v = floor2(lamMin)
      return {
        text: `C = ${f2(C)} is far below λ₁ = ${f2(lamMin)}. Every kept amplitude carries a factor C, so only ${pct(run.pKeep)} of runs are kept where C = ${f2(v)} would keep about ${pct(run.pKeep * (v / C) ** 2)}. Fewer kept runs means a wider error bar for the same shots.`,
        cta: { label: `Set C = ${f2(v)} and run`, do: 'C', v },
        jump: 'clock',
      }
    }
    if (eps === 0) {
      return {
        text: `On a perfect device: ⟨Z⟩ = ${f3(result.z)} ± ${f3(result.se)} from ${result.kept.toLocaleString()} kept runs, exact ${f3(run.z)}. This circuit has ${cnotCount(n)} CNOT gates. Today's good devices get about 1 in 100 to 1 in 1000 of them wrong.`,
        cta: { label: `Give each CNOT ${pct(NOISE_STEP, 0)} error and run`, do: 'eps' },
        jump: 'hardware',
      }
    }
    // Only a clear gain is worth a switch: the noise model is good to a few hundredths.
    if (best.n !== n && best.rms < 0.8 * err.rms) {
      return {
        text: `At ${pct(eps)} CNOT error, ${n} clock qubits give ⟨Z⟩ an expected error of ±${f3(err.rms)}. More clock qubits read the eigenvalues more sharply but add CNOTs. Fewer clock qubits blur them. For ${shots.toLocaleString()} shots on this device the model puts the best balance at n = ${best.n}, ±${f3(best.rms)}.`,
        cta: { label: `Use ${best.n} clock qubits and run`, do: 'n', v: best.n },
        jump: 'hardware',
      }
    }
    if (preset?.id !== 'ill') {
      return {
        text: `n = ${n} is about as good as this device allows: ⟨Z⟩ = ${f3(result.z)} ± ${f3(result.se)}, exact ${f3(run.z)}, bias ${signed(err.bias)} from noise. Now try the kind of system HHL finds hard: κ = 19, where most runs are thrown away.`,
        cta: { label: 'Load the ill-conditioned system and run', do: 'ill' },
        jump: 'system',
      }
    }
    if (Math.abs(zIdeal - run.z) > 0.05) {
      // The noise is not the only problem yet: separate the clock's share first.
      const v = Math.ceil(run.lam[1] * 1.1 * 20) / 20
      return {
        text: `Before blaming the noise: even a perfect device would read ⟨Z⟩ = ${f3(zIdeal)} here, against ${f3(run.z)}. λ₁ = ${f2(lamMin)} sits ${lamMin < lamHat(1, n, t) ? 'below the first clock level' : 'between clock levels'}, ${f2(lamHat(1, n, t))}, so the clock cannot tell it apart. Cover only up to just above λ₂ and use a fine clock. That removes the clock's share of the error and leaves only the share that noise causes.`,
        cta: { label: `Cover 0 to ${f2(v)}, use 6 clock qubits and run`, do: 'clockfix', v },
        jump: 'clock',
      }
    }
    const needed = [0.005, 0.002, 0.001, 0.0005, 0.0002, 0.0001].find((e) => Math.abs(zError(run, e, shots, rule).bias) < 0.05)
    const real = noisy.noClock * (1 - noisy.pAncFlip) * run.pKeep
    return {
      text: `κ = ${f2(run.kappa)}: a perfect device keeps only ${pct(run.pKeep, 2)} of runs. Here ${pct(noisy.pKept, 1)} pass the filter, but only ${pct(real, 2)} are real: the rest had the ancilla flipped by a CNOT error during the rotation. That makes a run from the much larger rejected group look like a kept one. So ⟨Z⟩ reads ${f3(result.z)} against ${f3(run.z)}. ${needed ? `The bias falls under 0.05 only near ${pct(needed, 2)} CNOT error.` : 'Even 0.01% CNOT error leaves a bias above 0.05.'} Amplitude amplification (a Grover-style repeat) would cut the cost of rare kept runs from about κ² repeats to κ, at the price of a longer circuit.`,
    }
  })()

  function runCoach(cta) {
    if (cta.do === 'run') doRun()
    else if (cta.do === 'top') { setTop(cta.v); doRun({ params: { t: 2 * Math.PI / cta.v } }) }
    else if (cta.do === 'C') { setC(cta.v); doRun({ params: { C: cta.v } }) }
    else if (cta.do === 'n') { setN(cta.v); doRun({ params: { n: cta.v } }) }
    else if (cta.do === 'rule') { setRule('keep'); doRun({ rule: 'keep' }) }
    else if (cta.do === 'eps') { setEps(NOISE_STEP); setStage('hardware'); doRun({ eps: NOISE_STEP }) }
    else if (cta.do === 'ill') applyPreset(PRESETS[2], true)
    else if (cta.do === 'clockfix') { setTop(cta.v); setN(6); doRun({ params: { t: 2 * Math.PI / cta.v, n: 6 } }) }
  }

  const stageIdx = STAGES.findIndex((s) => s.id === stage)
  const stageDone = { system: done.ran, clock: done.clock, hardware: done.noisy }

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    ran: done.ran,
    clock: done.clock,
    noisy: done.noisy,
  })
  const status = run.wrapped ? { cls: 'warn', text: 'λ₂ wraps' } : run.clipped ? { cls: 'warn', text: 'C clips' } : { cls: 'ok', text: `${n} clock qubits` }

  return (
    <div className="qrng-lab hhl-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Grid3x3 size={14} /> Solving A x = b with HHL</span>
          <span className="qrng-lamps">
            <span className={`qrng-lamp is-${run.kappa < 10 ? 'ok' : 'warn'}`}><span className="qrng-lamp-dot" /> κ = {f2(run.kappa)}</span>
            <span className={`qrng-lamp is-${status.cls}`}><span className="qrng-lamp-dot" /> {status.text}</span>
            <span className={`qrng-lamp is-${eps ? 'warn' : 'idle'}`} role="status"><span className="qrng-lamp-dot" /> {eps ? `${pct(eps)} CNOT error` : 'No noise'}</span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> solve A x = b and read one number from the answer: ⟨Z⟩ of the
            solution state. Then find what decides how many runs that number costs.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">⟨Z⟩ from kept runs</span>
            <span className="qrng-readout-value">{result ? f3(result.z) : '·'}</span>
            <span className="qrng-readout-meta">
              <span className="hhl-meta-line">{result ? `± ${f3(result.se)} from ${result.kept.toLocaleString()} of ${result.shots.toLocaleString()}` : 'no run yet'}</span>
              <span className="hhl-meta-line">exact ⟨Z⟩ = {f3(run.z)}</span>
              <span className="hhl-meta-line">runs kept {pct(noisy.pKept)} · match to x (fidelity) {f3(fid)}</span>
            </span>
          </div>
          <div className="hhl-display">
            <span className="qrng-screen-label">What the clock qubits read (the eigenvalues of A)</span>
            <div className="hhl-scroll" tabIndex={0} role="region" aria-label="Clock readout chart, scrolls sideways"><ClockChart run={run} top={top} /></div>
            <span className="qrng-screen-hint">
              Bars: the chance the clock reads each value. Dots: how far the ancilla is turned for
              that value, C/λ(y). Dashed lines: the true eigenvalues.
            </span>
          </div>
        </div>

        <div className="qrng-transport">
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-primary" onClick={() => doRun()}>
              <Play size={16} /> Run
            </button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => setResult(null)} aria-label="Clear the run" title="Clear the run" disabled={!result}>
              <RotateCcw size={14} />
            </button>
          </div>
          <span className="qaoa-layer-pick" role="group" aria-label="Shots per run">
            {SHOT_OPTIONS.map((s) => (
              <button key={s} type="button" className={`qaoa-pill${shots === s ? ' is-on' : ''}`} onClick={() => setShots(s)} aria-pressed={shots === s}>
                {s.toLocaleString()}
              </button>
            ))}
            <span className="hhl-transport-note">shots</span>
          </span>
        </div>
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text">
          <span className="qrng-coach-label">Next step</span>
          {coach.text}
        </p>
        <div className="qrng-coach-actions">
          {coach.cta && (
            <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}>
              <Wand2 size={13} /> {coach.cta.label}
            </button>
          )}
          {coach.jump && coach.jump !== stage && (
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setStage(coach.jump)}>
              Open {STAGES.find((s) => s.id === coach.jump).label} <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>

      {/* ── Modules ── */}
      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Lab modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={stage === st.id}
              tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}
            >
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'system' && <span className="qrng-rail-note">κ = {f2(run.kappa)}</span>}
              {st.id === 'clock' && <span className="qrng-rail-note">n = {n}, C = {f2(C)}</span>}
              {st.id === 'hardware' && <span className="qrng-rail-note">{cnotCount(n)} CNOTs</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'system' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The equations A x = b</span>
                <span className="qrng-stage-note">Changing A or b clears the last run.</span>
              </header>
              <div className="qrng-source-grid">
                {PRESETS.map((p) => (
                  <button key={p.id} type="button" className={`qrng-source${preset?.id === p.id ? ' is-on' : ''}`} onClick={() => applyPreset(p)} aria-pressed={preset?.id === p.id}>
                    <span className="qrng-source-title">{p.label}</span>
                    <span className="qrng-source-blurb">{p.blurb}</span>
                  </button>
                ))}
              </div>

              <div className="hhl-equation" aria-label="The system A x = b and its exact solution">
                <Matrix rows={[[sys.a, cEff], [cEff, sys.d]]} />
                <span className="hhl-eq-vec-label">x</span>
                <span className="hhl-eq-sym">=</span>
                <Matrix rows={[[run.b[0]], [run.b[1]]]} />
                <span className="hhl-eq-sym">gives</span>
                <span className="hhl-eq-vec-label">x ∝</span>
                <Matrix rows={[[run.x[0]], [run.x[1]]]} accent />
              </div>

              <div className="lab-sliders">
                <label className="qrng-shots">
                  <span>A₀₀ = a <strong>{f2(sys.a)}</strong></span>
                  <input type="range" min="0.2" max="2" step="0.01" value={sys.a} aria-valuetext={`a = ${f2(sys.a)}`} onChange={(e) => changeSys({ a: Number(e.target.value) })} />
                </label>
                <label className="qrng-shots">
                  <span>A₀₁ = A₁₀ = c <strong>{f2(cEff)}</strong></span>
                  <input type="range" min={-cMax} max={cMax} step="0.01" value={cEff} aria-valuetext={`c = ${f2(cEff)}`} onChange={(e) => changeSys({ c: Number(e.target.value) })} />
                </label>
                <label className="qrng-shots">
                  <span>A₁₁ = d <strong>{f2(sys.d)}</strong></span>
                  <input type="range" min="0.2" max="2" step="0.01" value={sys.d} aria-valuetext={`d = ${f2(sys.d)}`} onChange={(e) => changeSys({ d: Number(e.target.value) })} />
                </label>
                <label className="qrng-shots">
                  <span>direction of b <strong>{sys.beta}°</strong></span>
                  <input type="range" min="0" max="179" step="1" value={sys.beta} aria-valuetext={`${sys.beta} degrees`} onChange={(e) => changeSys({ beta: Number(e.target.value) })} />
                </label>
              </div>

              <table className="lab-facts">
                <tbody>
                  <tr><th>Eigenvalues</th><td>λ₁ = {f3(run.lam[0])}, λ₂ = {f3(run.lam[1])}</td></tr>
                  <tr><th>Condition number</th><td>κ = λ₂/λ₁ = {f2(run.kappa)} <small>(large κ means a hard system)</small></td></tr>
                  <tr><th>b split along A&apos;s eigenvectors u₁, u₂</th><td>{signed(run.bEig[0])} u₁ {run.bEig[1] < 0 ? '−' : '+'} {f3(Math.abs(run.bEig[1]))} u₂</td></tr>
                  <tr><th>x = A⁻¹b</th><td>{signed(run.bEig[0] / run.lam[0])} u₁ {run.bEig[1] < 0 ? '−' : '+'} {f3(Math.abs(run.bEig[1] / run.lam[1]))} u₂ <small>(each part divided by its eigenvalue)</small></td></tr>
                  <tr><th>What HHL returns</th><td>⟨Z⟩ = x₀² − x₁² = {f3(run.z)} <small>(of the normalised x)</small></td></tr>
                </tbody>
              </table>

              <p className="qrng-alpha-note">
                A is kept symmetric with its smallest eigenvalue at least 0.05, so it can be
                inverted and e<sup>iAt</sup> is a valid quantum gate. HHL never writes x down. It
                leaves x, scaled to length 1, as the state of one qubit. Measuring that qubit gives
                0 with probability x₀². Reading every entry of x would cost about as many runs as
                there are entries. Reading one number such as ⟨Z⟩ does not.
              </p>
            </section>
          )}

          {stage === 'clock' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Gauge size={13} /> Clock qubits</span>
                <span className="qaoa-layer-pick">
                  {CLOCK_SIZES.map((v) => (
                    <button key={v} type="button" className={`qaoa-pill${n === v ? ' is-on' : ''}`} onClick={() => changeN(v)} aria-pressed={n === v}>n = {v}</button>
                  ))}
                </span>
              </header>
              <div className="lab-sliders">
                <label className="qrng-shots">
                  <span>clock covers 0 to Λ = 2π/t <strong>{f2(top)}</strong></span>
                  <input type="range" min="0.5" max="5" step="0.01" value={top} aria-valuetext={`clock range 0 to ${f2(top)}`} onChange={(e) => changeTop(Number(e.target.value))} />
                </label>
                <label className="qrng-shots">
                  <span>rotation constant C (sets how many runs are kept) <strong>{f2(C)}</strong></span>
                  <input type="range" min="0.02" max="1.5" step="0.01" value={C} aria-valuetext={`C = ${f2(C)}`} onChange={(e) => changeC(Number(e.target.value))} />
                </label>
              </div>
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Keep a run when</span>
                <span className="qaoa-layer-pick">
                  <button type="button" className={`qaoa-pill${rule === 'keep' ? ' is-on' : ''}`} onClick={() => changeRule('keep')} aria-pressed={rule === 'keep'}>ancilla 1, clock 0</button>
                  <button type="button" className={`qaoa-pill${rule === 'anc' ? ' is-on' : ''}`} onClick={() => changeRule('anc')} aria-pressed={rule === 'anc'}>ancilla 1</button>
                </span>
              </header>

              <table className="lab-facts">
                <tbody>
                  <tr><th>Evolution time</th><td>t = {f3(t)}, so the clock shows values {f3(lamHat(1, n, t))} apart</td></tr>
                  <tr><th>Ancilla reads 1</th><td>{pct(run.pAnc, 2)} of runs</td></tr>
                  <tr><th>Also clock 0</th><td>{pct(run.pKeep, 2)} of runs</td></tr>
                  <tr><th>Match of the kept state to x (fidelity)</th><td>{f3(run.fidKeep)} with the clock filter, {f3(run.fidAnc)} without</td></tr>
                  <tr><th>⟨Z⟩ with unlimited shots</th><td>{f3(zIdeal)} <small>(exact {f3(run.z)})</small></td></tr>
                  <tr><th>Shots for ±0.01</th><td>{Math.ceil(shotsNeeded(zIdeal, rule === 'keep' ? run.pKeep : run.pAnc, 0.01)).toLocaleString()}</td></tr>
                </tbody>
              </table>

              <p className="qrng-alpha-note">
                The gate U = e<sup>iAt</sup> turns an eigenvalue λ into the phase λt. The n clock
                qubits read that phase as one of 2<sup>n</sup> values y, and each y stands for
                λ(y) = 2πy/(2<sup>n</sup>t). An eigenvalue that sits exactly on one of these values
                is read exactly. One that sits between two is smeared over its neighbours. The
                ancilla is then turned so that its |1⟩ amplitude is C/λ(y). An amplitude cannot be
                above 1, which is why C may not exceed the smallest eigenvalue. Undoing the clock
                returns it to 0 only if the reading was exact. Keeping only the runs with the clock
                at 0 throws the smeared part away.
              </p>
            </section>
          )}

          {stage === 'hardware' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Cpu size={13} /> The circuit, n = {n}</span>
                <span className="qrng-stage-note">{rule === 'anc' ? 'Clock meters dashed: not read.' : 'Every run reads all three registers.'}</span>
              </header>
              <HHLCircuit n={n} rule={rule} />

              <div className="lab-sliders">
                <label className="qrng-shots">
                  <span>Error per CNOT gate <strong>{pct(eps)}</strong></span>
                  <input type="range" min="0" max="0.02" step="0.001" value={eps} aria-valuetext={`${pct(eps)} error per CNOT`} onChange={(e) => changeEps(Number(e.target.value))} />
                </label>
              </div>

              <table className="lab-facts">
                <tbody>
                  <tr><th>CNOTs, all-to-all</th><td>{cnotCount(n)} <small>(counted by Qiskit, every pair of qubits linked)</small></td></tr>
                  <tr><th>CNOTs on a line</th><td>{QISKIT_LINE_CX[n]} <small>(Qiskit adds SWAP gates to bring qubits together)</small></td></tr>
                  <tr><th>With one RY per clock value</th><td>{QISKIT_MCRY_CX[n].toLocaleString()} <small>(instead of one uniformly controlled RY)</small></td></tr>
                  <tr><th>Runs with no CNOT error</th><td>{pct(noisy.F0)}</td></tr>
                  <tr><th>Expected ⟨Z⟩</th><td>{f3(err.z)}: steady error (bias) {signed(err.bias)}, scatter from shots ±{f3(err.sd)}</td></tr>
                </tbody>
              </table>

              <div className="hhl-scroll" tabIndex={0} role="region" aria-label="Error budget table, scrolls sideways">
                <table className="mc-sweep hhl-sweep">
                  <thead>
                    <tr><th>clock qubits</th><th>CNOTs</th><th>fidelity, no noise</th><th>bias</th><th>scatter from shots</th><th>expected error</th></tr>
                  </thead>
                  <tbody>
                    {sweep.map((r) => (
                      <tr key={r.n} className={r.n === best.n ? 'is-best' : ''}>
                        <td>{r.n}{r.n === n ? ' (now)' : ''}</td>
                        <td>{r.cx}</td>
                        <td>{f3(r.fid)}</td>
                        <td>{signed(r.bias)}</td>
                        <td>± {f3(r.sd)}</td>
                        <td>± {f3(r.rms)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="qrng-screen-hint">Expected error of ⟨Z⟩ from {shots.toLocaleString()} shots at {pct(eps)} CNOT error. It combines the bias and the scatter from shots (the square root of the sum of their squares). The best row is marked.</p>

              <p className="qrng-alpha-note">
                Noise model: each CNOT fails with chance ε and flips one or both of its qubits. A
                flipped clock qubit leaves the clock away from 0, so the run is thrown out. A
                flipped system qubit makes the answer random. A flipped ancilla makes a rejected
                run look like a kept one, and there are many rejected runs when κ is large. The code
                track checks this against Qiskit Aer with a depolarising error on every CNOT. The
                model is optimistic: Aer&apos;s ⟨Z⟩ sits up to 0.12 lower, and more so with more
                clock qubits, because a real error also spreads through the gates after it. One
                cost is missing from every count here: building e<sup>iAt</sup>. For a 2×2 matrix it
                was worked out on a laptop and written as a 2-CNOT gate. For a large A it has to be
                built by Hamiltonian simulation, and that is where most of a real HHL circuit goes.
              </p>
            </section>
          )}

          <footer className="qrng-module-nav">
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx > 0 && setStage(STAGES[stageIdx - 1].id)} disabled={stageIdx === 0}>
              <ArrowLeft size={13} /> {stageIdx > 0 ? STAGES[stageIdx - 1].label : 'Back'}
            </button>
            <span className="qrng-module-count">{stageIdx + 1} / {STAGES.length}</span>
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx < STAGES.length - 1 && setStage(STAGES[stageIdx + 1].id)} disabled={stageIdx === STAGES.length - 1}>
              {stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1].label : 'Next'} <ArrowRight size={13} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}

function Matrix({ rows, accent }) {
  return (
    <span className={`hhl-matrix${accent ? ' is-accent' : ''}`}>
      <span className="hhl-bracket">[</span>
      <span className="hhl-matrix-grid" style={{ gridTemplateColumns: `repeat(${rows[0].length}, auto)` }}>
        {rows.flat().map((v, i) => <span key={i} className="hhl-cell">{Math.abs(v) < 0.005 ? '0' : v.toFixed(2)}</span>)}
      </span>
      <span className="hhl-bracket">]</span>
    </span>
  )
}
