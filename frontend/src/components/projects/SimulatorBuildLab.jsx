import { useMemo, useState } from 'react'
import {
  Dices, Repeat, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check, Target, Cpu, Plus, Undo2, SkipBack, SkipForward,
} from 'lucide-react'
import {
  PALETTE, PRESETS, MAX_QUBITS, runCircuit, opMatrix, opName, liftFactors, label, qiskitLabel, probabilities,
  sampleShots, largestGap, memoryBytes, readableBytes, formatAmp, formatState, phaseDeg, cabs2,
} from '../../lib/toolkit/tinySimulator.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive view of the simulator the reader builds in the capstone of the
// Mathematical Toolkit course. Three modules:
//
//   1. **Circuit**: pick a preset or add gates from a palette (up to three
//      qubits), step through them, and watch the state vector: one column
//      per basis state, the bar is |a|^2 and the arrow is the amplitude
//      itself (length |a|, angle its phase).
//   2. **Matrix**: the 2^n by 2^n matrix of the gate the current step
//      applies, with its tensor factors (I (x) H (x) I), as the code builds it.
//   3. **Shots**: seeded samples from |a|^2 against the probabilities.
//
// Numerics live in lib/toolkit/tinySimulator.js, in the code track's
// convention (qubit 0 is the leftmost bit), so a label read here is the label
// the reader's program prints.

const STAGES = [
  { id: 'circuit', label: 'Circuit' },
  { id: 'matrix', label: 'Matrix' },
  { id: 'shots', label: 'Shots' },
]
const SHOT_STEPS = [10, 100, 1000, 10000]
const svgBase = { display: 'block', margin: '0 auto', width: '100%', height: 'auto' }

/** The circuit as wires and boxes, the gates already applied drawn solid. */
function CircuitDiagram({ n, ops, step }) {
  const colW = 44
  const rowH = 30
  const left = 34
  const W = Math.max(220, left + colW * Math.max(ops.length, 3) + 16)
  const H = rowH * n + 14
  const y = (q) => 18 + q * rowH
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ ...svgBase, maxWidth: Math.min(W * 1.4, 520) }} role="img"
      aria-label={ops.length ? `Circuit: ${ops.map(opName).join(', ')}. ${step} of ${ops.length} applied.` : 'An empty circuit'}>
      {Array.from({ length: n }, (_, q) => (
        <g key={q}>
          <text x={4} y={y(q) + 4} className="tomo-axis">q{q}</text>
          <line x1={left - 6} x2={W - 6} y1={y(q)} y2={y(q)} stroke="var(--border-strong, var(--border))" strokeWidth="1.2" />
        </g>
      ))}
      {ops.map((op, i) => {
        const x = left + colW * i + colW / 2
        const done = i < step
        const current = i === step - 1
        const stroke = current ? 'var(--accent)' : 'var(--text-primary)'
        const opacity = done ? 1 : 0.4
        if (op.gate === 'CX') {
          const [c, t] = op.qubits
          return (
            <g key={i} opacity={opacity}>
              <line x1={x} x2={x} y1={y(c)} y2={y(t)} stroke={stroke} strokeWidth="1.5" />
              <circle cx={x} cy={y(c)} r="4" fill={stroke} />
              <circle cx={x} cy={y(t)} r="9" fill="var(--bg-card)" stroke={stroke} strokeWidth="1.5" />
              <line x1={x - 9} x2={x + 9} y1={y(t)} y2={y(t)} stroke={stroke} strokeWidth="1.5" />
              <line x1={x} x2={x} y1={y(t) - 9} y2={y(t) + 9} stroke={stroke} strokeWidth="1.5" />
            </g>
          )
        }
        const q = op.qubits[0]
        return (
          <g key={i} opacity={opacity}>
            <rect x={x - 12} y={y(q) - 12} width="24" height="24" rx="3" fill="var(--bg-card)" stroke={stroke} strokeWidth={current ? 2 : 1.4} />
            <text x={x} y={y(q) + 5} textAnchor="middle" fontSize="13" fill={stroke} fontFamily="var(--font-mono)">{op.gate}</text>
          </g>
        )
      })}
    </svg>
  )
}

/** One column per basis state: the bar is |a|^2, the arrow is the amplitude (length |a|, angle its phase). */
function AmplitudeChart({ psi, n }) {
  const dim = psi.length
  const colW = 52
  const W = Math.max(colW * dim, 160) + 8
  const H = 196
  const barTop = 104
  const barH = 60
  const dialR = 18
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ ...svgBase, maxWidth: Math.min(W * 1.3, 520) }} role="img"
      aria-label={`State vector: ${formatState(psi, n)}`}>
      {psi.map((a, i) => {
        const cx = 4 + colW * i + colW / 2
        const p = cabs2(a)
        const mag = Math.sqrt(p)
        const ph = phaseDeg(a)
        const tipX = cx + dialR * mag * Math.cos(((ph ?? 0) * Math.PI) / 180)
        const tipY = 40 - dialR * mag * Math.sin(((ph ?? 0) * Math.PI) / 180)
        return (
          <g key={i}>
            <circle cx={cx} cy={40} r={dialR} fill="none" stroke="var(--border)" strokeWidth="1" />
            {ph !== null && (
              <>
                <line x1={cx} y1={40} x2={tipX} y2={tipY} stroke="var(--text-primary)" strokeWidth="2" strokeLinecap="round" />
                <circle cx={tipX} cy={tipY} r="2.4" fill="var(--text-primary)" />
              </>
            )}
            <text x={cx} y={74} textAnchor="middle" className="tomo-axis">{ph === null ? '0' : formatAmp(a, 3)}</text>
            {/* Separate bars on one baseline, the chance printed on top. */}
            <line x1={cx - colW / 2 + 3} x2={cx + colW / 2 - 3} y1={barTop + barH} y2={barTop + barH} stroke="var(--border-strong)" strokeWidth="1.5" />
            {p > 1e-9 && (
              <>
                <rect x={cx - 15} y={barTop + barH * (1 - p)} width="30" height={barH * p} rx="3" fill="var(--_level-color, var(--accent))" />
                <text x={cx} y={barTop + barH * (1 - p) - 5} textAnchor="middle" className="tomo-axis">{(p * 100).toFixed(p > 0.9995 ? 0 : 1)}%</text>
              </>
            )}
            <text x={cx} y={barTop + barH + 18} textAnchor="middle" fontSize="12" fontFamily="var(--font-mono)" fill="var(--text-primary)">|{label(i, n)}⟩</text>
          </g>
        )
      })}
    </svg>
  )
}

/** The matrix of one gate, nonzero entries printed. */
function MatrixGrid({ M, n }) {
  const dim = M.length
  const cell = dim > 4 ? 34 : 46
  const head = 34
  const W = head + cell * dim + 4
  const fmt = (v) => {
    if (cabs2(v) < 1e-12) return ''
    return formatAmp(v, 2).replace(/^0\./, '.').replace(/^−0\./, '−.')
  }
  return (
    <svg viewBox={`0 0 ${W} ${W}`} style={{ ...svgBase, maxWidth: Math.min(W * 1.3, 420) }} role="img"
      aria-label={`A ${dim} by ${dim} matrix with ${M.flat().filter((v) => cabs2(v) > 1e-12).length} nonzero entries`}>
      {Array.from({ length: dim }, (_, i) => (
        <g key={i}>
          <text x={head + cell * i + cell / 2} y={head - 8} textAnchor="middle" className="tomo-axis">{label(i, n)}</text>
          <text x={head - 4} y={head + cell * i + cell / 2 + 4} textAnchor="end" className="tomo-axis">{label(i, n)}</text>
        </g>
      ))}
      {M.map((row, i) => row.map((v, j) => {
        const on = cabs2(v) > 1e-12
        return (
          <g key={`${i}-${j}`}>
            <rect x={head + cell * j} y={head + cell * i} width={cell} height={cell}
              fill={on ? 'var(--surface-soft)' : 'none'} stroke="var(--border)" strokeWidth="0.6" />
            {on && (
              <text x={head + cell * j + cell / 2} y={head + cell * i + cell / 2 + 4} textAnchor="middle"
                fontSize={dim > 4 ? 10 : 12} fontFamily="var(--font-mono)" fill="var(--text-primary)">{fmt(v)}</text>
            )}
          </g>
        )
      }))}
    </svg>
  )
}

export default function SimulatorBuildLab() {
  const [stage, setStage] = useState('circuit')
  const [n, setN] = useState(2)
  const [ops, setOps] = useState([])
  const [step, setStep] = useState(0)
  const [pickGate, setPickGate] = useState('H')
  const [pickQ, setPickQ] = useState(0)
  const [pickT, setPickT] = useState(1)
  const [shotIdx, setShotIdx] = useState(2)
  const [seed, setSeed] = useState(1)
  const [counts, setCounts] = useState(null)
  const [presetId, setPresetId] = useState(null)
  const [sawMatrix, setSawMatrix] = useState(false)

  const states = useMemo(() => runCircuit(n, ops), [n, ops])
  const psi = states[step]
  const probs = useMemo(() => probabilities(states[states.length - 1]), [states])
  const shots = SHOT_STEPS[shotIdx]
  const atEnd = ops.length > 0 && step === ops.length

  // The gate the matrix module shows: the one this step applied, or the first.
  const matrixOp = ops.length ? ops[Math.max(0, step - 1)] : null
  const matrix = useMemo(() => (matrixOp ? opMatrix(matrixOp, n) : null), [matrixOp, n])
  const factors = matrixOp && matrixOp.gate !== 'CX' ? liftFactors(matrixOp.gate, matrixOp.qubits[0], n) : null

  function load(id) {
    const p = PRESETS.find((x) => x.id === id)
    setN(p.n)
    setOps(p.ops)
    setStep(0)
    setCounts(null)
    setPresetId(id)
    setPickQ(0)
    setPickT(p.n > 1 ? 1 : 0)
  }
  function changeN(next) {
    setN(next)
    setOps([])
    setStep(0)
    setCounts(null)
    setPresetId(null)
    setPickQ(0)
    setPickT(next > 1 ? 1 : 0)
    if (next === 1 && pickGate === 'CX') setPickGate('H')
  }
  function addGate() {
    if (pickGate === 'CX' && (n < 2 || pickQ === pickT)) return
    const op = pickGate === 'CX' ? { gate: 'CX', qubits: [pickQ, pickT] } : { gate: pickGate, qubits: [pickQ] }
    const next = [...ops, op]
    setOps(next)
    setStep(next.length)
    setCounts(null)
    setPresetId(null)
  }
  function removeLast() {
    if (!ops.length) return
    const next = ops.slice(0, -1)
    setOps(next)
    setStep((s) => Math.min(s, next.length))
    setCounts(null)
    setPresetId(null)
  }
  function sample() {
    const next = seed + 1
    setSeed(next)
    setCounts(sampleShots(probs, shots, next))
  }
  /** Draw again with the seed already used: the counts must come out the same. */
  function repeat() {
    setCounts(sampleShots(probs, shots, seed))
  }
  function openStage(id) {
    setStage(id)
    if (id === 'matrix' && ops.length) setSawMatrix(true)
  }

  const finalText = formatState(states[states.length - 1], n)
  const gap = counts ? largestGap(counts, probs) : null
  const seen = useMemo(() => (counts ? counts.map((c, i) => (c ? label(i, n) : null)).filter(Boolean) : []), [counts, n])

  // ── The coach: one next action, read off the current state ──────────────
  const coach = useMemo(() => {
    if (stage === 'circuit') {
      if (!ops.length) return { text: 'Pick a ready-made circuit, or add gates from the list below. The state starts at |0…0⟩: one arrow of length 1 in the first column.', cta: { label: 'Load the Bell pair', do: 'bell' } }
      if (step < ops.length) {
        return {
          text: `Step ${step} of ${ops.length}: ${formatState(psi, n)}. The next gate is ${opName(ops[step])}. Applying a gate means multiplying the state by one matrix.`,
          cta: { label: 'Apply the next gate', do: 'next' },
        }
      }
      return {
        text: `Final state: ${finalText}. Each arrow is one amplitude. Its length is the size |a| and its angle is the phase. The bar below it is |a|², the chance of that result. Next, look at the matrix behind each gate.`,
        jump: 'matrix',
      }
    }
    if (stage === 'matrix') {
      if (!ops.length) return { text: 'There is no gate to show yet. Load the GHZ circuit (three entangled qubits) to see 8 by 8 matrices.', cta: { label: 'Load GHZ', do: 'ghz' } }
      const dim = 2 ** n
      const nz = matrix.flat().filter((v) => cabs2(v) > 1e-12).length
      const what = factors
        ? `${opName(matrixOp)} is ${factors.join(' ⊗ ')}, ${dim === 8 ? 'an' : 'a'} ${dim} by ${dim} matrix. Only ${nz} of its entries are not zero.`
        : `${opName(matrixOp)} is built column by column. Each column has a single 1. It sits at the same label, with the target bit flipped when the control bit is 1.`
      if (step === 0) return { text: `${what} This is the first gate, and it is not applied yet. Apply it, then step on to see the matrix of each gate.`, cta: { label: 'Apply this gate', do: 'next' } }
      if (step < ops.length) return { text: `${what} Step through the circuit to see the matrix of each gate.`, cta: { label: 'Apply the next gate', do: 'next' } }
      return { text: `${what} The state takes ${readableBytes(memoryBytes(n))} of memory. This matrix takes ${readableBytes(16 * dim * dim)}. Next, measure.`, jump: 'shots' }
    }
    if (!ops.length) return { text: 'Load a circuit first. The shots are drawn from its final state.', cta: { label: 'Load GHZ', do: 'ghz' } }
    if (!counts) return { text: `The bars show the chance of each result for the final state, ${finalText}. Draw ${shots.toLocaleString()} shots from them.`, cta: { label: 'Sample shots', do: 'sample' } }
    return { text: `${shots.toLocaleString()} shots with seed ${seed} gave ${seen.join(', ')}. The furthest any result is from its true chance is ${gap.toFixed(3)}. With more shots this gap shrinks, roughly as 1/√N. Repeat uses the same seed again, so it gives the same counts.` }
  }, [stage, ops, step, psi, n, finalText, matrix, factors, matrixOp, counts, shots, seen, gap, seed])

  function runCoach(cta) {
    if (cta.do === 'bell' || cta.do === 'ghz') load(cta.do)
    else if (cta.do === 'next') setStep((s) => Math.min(ops.length, s + 1))
    else if (cta.do === 'sample') sample()
  }

  const stageDone = { circuit: atEnd, matrix: sawMatrix, shots: !!counts }

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    matrix: sawMatrix,
    shots: !!counts,
  })
  const stageIdx = STAGES.findIndex((s) => s.id === stage)
  const announcement = stage === 'shots' && counts
    ? `Sampled ${shots} shots: ${seen.join(', ')}.`
    : `Step ${step} of ${ops.length}. State ${formatState(psi, n)}.`

  return (
    <div className="qrng-lab tomo-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Cpu size={14} /> Your simulator, step by step</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {n} qubit{n > 1 ? 's' : ''}, {2 ** n} amplitudes</span>
            <span className="sr-only" role="status">{announcement}</span>
            <span className={`qrng-lamp is-${atEnd ? 'ok' : 'idle'}`}><span className="qrng-lamp-dot" /> step {step} / {ops.length}</span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> see what your simulator does at every line. Watch the state after each gate,
            the matrix behind each gate, and the results a measurement gives.
          </span>
        </p>

        {stage !== 'shots' ? (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">{stage === 'matrix' ? 'Gate matrix' : 'State after this step'}</span>
              <span className="qrng-readout-value" style={{ fontSize: 'var(--text-base)', overflowWrap: 'anywhere' }}>
                {stage === 'matrix'
                  ? (matrixOp ? (factors ? factors.join(' ⊗ ') : `CNOT ${matrixOp.qubits[0]} to ${matrixOp.qubits[1]}`) : '--')
                  : formatState(psi, n)}
              </span>
              <span className="qrng-readout-meta">
                Memory: {readableBytes(memoryBytes(n))} ({2 ** n} amplitudes × 16 bytes). Qubit 0 is the left bit.
              </span>
            </div>
            <div className="tomo-sweep-wrap">
              {stage === 'matrix' ? (
                <>
                  <span className="qrng-screen-label">{matrixOp ? `${opName(matrixOp)}: each column is an input, each row an output` : 'No gate yet'}</span>
                  {matrix && <MatrixGrid M={matrix} n={n} />}
                </>
              ) : (
                <>
                  <span className="qrng-screen-label">Amplitudes (arrows) and the chance of each result (bars)</span>
                  <AmplitudeChart psi={psi} n={n} />
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Results seen</span>
              <span className="qrng-readout-value" style={{ fontSize: 'var(--text-base)' }}>{counts ? seen.join(', ') : '--'}</span>
              <span className="qrng-readout-meta">{counts ? `seed ${seed} · furthest from the true chance: ${gap.toFixed(3)}` : 'No shots yet'}</span>
            </div>
            <div className="tomo-sweep-wrap">
              <span className="qrng-screen-label">{counts ? 'How often each result came up' : 'Chance of each result, before any shots'}</span>
              <div className="qrng-bars" style={{ '--_bars': probs.length }}>
                {probs.map((p, i) => {
                  const c = counts ? counts[i] : 0
                  // The tallest bar stops short of the top, so its number fits above it.
                  const h = (counts ? c / Math.max(1, ...counts) : p) / 1.2
                  const top = counts ? c.toLocaleString() : `${Math.round(p * 100)}%`
                  return (
                    <div key={i} className={`qrng-bar-col${counts && c === 0 ? ' is-empty' : ''}`}
                      title={`${label(i, n)}: probability ${p.toFixed(3)}${counts ? `, ${c} shots` : ''}`}>
                      <div className="qrng-bar-track">
                        {(counts ? c > 0 : p > 1e-9) && <span className="qrng-bar-count">{top}</span>}
                        <div className="qrng-bar-fill" style={{ height: `${h * 100}%` }} />
                      </div>
                      <span className="qrng-bar-label">{label(i, n)}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        <div className="qrng-transport">
          {stage === 'shots' ? (
            <label className="qrng-shots">
              <span>Shots <strong>{shots.toLocaleString()}</strong></span>
              <input type="range" min={0} max={SHOT_STEPS.length - 1} step={1} value={shotIdx}
                aria-valuetext={`${shots.toLocaleString()} shots`}
                onChange={(e) => { setShotIdx(Number(e.target.value)); setCounts(null) }} />
            </label>
          ) : (
            <label className="qrng-shots">
              <span>Step <strong>{step} / {ops.length}</strong></span>
              <input type="range" min={0} max={ops.length} step={1} value={step} disabled={!ops.length}
                aria-valuetext={`${step} of ${ops.length} gates applied`} onChange={(e) => setStep(Number(e.target.value))} />
            </label>
          )}
          <div className="qrng-control-btns">
            {stage === 'shots' ? (
              <>
                <button type="button" className="qrng-btn-primary" onClick={sample} disabled={!ops.length}><Dices size={16} /> Sample</button>
                <button type="button" className="qrng-btn-ghost" onClick={repeat} disabled={!counts}
                  title="Draw again with the same seed"><Repeat size={14} /> Repeat</button>
              </>
            ) : (
              <>
                <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}
                  aria-label="Previous gate" title="Previous gate"><SkipBack size={14} /></button>
                <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => setStep((s) => Math.min(ops.length, s + 1))} disabled={step >= ops.length}
                  aria-label="Next gate" title="Next gate"><SkipForward size={14} /></button>
              </>
            )}
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => changeN(n)} disabled={!ops.length}
              aria-label="Clear the circuit" title="Clear the circuit"><RotateCcw size={14} /></button>
          </div>
        </div>
      </div>

      {coach && (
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
              <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => openStage(coach.jump)}>
                Open {STAGES.find((s) => s.id === coach.jump).label} <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      )}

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
              onClick={() => openStage(st.id)}
            >
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'circuit' && <span className="qrng-rail-note">{ops.length} gate{ops.length === 1 ? '' : 's'}</span>}
              {st.id === 'matrix' && <span className="qrng-rail-note">{2 ** n} by {2 ** n}</span>}
              {st.id === 'shots' && <span className="qrng-rail-note">{shots.toLocaleString()} shots</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'circuit' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Circuit</span>
                <span className="qrng-stage-note">The state starts at |0…0⟩. Each gate multiplies it by one matrix, in order.</span>
              </header>
              <div className="qrng-preset-row" role="group" aria-label="Ready-made circuits">
                {PRESETS.map((p) => (
                  <button key={p.id} type="button" className={`qrng-preset${presetId === p.id ? ' is-on' : ''}`}
                    aria-pressed={presetId === p.id} onClick={() => load(p.id)}>
                    <span className="qrng-preset-label">{p.label}</span>
                    <span className="qrng-preset-blurb">{p.blurb}</span>
                  </button>
                ))}
              </div>
              <CircuitDiagram n={n} ops={ops} step={step} />
              <div className="tomo-chips" role="group" aria-label="Number of qubits">
                {Array.from({ length: MAX_QUBITS }, (_, k) => k + 1).map((k) => (
                  <button key={k} type="button" className={`tomo-chip${n === k ? ' is-on' : ''}`} aria-pressed={n === k} onClick={() => changeN(k)}>
                    {k} qubit{k > 1 ? 's' : ''}
                  </button>
                ))}
              </div>
              <div className="tomo-chips" role="group" aria-label="Gate">
                {PALETTE.filter((g) => g !== 'CX' || n > 1).map((g) => (
                  <button key={g} type="button" className={`tomo-chip${pickGate === g ? ' is-on' : ''}`} aria-pressed={pickGate === g} onClick={() => setPickGate(g)}>{g}</button>
                ))}
              </div>
              <div className="tomo-chips" role="group" aria-label={pickGate === 'CX' ? 'Control qubit' : 'On qubit'}>
                <span className="qrng-screen-label">{pickGate === 'CX' ? 'control' : 'on qubit'}</span>
                {Array.from({ length: n }, (_, q) => (
                  <button key={q} type="button" className={`tomo-chip${pickQ === q ? ' is-on' : ''}`} aria-pressed={pickQ === q} onClick={() => setPickQ(q)}>q{q}</button>
                ))}
              </div>
              {pickGate === 'CX' && (
                <div className="tomo-chips" role="group" aria-label="Target qubit">
                  <span className="qrng-screen-label">target</span>
                  {Array.from({ length: n }, (_, q) => (
                    <button key={q} type="button" className={`tomo-chip${pickT === q ? ' is-on' : ''}`} aria-pressed={pickT === q}
                      disabled={q === pickQ} onClick={() => setPickT(q)}>q{q}</button>
                  ))}
                </div>
              )}
              <div className="qrng-control-btns">
                <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={addGate}
                  disabled={ops.length >= 12 || (pickGate === 'CX' && pickQ === pickT)}>
                  <Plus size={13} /> Add {pickGate === 'CX' ? `CX ${pickQ} to ${pickT}` : `${pickGate} on ${pickQ}`}
                </button>
                <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={removeLast} disabled={!ops.length}>
                  <Undo2 size={13} /> Remove last
                </button>
              </div>
              <p className="qrng-fault-hint">
                Here qubit 0 is the left bit, the same as in the code track. So X on qubit 0 of 2 gives |10⟩. Qiskit puts
                qubit 0 on the right and would print the same state as |{qiskitLabel(2, 2)}⟩.
              </p>
            </section>
          )}

          {stage === 'matrix' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">One gate as a full matrix</span>
                <span className="qrng-stage-note">A gate on one qubit of many becomes a bigger matrix: the gate in that qubit’s place, and I (do nothing) in every other place, joined with ⊗ (the tensor product).</span>
              </header>
              <p className="qrng-alpha-note">
                {matrixOp
                  ? (factors
                    ? <>In code this is np.kron of {factors.join(', ')} in that order, qubit 0 first. Each entry that is not zero links two labels that differ only in qubit {matrixOp.qubits[0]}.</>
                    : <>CNOT cannot be made by joining one-qubit gates with ⊗. So the code builds it column by column, and every column has one 1.</>)
                  : 'Load or build a circuit in the Circuit module.'}
              </p>
              <p className="qrng-fault-hint">
                The state of {n} qubit{n > 1 ? 's' : ''} takes {readableBytes(memoryBytes(n))}. At 30 qubits it takes {readableBytes(memoryBytes(30))}.
                A full matrix for one gate would take far more. That is why fast simulators never build it and change the
                amplitudes directly.
              </p>
            </section>
          )}

          {stage === 'shots' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Measurement</span>
                <span className="qrng-stage-note">Each shot gives one result. A result with amplitude a comes up with chance |a|².</span>
              </header>
              <p className="qrng-alpha-note">
                Final state: {ops.length ? finalText : 'no circuit loaded'}. The phase of an amplitude does not change its bar. Both 0.5i and −0.5i give a chance of 0.25.
              </p>
              <p className="qrng-fault-hint">
                A seed is the starting number of a random generator. The same seed always gives the same shots. Each Sample
                uses the next seed. Repeat uses the same seed again, so the counts come out the same, and that is how a
                program can check its own shots. The Lab does not use the same generator as numpy, so its counts differ from
                the ones your code prints. The chances agree exactly.
              </p>
            </section>
          )}

          <footer className="qrng-module-nav">
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx > 0 && openStage(STAGES[stageIdx - 1].id)} disabled={stageIdx === 0}>
              <ArrowLeft size={13} /> {stageIdx > 0 ? STAGES[stageIdx - 1].label : 'Back'}
            </button>
            <span className="qrng-module-count">{stageIdx + 1} / {STAGES.length}</span>
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx < STAGES.length - 1 && openStage(STAGES[stageIdx + 1].id)} disabled={stageIdx === STAGES.length - 1}>
              {stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1].label : 'Next'} <ArrowRight size={13} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
