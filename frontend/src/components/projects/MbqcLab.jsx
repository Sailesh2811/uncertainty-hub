import { useMemo, useState } from 'react'
import {
  Dices, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check, Target, Network, Gauge, FastForward,
} from 'lucide-react'
import {
  runWire, allPatterns, patternSummary, runPair, purityA, bloch, sampleOutcome, seededRng,
  flipBit, DEFAULT_ANGLES, PAIR_ORDER,
} from '../../lib/quantum/mbqcProject.js'
import { railKeyDown } from './labRail.js'

// Interactive instrument for the cluster-state-mbqc project, the capstone of
// the Alternative Models of Computation course. Three modules:
//
//   1. **Wire**: five qubits in a line, input on q0. Set α, β, γ; measure
//      q0 to q3 one at a time with seeded outcomes; the angle used (sign
//      flipped by feed-forward when adaptation is on), the byproduct frame
//      X^x Z^z, and the corrected output against Rx(γ)Rz(β)Rx(α).
//   2. **Every outcome**: all 16 outcome patterns, with and without adaptation.
//   3. **Two wires**: two three-qubit wires joined by a rung; the byproducts
//      on each wire and the fidelity with H⊗H, CZ, H⊗H.
//
// Numerics live in lib/quantum/mbqcProject.js, in the code track's convention
// (basis (|0⟩ ± e^(−iθ)|1⟩)/√2, qubit 0 leftmost), so a number read here is
// the number the code prints.

const STAGES = [
  { id: 'wire', label: 'Wire' },
  { id: 'all', label: 'Every outcome' },
  { id: 'pair', label: 'Two wires' },
]

const svgStyle = { display: 'block', margin: '0 auto', width: '100%', maxWidth: 400, height: 'auto' }
const fmt = (v, d = 4) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d)
const sgn = (v) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`
const vec = (b) => `(${fmt(b.x, 2)}, ${fmt(b.y, 2)}, ${fmt(b.z, 2)})`.replace(/-/g, '−')
const exact = (f) => f > 1 - 1e-9

/** One draw for outcome k of run `seed`, so a run replays the same way. */
const drawFor = (seed, k) => seededRng(seed * 101 + k)()

function Node({ x, y, label, status, m, sub }) {
  const measured = status === 'measured'
  const fill = measured ? 'var(--signal)' : 'var(--bg-card)'
  const stroke = status === 'next' ? 'var(--accent)' : status === 'output' ? 'var(--text-primary)' : measured ? 'var(--signal)' : 'var(--text-muted)'
  return (
    <g>
      <circle cx={x} cy={y} r="15" fill={fill} stroke={stroke} strokeWidth={status === 'next' || status === 'output' ? 2.4 : 1.4}
        strokeDasharray={status === 'output' ? '4 3' : undefined} />
      <text x={x} y={y + 4} textAnchor="middle" className="tomo-axis" style={{ fill: measured ? 'var(--bg-card)' : 'var(--text-primary)', fontWeight: 600 }}>
        {measured ? m : label}
      </text>
      {sub && <text x={x} y={y + 31} textAnchor="middle" className="tomo-axis">{sub}</text>}
    </g>
  )
}

/** The five-qubit line, measured qubits filled with their outcome. */
function WireDiagram({ steps }) {
  const xs = [40, 120, 200, 280, 360]
  const y = 34
  return (
    <svg viewBox="0 0 400 84" style={svgStyle} role="img" aria-label={`Five qubits in a line, ${steps.length} of 4 measured`}>
      {xs.slice(0, 4).map((x, i) => <line key={x} x1={x} x2={xs[i + 1]} y1={y} y2={y} stroke="var(--text-muted)" strokeWidth="1.6" />)}
      {xs.map((x, i) => {
        const st = steps[i]
        const status = i === 4 ? 'output' : st ? 'measured' : i === steps.length ? 'next' : 'idle'
        const sub = i === 4 ? 'output' : st ? `θ ${sgn(st.used)}` : i === 0 ? 'input' : ''
        return <Node key={x} x={x} y={y} label={`q${i}`} status={status} m={st?.m} sub={sub} />
      })}
    </svg>
  )
}

/** Two three-qubit wires and the rung between their middle qubits. */
function PairDiagram({ outcomes, rung }) {
  const xs = [80, 200, 320]
  const ys = [26, 102]
  const pos = (q) => [xs[q % 3], ys[Math.floor(q / 3)]]
  const done = new Map(PAIR_ORDER.slice(0, outcomes.length).map((q, k) => [q, outcomes[k]]))
  const next = PAIR_ORDER[outcomes.length]
  const bonds = [[0, 1], [1, 2], [3, 4], [4, 5], ...(rung ? [[1, 4]] : [])]
  return (
    <svg viewBox="0 0 400 146" style={svgStyle} role="img" aria-label={`Two wires of three qubits${rung ? ' joined by a rung' : ' with no rung'}, ${outcomes.length} of 4 measured`}>
      {bonds.map(([a, b]) => {
        const [x1, y1] = pos(a)
        const [x2, y2] = pos(b)
        return <line key={`${a}${b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={a === 1 && b === 4 ? 'var(--accent)' : 'var(--text-muted)'} strokeWidth="1.6" />
      })}
      <text x={20} y={ys[0] + 4} className="tomo-axis">A</text>
      <text x={20} y={ys[1] + 4} className="tomo-axis">B</text>
      {[0, 1, 2, 3, 4, 5].map((q) => {
        const [x, y] = pos(q)
        const status = q === 2 || q === 5 ? 'output' : done.has(q) ? 'measured' : q === next ? 'next' : 'idle'
        return <Node key={q} x={x} y={y} label={`q${q}`} status={status} m={done.get(q)} />
      })}
    </svg>
  )
}

function Slider({ label, value, shown, sub, min, max, step, onChange, valuetext }) {
  return (
    <label className="qrng-shots">
      <span><Gauge size={13} /> {label}: <strong>{shown}</strong>{sub && <span className="qrng-shots-sub"> {sub}</span>}</span>
      <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={valuetext ?? shown}
        onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

const ANGLE_MAX = 3.14

export default function MbqcLab() {
  const [stage, setStage] = useState('wire')
  const [angles, setAngles] = useState({ ...DEFAULT_ANGLES })
  const [adapt, setAdapt] = useState(true)
  const [seed, setSeed] = useState(1)
  const [outcomes, setOutcomes] = useState([])
  const [pairSeed, setPairSeed] = useState(1)
  const [pairOut, setPairOut] = useState([])
  const [rung, setRung] = useState(true)

  const wire = useMemo(() => runWire({ angles, outcomes, adapt }), [angles, outcomes, adapt])
  const wireDone = outcomes.length === 4
  const rows = useMemo(() => ({ on: allPatterns(true, angles), off: allPatterns(false, angles) }), [angles])
  const summary = useMemo(() => ({ on: patternSummary(true, angles), off: patternSummary(false, angles) }), [angles])
  const pair = useMemo(() => runPair({ outcomes: pairOut, rung }), [pairOut, rung])
  const pairDone = pairOut.length === 4

  function setAngle(key, v) { setAngles((a) => ({ ...a, [key]: v })); setOutcomes([]) }
  function measureNext() {
    if (wireDone) return
    const k = outcomes.length
    setOutcomes([...outcomes, sampleOutcome(wire.nextP0, drawFor(seed, k))])
  }
  function runToEnd() {
    let ms = [...outcomes]
    while (ms.length < 4) {
      const r = runWire({ angles, outcomes: ms, adapt })
      ms = [...ms, sampleOutcome(r.nextP0, drawFor(seed, ms.length))]
    }
    setOutcomes(ms)
  }
  function newRun() { setSeed((s) => s + 1); setOutcomes([]) }
  function measurePair() {
    if (pairDone) return
    setPairOut([...pairOut, sampleOutcome(pair.nextP0, drawFor(pairSeed + 500, pairOut.length))])
  }
  function pairToEnd() {
    let ms = [...pairOut]
    while (ms.length < 4) {
      const r = runPair({ outcomes: ms, rung })
      ms = [...ms, sampleOutcome(r.nextP0, drawFor(pairSeed + 500, ms.length))]
    }
    setPairOut(ms)
  }
  function newPair() { setPairSeed((s) => s + 1); setPairOut([]) }

  const frame = useMemo(() => (wire.steps.length ? wire.steps[wire.steps.length - 1].frame : { x: 0, z: 0 }), [wire])
  const earlyOne = outcomes.slice(0, 3).some((m) => m === 1)
  const flips = wire.steps.filter((s) => s.flipped).length
  const pairPurity = pairDone ? purityA(pair.corrected) : null

  // ── The coach: one next action, read off the current state ──────────────
  const coach = useMemo(() => {
    if (stage === 'wire') {
      if (!outcomes.length) return { text: `The wire should apply Rx(${fmt(angles.gamma, 2)}) Rz(${fmt(angles.beta, 2)}) Rx(${fmt(angles.alpha, 2)}) to the input on q0. Measure q0 at angle 0: it teleports the input to q1 with an H and a random byproduct.`, cta: { label: 'Measure next', do: 'next' } }
      if (!wireDone) {
        const st = wire.steps[wire.steps.length - 1]
        return {
          text: `q${st.k} gave ${st.m} (probability ${st.p.toFixed(2)}). The byproduct is now X^${frame.x} Z^${frame.z}. ${!adapt ? `Adaptation is off, so q${outcomes.length} keeps ${sgn(wire.nextAngle)}.` : flipBit(outcomes.length, outcomes) ? `The X part reaching q${outcomes.length} is 1, so it is measured at ${sgn(wire.nextAngle)} instead of ${sgn(-wire.nextAngle)}.` : `The X part reaching q${outcomes.length} is 0, so it is measured at ${sgn(wire.nextAngle)}.`}`,
          cta: { label: 'Measure next', do: 'next' },
        }
      }
      if (exact(wire.fidelity)) {
        return adapt
          ? { text: `Fidelity ${fmt(wire.fidelity, 6)} after undoing X^${frame.x} Z^${frame.z}${flips ? `, with ${flips} angle${flips > 1 ? 's' : ''} flipped on the way` : ''}. Switch off Adapt angles and try new runs until an early outcome is 1.`, cta: { label: 'Switch off adaptation', do: 'adaptOff' } }
          : { text: `Fidelity ${fmt(wire.fidelity, 6)}: ${earlyOne ? 'this pattern happens not to need a flip' : 'q0 to q2 all gave 0, so no angle needed a flip'}. Start a new run.`, cta: { label: 'New run', do: 'new' } }
      }
      return { text: `Fidelity ${fmt(wire.fidelity)}: an early outcome of 1 reached a later rotation and turned its sign, and the final Pauli correction cannot undo that. Switch adaptation back on, then compare all 16 patterns.`, cta: !adapt ? { label: 'Switch on adaptation', do: 'adaptOn' } : null, jump: 'all' }
    }
    if (stage === 'all') {
      return { text: `With adaptation ${summary.on.right} of 16 patterns are exact. Without it ${summary.off.right} are, the worst gives ${fmt(summary.off.min)} and the average is ${fmt(summary.off.mean)}. Every pattern has probability 1/16, so fixed angles fail most of the time.`, jump: 'pair' }
    }
    if (!pairDone) return { text: `Measure q${PAIR_ORDER[pairOut.length]} at angle 0. ${rung ? 'The rung between q1 and q4 is the only bond between the wires.' : 'With no rung the wires never touch.'}`, cta: { label: 'Measure next', do: 'pairNext' } }
    if (rung) return { text: `Fidelity ${fmt(pair.fidelity, 6)} with H on both, CZ, H on both, and wire A's purity is ${fmt(pairPurity)}, below 1, so the outputs are entangled. Remove the rung and run again.`, cta: { label: 'Remove the rung', do: 'rungOff' } }
    return { text: `Without the rung the fidelity is ${fmt(pair.fidelity)} and wire A's purity is ${fmt(pairPurity)}: two wires with nothing between them only make product states. One bond is what makes a two-qubit gate.`, cta: { label: 'Put the rung back', do: 'rungOn' } }
  }, [stage, outcomes, angles, wire, wireDone, frame, adapt, flips, earlyOne, summary, pairOut, rung, pairDone, pair, pairPurity])

  function runCoach(cta) {
    if (cta.do === 'next') measureNext()
    else if (cta.do === 'adaptOff') { setAdapt(false); newRun() }
    else if (cta.do === 'adaptOn') { setAdapt(true); setOutcomes([]) }
    else if (cta.do === 'new') newRun()
    else if (cta.do === 'pairNext') measurePair()
    else if (cta.do === 'rungOff') { setRung(false); setPairOut([]) }
    else if (cta.do === 'rungOn') { setRung(true); setPairOut([]) }
  }

  const stageDone = { wire: wireDone && exact(wire.fidelity) && adapt, all: summary.on.right === 16, pair: pairDone && rung && exact(pair.fidelity) }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  const announcement = stage === 'wire' && wireDone ? `Fidelity ${fmt(wire.fidelity)} with the target rotation.`
    : stage === 'pair' && pairDone ? `Fidelity ${fmt(pair.fidelity)} with the circuit.` : ''

  return (
    <div className="qrng-lab tomo-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Network size={14} /> Cluster state computer</span>
          <span className="qrng-lamps">
            <span className={`qrng-lamp is-${adapt ? 'ok' : 'warn'}`}>
              <span className="qrng-lamp-dot" /> {adapt ? 'Feed-forward on' : 'Feed-forward off'}
            </span>
            <span className="sr-only" role="status">{announcement}</span>
            {stage === 'wire' && wireDone && (
              <span className={`qrng-lamp is-${exact(wire.fidelity) ? 'ok' : 'warn'}`}>
                <span className="qrng-lamp-dot" /> F = {fmt(wire.fidelity)}
              </span>
            )}
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> compute with measurements alone: apply a rotation along a wire of five qubits, correct the
            random byproducts by choosing later angles, and join two wires into a two-qubit gate.
          </span>
        </p>

        {stage === 'wire' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Fidelity with the target</span>
              <span className="qrng-readout-value">{wireDone ? fmt(wire.fidelity) : '--'}</span>
              <span className="qrng-readout-meta">
                {outcomes.length ? <>outcomes {outcomes.join('')} · byproduct X^{frame.x} Z^{frame.z}</> : 'Nothing measured yet'}
              </span>
            </div>
            <div className="tomo-sweep-wrap">
              <span className="qrng-screen-label">The wire (filled: measured, with its outcome; ring: next)</span>
              <WireDiagram steps={wire.steps} />
              {wireDone && (
                <span className="qrng-readout-meta">
                  Bloch vector: output {vec(bloch(wire.corrected))}, target {vec(bloch(wire.target))}
                </span>
              )}
            </div>
          </div>
        )}

        {stage === 'all' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Exact patterns</span>
              <span className="qrng-readout-value">{summary.on.right} / 16</span>
              <span className="qrng-readout-meta">without adaptation {summary.off.right} / 16, worst {fmt(summary.off.min)}</span>
            </div>
            <div className="grover-table-wrap" tabIndex={0} role="region" aria-label="Fidelity for every outcome pattern, scrolls sideways">
              <table className="grover-table">
                <thead>
                  <tr><th>outcomes</th><th>angles used</th><th>adapted</th><th>fixed</th></tr>
                </thead>
                <tbody>
                  {rows.on.map((r, i) => (
                    <tr key={r.bits} className={r.bits === outcomes.join('') ? 'is-current' : undefined}>
                      <td>{r.bits}</td>
                      <td>{r.used.slice(1).map(sgn).join(' ')}</td>
                      <td>{fmt(r.fidelity)}</td>
                      <td>{fmt(rows.off[i].fidelity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {stage === 'pair' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Fidelity with the circuit</span>
              <span className="qrng-readout-value">{pairDone ? fmt(pair.fidelity) : '--'}</span>
              <span className="qrng-readout-meta">
                {pairDone
                  ? <>X^{pair.correction.xa} Z^{pair.correction.za} on A · X^{pair.correction.xb} Z^{pair.correction.zb} on B · purity of A {fmt(pairPurity)}</>
                  : `${pairOut.length} of 4 measured`}
              </span>
            </div>
            <div className="tomo-sweep-wrap">
              <span className="qrng-screen-label">Two wires {rung ? 'and the rung' : 'with no rung'} (outputs q2 and q5)</span>
              <PairDiagram outcomes={pairOut} rung={rung} />
            </div>
          </div>
        )}

        <div className="qrng-transport">
          {stage === 'pair' ? (
            <label className="tomo-switch">
              <input type="checkbox" checked={rung} onChange={(e) => { setRung(e.target.checked); setPairOut([]) }} />
              Rung between q1 and q4
            </label>
          ) : (
            <label className="tomo-switch">
              <input type="checkbox" checked={adapt} onChange={(e) => { setAdapt(e.target.checked); setOutcomes([]) }} />
              Adapt angles (feed-forward)
            </label>
          )}
          <div className="qrng-control-btns">
            {stage === 'wire' && (
              <>
                <button type="button" className="qrng-btn-ghost" onClick={runToEnd} disabled={wireDone}><FastForward size={15} /> To the end</button>
                <button type="button" className="qrng-btn-primary" onClick={wireDone ? newRun : measureNext}>
                  <Dices size={16} /> {wireDone ? 'New run' : `Measure q${outcomes.length}`}
                </button>
              </>
            )}
            {stage === 'pair' && (
              <>
                <button type="button" className="qrng-btn-ghost" onClick={pairToEnd} disabled={pairDone}><FastForward size={15} /> To the end</button>
                <button type="button" className="qrng-btn-primary" onClick={pairDone ? newPair : measurePair}>
                  <Dices size={16} /> {pairDone ? 'New run' : `Measure q${PAIR_ORDER[pairOut.length]}`}
                </button>
              </>
            )}
            <button
              type="button" className="qrng-btn-ghost qrng-btn-icon"
              onClick={() => { setOutcomes([]); setPairOut([]) }}
              disabled={!outcomes.length && !pairOut.length} aria-label="Clear outcomes" title="Clear outcomes"
            >
              <RotateCcw size={14} />
            </button>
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
              <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setStage(coach.jump)}>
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
              onClick={() => setStage(st.id)}
            >
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'wire' && <span className="qrng-rail-note">{outcomes.length} of 4</span>}
              {st.id === 'all' && <span className="qrng-rail-note">16 patterns</span>}
              {st.id === 'pair' && <span className="qrng-rail-note">{rung ? 'rung on' : 'no rung'}</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage !== 'pair' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Target rotation</span>
                <span className="qrng-stage-note">Rx(γ) Rz(β) Rx(α), measured as angles 0, α, β, γ on q0 to q3.</span>
              </header>
              <div className="tomo-device">
                {[['alpha', 'α'], ['beta', 'β'], ['gamma', 'γ']].map(([key, sym]) => (
                  <Slider key={key} label={`Angle ${sym}`} value={angles[key]} shown={`${fmt(angles[key], 2).replace('-', '−')} rad`}
                    min={-ANGLE_MAX} max={ANGLE_MAX} step={0.05} onChange={(v) => setAngle(key, v)}
                    valuetext={`${angles[key].toFixed(2)} radians`} />
                ))}
              </div>
              <p className="qrng-fault-hint">
                Measuring at angle θ means the basis (|0⟩ ± e^(−iθ)|1⟩)/√2, outcome 0 for + and 1 for −. Each step applies
                X^m H Rz(θ). A byproduct X that reaches a later Rz turns its sign, so with feed-forward q1 flips on m0, q2 on m1 and
                q3 on m0 ⊕ m2. The final byproduct is X^x Z^z with x = m1 ⊕ m3 and z = m0 ⊕ m2, undone at the end.
              </p>
              {stage === 'wire' && wire.steps.length > 0 && (
                <p className="qrng-alpha-note">
                  Angles used: {wire.steps.map((s) => `q${s.k} ${sgn(s.used)}${s.flipped ? ' (flipped)' : ''}`).join(', ')}.
                  The input is cos(0.4)|0⟩ + e^(0.9i) sin(0.4)|1⟩, as in the code track.
                </p>
              )}
            </section>
          )}

          {stage === 'pair' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Two wires</span>
                <span className="qrng-stage-note">Wire A is q0, q1, q2; wire B is q3, q4, q5. Measured in the order q0, q3, q1, q4, all at angle 0.</span>
              </header>
              <p className="qrng-fault-hint">
                Each measurement at angle 0 applies H, so with the rung the outputs hold H on both, CZ, H on both, applied to the inputs.
                The rung also moves byproducts: CZ turns an X on one wire into X there and Z on the other. The byproduct is
                X^(a2 ⊕ b1) Z^(a1) on A and X^(b2 ⊕ a1) Z^(b1) on B. Wire B&apos;s input is cos(1)|0⟩ + e^(−0.5i) sin(1)|1⟩.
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
