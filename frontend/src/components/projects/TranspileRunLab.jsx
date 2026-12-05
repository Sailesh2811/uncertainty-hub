import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Cpu, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check, Target, Route, SkipForward, Dices, Eraser, Search,
} from 'lucide-react'
import {
  COUPLING, POSITIONS, READOUT, N_PHYSICAL, LAYOUTS, LABELS, edgeError, predict, exampleRun, judge,
  mitigate as mitigateCounts, idealProbs, tvd, successOf, scoreLayoutsFrom, EXAMPLE_SEED, EXAMPLE_SHOTS,
} from '../../lib/quantum/transpileRun.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the "Transpile a Circuit and Run It on IBM
// Quantum Hardware" project, the capstone of the Compiling course. Three
// modules:
//
//   1. **Route**: a 16-qubit heavy hex patch with the circuit's four logical
//      qubits placed on it. Pick a preset layout or place the qubits yourself,
//      then step through the greedy router and watch each SWAP move a qubit.
//   2. **Predict**: the calibration turned into a histogram (estimated success
//      probability and a density matrix with Pauli noise and readout errors),
//      for this layout and the three presets side by side, and a search over
//      all 43,680 placements ranked by ESP, one q0 position per tick.
//   3. **Compare**: an example device (every gate error 1.5 times and every
//      readout error 1.25 times its calibration) run for 4,000 shots, against
//      the prediction with 3σ shot noise bands, with and without readout
//      mitigation.
//
// Numerics live in lib/quantum/transpileRun.js, a transcription of the code
// track, so a number read here is the number the code prints.

const STAGES = [
  { id: 'route', label: 'Route' },
  { id: 'predict', label: 'Predict' },
  { id: 'compare', label: 'Compare' },
]

const pct = (v, d = 2) => `${(v * 100).toFixed(d)}%`
const signed = (v, d = 2) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(d)}`
const gateText = (g) => {
  if (g[0] === 'rz') return `rz q${g[2]}`
  if (g[0] === 'sx') return `sx q${g[1]}`
  return `${g[0]} ${g[1]},${g[2]}`
}

const IDEAL = idealProbs()
const CELL = 58
const PAD = 26

/** The chip: couplers with their CNOT error, qubits with the logical qubit on each. */
function Chip({ where, gate, custom, picking, onPick }) {
  const at = new Map(where.map((p, q) => [p, q]))
  const xy = (q) => [PAD + POSITIONS[q][0] * CELL, PAD + POSITIONS[q][1] * CELL]
  const W = PAD * 2 + 4 * CELL
  const active = gate && (gate[0] === 'cx' || gate[0] === 'swap') ? [gate[1], gate[2]] : null
  const isActive = (a, b) => active && ((active[0] === a && active[1] === b) || (active[0] === b && active[1] === a))
  return (
    <svg
      viewBox={`0 0 ${W} ${W}`} role="img"
      aria-label="Heavy hex chip with sixteen qubits; logical qubits are labelled on the physical qubits that hold them"
      style={{ width: '100%', maxWidth: 300, height: 'auto', display: 'block', margin: '0 auto' }}
    >
      {COUPLING.map(([a, b]) => {
        const [x1, y1] = xy(a)
        const [x2, y2] = xy(b)
        const on = isActive(a, b)
        const swap = on && gate[0] === 'swap'
        return (
          <g key={`${a}-${b}`}>
            <line
              x1={x1} y1={y1} x2={x2} y2={y2}
              style={{ stroke: on ? (swap ? 'var(--warning)' : 'var(--accent)') : 'var(--border-strong)', strokeWidth: on ? 5 : 2.5 }}
            />
            <text
              x={(x1 + x2) / 2 + (y1 === y2 ? 0 : 6)} y={(y1 + y2) / 2 + (y1 === y2 ? -5 : 3)}
              textAnchor={y1 === y2 ? 'middle' : 'start'}
              style={{ fontFamily: 'var(--font-mono)', fontSize: 8, fill: 'var(--text-muted)' }}
            >
              {(edgeError(a, b) * 100).toFixed(2)}
            </text>
          </g>
        )
      })}
      {Array.from({ length: N_PHYSICAL }, (_, p) => {
        const [x, y] = xy(p)
        const q = at.get(p)
        const held = q !== undefined
        const hot = active && active.includes(p)
        const props = custom
          ? {
              role: 'button',
              tabIndex: 0,
              'aria-label': `Place q${picking} on physical qubit ${p}${held ? `, now holding q${q}` : ''}`,
              onClick: () => onPick(p),
              onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(p) } },
              style: { cursor: 'pointer' },
            }
          : {}
        return (
          <g key={p} {...props}>
            <title>{`Physical qubit ${p}. Readout errors P(1|0) ${pct(READOUT[p][0], 1)}, P(0|1) ${pct(READOUT[p][1], 1)}`}</title>
            <circle
              cx={x} cy={y} r={14}
              style={{
                fill: held ? 'var(--accent)' : 'var(--bg-card)',
                stroke: hot ? 'var(--text-primary)' : 'var(--border-strong)',
                strokeWidth: hot ? 2.5 : 1.5,
              }}
            />
            <text x={x} y={y + 4} textAnchor="middle" style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, fill: held ? 'var(--on-accent)' : 'var(--text-muted)' }}>
              {held ? `q${q}` : p}
            </text>
            {held && (
              <text x={x + 13} y={y - 11} style={{ fontFamily: 'var(--font-mono)', fontSize: 7.5, fill: 'var(--text-muted)' }}>{p}</text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

/**
 * Sixteen outcomes on a log axis from 0.001 to 1: the prediction (grey, with a
 * 3σ shot noise whisker when there is a run) and the measured bar beside it.
 */
function Histogram({ predicted, measured, sigmas }) {
  const W = 440
  const H = 190
  const pad = { l: 36, r: 6, t: 8, b: 40 }
  const lo = -3
  const Y = (v) => {
    const l = Math.max(lo, Math.log10(Math.max(v, 1e-6)))
    return pad.t + (l / lo) * (H - pad.t - pad.b)
  }
  const base = H - pad.b
  const gw = (W - pad.l - pad.r) / 16
  const bw = gw * 0.36
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`} role="img"
      aria-label={measured ? 'Predicted and measured probability of each outcome, on a log axis' : 'Predicted probability of each outcome, on a log axis'}
      style={{ width: '100%', maxWidth: W, height: 'auto', display: 'block', margin: '0 auto' }}
    >
      {[1, 0.1, 0.01, 0.001].map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={Y(v)} y2={Y(v)} style={{ stroke: 'var(--border)', strokeWidth: 1 }} />
          <text x={pad.l - 4} y={Y(v) + 3} textAnchor="end" style={{ fontFamily: 'var(--font-mono)', fontSize: 9, fill: 'var(--text-muted)' }}>{v}</text>
        </g>
      ))}
      {LABELS.map((label, i) => {
        const x0 = pad.l + i * gw + gw / 2
        const p = predicted[i]
        const f = measured?.[i]
        const s = sigmas?.[i]
        return (
          <g key={label}>
            <title>{`${label}: predicted ${p.toFixed(4)}${f !== undefined ? `, measured ${f.toFixed(4)}` : ''}`}</title>
            <rect x={measured ? x0 - bw : x0 - bw / 2} y={Y(p)} width={bw} height={Math.max(0, base - Y(p))} style={{ fill: 'var(--text-muted)', opacity: 0.55 }} />
            {s !== undefined && (
              <line x1={x0 - bw / 2} x2={x0 - bw / 2} y1={Y(p + 3 * s)} y2={Y(Math.max(1e-3, p - 3 * s))} style={{ stroke: 'var(--text-primary)', strokeWidth: 1.2 }} />
            )}
            {f !== undefined && (
              <rect x={x0} y={Y(f)} width={bw} height={Math.max(0, base - Y(f))} style={{ fill: 'var(--accent)' }} />
            )}
            <text
              x={x0} y={base + 6} textAnchor="end" transform={`rotate(-90 ${x0} ${base + 6})`}
              style={{ fontFamily: 'var(--font-mono)', fontSize: 8.5, fill: 'var(--text-muted)' }}
              dominantBaseline="middle"
            >
              {label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export default function TranspileRunLab() {
  const [stage, setStage] = useState('route')
  const [layoutId, setLayoutId] = useState('line')
  const [custom, setCustom] = useState([12, 13, 10, 15])
  const [picking, setPicking] = useState(0)
  const [step, setStep] = useState(0)
  const [run, setRun] = useState(null)
  const [runs, setRuns] = useState({})
  const [mitigated, setMitigated] = useState(false)
  const [search, setSearch] = useState({ status: 'idle', done: 0, best: [] })
  const searchTimer = useRef(null)
  useEffect(() => () => clearTimeout(searchTimer.current), [])

  const preset = LAYOUTS.find((l) => l.id === layoutId)
  const layout = preset ? preset.layout : custom
  const layoutName = preset ? preset.name : 'Your own'

  const pred = useMemo(() => predict(layout), [layout])
  const presets = useMemo(() => LAYOUTS.map((l) => ({ ...l, pred: predict(l.layout) })), [])
  const trace = pred.routed.trace
  const shown = Math.min(step, trace.length)
  const where = shown === 0 ? layout : trace[shown - 1].where
  const gate = shown === 0 ? null : trace[shown - 1].gate
  const swapsSoFar = trace.slice(0, shown).filter((t) => t.gate[0] === 'swap').length
  const routed = shown === trace.length

  function chooseLayout(id) {
    setLayoutId(id)
    setStep(0)
    setRun(null)
    setMitigated(false)
  }

  function place(p) {
    const next = [...custom]
    const other = next.indexOf(p)
    if (other >= 0) next[other] = next[picking]
    next[picking] = p
    setCustom(next)
    setPicking((picking + 1) % 4)
    setStep(0)
    setRun(null)
    setMitigated(false)
  }

  function applyCustom(next) {
    setCustom(next)
    chooseLayout('custom')
  }

  // All 43,680 placements, one q0 position (2,730 routings) per tick, then the
  // five best by ESP get the full density matrix prediction.
  function searchLayouts() {
    clearTimeout(searchTimer.current)
    const scored = []
    let q0 = 0
    const tick = () => {
      scored.push(...scoreLayoutsFrom(q0))
      q0 += 1
      if (q0 < 16) {
        setSearch({ status: 'running', done: q0, best: [] })
        searchTimer.current = setTimeout(tick, 0)
        return
      }
      const best = scored.sort((x, y) => y.esp - x.esp).slice(0, 5)
        .map((r) => ({ ...r, success: predict(r.layout).success }))
      setSearch({ status: 'done', done: 16, best })
    }
    setSearch({ status: 'running', done: 0, best: [] })
    searchTimer.current = setTimeout(tick, 0)
  }

  // The seed counts runs per layout, so the first run of hub at 7 is always
  // the example run of code steps 5 and 6.
  function runDevice() {
    const key = layout.join(',')
    const n = runs[key] || 0
    setRun({ counts: exampleRun(layout, { seed: EXAMPLE_SEED + n }), layoutKey: key })
    setRuns({ ...runs, [key]: n + 1 })
  }

  const live = run && run.layoutKey === layout.join(',') ? run : null
  const verdict = useMemo(() => (live ? judge(live.counts, pred.probs) : null), [live, pred])
  const freqs = useMemo(() => (live ? live.counts.map((c) => c / EXAMPLE_SHOTS) : null), [live])
  const fixed = useMemo(() => (freqs ? mitigateCounts(freqs, pred.routed.final).probs : null), [freqs, pred])
  const coach = useMemo(() => {
    if (stage === 'route') {
      if (!routed) {
        return {
          text: `${layoutName}: ${pred.swaps} SWAP${pred.swaps === 1 ? '' : 's'} to come. A CNOT only works between qubits joined by a coupler. Step through the router: when two qubits are not neighbours, a SWAP moves one of them a step closer.`,
          cta: { label: 'Run to the end', do: 'finish' },
        }
      }
      if (layoutId === 'line') {
        return { text: `The line layout costs ${pred.swaps} SWAPs, ${pred.cnots} CNOTs in all. Put q0 on a qubit with three neighbours instead.`, cta: { label: 'Use hub at 1', do: 'hub1' } }
      }
      return { text: `${pred.cnots} CNOTs, ${pred.swaps} of them in SWAP${pred.swaps === 1 ? '' : 's'}. Every layout needs at least one SWAP: q0, q1 and q3 must all meet each other, and no three qubits on this chip are all joined. Now see what the chip's measured error rates (its calibration) predict.`, jump: 'predict' }
    }
    if (stage === 'predict') {
      if (layoutId === 'custom' && search.status === 'done') {
        return { text: `Your own layout predicts ${pred.success.toFixed(4)} with ${pred.swaps} SWAP${pred.swaps === 1 ? '' : 's'}. Run it on the example device.`, jump: 'compare' }
      }
      if (layoutId !== 'hub7') {
        const why = layoutId === 'hub1'
          ? 'Hub at 7 has the same shape and one SWAP, on quieter couplers.'
          : `Hub at 7 needs ${pred.swaps === 1 ? 'the same single SWAP' : 'one SWAP'}, on quiet couplers.`
        return { text: `Predicted success ${pred.success.toFixed(4)} here. ${why} Compare the two.`, cta: { label: 'Use hub at 7', do: 'hub7' } }
      }
      if (search.status === 'idle') {
        return { text: `Hub at 7 predicts ${pred.success.toFixed(4)}, the best of the three presets. Is it the best placement on this chip? Search all of them.`, cta: { label: 'Search every layout', do: 'search' } }
      }
      if (search.status === 'running') return { text: `Searching: q0 tried on ${search.done} of 16 qubits.` }
      return { text: `The best placement by estimated success (ESP), q0 to q3 on ${search.best[0].layout.join(', ')}, predicts ${search.best[0].success.toFixed(4)}, ahead of hub at 7. Now run hub at 7 on the example device.`, jump: 'compare' }
    }
    if (!live) return { text: `Run the example device: ${EXAMPLE_SHOTS.toLocaleString()} shots on ${layoutName.toLowerCase()}.`, cta: { label: 'Run the example device', do: 'run' } }
    if (!mitigated) {
      return {
        text: `Measured success ${successOf(freqs).toFixed(4)} against ${pred.success.toFixed(4)} predicted, z = ${signed(verdict.success.z)}. Part of the gap comes from misread bits (readout error). Undo it.`,
        cta: { label: 'Mitigate the readout', do: 'mitigate' },
      }
    }
    return { text: `The distance to the ideal fell from ${tvd(freqs, IDEAL).toFixed(4)} to ${tvd(fixed, IDEAL).toFixed(4)}. What is left is gate error, which no correction of the readout can reach. Try another layout, or run again for a new sample.` }
  }, [stage, routed, layoutName, layoutId, pred, live, mitigated, freqs, fixed, verdict, search])

  function runCoach(cta) {
    if (cta.do === 'finish') setStep(trace.length)
    else if (cta.do === 'hub1' || cta.do === 'hub7') chooseLayout(cta.do)
    else if (cta.do === 'run') runDevice()
    else if (cta.do === 'mitigate') setMitigated(true)
    else if (cta.do === 'search') searchLayouts()
  }

  const stageDone = { route: routed, predict: layoutId === 'hub7' || search.status === 'done', compare: !!live && mitigated }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    routed: routed,
    mitigated: !!live && mitigated,
  })

  const announcement = stage === 'compare' && live
    ? `Measured success ${successOf(mitigated ? fixed : freqs).toFixed(4)}, z ${verdict.success.z.toFixed(2)}.`
    : `${layoutName}: ${pred.swaps} SWAPs, ${pred.cnots} CNOTs, predicted success ${pred.success.toFixed(4)}.`

  return (
    <div className="qrng-lab trl-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Cpu size={14} /> Fitting a circuit onto a real chip</span>
          <span className="qrng-lamps">
            <span className={`qrng-lamp is-${routed ? 'ok' : 'busy'}`}>
              <span className="qrng-lamp-dot" /> {routed ? 'Routed' : `Routing ${shown}/${trace.length}`}
            </span>
            <span className="sr-only" role="status">{announcement}</span>
            {live && (
              <span className={`qrng-lamp is-${Math.abs(verdict.success.z) > 3 ? 'warn' : 'ok'}`}>
                <span className="qrng-lamp-dot" /> z = {signed(verdict.success.z)}
              </span>
            )}
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> fit a four-qubit circuit onto a chip where only neighbouring qubits can interact,
            using as few CNOTs as you can. Then predict its results from the chip&apos;s error rates and check a run
            against the prediction.
          </span>
        </p>

        {stage === 'route' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">SWAPs added so far</span>
              <span className="qrng-readout-value">{swapsSoFar}</span>
              <span className="qrng-readout-meta">
                of {pred.swaps} · {pred.cnots} CNOTs when routed · {gate ? `now: ${gateText(gate)}` : 'not started'}
              </span>
            </div>
            <div style={{ minWidth: 0 }}>
              <span className="qrng-screen-label">{layoutName} on the chip (numbers: CNOT error in % on each coupler)</span>
              <Chip where={where} gate={gate} custom={!preset} picking={picking} onPick={place} />
            </div>
          </div>
        )}

        {stage === 'predict' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Predicted success: P(0000) + P(1111)</span>
              <span className="qrng-readout-value">{pred.success.toFixed(4)}</span>
              <span className="qrng-readout-meta">
                quick estimate (ESP) {pred.esp.toFixed(4)} · {successOf(pred.beforeReadout).toFixed(4)} before readout errors
              </span>
            </div>
            <div style={{ minWidth: 0 }}>
              <span className="qrng-screen-label">Predicted chance of each result, {layoutName.toLowerCase()} (scale in powers of ten)</span>
              <Histogram predicted={pred.probs} />
            </div>
          </div>
        )}

        {stage === 'compare' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">{mitigated ? 'Success after readout correction' : 'Measured success'}</span>
              <span className="qrng-readout-value">{live ? successOf(mitigated ? fixed : freqs).toFixed(4) : '--'}</span>
              <span className="qrng-readout-meta">
                {live
                  ? <>predicted {(mitigated ? successOf(pred.beforeReadout) : pred.success).toFixed(4)} · distance to ideal (TVD) {tvd(mitigated ? fixed : freqs, IDEAL).toFixed(4)}</>
                  : 'No run yet'}
              </span>
            </div>
            <div style={{ minWidth: 0 }}>
              <span className="qrng-screen-label">
                {mitigated ? 'Prediction before readout errors (grey) against the corrected run (dark)' : 'Prediction (grey, with its three-sigma range) against the run (dark)'}
              </span>
              <Histogram
                predicted={mitigated ? pred.beforeReadout : pred.probs}
                measured={live ? (mitigated ? fixed : freqs) : undefined}
                sigmas={live && !mitigated ? verdict.rows.map((r) => r.sigma) : undefined}
              />
            </div>
          </div>
        )}

        <div className="qrng-transport">
          {stage === 'route' ? (
            <label className="qrng-shots">
              <span>Router step <strong>{shown} of {trace.length}</strong></span>
              <input
                type="range" min={0} max={trace.length} step={1} value={shown}
                aria-valuetext={`Step ${shown} of ${trace.length}${gate ? `, ${gateText(gate)}` : ''}`}
                onChange={(e) => setStep(Number(e.target.value))}
              />
            </label>
          ) : (
            <span className="qrng-shots"><span>Layout <strong>{layoutName}</strong> · {pred.cnots} CNOTs</span></span>
          )}
          <div className="qrng-control-btns">
            {stage === 'route' && (
              <>
                <button type="button" className="qrng-btn-ghost" onClick={() => setStep(Math.max(0, shown - 1))} disabled={shown === 0}>
                  <ArrowLeft size={14} /> Back
                </button>
                <button type="button" className="qrng-btn-primary" onClick={() => setStep(Math.min(trace.length, shown + 1))} disabled={routed}>
                  <Route size={15} /> Next gate
                </button>
                <button type="button" className="qrng-btn-ghost" onClick={() => setStep(trace.length)} disabled={routed}>
                  <SkipForward size={14} /> To the end
                </button>
              </>
            )}
            {stage === 'compare' && (
              <button type="button" className="qrng-btn-primary" onClick={runDevice}>
                <Dices size={15} /> Run {EXAMPLE_SHOTS.toLocaleString()} shots
              </button>
            )}
            <button
              type="button" className="qrng-btn-ghost qrng-btn-icon"
              onClick={() => { setStep(0); setRun(null); setMitigated(false) }}
              aria-label="Reset" title="Reset"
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
              {st.id === 'route' && <span className="qrng-rail-note">{pred.cnots} CNOTs</span>}
              {st.id === 'predict' && <span className="qrng-rail-note">{pred.success.toFixed(3)}</span>}
              {st.id === 'compare' && live && <span className="qrng-rail-note">z {signed(verdict.success.z, 1)}</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'route' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Layout (where each qubit starts)</span>
                <span className="qrng-stage-note">q0 to q3 are the circuit&apos;s qubits. The numbers are qubits on the chip.</span>
              </header>
              <div className="qrng-source-grid">
                {[...LAYOUTS, { id: 'custom', name: 'Your own', blurb: 'Pick a logical qubit below, then click a qubit on the chip.' }].map((l) => (
                  <button
                    key={l.id} type="button"
                    className={`qrng-source${l.id === layoutId ? ' is-on' : ''}`}
                    aria-pressed={l.id === layoutId}
                    onClick={() => chooseLayout(l.id)}
                  >
                    <span className="qrng-source-title">{l.name}</span>
                    <span className="qrng-source-blurb">{l.blurb}</span>
                  </button>
                ))}
              </div>
              {!preset && (
                <div className="tomo-chips" role="group" aria-label="Logical qubit to place">
                  {[0, 1, 2, 3].map((q) => (
                    <button key={q} type="button" className={`tomo-chip${picking === q ? ' is-on' : ''}`} aria-pressed={picking === q} onClick={() => setPicking(q)}>
                      q{q} on {custom[q]}
                    </button>
                  ))}
                </div>
              )}
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Routed circuit</span>
                <span className="qrng-stage-note">Written with the chip&apos;s qubit numbers. Each swap costs three CNOTs.</span>
              </header>
              <div className="tomo-chips" role="list" aria-label="Routed gates">
                {trace.map((t, i) => (
                  <span
                    key={i} role="listitem"
                    className={`tomo-chip${i === shown - 1 ? ' is-on' : ''}`}
                    style={t.gate[0] === 'swap' ? { borderColor: 'var(--warning)', opacity: i < shown ? 1 : 0.55 } : { opacity: i < shown ? 1 : 0.55 }}
                  >
                    {gateText(t.gate)}
                  </span>
                ))}
              </div>
              <p className="qrng-fault-hint">
                The circuit: H on q0, CNOTs from q0 to q1, q2 and q3 (this makes a GHZ state), then a controlled phase
                between q1 and q3 written as two CNOTs. The router takes the CNOTs in order. When two qubits are not
                neighbours it swaps the control one step along a shortest path. Qiskit&apos;s basic router at
                optimisation level 0 places the same SWAPs: 17 CNOTs in a line, 8 on either hub. Its smarter router
                (SABRE, level 1) gets hub at 7 down to 6. It swaps on the coupler where a CNOT has just run, so two
                CNOTs cancel.
              </p>
            </section>
          )}

          {stage === 'predict' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Three layouts, the same error rates</span>
                <span className="qrng-stage-note">The same numbers code step 4 prints.</span>
              </header>
              <dl className="tomo-scores">
                {presets.map((l) => (
                  <div key={l.id}>
                    <dt>{l.name}: {l.pred.swaps} SWAP{l.pred.swaps === 1 ? '' : 's'}, {l.pred.cnots} CNOTs, ESP {l.pred.esp.toFixed(4)}</dt>
                    <dd>{l.pred.success.toFixed(4)}</dd>
                  </div>
                ))}
                {!preset && (
                  <div>
                    <dt>Your own: {pred.swaps} SWAPs, {pred.cnots} CNOTs, ESP {pred.esp.toFixed(4)}</dt>
                    <dd>{pred.success.toFixed(4)}</dd>
                  </div>
                )}
              </dl>
              <div className="qrng-source-grid" style={{ marginTop: 10 }}>
                {LAYOUTS.map((l) => (
                  <button key={l.id} type="button" className={`qrng-source${l.id === layoutId ? ' is-on' : ''}`} aria-pressed={l.id === layoutId} onClick={() => chooseLayout(l.id)}>
                    <span className="qrng-source-title">{l.name}</span>
                  </button>
                ))}
              </div>
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Search every layout</span>
                <span className="qrng-stage-note">All 43,680 placements are routed and ranked by the quick estimate (ESP). On the right is the simulated success of the top five.</span>
              </header>
              {search.status === 'done' ? (
                <dl className="tomo-scores">
                  {search.best.map((r) => (
                    <div key={r.layout.join(',')}>
                      <dt>
                        <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => applyCustom(r.layout)} aria-label={`Use the layout ${r.layout.join(', ')}`}>
                          Use
                        </button>{' '}
                        {r.layout.join(', ')}: {r.swaps} SWAP{r.swaps === 1 ? '' : 's'}, ESP {r.esp.toFixed(4)}
                      </dt>
                      <dd>{r.success.toFixed(4)}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={searchLayouts} disabled={search.status === 'running'}>
                  <Search size={13} /> {search.status === 'running' ? `Searching, ${search.done} of 16` : 'Search every layout'}
                </button>
              )}
              <p className="qrng-alpha-note">
                ESP (estimated success probability) is a quick estimate: the chance that nothing at all goes wrong.
                It multiplies (1 − ε) for every CNOT, a SWAP counting three, and (1 − r) for every readout, where r is
                the mean of the qubit&apos;s two readout errors. The prediction is a full simulation with noise. After
                each CNOT a random error hits the pair with chance ε, then each qubit is misread with its own
                P(1|0) and P(0|1). It sits above ESP because some errors do not change the counts: a Z error only
                flips the sign of |1111⟩. So the two can rank layouts differently. Errors in one-qubit gates and the
                decay of waiting qubits are left out.
              </p>
            </section>
          )}

          {stage === 'compare' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Does the run match the prediction?</span>
                <span className="qrng-stage-note">z counts how many error bars the run is from the prediction: z = (f − p)/σ with σ = √(p(1 − p)/N). Beyond ±3 is more than chance.</span>
              </header>
              {live ? (
                <dl className="tomo-scores">
                  <div><dt>Success, predicted</dt><dd>{pred.success.toFixed(4)}</dd></div>
                  <div><dt>Success, measured</dt><dd>{successOf(freqs).toFixed(4)}</dd></div>
                  <div><dt>Error bar σ of the success</dt><dd>{verdict.success.sigma.toFixed(4)}</dd></div>
                  <div><dt>z of the success</dt><dd>{signed(verdict.success.z)}</dd></div>
                  <div><dt>Results outside 3σ</dt><dd>{verdict.outside} of 16</dd></div>
                  <div><dt>Distance to ideal (TVD), before then after correction</dt><dd>{tvd(freqs, IDEAL).toFixed(4)} → {tvd(fixed, IDEAL).toFixed(4)}</dd></div>
                </dl>
              ) : <p className="qrng-inert"><Eraser size={14} /> Run the example device first.</p>}
              <label className="tomo-switch">
                <input type="checkbox" checked={mitigated} onChange={(e) => setMitigated(e.target.checked)} disabled={!live} />
                Correct the readout: undo each qubit&apos;s known misread rates, then tidy the result back into valid probabilities
              </label>
              <p className="qrng-alpha-note">
                The example device stands in for a real chip. Every gate error is 1.5 times its calibrated value and
                every readout error 1.25 times, so a run comes out worse than predicted, as real runs usually do.
                These counts are generated here. They are not a recorded IBM job. Each press of Run draws a new
                4,000-shot sample. The first is the one in code steps 5 and 6 when the layout is hub at 7.
              </p>
            </section>
          )}

          <footer className="qrng-module-nav">
            <button
              type="button" className="qrng-btn-ghost qrng-btn-sm"
              onClick={() => stageIdx > 0 && setStage(STAGES[stageIdx - 1].id)}
              disabled={stageIdx === 0}
            >
              <ArrowLeft size={13} /> {stageIdx > 0 ? STAGES[stageIdx - 1].label : 'Back'}
            </button>
            <span className="qrng-module-count">{stageIdx + 1} / {STAGES.length}</span>
            <button
              type="button" className="qrng-btn-ghost qrng-btn-sm"
              onClick={() => stageIdx < STAGES.length - 1 && setStage(STAGES[stageIdx + 1].id)}
              disabled={stageIdx === STAGES.length - 1}
            >
              {stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1].label : 'Next'} <ArrowRight size={13} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
