import { useMemo, useState } from 'react'
import {
  Dices, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check, Target, Magnet, Sigma, Gauge, Crosshair,
} from 'lucide-react'
import {
  ramseyP, fringeScan, fitField, scanTaus, sensitivity, bestWait, echoPhase, echoPeak,
  echoT2, echoContrast, recoverAmplitude, readoutSigmaR, TYPICAL_PHOTONS, binomial, errorBar, seededRng, fmtEta,
} from '../../lib/quantum/magnetometer.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the Ramsey magnetometer project, the capstone of
// the Quantum Sensing course. Three modules:
//
//   1. **Fringe**: set a field, T2*, contrast and shots; measure a seeded
//      fringe scan (P against the wait τ, 30 waits from 0.1 to 3 µs, as code
//      step 5) and fit the field by a χ² grid search.
//   2. **Wait time**: sensitivity η against τ with the optimum marked, an
//      dead time per shot (t_dead in the brief), and a switch for photon-counting readout (σR).
//   3. **Echo**: a Hahn echo in an AC field b·sin(2πft); the response against
//      f with its peak at 0.93/τ, and the amplitude recovered from counts.
//
// Numerics live in lib/quantum/magnetometer.js, in the code track's units
// (µT, µs, MHz), so a number read here is the number the code prints.

const SHOT_STEPS = [50, 100, 200, 500, 1000, 2000, 5000]
const ECHO_SHOTS = 20000
const FIT_MAX = 60

const STAGES = [
  { id: 'fringe', label: 'Fringe' },
  { id: 'wait', label: 'Wait time' },
  { id: 'echo', label: 'Echo' },
]

const W = 340
const H = 180
const PAD = { l: 42, r: 12, t: 12, b: 34 }
const svgStyle = { display: 'block', margin: '0 auto', width: '100%', maxWidth: 420, height: 'auto' }

const scaleX = (lo, hi) => (v) => PAD.l + ((v - lo) / (hi - lo)) * (W - PAD.l - PAD.r)
const scaleY = (lo, hi) => (v) => PAD.t + ((hi - v) / (hi - lo)) * (H - PAD.t - PAD.b)
/** A sensitivity in T/√Hz as a bare number of nT/√Hz, for the big readout. */
const nT = (eta) => { const v = eta * 1e9; return v >= 100 ? v.toFixed(0) : v.toFixed(2) }
const pathOf = (pts, X, Y) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ')

/** P against τ: the dephased model dashed, measured points with error bars, the fit solid. */
function FringeChart({ b, t2Star, c0, points, fit }) {
  const tauMax = 3
  const X = scaleX(0, tauMax)
  const Y = scaleY(0, 1)
  const curve = (field) => Array.from({ length: 241 }, (_, i) => {
    const tau = (tauMax * i) / 240
    return [tau, ramseyP(field, tau, { t2Star, c0 })]
  })
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img" aria-label="Probability of reading 1 against the wait time, with measured points and the fitted fringe">
      {[0, 0.5, 1].map((v) => (
        <g key={v}>
          <line x1={PAD.l} x2={W - PAD.r} y1={Y(v)} y2={Y(v)} className="tomo-grid" />
          <text x={PAD.l - 6} y={Y(v) + 3} textAnchor="end" className="tomo-axis">{v}</text>
        </g>
      ))}
      {[0, 1, 2, 3].map((v) => <text key={v} x={X(v)} y={H - PAD.b + 14} textAnchor="middle" className="tomo-axis">{v}</text>)}
      <text x={(W + PAD.l) / 2} y={H - 4} textAnchor="middle" className="tomo-axis">wait time τ (µs)</text>
      <text x={12} y={(H - PAD.b) / 2} textAnchor="middle" className="tomo-axis" transform={`rotate(-90 12 ${(H - PAD.b) / 2})`}>P(1)</text>
      <path d={pathOf(curve(b), X, Y)} className="tomo-guide" />
      {fit && <path d={pathOf(curve(fit.b), X, Y)} className="tomo-line" />}
      {points && points.map((p) => (
        <g key={p.tau}>
          <line x1={X(p.tau)} x2={X(p.tau)} y1={Y(Math.min(1, p.pHat + p.err))} y2={Y(Math.max(0, p.pHat - p.err))} stroke="var(--text-secondary)" strokeWidth="1" />
          <circle cx={X(p.tau)} cy={Y(p.pHat)} r="2.6" className="tomo-dot" />
        </g>
      ))}
    </svg>
  )
}

/** η against τ on a log axis, the optimum and the chosen wait marked. */
function WaitChart({ opts, tau, best }) {
  const tauMax = Math.max(3, 2.5 * opts.t2Star)
  const pts = Array.from({ length: 200 }, (_, i) => {
    const t = 0.05 + ((tauMax - 0.05) * i) / 199
    return [t, Math.log10(sensitivity(t, opts))]
  })
  const lo = Math.floor(Math.log10(best.eta) * 2) / 2
  const hi = lo + 2
  const X = scaleX(0, tauMax)
  const Y = scaleY(lo, hi)
  const clipped = pts.filter(([, y]) => y <= hi)
  const ticks = []
  for (let v = lo; v <= hi + 1e-9; v += 0.5) ticks.push(v)
  const cur = Math.log10(sensitivity(tau, opts))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img" aria-label="Sensitivity against wait time on a log axis, with the best wait marked">
      {ticks.map((v) => (
        <g key={v}>
          <line x1={PAD.l} x2={W - PAD.r} y1={Y(v)} y2={Y(v)} className="tomo-grid" />
          <text x={PAD.l - 6} y={Y(v) + 3} textAnchor="end" className="tomo-axis">{Number((10 ** v * 1e9).toPrecision(2))}</text>
        </g>
      ))}
      {Array.from({ length: Math.floor(tauMax) + 1 }, (_, v) => <text key={v} x={X(v)} y={H - PAD.b + 14} textAnchor="middle" className="tomo-axis">{v}</text>)}
      <text x={(W + PAD.l) / 2} y={H - 4} textAnchor="middle" className="tomo-axis">wait time τ (µs); sensitivity in nT/√Hz</text>
      <path d={pathOf(clipped, X, Y)} className="tomo-line" />
      <line x1={X(tau)} x2={X(tau)} y1={PAD.t} y2={H - PAD.b} stroke="var(--accent)" strokeWidth="1.2" strokeDasharray="3 3" />
      {cur <= hi && <circle cx={X(tau)} cy={Y(cur)} r="3.5" fill="var(--accent)" />}
      <circle cx={X(best.tau)} cy={Y(Math.log10(best.eta))} r="4.5" fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />
      <text x={X(best.tau)} y={Y(Math.log10(best.eta)) + 16} textAnchor="middle" className="tomo-axis">best</text>
    </svg>
  )
}

/** Echo phase against the AC frequency, the peak and the chosen frequency marked. */
function EchoChart({ b, f, tau, peak }) {
  const fMax = 3 / tau
  const pts = Array.from({ length: 301 }, (_, i) => {
    const ff = (fMax * i) / 300
    return [ff, Math.abs(echoPhase(b, ff, tau))]
  })
  const top = Math.max(0.5, Math.ceil(peak.phasePerUT * b * 2) / 2)
  const X = scaleX(0, fMax)
  const Y = scaleY(0, top)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img" aria-label="Echo phase against the frequency of the AC field, peaking just below one over the echo length">
      {[0, top / 2, top].map((v) => (
        <g key={v}>
          <line x1={PAD.l} x2={W - PAD.r} y1={Y(v)} y2={Y(v)} className="tomo-grid" />
          <text x={PAD.l - 6} y={Y(v) + 3} textAnchor="end" className="tomo-axis">{v.toFixed(2)}</text>
        </g>
      ))}
      {[1, 2, 3].map((k) => <text key={k} x={X(k / tau)} y={H - PAD.b + 14} textAnchor="middle" className="tomo-axis">{k}/τ</text>)}
      <text x={(W + PAD.l) / 2} y={H - 4} textAnchor="middle" className="tomo-axis">frequency of the field; phase in rad</text>
      <path d={pathOf(pts, X, Y)} className="tomo-line" />
      <line x1={X(f)} x2={X(f)} y1={PAD.t} y2={H - PAD.b} stroke="var(--accent)" strokeWidth="1.2" strokeDasharray="3 3" />
      <circle cx={X(f)} cy={Y(Math.min(top, Math.abs(echoPhase(b, f, tau))))} r="3.5" fill="var(--accent)" />
      <circle cx={X(peak.f)} cy={Y(peak.phasePerUT * b)} r="4.5" fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />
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

export default function MagnetometerLab() {
  const [stage, setStage] = useState('fringe')
  const [field, setField] = useState(17.3)
  const [t2Star, setT2Star] = useState(2)
  const [c0, setC0] = useState(1)
  const [shotIdx, setShotIdx] = useState(3)
  const [seed, setSeed] = useState(21)
  const [points, setPoints] = useState(null)
  const [fit, setFit] = useState(null)
  const [tau, setTau] = useState(0.5)
  const [tDead, setTDead] = useState(2)
  const [photons, setPhotons] = useState(false)
  const [acField, setAcField] = useState(1.2)
  const [acFreq, setAcFreq] = useState(0.05)
  const [echoTau, setEchoTau] = useState(10)
  const [echoRun, setEchoRun] = useState(null)

  const shots = SHOT_STEPS[shotIdx]

  // A new field, coherence, contrast or shot count makes the scan stale.
  function changeFringe(fn) { fn(); setPoints(null); setFit(null) }
  function changeEcho(fn) { fn(); setEchoRun(null) }
  // T2* sets the echo's T2 (30 T2*) as well, so it makes both results stale.
  function changeT2Star(v) { setT2Star(v); setPoints(null); setFit(null); setEchoRun(null) }

  function measure() {
    const next = seed + 1
    setSeed(next)
    setPoints(fringeScan({ b: field, t2Star, c0, shots, seed: next, taus: scanTaus() }))
    setFit(null)
  }
  function doFit() {
    if (points) setFit(fitField(points, { t2Star, c0, shots, bMax: FIT_MAX }))
  }

  const sigmaR = readoutSigmaR(TYPICAL_PHOTONS.a0, TYPICAL_PHOTONS.a1)
  // magnetometer.js names the dead time `overhead`; the reader sees t_dead, as in the Ramsey lesson.
  const waitOpts = useMemo(() => ({ t2Star, overhead: tDead, c0, sigmaR: photons ? sigmaR : 1 }), [t2Star, tDead, c0, photons, sigmaR])
  const best = useMemo(() => bestWait(waitOpts), [waitOpts])
  const etaNow = sensitivity(tau, waitOpts)

  const peak = useMemo(() => echoPeak(echoTau), [echoTau])
  const t2 = echoT2(t2Star)
  const echoC = echoContrast(echoTau, t2)
  const echoPh = Math.abs(echoPhase(acField, acFreq, echoTau))
  const echoTrueP = (1 - echoC * Math.cos(echoPh)) / 2

  function measureEcho() {
    const next = seed + 1
    setSeed(next)
    const pHat = binomial(seededRng(next), ECHO_SHOTS, echoTrueP) / ECHO_SHOTS
    const bHat = recoverAmplitude(pHat, { fMHz: acFreq, tauUs: echoTau, C: echoC })
    const per = Math.abs(echoPhase(1, acFreq, echoTau))
    const slope = (echoC / 2) * Math.abs(Math.sin(echoPh)) * per
    setEchoRun({ pHat, bHat, err: slope > 0 ? errorBar(pHat, ECHO_SHOTS) / slope : Infinity, folded: echoPh > Math.PI })
  }

  const offBy = fit ? Math.abs(fit.b - field) / fit.sigma : null
  const atBest = Math.abs(tau - best.tau) < 0.02

  // ── The coach: one next action, read off the current state ──────────────
  const coach = useMemo(() => {
    if (stage === 'fringe') {
      if (!points) return { text: `Press Measure. The bench tries 30 wait times from 0.1 to 3 µs, ${shots.toLocaleString()} shots each. Each point is the share of shots that read 1.`, cta: { label: 'Measure the fringe', do: 'measure' } }
      if (!fit) return { text: 'The bar on each point is its uncertainty, √(p(1 − p)/N). The dashed curve is the truth, which a real experiment never sees. Fit the field from the points alone.', cta: { label: 'Fit the field', do: 'fit' } }
      return {
        text: `The fit gives ${fit.b.toFixed(3)} ± ${fit.sigma.toFixed(3)} µT. The true field is ${field.toFixed(1)} µT, which is ${offBy.toFixed(2)} sigma (error bars) away.${offBy > 2 ? ' A miss beyond 2 sigma happens in about 1 run in 20. Measure again to see a fresh scan.' : ''} Lower T2* or the shots and watch the uncertainty grow. Next, find the single best wait time.`,
        jump: 'wait',
      }
    }
    if (stage === 'wait') {
      if (!atBest) return { text: `At τ = ${tau.toFixed(2)} µs the sensitivity is ${fmtEta(etaNow)}. The best wait is ${best.tau.toFixed(3)} µs, where it is ${fmtEta(best.eta)}.`, cta: { label: 'Go to the best wait', do: 'best' } }
      if (!photons) return { text: `${fmtEta(best.eta)} at ${best.tau.toFixed(3)} µs assumes every reading is perfect. A real NV is read by its light, and it gives only a few hundredths of a photon per shot. Count photons instead.`, cta: { label: 'Count photons', do: 'photons' } }
      return { text: `Photon counting costs a factor of σR = ${sigmaR.toFixed(1)}: one NV gives ${fmtEta(best.eta)}. The best wait did not move, because σR makes every wait worse by the same factor. Next, a field that oscillates.`, jump: 'echo' }
    }
    if (Math.abs(acFreq - peak.f) > 0.002 && !echoRun) {
      return { text: `At ${acFreq.toFixed(3)} MHz the echo picks up ${echoPh.toFixed(3)} rad of phase. A steady field would give 0. The response peaks at ${peak.fTimesTau.toFixed(2)}/τ = ${peak.f.toFixed(4)} MHz.`, cta: { label: 'Tune to the peak', do: 'peak' } }
    }
    if (!echoRun) return { text: `${echoPh.toFixed(3)} rad of phase and contrast ${echoC.toFixed(4)} (echo T2 = ${t2.toFixed(0)} µs). Measure ${ECHO_SHOTS.toLocaleString()} shots and work out the field strength b.`, cta: { label: 'Measure the echo', do: 'echo' } }
    if (echoRun.folded) return { text: 'The phase went past π (half a turn). Beyond that, two different fields give the same reading, so the answer is wrong. Lower the field or shorten the echo.' }
    return { text: `Recovered b = ${echoRun.bHat.toFixed(4)} ± ${echoRun.err.toFixed(4)} µT. The true value is ${acField.toFixed(2)} µT. Lengthen the echo: the peak moves to a lower frequency and grows. A longer echo is more sensitive, but to a narrower range of frequencies.` }
  }, [stage, points, fit, shots, field, offBy, atBest, tau, etaNow, best, photons, sigmaR, acFreq, peak, echoRun, echoPh, echoC, t2, acField])

  function runCoach(cta) {
    if (cta.do === 'measure') measure()
    else if (cta.do === 'fit') doFit()
    else if (cta.do === 'best') setTau(Math.round(best.tau * 1000) / 1000)
    else if (cta.do === 'photons') setPhotons(true)
    else if (cta.do === 'peak') changeEcho(() => setAcFreq(Math.round(peak.f * 10000) / 10000))
    else if (cta.do === 'echo') measureEcho()
  }

  const stageDone = { fringe: !!fit, wait: atBest && photons, echo: !!echoRun && !echoRun.folded }

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    fit: !!fit,
    echo: !!echoRun && !echoRun.folded,
  })
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  const announcement = stage === 'fringe' && fit
    ? `Fitted field ${fit.b.toFixed(3)} plus or minus ${fit.sigma.toFixed(3)} microtesla.`
    : stage === 'wait' ? `Sensitivity ${fmtEta(etaNow)} at ${tau.toFixed(2)} microseconds.`
      : stage === 'echo' && echoRun ? `Recovered amplitude ${echoRun.bHat.toFixed(4)} microtesla.` : ''

  return (
    <div className="qrng-lab tomo-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Magnet size={14} /> Diamond spin magnetometer</span>
          <span className="qrng-lamps">
            <span className={`qrng-lamp is-${stage === 'echo' ? 'busy' : 'ok'}`}>
              <span className="qrng-lamp-dot" /> {stage === 'echo' ? 'Echo sequence' : 'Ramsey sequence'}
            </span>
            <span className="sr-only" role="status">{announcement}</span>
            {fit && (
              <span className={`qrng-lamp is-${offBy <= 2 ? 'ok' : 'warn'}`}>
                <span className="qrng-lamp-dot" /> B = {fit.b.toFixed(2)} µT
              </span>
            )}
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> measure a magnetic field with one spin in diamond (an NV centre). Fit the
            field from noisy data, find the wait time that measures it fastest, and catch a field that
            oscillates by using an echo.
          </span>
        </p>

        {stage === 'fringe' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Fitted field</span>
              <span className="qrng-readout-value">{fit ? fit.b.toFixed(2) : '--'}</span>
              <span className="qrng-readout-meta">
                {fit ? <>µT, ± {fit.sigma.toFixed(3)} · fit error χ² {fit.chi2.toFixed(1)} for 30 points (about 29 is a good fit)</> : points ? 'Measured, not yet fitted' : 'No scan yet'}
              </span>
            </div>
            <div className="tomo-sweep-wrap">
              <span className="qrng-screen-label">Chance of reading 1 at each wait time (dashed: the true curve)</span>
              <FringeChart b={field} t2Star={t2Star} c0={c0} points={points} fit={fit} />
            </div>
          </div>
        )}

        {stage === 'wait' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Sensitivity at this wait</span>
              <span className="qrng-readout-value">{nT(etaNow)}</span>
              <span className="qrng-readout-meta">nT/√Hz (smaller is better); best {fmtEta(best.eta)} at {best.tau.toFixed(3)} µs</span>
            </div>
            <div className="tomo-sweep-wrap">
              <span className="qrng-screen-label">Sensitivity at each wait time, lower is better (circle: the best wait)</span>
              <WaitChart opts={waitOpts} tau={tau} best={best} />
            </div>
          </div>
        )}

        {stage === 'echo' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Field strength found</span>
              <span className="qrng-readout-value">{echoRun && !echoRun.folded ? echoRun.bHat.toFixed(3) : '--'}</span>
              <span className="qrng-readout-meta">
                {echoRun && !echoRun.folded ? 'µT · ' : ''}phase {echoPh.toFixed(3)} rad · peak at {peak.fTimesTau.toFixed(2)}/τ = {peak.f.toFixed(4)} MHz
              </span>
            </div>
            <div className="tomo-sweep-wrap">
              <span className="qrng-screen-label">Phase the echo picks up at each field frequency (circle: the peak)</span>
              <EchoChart b={acField} f={acFreq} tau={echoTau} peak={peak} />
            </div>
          </div>
        )}

        <div className="qrng-transport">
          {stage === 'fringe' ? (
            <label className="qrng-shots">
              <span>Shots per wait <strong>{shots.toLocaleString()}</strong></span>
              <input type="range" min={0} max={SHOT_STEPS.length - 1} step={1} value={shotIdx}
                aria-valuetext={`${shots.toLocaleString()} shots per wait`}
                onChange={(e) => changeFringe(() => setShotIdx(Number(e.target.value)))} />
            </label>
          ) : stage === 'wait' ? (
            <label className="qrng-shots">
              <span>Wait time τ <strong>{tau.toFixed(2)} µs</strong></span>
              <input type="range" min={0.05} max={Math.max(3, 2.5 * t2Star)} step={0.01} value={tau}
                aria-valuetext={`${tau.toFixed(2)} microseconds`} onChange={(e) => setTau(Number(e.target.value))} />
            </label>
          ) : (
            <label className="qrng-shots">
              <span>Frequency of the field <strong>{acFreq.toFixed(3)} MHz</strong></span>
              <input type="range" min={0.005} max={3 / echoTau} step={0.001} value={acFreq}
                aria-valuetext={`${acFreq.toFixed(3)} megahertz`} onChange={(e) => changeEcho(() => setAcFreq(Number(e.target.value)))} />
            </label>
          )}
          <div className="qrng-control-btns">
            {stage === 'fringe' && (
              <>
                <button type="button" className="qrng-btn-ghost" onClick={doFit} disabled={!points}><Crosshair size={15} /> Fit</button>
                <button type="button" className="qrng-btn-primary" onClick={measure}><Dices size={16} /> Measure</button>
              </>
            )}
            {stage === 'echo' && (
              <button type="button" className="qrng-btn-primary" onClick={measureEcho}><Dices size={16} /> Measure echo</button>
            )}
            <button
              type="button" className="qrng-btn-ghost qrng-btn-icon"
              onClick={() => { setPoints(null); setFit(null); setEchoRun(null) }}
              disabled={!points && !echoRun} aria-label="Clear results" title="Clear results"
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
              {st.id === 'fringe' && <span className="qrng-rail-note">{field.toFixed(1)} µT</span>}
              {st.id === 'wait' && <span className="qrng-rail-note">best {best.tau.toFixed(2)} µs</span>}
              {st.id === 'echo' && <span className="qrng-rail-note">τ {echoTau} µs</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'fringe' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The spin and the field</span>
                <span className="qrng-stage-note">P(1) = (1 − C cos φ)/2 with φ = 2πγBτ and C = c0·exp(−(τ/T2*)²).</span>
              </header>
              <div className="tomo-device">
                <Slider label="Field B" value={field} shown={`${field.toFixed(1)} µT`} sub="the hidden field the fit must find"
                  min={0} max={40} step={0.1} onChange={(v) => changeFringe(() => setField(v))} valuetext={`${field.toFixed(1)} microtesla`} />
                <Slider label="T2*" value={t2Star} shown={`${t2Star.toFixed(1)} µs`} sub="how long the spin keeps its phase; natural diamond is about 2"
                  min={0.5} max={5} step={0.1} onChange={changeT2Star} valuetext={`${t2Star.toFixed(1)} microseconds`} />
                <Slider label="Contrast c0" value={c0} shown={c0.toFixed(2)} sub="height of the wave before it fades"
                  min={0.3} max={1} step={0.05} onChange={(v) => changeFringe(() => setC0(v))} />
              </div>
              <p className="qrng-fault-hint">
                The fit tries every field from 0 to {FIT_MAX} µT in steps of 0.005 µT. For each one it adds up how far the
                curve misses the points (χ²) and keeps the field with the smallest total. The uncertainty is half the width
                of the fields whose χ² is within 1 of that smallest value. The fit cannot tell +B from −B, because the
                curve depends on cos φ.
              </p>
            </section>
          )}

          {stage === 'wait' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Time spent on each shot</span>
                <span className="qrng-stage-note">η = σR √(τ + t<sub>dead</sub>) / (2πγτC(τ)), the field error after one second.</span>
              </header>
              <div className="tomo-device">
                <Slider label="Dead time" value={tDead} shown={`${tDead.toFixed(1)} µs`} sub="per shot: resetting the spin and reading it"
                  min={0} max={5} step={0.1} onChange={setTDead} valuetext={`${tDead.toFixed(1)} microseconds of dead time`} />
                <Slider label="T2*" value={t2Star} shown={`${t2Star.toFixed(1)} µs`} sub="shared with the Fringe module"
                  min={0.5} max={5} step={0.1} onChange={changeT2Star} valuetext={`${t2Star.toFixed(1)} microseconds`} />
              </div>
              <label className="tomo-switch">
                <input type="checkbox" checked={photons} onChange={(e) => setPhotons(e.target.checked)} />
                Count photons: {TYPICAL_PHOTONS.a0} photons per shot from |0⟩ and {TYPICAL_PHOTONS.a1} from |1⟩, typical for one NV, so σR = {sigmaR.toFixed(1)}
              </label>
              <p className="qrng-alpha-note">
                With no dead time the best wait is exactly T2*/2. Dead time is paid on every shot, so a longer wait gets more
                out of each one and the best wait moves to the right: {bestWait({ ...waitOpts, overhead: 0 }).tau.toFixed(3)} µs with none, {best.tau.toFixed(3)} µs with {tDead.toFixed(1)} µs.
              </p>
            </section>
          )}

          {stage === 'echo' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The echo sequence (Hahn echo)</span>
                <span className="qrng-stage-note">Pulses: π/2, wait τ/2, π, wait τ/2, π/2. The field is b·sin(2πft), starting at the first pulse.</span>
              </header>
              <div className="tomo-device">
                <Slider label="Field strength b" value={acField} shown={`${acField.toFixed(2)} µT`} sub="the oscillating field to find"
                  min={0.1} max={3} step={0.05} onChange={(v) => changeEcho(() => setAcField(v))} valuetext={`${acField.toFixed(2)} microtesla`} />
                <Slider label="Echo length τ" value={echoTau} shown={`${echoTau} µs`} sub={`echo T2 = ${t2.toFixed(0)} µs, contrast ${echoC.toFixed(3)}`}
                  min={2} max={40} step={1} onChange={(v) => changeEcho(() => { setEchoTau(v); setAcFreq((f) => Math.min(f, 3 / v)) })} valuetext={`${echoTau} microseconds`} />
              </div>
              <p className="qrng-fault-hint">
                The π pulse in the middle flips the spin, so phase picked up in the second half undoes the first half. A steady
                field cancels, and so does most of the slow noise from nearby carbon nuclei. A field that changes sign at the
                middle adds up instead: at f = 1/τ the phase is 4γbτ ={' '}
                {(Math.abs(echoPhase(acField, 1 / echoTau, echoTau))).toFixed(4)} rad. At 2/τ the field completes a whole cycle in each half, so the phase is 0.
              </p>
              {echoRun && (
                <p className="qrng-alpha-note">
                  <Sigma size={13} /> P(1) = {echoRun.pHat.toFixed(4)} from {ECHO_SHOTS.toLocaleString()} shots; b = arccos((1 − 2P)/C) divided by the
                  phase per µT at this frequency.
                </p>
              )}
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
