import { useMemo, useState } from 'react'
import {
  Grid3x3, RotateCcw, ShieldCheck, Dices, Compass, Wand2, ArrowLeft, ArrowRight,
  Check, Target, Skull, Activity, Cpu, TrendingDown, Route,
} from 'lucide-react'
import {
  buildSurfaceCode, buildGraph, syndromeOf, decode, isLogicalFailure, residualOf,
  minimalLogical, thresholdSweep, lambdaOf, lambdaAt, logicalErrorRate, trialsFor,
  DISTANCES, DEVICES, effectiveRate,
} from '../../lib/quantum/surfaceCode.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Instrument for the surface-code project (advanced).
//
// What was here before drew the lattice with class names that were never
// written: every plaquette and qubit fell back to the SVG default of a black
// fill, the matching lines had no stroke and were invisible, and the SVG was
// stretched to the pane width, so a 126-unit construction came out as a screen
// of black blobs. The decoder underneath was sound, so it kept its maths and
// got a rebuilt front: real styling, the correction chain drawn along the
// qubits it actually flips, and the two boundaries drawn where they are
// (left and right), not guessed from whether a defect sat high or low.
//
// Three modules:
//   1. **Lattice**: paint X errors at d = 3, 5 or 7, read the syndrome, run
//      exact minimum-weight matching, and see the residual as a loop or as a
//      chain that crossed. The shortest logical operator can be overlaid, so
//      "distance" is a thing on screen rather than a word.
//   2. **Threshold**: Monte-Carlo the logical error rate for all three
//      distances, find the crossing, and read Lambda.
//   3. **Hardware**: map a device's gate and readout error onto the single
//      rate this code sweeps, then ask whether that device is below threshold
//      and how long the logical qubit would live.

// A distance-3 lattice drawn at the same pitch as a distance-7 one is a
// postage stamp, so the pitch shrinks as the grid grows and the picture keeps
// roughly one size.
const CELLS = { 3: 62, 5: 48, 7: 38 }
const cellOf = (d) => CELLS[d] ?? 44
const padOf = (d) => Math.round(cellOf(d) * 0.95)
const STAGES = [
  { id: 'lattice', label: 'Lattice' },
  { id: 'threshold', label: 'Threshold' },
  { id: 'hardware', label: 'Hardware' },
]

const SWEEP_PS = [0.01, 0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 0.14, 0.16, 0.18]
// The sweep is a few hundred thousand decodes on the main thread. This base
// keeps it near two seconds behind the busy lamp while still leaving enough
// logical failures at p = 2% to quote a Lambda from.
const SWEEP_BASE = 2000
const sweepTrials = (p) => trialsFor(p, SWEEP_BASE)
const PAINT_RATE = 0.08
// Λ is quoted here, well below the crossing, because that is where distance
// is supposed to pay. Quoting it at 10% reports a number below 1 on a code
// that is working exactly as the theory says.
const LAMBDA_P = 0.02

const pct = (v, dp = 1) => `${(v * 100).toFixed(dp)}%`
const rateText = (r, trials) => (r > 0 ? r.toExponential(2) : `< ${(1 / trials).toExponential(1)}`)

function angleSortedPolygon(code, stab) {
  const CELL = cellOf(code.d)
  const PAD = padOf(code.d)
  const [cy, cx] = stab.pos
  return stab.qubits
    .map((q) => {
      const [r, c] = code.dataPos[q]
      return { r, c, ang: Math.atan2(r - cy, c - cx) }
    })
    .sort((a, b) => a.ang - b.ang)
    .map(({ r, c }) => `${PAD + c * CELL},${PAD + r * CELL}`)
    .join(' ')
}

/* The lattice. Round data qubits, diamond Z-stabilizers, and after a decode a
   polyline along each correction chain running to its partner or off the side
   it actually leaves by. */
function Lattice({ code, syndrome, errors, decoded, residual, logicalPath, onQubit }) {
  const d = code.d
  const CELL = cellOf(d)
  const PAD = padOf(d)
  const W = PAD * 2 + (d - 1) * CELL
  const px = (c) => PAD + c * CELL
  const py = (r) => PAD + r * CELL
  const stabXY = (i) => [px(code.stabs[i].pos[1]), py(code.stabs[i].pos[0])]
  const correction = decoded?.correction ?? new Set()
  const residualSet = residual ?? new Set()
  const logical = logicalPath ? new Set(logicalPath) : null

  return (
    <svg
      viewBox={`0 0 ${W} ${W}`}
      className="scl-board"
      style={{ width: `${W}px` }}
      role="group"
      aria-label={`Rotated surface code, distance ${d}`}
    >
      <rect x={px(0) - CELL * 0.62} y={PAD - CELL * 0.62} width={CELL * 0.34} height={(d - 1) * CELL + CELL * 1.24} className="scl-edge-mark" />
      <rect x={px(d - 1) + CELL * 0.28} y={PAD - CELL * 0.62} width={CELL * 0.34} height={(d - 1) * CELL + CELL * 1.24} className="scl-edge-mark" />

      {code.stabs.map((s, i) => (
        <polygon key={`p${i}`} points={angleSortedPolygon(code, s)} className={`scl-plaquette${syndrome[i] ? ' is-lit' : ''}`} />
      ))}

      {logical && (
        <polyline
          className="scl-logical-path"
          points={logicalPath.map((q) => `${px(code.dataPos[q][1])},${py(code.dataPos[q][0])}`).join(' ')}
        />
      )}

      {decoded?.matches.map((mt, i) => {
        const pts = mt.qubits.map((q) => [px(code.dataPos[q][1]), py(code.dataPos[q][0])])
        const head = stabXY(mt.a)
        if (mt.b == null) {
          const last = pts[pts.length - 1] ?? head
          const exit = [mt.side === 'L' ? px(0) - CELL * 0.62 : px(d - 1) + CELL * 0.62, last[1]]
          return <polyline key={`m${i}`} className="scl-match is-boundary" points={[head, ...pts, exit].map((p) => p.join(',')).join(' ')} />
        }
        return <polyline key={`m${i}`} className="scl-match" points={[stabXY(mt.b), ...pts, head].map((p) => p.join(',')).join(' ')} />
      })}

      {code.stabs.map((s, i) => {
        const [x, y] = stabXY(i)
        return (
          <rect
            key={`s${i}`} x={x - 7} y={y - 7} width={14} height={14} rx={3}
            transform={`rotate(45 ${x} ${y})`}
            className={`scl-stab${syndrome[i] ? ' is-lit' : ''}`}
          />
        )
      })}

      {code.dataPos.map(([r, c], q) => {
        const x = px(c)
        const y = py(r)
        const hasErr = errors.has(q)
        const inCorr = correction.has(q)
        const inRes = residualSet.has(q)
        return (
          <g
            key={`q${q}`} className="scl-qubit-g" role="button" tabIndex={0}
            aria-pressed={hasErr}
            aria-label={`Data qubit row ${r} column ${c}${hasErr ? ', X error' : ''}`}
            onClick={() => onQubit(q)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onQubit(q) } }}
          >
            {inRes && <circle cx={x} cy={y} r={16} className="scl-residual-ring" />}
            {inCorr && <circle cx={x} cy={y} r={13} className="sc-correction-ring" />}
            <circle cx={x} cy={y} r={10} className={`scl-qubit${hasErr ? ' is-error' : ''}`} />
            {hasErr && <text x={x} y={y + 4} textAnchor="middle" className="scl-qubit-x">X</text>}
            <circle cx={x} cy={y} r={15} className="scl-qubit-hit" />
          </g>
        )
      })}
    </svg>
  )
}

/* Logical error rate against physical error rate, one curve per distance, on
   a log y axis because the interesting part is three decades below the top. */
function ThresholdChart({ sweep }) {
  const W = 600
  const H = 250
  const padL = 56
  const padB = 34
  const padT = 14
  const padR = 12
  const ps = sweep.ps
  const floor = Math.min(...sweep.rows.flatMap((r) => r.points.map((pt) => 1 / pt.trials / 2)))
  const all = sweep.rows.flatMap((r) => r.points.map((pt) => Math.max(pt.rate, floor)))
  const yTop = Math.max(...all)
  const yBot = Math.min(...all)
  const lo = Math.log10(yBot)
  const hi = Math.log10(yTop)
  const xOf = (p) => padL + ((p - ps[0]) / (ps[ps.length - 1] - ps[0])) * (W - padL - padR)
  const yOf = (r) => padT + (1 - (Math.log10(Math.max(r, floor)) - lo) / Math.max(1e-9, hi - lo)) * (H - padT - padB)
  const ticks = []
  for (let e = Math.ceil(lo); e <= Math.floor(hi); e++) ticks.push(10 ** e)

  return (
    <div className="scl-chart">
      <span className="vqe-chart-title">How often the protected qubit fails, for each error rate of the parts</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Threshold plot, one curve per code distance">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} y1={yOf(t)} x2={W - padR} y2={yOf(t)} className="scl-grid" />
            <text x={padL - 8} y={yOf(t) + 4} textAnchor="end" className="vqe-axis">{t.toExponential(0)}</text>
          </g>
        ))}
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />

        {sweep.crossing != null && (
          <>
            <line x1={xOf(sweep.crossing)} y1={padT} x2={xOf(sweep.crossing)} y2={H - padB} className="sc-threshold-line" />
            <text x={xOf(sweep.crossing) - 6} y={H - padB - 7} textAnchor="end" className="scl-chart-note">threshold ≈ {pct(sweep.crossing, 0)}</text>
          </>
        )}

        {sweep.rows.map((row, k) => (
          <g key={row.d} className={`scl-curve scl-curve-${k}`}>
            <polyline points={row.points.map((pt) => `${xOf(pt.p).toFixed(1)},${yOf(pt.rate).toFixed(1)}`).join(' ')} />
            {row.points.map((pt) => <circle key={pt.p} cx={xOf(pt.p)} cy={yOf(pt.rate)} r={3} />)}
          </g>
        ))}

        {ps.map((p) => <text key={p} x={xOf(p)} y={H - padB + 14} textAnchor="middle" className="vqe-axis">{(p * 100).toFixed(0)}</text>)}
        <text x={(W + padL) / 2} y={H - 4} textAnchor="middle" className="vqe-axis">error rate of one physical qubit, p (%)</text>

        <g>
          {sweep.rows.map((row, k) => (
            <g key={row.d} className={`scl-curve scl-curve-${k}`}>
              <line x1={padL + 14 + k * 74} y1={padT + 8} x2={padL + 36 + k * 74} y2={padT + 8} />
              <text x={padL + 41 + k * 74} y={padT + 12} className="scl-chart-note">d = {row.d}</text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  )
}

export default function SurfaceCodeLab() {
  const [stage, setStage] = useState('lattice')
  const [d, setD] = useState(3)
  const [errors, setErrors] = useState(() => new Set())
  const [decoded, setDecoded] = useState(null)
  const [showLogical, setShowLogical] = useState(false)
  const [sweep, setSweep] = useState(null)
  const [busy, setBusy] = useState(false)
  const [device, setDevice] = useState(null)
  const [deviceRun, setDeviceRun] = useState(null)

  const code = useMemo(() => buildSurfaceCode(d), [d])
  const graph = useMemo(() => buildGraph(code), [code])
  const syndrome = useMemo(() => syndromeOf(code, errors), [code, errors])
  const shortest = useMemo(() => minimalLogical(code, graph), [code, graph])
  const litCount = syndrome.reduce((a, v) => a + v, 0)
  const correctable = (d - 1) / 2

  const residual = useMemo(
    () => (decoded ? residualOf(errors, decoded.correction) : null),
    [decoded, errors],
  )

  const sweepRow = sweep?.rows.find((r) => r.d === d)
  const sweepPoint = sweepRow?.points.find((pt) => Math.abs(pt.p - PAINT_RATE) < 1e-9)
  const lam = useMemo(() => (sweep ? lambdaAt(sweep, LAMBDA_P) : null), [sweep])
  const lambda = lam?.steps[0].lambda ?? null

  // ── Changes throw away what they made stale ────────────────────────────
  function changeDistance(nd) {
    setD(nd)
    setErrors(new Set())
    setDecoded(null)
  }
  function toggleQubit(q) {
    setErrors((prev) => {
      const next = new Set(prev)
      if (next.has(q)) next.delete(q); else next.add(q)
      return next
    })
    setDecoded(null)
  }
  function clearAll() { setErrors(new Set()); setDecoded(null) }
  function randomErrors() {
    const next = new Set()
    for (let q = 0; q < code.nData; q++) if (Math.random() < PAINT_RATE) next.add(q)
    setErrors(next)
    setDecoded(null)
  }
  // The lightest set of errors that still fools the decoder: half of a
  // shortest logical chain. The decoder completes it the short way, which is
  // the other half, and the two halves together are the logical operator.
  function paintSmallestFailure() {
    setErrors(new Set(shortest.qubits.slice(0, correctable + 1)))
    setDecoded(null)
  }
  function runDecode() {
    const res = decode(code, graph, syndrome)
    setDecoded({ ...res, fail: isLogicalFailure(code, errors, res.correction) })
  }
  function runSweep() {
    setBusy(true)
    setTimeout(() => {
      setSweep(thresholdSweep(DISTANCES, SWEEP_PS, sweepTrials))
      setBusy(false)
    }, 30)
  }
  function runDevice(dev) {
    setDevice(dev)
    setDeviceRun(null)
    setBusy(true)
    setTimeout(() => {
      const p = effectiveRate(dev)
      // Same bargain as the sweep: a low rate needs many more trials and each
      // one costs much less, so buy them where the failures are rare.
      const trials = trialsFor(p)
      setDeviceRun({
        dev,
        p,
        trials,
        rows: DISTANCES.map((dd) => ({ d: dd, ...logicalErrorRate(dd, p, trials) })),
      })
      setBusy(false)
    }, 30)
  }

  // ── The coach: one next action, read off the current state ─────────────
  const coach = useMemo(() => {
    const lam35 = lam?.steps[0].lambda ?? null
    if (!errors.size && !decoded) {
      return {
        text: `Nothing is broken yet. Click data qubits to flip them, or sprinkle errors at ${pct(PAINT_RATE, 0)}. A check (stabilizer) lights up only where a chain of errors ends. So one error lights two checks, and a longer chain lights only its two ends.`,
        cta: { label: 'Sprinkle random errors', do: 'random' },
      }
    }
    if (!decoded) {
      return {
        text: `${errors.size} error${errors.size === 1 ? '' : 's'} painted and ${litCount} check${litCount === 1 ? '' : 's'} lit. The decoder is the program that picks the fix. It sees only the lit checks, never the errors. Let it guess.`,
        cta: { label: 'Decode and correct', do: 'decode' },
      }
    }
    if (decoded.fail) {
      return {
        text: `Logical error. The errors and the fix together make a chain from the left edge to the right edge. A full crossing like that flips the protected qubit, and no check notices. At d = ${d} it takes ${correctable + 1} well placed errors, never fewer.${d < 7 ? ' A bigger code needs more.' : ''}`,
        cta: d < 7 ? { label: `Try the same idea at d = ${d + 2}`, do: 'bigger' } : { label: 'Clear the lattice', do: 'clear' },
      }
    }
    if (!sweep) {
      return {
        text: `Corrected. What was left over closed into a loop, and a loop does nothing to the protected qubit. One try proves little, though. Sample thousands of random error patterns and see whether a bigger code is really a better code.`,
        cta: { label: 'Run the threshold sweep', do: 'sweep' },
        jump: 'threshold',
      }
    }
    if (!deviceRun) {
      return {
        text: `The curves cross near p = ${pct(sweep.crossing ?? 0.1, 0)}. That crossing is the threshold. Well below it, at p = ${pct(LAMBDA_P, 0)}, going from d = 3 to d = 5 divides the failure rate by Λ = ${lam35 ? lam35.toFixed(1) : '--'}. Near the crossing that factor falls to 1. Past it, extra qubits only add places to fail. Now ask a real chip which side it is on.`,
        cta: { label: 'Try a 2024-class chip', do: 'device' },
        jump: 'hardware',
      }
    }
    const below = deviceRun.rows[0].rate > deviceRun.rows[1].rate
    return {
      text: below
        ? `${deviceRun.dev.label}: the gates map to p = ${pct(deviceRun.p, 2)}, below threshold, so d = 5 beats d = 3 and d = 7 beats d = 5. Below threshold, a bigger code is a better code. That is the whole case for building more qubits.`
        : `${deviceRun.dev.label}: the gates map to p = ${pct(deviceRun.p, 2)}, above threshold, so a bigger code makes the protected qubit worse. More qubits cannot fix this. The gates have to improve first.`,
      cta: { label: below ? 'Try the noisy chip' : 'Try a 2024-class chip', do: below ? 'noisy' : 'device' },
    }
  }, [errors.size, decoded, litCount, d, correctable, sweep, lam, deviceRun])

  function runCoach(cta) {
    if (cta.do === 'random') randomErrors()
    else if (cta.do === 'decode') runDecode()
    else if (cta.do === 'bigger') { changeDistance(d + 2); setShowLogical(true) }
    else if (cta.do === 'clear') clearAll()
    else if (cta.do === 'sweep') { setStage('threshold'); runSweep() }
    else if (cta.do === 'device') { setStage('hardware'); runDevice(DEVICES[1]) }
    else if (cta.do === 'noisy') { setStage('hardware'); runDevice(DEVICES[3]) }
  }

  const stageDone = {
    lattice: !!decoded,
    threshold: !!sweep,
    hardware: !!deviceRun,
  }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    chain: errors.size > 0,
    failure: !!decoded && decoded.fail,
    sweep: !!sweep,
  })

  const lamp = decoded
    ? (decoded.fail ? { tone: 'warn', label: 'Logical error' } : { tone: 'ok', label: 'Corrected' })
    : (litCount ? { tone: 'busy', label: `${litCount} lit` } : { tone: 'idle', label: 'Quiet' })

  return (
    <div className="qrng-lab scl-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Grid3x3 size={14} /> One protected qubit (surface code)</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> d = {d}</span>
            <span className={`qrng-lamp is-${lamp.tone}`} role="status"><span className="qrng-lamp-dot" /> {lamp.label}</span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> many physical qubits protect one logical qubit. Break it by hand,
            then find the error rate below which a bigger code is a better code.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Chance the protected qubit fails at p = {pct(PAINT_RATE, 0)}</span>
            <span className="qrng-readout-value">{sweepPoint ? rateText(sweepPoint.rate, sweepPoint.trials) : '--'}</span>
            <span className="qrng-readout-meta">
              <span className="scl-meta-line">{code.nData} data + {code.nAncilla} helper (ancilla) qubits</span>
              <span className="scl-meta-line">distance {shortest.distance}, corrects any {correctable}</span>
              <span className="scl-meta-line">{sweep ? `Λ = ${lambda ? lambda.toFixed(1) : '--'}: each step up in d cuts failures by this factor, at p = ${pct(LAMBDA_P, 0)}` : 'run the sweep to fill this in'}</span>
            </span>
          </div>

          <div className="scl-display">
            <Lattice
              code={code}
              syndrome={syndrome}
              errors={errors}
              decoded={decoded}
              residual={residual}
              logicalPath={showLogical ? shortest.qubits : null}
              onQubit={toggleQubit}
            />
            <span className="qrng-screen-hint" aria-live="polite">
              {decoded
                ? `Each line is the fix the decoder chose. It joins a lit check to its partner, or runs off the nearest edge. Qubits flipped by the fix: ${decoded.correction.size}. Still flipped afterwards: ${residual.size}.`
                : 'Click a round data qubit to flip it. The lit checks are the only thing the decoder ever sees.'}
            </span>
          </div>
        </div>

        <div className="qrng-transport">
          <div className="scl-dist-pick" role="group" aria-label="Code distance">
            {DISTANCES.map((nd) => (
              <button key={nd} type="button" className={`qaoa-pill${d === nd ? ' is-on' : ''}`} onClick={() => changeDistance(nd)} aria-pressed={d === nd}>
                d = {nd}
              </button>
            ))}
          </div>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-primary" onClick={runDecode} disabled={!errors.size}>
              <ShieldCheck size={16} /> Decode and correct
            </button>
            <button type="button" className="qrng-btn-ghost" onClick={randomErrors}>
              <Dices size={14} /> Random errors
            </button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={clearAll} disabled={!errors.size} aria-label="Clear the lattice" title="Clear the lattice">
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text">
          <span className="qrng-coach-label">Next step</span>
          {coach.text}
        </p>
        <div className="qrng-coach-actions">
          <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}>
            <Wand2 size={13} /> {coach.cta.label}
          </button>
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
              key={st.id} type="button" role="tab" aria-selected={stage === st.id}
              tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}
            >
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'lattice' && <span className="qrng-rail-note">{errors.size} errors, {litCount} lit</span>}
              {st.id === 'threshold' && <span className="qrng-rail-note">{sweep ? `crossing ${sweep.crossing ? pct(sweep.crossing, 0) : 'outside range'}` : 'not run'}</span>}
              {st.id === 'hardware' && <span className="qrng-rail-note">{deviceRun ? deviceRun.dev.label : 'pick a device'}</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'lattice' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Activity size={13} /> One grid, one try</span>
                <span className="qrng-stage-note">Changing the distance d clears the grid.</span>
              </header>

              <div className="scl-legend">
                <span className="scl-legend-item"><span className="scl-key scl-key-data" /> data qubit</span>
                <span className="scl-legend-item"><span className="scl-key scl-key-err" /> X error (a flip)</span>
                <span className="scl-legend-item"><span className="scl-key scl-key-stab" /> check (stabilizer)</span>
                <span className="scl-legend-item"><span className="scl-key scl-key-lit" /> lit check</span>
                <span className="scl-legend-item"><span className="scl-key scl-key-corr" /> the fix</span>
                <span className="scl-legend-item"><span className="scl-key scl-key-res" /> left over</span>
                <span className="scl-legend-item"><span className="scl-key scl-key-edge" /> open edge</span>
              </div>

              {decoded && (
                <div className={`sc-verdict${decoded.fail ? ' is-fail' : ' is-pass'}`}>
                  {decoded.fail
                    ? <><Skull size={16} /> Logical error. The fix was a fair guess. But the errors and the fix together make a chain from the left edge to the right edge. No check can see a full crossing, and it flips the protected qubit.</>
                    : <><ShieldCheck size={16} /> Corrected. The errors and the fix together close into loops. A loop is made of whole checks, so it does nothing to the protected qubit. The state is back where it started.</>}
                </div>
              )}

              <table className="lab-facts">
                <tbody>
                  <tr><th>Physical qubits</th><td>{code.nData} data, {code.nAncilla} ancilla, {code.nData + code.nAncilla} in all, for 1 logical qubit</td></tr>
                  <tr><th>Checks drawn</th><td>{code.stabs.length} of the {code.nAncilla}. These Z checks catch X errors. The other {code.xStabs.length} (X checks) catch Z errors and work the same way.</td></tr>
                  <tr><th>Code distance d</th><td>{shortest.distance}: the length of the shortest chain no check can see. So the code fixes any {correctable} error{correctable === 1 ? '' : 's'}.</td></tr>
                  <tr><th>Errors painted</th><td>{errors.size}, lighting {litCount} check{litCount === 1 ? '' : 's'}</td></tr>
                  {decoded && <tr><th>Decoder</th><td>paired up {decoded.defects.length} lit check{decoded.defects.length === 1 ? '' : 's'} with paths of total length {decoded.weight}, {decoded.exact ? 'the shortest possible' : 'a quick guess, too many for the exact search'}</td></tr>}
                </tbody>
              </table>

              <div className="bell-angle-actions">
                <button type="button" className="qrng-inline-fix" onClick={() => setShowLogical((v) => !v)}>
                  <Route size={12} /> {showLogical ? 'Hide' : 'Show'} the shortest logical operator
                </button>
                <button type="button" className="qrng-inline-fix" onClick={paintSmallestFailure}>
                  Paint the smallest failure ({correctable + 1} errors)
                </button>
              </div>

              <p className="qrng-fault-hint">
                The two thick marks are the open edges. A chain of X errors can end there without
                lighting any check, so a logical error is a chain that runs from one edge to the
                other. Paint the smallest failure: {correctable + 1} errors cover just over half of
                such a chain. The decoder joins the lit checks the short way, and the short way is
                the other half. Every set of{' '}
                {correctable} error{correctable === 1 ? '' : 's'} is corrected, which is what
                distance {shortest.distance} means.
              </p>
            </section>
          )}

          {stage === 'threshold' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><TrendingDown size={13} /> The threshold</span>
                <span className="qrng-stage-note">{sweepTrials(SWEEP_PS[0]).toLocaleString()} random error patterns at the low end, {sweepTrials(0.18).toLocaleString()} at the high end, for each distance.</span>
              </header>

              <button type="button" className="qrng-btn-primary" onClick={runSweep} disabled={busy}>
                <Dices size={16} /> {busy ? 'Sampling error patterns' : 'Run the threshold sweep'}
              </button>

              {sweep && <ThresholdChart sweep={sweep} />}

              {sweep && (
                <table className="lab-facts">
                  <tbody>
                    <tr><th>Where the curves cross</th><td>{sweep.crossing ? pct(sweep.crossing, 1) : 'not inside the swept range'}: below it, a bigger code fails less</td></tr>
                    {lam?.steps.map((st) => (
                      <tr key={st.to}>
                        <th>Λ from d = {st.from} to {st.to}</th>
                        <td>{st.lambda ? st.lambda.toFixed(1) : 'too few failures to measure'} at p = {pct(LAMBDA_P, 0)}, from {st.failures} failure{st.failures === 1 ? '' : 's'} at d = {st.to}</td>
                      </tr>
                    ))}
                    {sweep.rows.map((row) => (
                      <tr key={row.d}>
                        <th>d = {row.d} at p = {pct(PAINT_RATE, 0)}</th>
                        <td>{rateText(row.points[4].rate, row.points[4].trials)} per try, from {row.points[4].trials.toLocaleString()} error patterns</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <p className="qrng-alpha-note">
                This is the kindest noise model there is. Each data qubit flips on its own with
                chance p, the checks are read once and read perfectly, and the decoder gets one try.
                That is why the crossing sits near 10%. On a real chip, reading the checks is itself
                a circuit of gates and measurements that can fail. Count that and the threshold
                falls to roughly 1%. The Stim step in the code track measures the honest number.
              </p>
            </section>
          )}

          {stage === 'hardware' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Cpu size={13} /> Is this chip below threshold?</span>
                <span className="qrng-stage-note">{deviceRun ? `${deviceRun.trials.toLocaleString()} error patterns per distance.` : 'Pick a chip. Its gate errors are turned into one error rate.'}</span>
              </header>

              <div className="qrng-source-grid">
                {DEVICES.map((dev) => (
                  <button
                    key={dev.id} type="button"
                    className={`qrng-source${device?.id === dev.id ? ' is-on' : ''}`}
                    onClick={() => runDevice(dev)} aria-pressed={device?.id === dev.id} disabled={busy}
                  >
                    <span className="qrng-source-title">{dev.label}</span>
                    <span className="qrng-source-blurb">{dev.blurb}</span>
                  </button>
                ))}
              </div>

              {deviceRun && (
                <>
                  <table className="lab-facts">
                    <tbody>
                      <tr><th>Two-qubit gate error</th><td>{pct(deviceRun.dev.eps2, 2)}, readout {pct(deviceRun.dev.readout, 1)}</td></tr>
                      <tr><th>Error rate the decoder sees</th><td>{pct(deviceRun.p, 2)} per data qubit per round</td></tr>
                      {deviceRun.rows.map((row) => (
                        <tr key={row.d}>
                          <th>d = {row.d}</th>
                          <td>
                            {rateText(row.rate, deviceRun.trials)} per round, from {Math.round(row.rate * deviceRun.trials)} failure{Math.round(row.rate * deviceRun.trials) === 1 ? '' : 's'}
                            {row.rate > 0 && <> · one failure every {Math.round(1 / row.rate).toLocaleString()} rounds, about {((deviceRun.dev.roundNs / 1000) / row.rate).toFixed(0)} µs</>}
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <th>Λ: gain for each step up in d</th>
                        <td>
                          {lambdaOf(deviceRun.rows[0].rate, deviceRun.rows[1].rate)?.toFixed(1) ?? '--'} from d = 3 to 5,{' '}
                          {lambdaOf(deviceRun.rows[1].rate, deviceRun.rows[2].rate)?.toFixed(1) ?? '--'} from d = 5 to 7
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <div className={`sc-verdict${deviceRun.rows[0].rate > deviceRun.rows[1].rate ? ' is-pass' : ' is-fail'}`}>
                    {deviceRun.rows[0].rate > deviceRun.rows[1].rate
                      ? <><ShieldCheck size={16} /> Below threshold on this model: a bigger code fails less. Google measured Λ = 2.14 on real hardware in 2024, the first time a surface code got better with every step in distance. Their number includes errors in the gates that read the checks, which is much harder than the model here, so treat theirs as the honest one.</>
                      : <><Skull size={16} /> Above threshold: d = 5 is no better than d = 3, and d = 7 is worse still. Every extra qubit is one more place for an error to start, and the decoder cannot keep up.</>}
                  </div>
                </>
              )}

              <p className="qrng-alpha-note">
                Turning a chip into one number is rough on purpose. In each round of reading the
                checks, every data qubit takes part in four two-qubit gates. Its chance of picking
                up a flip is about 1 minus (1 minus two thirds of the gate error) to the fourth
                power, and the readout error of the helper qubit is added on top. A proper estimate
                simulates the whole circuit, which is what Stim does in the last code step. Trust
                these lifetimes to within a factor of ten, and no closer.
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
