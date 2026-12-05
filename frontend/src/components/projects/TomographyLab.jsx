import { useId, useMemo, useState } from 'react'
import {
  Dices, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check, Target, ScanLine,
  Sigma, Gauge, Wrench, LineChart,
} from 'lucide-react'
import {
  TARGETS, targetById, customTarget, settingLabels, pauliLabels, outcomeLabel, densityOf, depolarize,
  measureAll, pauliExpectations, pauliStandardErrors, exactExpectations, linearInversion, makePhysical,
  maximumLikelihood, eigenvalues, fidelityToPure, purity, traceDistance, predictedFidelity, shotSweep,
  logSlope, SWEEP_SHOTS,
} from '../../lib/quantum/tomography.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the Quantum State Tomography project, the
// capstone of the Quantum Information Theory course. Three modules:
//
//   1. **Measure**: pick the state (seven presets or your own qubit) and the
//      device, then run every setting (3 for one qubit, 9 for two). The
//      display shows one setting's counts.
//   2. **Reconstruct**: Pauli expectations with one-standard-error bars,
//      linear inversion, and the eigenvalues, which can come out negative.
//      Three estimators: raw linear inversion, the closest physical state
//      (Smolin, Gambetta and Smith 2012) and maximum likelihood on the counts
//      (Hradil 1997).
//   3. **Score**: fidelity against the device model, trace distance to the
//      state the device really made, and a seeded sweep of trace distance and
//      infidelity against shots, with fitted log-log slopes.
//
// Numerics live in lib/quantum/tomography.js, in the code track's convention
// (Qiskit label order, S† then H for Y, depolarizing λ then readout error r),
// so a number read here is the number the code steps print.

const SHOT_STEPS = [16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192]

const STAGES = [
  { id: 'measure', label: 'Measure' },
  { id: 'reconstruct', label: 'Reconstruct' },
  { id: 'score', label: 'Score' },
]

const ESTIMATORS = [
  { id: 'raw', label: 'Raw inversion', short: 'raw' },
  { id: 'closest', label: 'Closest state', short: 'closest state' },
  { id: 'ml', label: 'Max likelihood', short: 'maximum likelihood' },
]

const ROTATION = { X: 'H', Y: 'S† then H', Z: 'nothing' }
const ANGLE_STEP = Math.PI / 24

const fmt = (v, d = 3) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`
const pct = (v) => `${(v * 100).toFixed(1)}%`
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
/** An angle on the slider's π/24 grid as a fraction of π: 0, π/3, 5π/12, 2π. */
function angle(v) {
  const k = Math.round(v / ANGLE_STEP)
  if (k === 0) return '0'
  const g = gcd(k, 24)
  const [num, den] = [k / g, 24 / g]
  return `${num === 1 ? '' : num}π${den === 1 ? '' : `/${den}`}`
}

/**
 * Trace distance and infidelity against shots on log axes, with a 1/√N guide
 * through the first distance point and a 1/N guide through the first
 * infidelity point, so the slopes can be read against both.
 */
function SweepChart({ points }) {
  const clip = useId()
  const W = 340
  const H = 190
  const pad = { l: 46, r: 12, t: 12, b: 34 }
  const xs = SWEEP_SHOTS.map(Math.log10)
  const ld = points.map((p) => Math.log10(Math.max(p.distance, 1e-6)))
  const lf = points.map((p) => Math.log10(Math.max(p.infidelity, 1e-6)))
  const gD = points.map((p) => Math.log10(points[0].distance * Math.sqrt(points[0].shots / p.shots)))
  const gF = points.map((p) => Math.log10(Math.max(points[0].infidelity, 1e-6) * (points[0].shots / p.shots)))
  const all = [...ld, ...lf, ...gD]
  const yMin = Math.floor(Math.min(...all) * 2) / 2
  const yMax = Math.ceil(Math.max(...all) * 2) / 2
  const X = (v) => pad.l + ((v - xs[0]) / (xs.at(-1) - xs[0])) * (W - pad.l - pad.r)
  // Not clamped: a guide that leaves the range is clipped at the plot edge,
  // so it never draws as a false flat line along the bottom.
  const Y = (v) => pad.t + ((yMax - v) / (yMax - yMin)) * (H - pad.t - pad.b)
  const path = (vals) => vals.map((v, i) => `${i ? 'L' : 'M'}${X(xs[i]).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')
  const yTicks = []
  for (let v = Math.ceil(yMin); v <= yMax + 1e-9; v += 1) yTicks.push(v)
  return (
    <svg className="tomo-sweep" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Trace distance and infidelity against shots per setting, on log axes, with one over root N and one over N guides">
      {yTicks.map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={Y(v)} y2={Y(v)} className="tomo-grid" />
          <text x={pad.l - 6} y={Y(v) + 3} textAnchor="end" className="tomo-axis">{v >= -3 ? String(Number((10 ** v).toPrecision(1))) : `1e${v}`}</text>
        </g>
      ))}
      {[16, 128, 1024, 4096].map((s) => (
        <text key={s} x={X(Math.log10(s))} y={H - pad.b + 14} textAnchor="middle" className="tomo-axis">{s}</text>
      ))}
      <text x={(W + pad.l) / 2} y={H - 4} textAnchor="middle" className="tomo-axis">shots per setting</text>
      <clipPath id={clip}><rect x={pad.l} y={pad.t - 4} width={W - pad.l - pad.r + 4} height={H - pad.t - pad.b + 8} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d={path(gD)} className="tomo-guide" />
        <path d={path(gF)} className="tomo-guide is-fast" />
        <path d={path(ld)} className="tomo-line" />
        <path d={path(lf)} className="tomo-line is-infid" />
        {ld.map((v, i) => <circle key={`d${i}`} cx={X(xs[i])} cy={Y(v)} r="3" className="tomo-dot" />)}
        {lf.map((v, i) => <rect key={`f${i}`} x={X(xs[i]) - 3} y={Y(v) - 3} width="6" height="6" className="tomo-dot is-infid" />)}
      </g>
    </svg>
  )
}

/** Signed bars, −1 to +1 from the centre, with the true value as a tick and an optional ±σ whisker. */
function SignedBars({ rows, scale = 1 }) {
  const at = (v) => 50 + Math.max(-50, Math.min(50, (v / scale) * 50))
  return (
    <ul className={`bell-corr tomo-bars${rows.some((r) => r.sigma !== undefined) ? ' has-err' : ''}`}>
      {rows.map((r) => (
        <li key={r.key}>
          <span className="bell-corr-label">{r.label}</span>
          <span className="bell-corr-track">
            <span
              className={`bell-corr-fill${r.value < 0 ? ' is-neg' : ''}`}
              style={{ width: `${Math.min(50, (Math.abs(r.value) / scale) * 50)}%`, [r.value < 0 ? 'right' : 'left']: '50%' }}
            />
            {r.sigma > 0 && (
              <span className="tomo-err" style={{ left: `${at(r.value - r.sigma)}%`, width: `${at(r.value + r.sigma) - at(r.value - r.sigma)}%` }} />
            )}
            {r.truth !== undefined && (
              <span className="tomo-truth" style={{ left: `${at(r.truth)}%` }} title={`True value ${fmt(r.truth)}`} />
            )}
          </span>
          <span className="bell-corr-val">
            {fmt(r.value)}{r.sigma !== undefined && <small> ±{r.sigma.toFixed(3)}</small>}
          </span>
        </li>
      ))}
    </ul>
  )
}

export default function TomographyLab() {
  const [stage, setStage] = useState('measure')
  const [targetId, setTargetId] = useState('tilted')
  const [theta, setTheta] = useState((5 * Math.PI) / 12)
  const [phi, setPhi] = useState((2 * Math.PI) / 3)
  const [shotIdx, setShotIdx] = useState(5)
  const [lambda, setLambda] = useState(0)
  const [readout, setReadout] = useState(0)
  const [run, setRun] = useState(null)
  const [setting, setSetting] = useState(null)
  const [estimator, setEstimator] = useState('raw')
  const [mitigate, setMitigate] = useState(false)
  const [sweep, setSweep] = useState(null)

  const target = useMemo(
    () => (targetId === 'custom' ? customTarget(theta, phi) : targetById(targetId)),
    [targetId, theta, phi],
  )
  const shots = SHOT_STEPS[shotIdx]
  const settings = settingLabels(target.n)
  const shownSetting = setting && settings.includes(setting) ? setting : settings[0]
  const rhoTrue = useMemo(() => depolarize(densityOf(target.psi), lambda), [target, lambda])

  // Any change to the device or the state throws the counts away. The sweep
  // runs on the noiseless device, so only a new state clears it. The analysis
  // settings (estimator, mitigation) only change how counts are read, so they
  // keep both.
  function changeDevice(fn, { clearSweep = false } = {}) {
    fn()
    setRun(null)
    if (clearSweep) setSweep(null)
  }

  function measure(overrides = {}) {
    const n = overrides.shots ?? shots
    setRun({ counts: measureAll(rhoTrue, { shots: n, readout }), shots: n, readout })
  }

  function runSweep(est = estimator) {
    const used = est === 'raw' ? 'closest' : est
    setSweep({ points: shotSweep(target, { estimator: used }), estimator: used })
  }

  const est = useMemo(() => {
    if (!run) return null
    const r = mitigate ? run.readout : 0
    const E = pauliExpectations(run.counts, target.n, { mitigateReadout: r })
    const sigma = pauliStandardErrors(run.counts, target.n, { mitigateReadout: r })
    const raw = linearInversion(E, target.n)
    const closest = makePhysical(raw)
    const ml = estimator === 'ml' ? maximumLikelihood(run.counts, target.n, { readout: r }) : null
    const rho = estimator === 'ml' ? ml : estimator === 'closest' ? closest : raw
    return {
      E,
      sigma,
      raw,
      rho,
      rawF: fidelityToPure(raw, target.psi),
      closestF: fidelityToPure(closest, target.psi),
      rawEig: eigenvalues(raw),
      eig: eigenvalues(rho),
      F: fidelityToPure(rho, target.psi),
      D: traceDistance(rho, rhoTrue),
      purity: purity(rho),
    }
  }, [run, target, mitigate, estimator, rhoTrue])

  const idealE = useMemo(() => exactExpectations(densityOf(target.psi)), [target])
  const model = predictedFidelity(target.psi, { lambda, readout, mitigate })
  const negative = est ? Math.min(...est.rawEig) < -1e-9 : false
  const physical = estimator !== 'raw'
  const noisy = lambda > 0 || readout > 0
  const slopes = useMemo(
    () => (sweep ? { d: logSlope(sweep.points, 'distance'), f: logSlope(sweep.points, 'infidelity') } : null),
    [sweep],
  )

  // ── The coach: one next action, read off the current state ──────────────
  const coach = useMemo(() => {
    if (!run) {
      return { text: `Press Run to measure all ${settings.length} settings, ${shots.toLocaleString()} shots each. A setting says which of X, Y or Z to read on each qubit. The device turns the qubits first, then reads 0 or 1.` }
    }
    if (stage === 'measure') {
      return {
        text: target.n === 1
          ? 'Three settings give three averages: ⟨X⟩, ⟨Y⟩ and ⟨Z⟩. Click a setting to see its counts, then rebuild the state.'
          : 'Nine settings give fifteen averages, because each setting also tells you about each qubit on its own. Rebuild the state next.',
        jump: 'reconstruct',
      }
    }
    if (stage === 'reconstruct') {
      if (!physical && negative) {
        return {
          text: `The smallest eigenvalue is ${fmt(Math.min(...est.rawEig), 4)}. An eigenvalue here is a probability, and a probability cannot be negative, so this estimate is not a real state. Repair it.`,
          cta: { label: 'Repair to the closest state', do: 'closest' },
        }
      }
      if (!physical) {
        return {
          text: `Every eigenvalue is 0 or more this time. That can happen with ${shots.toLocaleString()} shots. Measure again with 64 shots per setting and look for a negative one.`,
          cta: { label: 'Run with 64 shots', do: 'fewshots' },
        }
      }
      if (estimator === 'closest') {
        return {
          text: `The closest state has fidelity ${est.F.toFixed(4)}. It treats every average as equally uncertain. But an average read as exactly ±1 has no spread at all. Maximum likelihood uses the counts themselves.`,
          cta: { label: 'Use maximum likelihood', do: 'ml' },
        }
      }
      return { text: `Maximum likelihood gives fidelity ${est.F.toFixed(4)}, against ${est.closestF.toFixed(4)} for the closest state. Next, see how the error shrinks as you take more shots.`, jump: 'score' }
    }
    if (!sweep && !noisy) {
      return {
        text: `Run the sweep. It repeats the whole measurement at nine shot counts, 24 times each, with no noise, using the ${physical ? ESTIMATORS.find((e) => e.id === estimator).short : 'closest state'} repair.`,
        cta: { label: 'Run the sweep', do: 'sweep' },
      }
    }
    if (sweep && !noisy) {
      const other = sweep.estimator === 'ml' ? 'closest' : 'ml'
      const fast = slopes.f < -0.8
      const rootN = Math.abs(slopes.d + 0.5) < 0.15
      return {
        text: `The trace distance falls with slope ${fmt(slopes.d, 2)}, ${rootN ? 'so as 1/√N' : 'against −0.5 for 1/√N'}. The infidelity falls with slope ${fmt(slopes.f, 2)}, ${fast ? 'close to 1/N' : slopes.f > -0.65 ? 'also close to 1/√N' : 'between 1/√N and 1/N'}. ${other === 'ml' ? 'Sweep again with maximum likelihood and compare.' : 'Then put the state on a noisy device, as in code step 5.'}`,
        cta: other === 'ml'
          ? { label: 'Sweep with maximum likelihood', do: 'mlsweep' }
          : { label: 'Use λ = 2%, r = 3%', do: 'noise' },
      }
    }
    if (readout > 0 && !mitigate) {
      return {
        text: `Fidelity ${est.F.toFixed(4)}, and the model predicts ${model.toFixed(4)}. Part of the loss comes from misread bits, not from the state. That part can be undone.`,
        cta: { label: 'Mitigate the readout', do: 'mitigate' },
      }
    }
    return {
      text: `Fidelity ${est.F.toFixed(4)} against a model of ${model.toFixed(4)}. What is left is the error in the state itself, and no readout fix can remove that. Try Ψ− or your own qubit, or lower the shots and watch the results spread.`,
    }
  }, [run, stage, settings.length, shots, target, physical, negative, est, sweep, slopes, noisy, readout, mitigate, model, estimator])

  function runCoach(cta) {
    if (cta.do === 'closest') setEstimator('closest')
    else if (cta.do === 'ml') setEstimator('ml')
    else if (cta.do === 'fewshots') { setShotIdx(2); measure({ shots: 64 }) }
    else if (cta.do === 'sweep') runSweep()
    else if (cta.do === 'mlsweep') { setEstimator('ml'); runSweep('ml') }
    else if (cta.do === 'noise') {
      // Code step 5 runs this device on Φ+, so a one-qubit state moves there.
      if (target.n === 1) { setTargetId('phiplus'); setSetting(null); setSweep(null) }
      setLambda(0.02)
      setReadout(0.03)
      setMitigate(false)
      setRun(null)
    }
    else if (cta.do === 'mitigate') setMitigate(true)
  }

  const stageDone = {
    measure: !!run,
    reconstruct: !!run && physical,
    score: !!sweep,
  }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    negative: !!est && negative,
    sweep: !!sweep,
  })

  const shownCounts = run?.counts[shownSetting]
  // Bars stop at 1.2 times the tallest, so its count fits above it.
  const maxCount = (shownCounts ? Math.max(1, ...shownCounts) : 1) * 1.2

  const announcement = est
    ? `Fidelity ${est.F.toFixed(4)}, trace distance ${est.D.toFixed(4)}, smallest eigenvalue ${est.eig.at(-1).toFixed(4)}.`
    : ''

  const pauliRows = est
    ? pauliLabels(target.n).slice(1).map((l) => ({ key: l, label: `⟨${l}⟩`, value: est.E[l], sigma: est.sigma[l], truth: idealE[l] }))
    : []
  const visibleRows = target.n === 1 ? pauliRows : pauliRows.filter((r) => Math.abs(r.truth) > 1e-9 || Math.abs(r.value) > 0.15)
  const estName = ESTIMATORS.find((e) => e.id === estimator).short

  return (
    <div className="qrng-lab tomo-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><ScanLine size={14} /> Rebuilding a state from counts</span>
          <span className="qrng-lamps">
            <span className={`qrng-lamp is-${noisy ? 'warn' : 'ok'}`}>
              <span className="qrng-lamp-dot" /> {noisy ? 'Noisy device' : 'No noise'}
            </span>
            <span className="sr-only" role="status">{announcement}</span>
            {est && (
              <span className={`qrng-lamp is-${negative && !physical ? 'warn' : 'ok'}`}>
                <span className="qrng-lamp-dot" /> {negative && !physical ? 'Not a state' : `Match ${est.F.toFixed(3)}`}
              </span>
            )}
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> work out the state <strong>{target.name}</strong> from measurement
            counts alone. Then repair the estimate so it is a real state, and predict how far a noisy
            device ends up from the target.
          </span>
        </p>

        {stage === 'measure' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Settings measured</span>
              <span className="qrng-readout-value">{run ? `${settings.length}/${settings.length}` : `0/${settings.length}`}</span>
              <span className="qrng-readout-meta">
                {run ? <>settings · {(run.shots * settings.length).toLocaleString()} shots in all</> : 'No settings run yet'}
              </span>
            </div>
            <div className="qrng-histogram">
              <div className="qrng-hist-head">
                <span className="qrng-screen-label">Counts for setting {shownSetting} (gates before the reading: {[...shownSetting].map((b) => ROTATION[b]).join(' and ')})</span>
              </div>
              <div className="tomo-chips" role="group" aria-label="Choose a setting to show">
                {settings.map((s) => (
                  <button key={s} type="button" className={`tomo-chip${s === shownSetting ? ' is-on' : ''}`} aria-pressed={s === shownSetting} onClick={() => setSetting(s)}>{s}</button>
                ))}
              </div>
              <div className="qrng-bars" style={{ '--_bars': 2 ** target.n }}>
                {Array.from({ length: 2 ** target.n }, (_, i) => {
                  const c = shownCounts?.[i] || 0
                  const label = outcomeLabel(i, target.n)
                  return (
                    <div key={label} className={`qrng-bar-col${c === 0 ? ' is-empty' : ''}`} title={`${label}: ${c} shots`}>
                      <div className="qrng-bar-track">
                        {c > 0 && <span className="qrng-bar-count">{c.toLocaleString()}</span>}
                        <div className="qrng-bar-fill" style={{ height: `${(c / maxCount) * 100}%` }} />
                      </div>
                      <span className="qrng-bar-label">{label}</span>
                    </div>
                  )
                })}
              </div>
              <span className="qrng-screen-hint">
                {run ? `Each bar is how many shots gave that result. Bits are written as Qiskit writes them: the left bit is q${target.n - 1}${target.n === 2 ? ', the right bit q0' : ''}.` : 'Run to fill this chart.'}
              </span>
            </div>
          </div>
        )}

        {stage === 'reconstruct' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Smallest eigenvalue</span>
              <span className={`qrng-readout-value${est && est.eig.at(-1) < -1e-9 ? ' tomo-bad' : ''}`}>{est ? fmt(est.eig.at(-1), 4) : '--'}</span>
              <span className="qrng-readout-meta">
                {est ? <>{estName} · fidelity F = {est.F.toFixed(4)}</> : 'Run first'}
              </span>
            </div>
            <div className="tomo-eigs">
              <span className="qrng-screen-label">Eigenvalues of the estimate</span>
              {est
                ? <SignedBars rows={est.eig.map((v, i) => ({ key: i, label: `λ${i + 1}`, value: v }))} />
                : <p className="bell-corr-empty">Run the settings to rebuild the state.</p>}
              <span className="qrng-screen-hint">
                The eigenvalues of a state are probabilities, so each one must lie from 0 to 1 and they must add to 1. A bar to the left of the centre line is a probability below zero, which no real state has.
              </span>
            </div>
          </div>
        )}

        {stage === 'score' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Match to {target.name} (fidelity)</span>
              <span className="qrng-readout-value">{est ? est.F.toFixed(3) : '--'}</span>
              <span className="qrng-readout-meta">
                model {model.toFixed(4)}{est ? <> · distance from the state the device made {est.D.toFixed(4)}</> : ''}
              </span>
            </div>
            <div className="tomo-sweep-wrap">
              <span className="qrng-screen-label">
                Error against shots{sweep ? `, ${sweep.estimator === 'ml' ? 'maximum likelihood' : 'closest state'}` : ''}
              </span>
              {sweep ? (
                <>
                  <SweepChart points={sweep.points} />
                  <ul className="tomo-legend">
                    <li><span className="tomo-key" /> trace distance (how far off the estimate is), slope {fmt(slopes.d, 2)}</li>
                    <li><span className="tomo-key is-infid" /> infidelity 1 − F, slope {fmt(slopes.f, 2)}</li>
                    <li><span className="tomo-key is-guide" /> dashed guides: 1/√N (slope −0.5) and 1/N (slope −1)</li>
                  </ul>
                </>
              ) : <p className="bell-corr-empty">Run the sweep to draw this chart.</p>}
            </div>
          </div>
        )}

        <div className="qrng-transport">
          <label className="qrng-shots">
            <span>Shots per setting <strong>{shots.toLocaleString()}</strong></span>
            <input
              type="range" min={0} max={SHOT_STEPS.length - 1} step={1} value={shotIdx}
              aria-valuetext={`${shots.toLocaleString()} shots per setting`}
              onChange={(e) => changeDevice(() => setShotIdx(Number(e.target.value)))}
            />
          </label>
          <div className="qrng-control-btns">
            {stage === 'score' && (
              <button type="button" className="qrng-btn-ghost" onClick={() => runSweep()}>
                <LineChart size={15} /> Sweep
              </button>
            )}
            <button type="button" className="qrng-btn-primary" onClick={() => measure()}>
              <Dices size={16} /> Run {settings.length} settings
            </button>
            <button
              type="button" className="qrng-btn-ghost qrng-btn-icon"
              onClick={() => { setRun(null); setSweep(null) }}
              disabled={!run && !sweep} aria-label="Clear results" title="Clear results"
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
              {st.id === 'measure' && <span className="qrng-rail-note">{target.name}</span>}
              {st.id === 'reconstruct' && est && <span className="qrng-rail-note">{physical ? estName : negative ? 'not a state' : 'raw'}</span>}
              {st.id === 'score' && est && <span className="qrng-rail-note">F {est.F.toFixed(3)}</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'measure' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">State</span>
                <span className="qrng-stage-note">The bench makes this state fresh for every shot. You only see the counts.</span>
              </header>
              <div className="qrng-source-grid tomo-targets">
                {[...TARGETS, customTarget(theta, phi)].map((t) => (
                  <button
                    key={t.id} type="button"
                    className={`qrng-source${t.id === targetId ? ' is-on' : ''}`}
                    aria-pressed={t.id === targetId}
                    onClick={() => changeDevice(() => { setTargetId(t.id); setSetting(null) }, { clearSweep: true })}
                  >
                    <span className="qrng-source-title">{t.name} <small>{t.n === 1 ? '1 qubit' : '2 qubits'}</small></span>
                    <span className="qrng-source-blurb">{t.blurb}</span>
                  </button>
                ))}
              </div>
              {targetId === 'custom' && (
                <div className="tomo-device">
                  <label className="qrng-shots">
                    <span>θ = <strong>{angle(theta)}</strong>
                      <span className="qrng-shots-sub"> tilt from |0⟩: ⟨Z⟩ = cos θ = {fmt(Math.cos(theta))}</span></span>
                    <input type="range" min={0} max={Math.PI} step={ANGLE_STEP} value={theta} aria-label="Polar angle theta" aria-valuetext={angle(theta)}
                      onChange={(e) => { const v = Number(e.target.value); changeDevice(() => setTheta(v), { clearSweep: true }) }} />
                  </label>
                  <label className="qrng-shots">
                    <span>φ = <strong>{angle(phi)}</strong>
                      <span className="qrng-shots-sub"> phase: a Z reading cannot see it</span></span>
                    <input type="range" min={0} max={2 * Math.PI - ANGLE_STEP} step={ANGLE_STEP} value={phi} aria-label="Phase phi" aria-valuetext={angle(phi)}
                      onChange={(e) => { const v = Number(e.target.value); changeDevice(() => setPhi(v), { clearSweep: true }) }} />
                  </label>
                </div>
              )}

              <header className="qrng-stage-head">
                <span className="qrng-register-title">Device</span>
                <span className="qrng-stage-note">The same model as code step 5.</span>
              </header>
              <div className="tomo-device">
                <label className="qrng-shots">
                  <span><Gauge size={13} /> State error λ: <strong>{pct(lambda)}</strong>
                    <span className="qrng-shots-sub"> chance that a shot gets random noise in place of the state</span></span>
                  <input type="range" min={0} max={0.2} step={0.01} value={lambda} aria-valuetext={`${pct(lambda)} state error`}
                    onChange={(e) => { const v = Number(e.target.value); changeDevice(() => setLambda(v)) }} />
                </label>
                <label className="qrng-shots">
                  <span><Gauge size={13} /> Readout error r: <strong>{pct(readout)}</strong>
                    <span className="qrng-shots-sub"> chance that a bit is read wrongly</span></span>
                  <input type="range" min={0} max={0.15} step={0.01} value={readout} aria-valuetext={`${pct(readout)} readout error`}
                    onChange={(e) => { const v = Number(e.target.value); changeDevice(() => setReadout(v)) }} />
                </label>
              </div>
              <p className="qrng-fault-hint">
                A device can only read Z (0 or 1). To read X it applies an H gate first. To read Y it applies S† and then H.
                {target.n === 2 && ' With two qubits, each of the nine settings picks one of these for each qubit.'}
              </p>
            </section>
          )}

          {stage === 'reconstruct' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Averages (expectation values)</span>
                <span className="qrng-stage-note">
                  {target.n === 1
                    ? 'For each setting, ⟨P⟩ = (N0 − N1)/N: the count of 0s minus the count of 1s, over the shots. The tick marks the true value. The thin bar is ±1 standard error.'
                    : 'Shown: the averages that are not zero for the target, and any estimate above 0.15. The tick marks the true value. The thin bar is ±1 standard error.'}
                </span>
              </header>
              {est ? <SignedBars rows={visibleRows} /> : <p className="qrng-inert"><Sigma size={14} /> Run the settings first.</p>}
              <p className="qrng-fault-hint">
                One standard error is √((1 − ⟨P⟩²)/N). That is at most 1/√N = {(1 / Math.sqrt(shots)).toFixed(3)} here, and 0 for
                an average read as exactly ±1. The raw estimate (linear inversion) simply adds the averages up:
                ρ = (1/{2 ** target.n}) Σ ⟨P⟩ P. Nothing in that sum stops the errors from pushing an eigenvalue below zero.
              </p>
              <div className="tomo-estimators" role="group" aria-label="Estimator">
                <span className="qrng-register-title"><Wrench size={13} /> How to build the estimate</span>
                <div className="tomo-chips">
                  {ESTIMATORS.map((e) => (
                    <button key={e.id} type="button" className={`tomo-chip${estimator === e.id ? ' is-on' : ''}`}
                      aria-pressed={estimator === e.id} onClick={() => setEstimator(e.id)}>{e.label}</button>
                  ))}
                </div>
              </div>
              <p className="qrng-alpha-note">
                {estimator === 'raw' && 'Raw inversion is the sum above with no repair. When it is not a real state its fidelity can come out above 1, so the number cannot be trusted.'}
                {estimator === 'closest' && 'The closest state sets the negative eigenvalues to 0 and takes the same total off the others, so they still add to 1. It assumes every average is equally uncertain.'}
                {estimator === 'ml' && 'Maximum likelihood finds the real state that makes your counts most likely (Hradil\'s method, repeating ρ → RρR). It knows that an average read as exactly ±1 has almost no spread.'}
              </p>
              {est && (
                <p className="qrng-alpha-note">
                  Fidelity: raw {est.rawF.toFixed(4)} · closest state {est.closestF.toFixed(4)}
                  {estimator === 'ml' && <> · maximum likelihood {est.F.toFixed(4)}</>}
                </p>
              )}
            </section>
          )}

          {stage === 'score' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Scores</span>
                <span className="qrng-stage-note">Fidelity compares the estimate with the target (1 is a perfect match). Trace distance compares it with the state the device really made (0 is a perfect match).</span>
              </header>
              {est ? (
                <dl className="tomo-scores">
                  <div><dt>Fidelity to {target.name}</dt><dd>{est.F.toFixed(4)}</dd></div>
                  <div><dt>Model prediction</dt><dd>{model.toFixed(4)}</dd></div>
                  <div><dt>Trace distance from the state the device made</dt><dd>{est.D.toFixed(4)}</dd></div>
                  <div><dt>Purity Tr ρ² (1 means no noise mixed in)</dt><dd>{est.purity.toFixed(4)}</dd></div>
                </dl>
              ) : <p className="qrng-inert"><Sigma size={14} /> Run the settings first.</p>}
              <label className="tomo-switch">
                <input type="checkbox" checked={mitigate} onChange={(e) => setMitigate(e.target.checked)} disabled={readout === 0} />
                Undo the readout error: divide each ⟨P⟩ by (1 − 2r)^w, where w is the number of letters that are not I. This makes its error bar wider by the same factor.
              </label>
              <p className="qrng-alpha-note">
                The model is F = (1/d)[1 + (1 − λ) Σ (1 − 2r)^w ⟨P⟩²], summed over the target&apos;s Paulis.
                For Φ+ at λ = 2% and r = 3% it gives 0.8994, and 0.985 with the readout undone. The model leaves out
                the scatter from a limited number of shots, and every error but these two. A real device also has
                imperfect gates before the reading, and it reads a 1 as 0 more often than a 0 as 1.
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
