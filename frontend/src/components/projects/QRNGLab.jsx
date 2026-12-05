import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Dices, Zap, RotateCcw, Plus, Minus, Award, Target, Cpu, Filter, KeyRound,
  Gauge, Activity, BarChart3, ShieldCheck, AlertTriangle, CheckCircle2,
  Eye, Copy, Check, SlidersHorizontal, Radio, Compass, ArrowLeft, ArrowRight, Wand2,
} from 'lucide-react'
import {
  MIN_QUBITS, MAX_QUBITS, FAIR_THETA, SOURCES, EXTRACTORS, DICE_MODES,
  DEVICE_PRESETS, GOLD_BITS, ALPHA, harvest, predict, extract, certify,
  flatten, bitsToValue, bitsToHex, chunk, chiSquareUniform, minEntropyMCV,
  idealP1, rollDice, shotsForBits, makeQrngCircuit, fmtP,
} from '../../lib/quantum/qrng.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the Quantum Random Number Generator project.
//
// The student commissions a QRNG end to end, in the order a real one is built:
//
//   source → hardware → harvest → attacker → extractor → certification → use
//
// Three things make this more than a slider toy, and each is deliberate:
//
//   1. **The randomness is real.** Every quantum shot runs through the same
//      statevector engine as the rest of the app. The "hardware bias" knob is
//      gone; in its place are the two faults a real device actually has — a
//      miscalibrated rotation (the engine runs RY(θ) instead of H) and an
//      asymmetric detector. The first is fixable in hardware. The second is
//      not, which is what forces the next stage to exist.
//   2. **There is an extractor stage.** The old lab's only winning move was to
//      turn the fault back to zero, which is not an option anyone has on real
//      hardware. Von Neumann, parity folding and Toeplitz hashing each buy
//      entropy with throughput, so there is a genuine trade to make.
//   3. **You can cheat, and the tests will not notice.** A seeded PRNG and a
//      pre-recorded vendor tape both earn GOLD. The attack panel then predicts
//      their output before the run and matches it exactly — the concrete reason
//      device-independent certification exists.
//
// The certification battery is real: NIST SP 800-90B min-entropy plus the
// SP 800-22 monobit, runs and χ² tests, reported as p-values rather than
// hand-tuned thresholds. See lib/quantum/qrng.js.
//
// Navigation is a first-class concern. Seven panels in one scrolling column
// gave the student no way to tell where they were, and every knob sat a screen
// away from the chart it changed. The lab is now laid out as an instrument:
//
//   * a **console** that never scrolls away: status lamps, a display with the
//     live readout and histogram, and the transport (shots, Measure, Run). What
//     the device is doing is always on screen, next to the controls that run it;
//   * **modules**, one open at a time behind tabs, for everything that
//     configures or judges the run. The tabs are the table of contents and the
//     progress readout at once, and Back/Next walk them in build order;
//   * a **coach** line naming the single next action, derived from the actual
//     report rather than a script, so it stays right out of order;
//   * **device presets**, because a cold start is a bench of knobs with no
//     reason to prefer any setting.

const SHOT_MIN = 64
const SHOT_MAX = 4096
const SHOT_STEP = 64
const REVEAL_MS = 900
const PREDICT_COUNT = 8

// Calibration is dialled in whole degrees because that is how a technician
// thinks about it, and because the radian slider it replaces could not return
// to π/2 at all: no whole number of 0.02 steps up from 0.4 lands on 1.5707963…,
// so a single drag stranded the device permanently off a perfect Hadamard with
// no way back short of reloading the lab.
const DEG = 180 / Math.PI
const FAIR_DEG = 90
const DEG_MIN = 20
const DEG_MAX = 160

const toRadians = deg => (deg === FAIR_DEG ? FAIR_THETA : (deg * Math.PI) / 180)

// The tabs, the numbering and Back/Next all read from this one list, so they
// cannot drift apart. Harvesting is not a module: it is the console's
// transport, which stays on screen whichever module is open.
const STAGES = [
  { id: 'source', label: 'Source' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'attack', label: 'Attacker' },
  { id: 'extractor', label: 'Extractor' },
  { id: 'certify', label: 'Certify' },
  { id: 'use', label: 'Use the bits' },
]
const labelOf = id => STAGES.find(s => s.id === id)?.label

export default function QRNGLab() {
  const [source, setSource] = useState('quantum')
  const [hadamards, setHadamards] = useState([true, true, true])
  const [thetaDeg, setThetaDeg] = useState(FAIR_DEG)
  const [relax, setRelax] = useState(0)
  const [shots, setShots] = useState(1024)
  const [extractorId, setExtractorId] = useState('none')

  const [run, setRun] = useState(null)      // { shots: bits[][] }
  const [revealed, setRevealed] = useState(0)
  const [lastShot, setLastShot] = useState(null)
  // The attacker is tri-state: not asked yet, asked and holding a prediction,
  // or asked and holding nothing because there was nothing to predict. Folding
  // the last two together would leave the quantum source's button doing
  // apparently nothing when pressed, which is the opposite of the point.
  const [asked, setAsked] = useState(false)
  const [guess, setGuess] = useState(null)
  const [diceMode, setDiceMode] = useState('rejection')
  const [copied, setCopied] = useState(false)

  // Which module is open. Only one is, so the console above it never scrolls
  // out of view behind six panels of settings.
  const [stage, setStage] = useState('source')

  const frame = useRef(0)

  const theta = toRadians(thetaDeg)
  const n = hadamards.length
  const outcomes = 1 << n
  const activeCount = hadamards.filter(Boolean).length
  const coverage = n ? activeCount / n : 0
  const calibrated = thetaDeg === FAIR_DEG
  const physical = source === 'quantum'
  const animating = run ? revealed < run.shots.length : false

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  const finishedRun = Boolean(run) && !animating
  useLabTasks({
    ran: finishedRun,
    'fault-run': finishedRun && physical && (!calibrated || relax > 0),
    attack: asked,
  })

  const reset = useCallback(() => {
    cancelAnimationFrame(frame.current)
    setRun(null)
    setRevealed(0)
    setLastShot(null)
    setAsked(false)
    setGuess(null)
    setCopied(false)
  }, [])

  // Any change to the build invalidates the data it produced. Keeping stale
  // results on screen next to new settings is how a lab teaches the wrong
  // lesson — the student reads a grade that belongs to a device they no longer
  // have.
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const rebuild = useCallback(fn => { reset(); fn() }, [reset])

  const jumpTo = useCallback(id => {
    if (STAGES.some(s => s.id === id)) setStage(id)
  }, [])

  const applyPreset = useCallback(p => {
    rebuild(() => {
      setSource(p.source)
      setHadamards(Array.from({ length: p.qubits }, () => true))
      setThetaDeg(Math.round(p.theta * DEG))
      setRelax(p.relax)
      setExtractorId(p.extractor)
      setShots(p.shots)
    })
  }, [rebuild])

  // ── Running ────────────────────────────────────────────────────────────────
  //
  // The whole run is drawn up front, then *revealed* over ~a second. Harvesting
  // in chunks would restart the deterministic sources from their seed on every
  // chunk and hand the student the same 64 numbers over and over; revealing a
  // finished run keeps every source honest and still shows the histogram
  // filling and χ² settling, which is the only way sampling noise is visible.

  function measure(count) {
    cancelAnimationFrame(frame.current)
    const drawn = harvest({ source, hadamards, theta, relax, shots: count })
    setRun({ shots: drawn })
    setLastShot(count === 1 ? drawn[0] : null)
    setCopied(false)

    if (count === 1) { setRevealed(1); return }
    // Reduced motion: the finished run, without the counter ticking over.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setRevealed(count); return }

    setRevealed(0)
    // The clock comes from the frame callback's own timestamp rather than from
    // performance.now(). Same timings, and it keeps the only impure read out of
    // the component body, where a render-purity check cannot tell an event
    // handler from render code.
    let started = null
    const step = now => {
      if (started === null) started = now
      const t = Math.min(1, (now - started) / REVEAL_MS)
      // Ease out: the early shots are the interesting ones, because that is
      // where the distribution is visibly lumpy.
      setRevealed(Math.max(1, Math.round(count * (1 - (1 - t) ** 3))))
      if (t < 1) frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }

  // One shot, appended to what is already on screen. `skip` matters only for
  // the two dishonest sources: their tape restarts from its seed on every call,
  // so without it every press of this button handed back the same number and
  // the button read as broken rather than as deterministic.
  function measureOnce() {
    const bits = harvest({ source, hadamards, theta, relax, shots: 1, skip: revealed })[0]
    setLastShot(bits)
    setRun(prev => ({ shots: [...(prev?.shots || []).slice(0, revealed), bits] }))
    setRevealed(r => r + 1)
  }

  // ── Derived data ───────────────────────────────────────────────────────────

  const visible = useMemo(
    () => (run ? run.shots.slice(0, revealed) : []),
    [run, revealed],
  )

  // Cheap enough to recompute every animation frame.
  const live = useMemo(() => {
    if (!visible.length) return null
    const values = visible.map(bitsToValue)
    const counts = {}
    for (const v of values) counts[v] = (counts[v] || 0) + 1
    const reachable = 1 << activeCount
    return { values, counts, chi: chiSquareUniform(values, reachable), reachable }
  }, [visible, activeCount])

  // The extractor and the full battery are the expensive half, so they wait for
  // the reveal to finish rather than running on every frame.
  const result = useMemo(() => {
    if (!live || animating || !activeCount) return null
    const raw = flatten(visible, hadamards)
    const rawEntropy = minEntropyMCV(raw)
    const { bits, yield: throughput } = extract(raw, extractorId, { entropyPerBit: rawEntropy })
    if (!bits.length) return { raw, rawEntropy, bits, throughput, report: null }

    // Certification runs on the bits the device would actually ship, regrouped
    // into words rather than reusing the raw register readings. Two reasons:
    // an extractor rewrites the stream so its output no longer lines up with
    // the register at all, and a partially wired register produces values that
    // are not in 0…2^active−1 (the dead wires contribute a fixed 0 in the
    // middle of each number), which would hand the χ² test a range full of
    // structurally unreachable bins and fail an otherwise perfect source.
    const width = Math.max(1, activeCount)
    const report = certify({ bits, values: chunk(bits, width), outcomes: 1 << width, coverage })
    return { raw, rawEntropy, bits, throughput, report }
  }, [live, animating, visible, hadamards, extractorId, activeCount, coverage])

  const report = result?.report || null
  const grade = report?.grade || null

  // The attacker only has to know how the box was built, not what it will
  // output — which for two of the three sources is the same thing.
  const revealPrediction = useCallback(() => {
    setAsked(true)
    setGuess(predict({ source, hadamards, count: PREDICT_COUNT }))
  }, [source, hadamards])

  const attack = useMemo(() => {
    if (!guess || !visible.length) return null
    const actual = visible.slice(0, PREDICT_COUNT).map(bitsToValue)
    const matched = actual.filter((v, i) => v === guess[i]).length
    return { actual, matched, of: actual.length }
  }, [guess, visible])

  const dice = useMemo(() => {
    if (!result?.bits.length) return null
    return rollDice(result.bits, 6, diceMode)
  }, [result, diceMode])

  const hexKey = useMemo(
    () => (result?.bits.length ? bitsToHex(result.bits.slice(0, 128)) : ''),
    [result],
  )

  async function copyKey() {
    try {
      await navigator.clipboard.writeText(hexKey)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch { /* clipboard blocked — the key is on screen either way */ }
  }

  const maxCount = live ? Math.max(1, ...Object.values(live.counts)) : 1
  // The tallest bar stops short of the top, so its count fits above it.
  const chartTop = maxCount * 1.2
  const showCounts = outcomes <= 8
  const expected = live && live.reachable ? visible.length / live.reachable : 0
  const p1 = idealP1(theta)

  // Which preset, if any, describes the device currently on the bench. Derived
  // rather than stored: a stored id goes stale the moment a slider moves, and a
  // highlighted preset that no longer matches the hardware is a lie.
  const activePreset = useMemo(() => DEVICE_PRESETS.find(p => (
    p.source === source
    && p.qubits === n
    && hadamards.every(Boolean)
    && Math.round(p.theta * DEG) === thetaDeg
    && Math.abs(p.relax - relax) < 1e-9
    && p.extractor === extractorId
    && p.shots === shots
  ))?.id || null, [source, n, hadamards, thetaDeg, relax, extractorId, shots])

  // Shots that would put GOLD_BITS on the table at this build, forecast from
  // the extractor's expected yield. After a run the coach extrapolates from the
  // yield actually measured instead, which is exact.
  const forecastShots = useMemo(
    () => shotsForBits(GOLD_BITS, activeCount, extractorId, {
      p1: p1 * (1 - relax),
      rawBits: Math.max(1, shots * activeCount),
    }),
    [activeCount, extractorId, p1, relax, shots],
  )

  const stageState = useMemo(() => ({
    source: { done: true, note: SOURCES.find(s => s.id === source)?.label },
    hardware: { done: activeCount > 0, note: `${activeCount}/${n} gates on` },
    attack: { done: asked, note: attack ? `${attack.matched}/${attack.of} guessed` : null },
    extractor: { done: !!result?.bits.length, note: EXTRACTORS.find(x => x.id === extractorId)?.label },
    certify: { done: !!grade && grade.tone !== 'fail', note: grade?.label },
    use: { done: !!result?.bits.length, ready: !!result?.bits.length },
  }), [source, activeCount, n, asked, attack, result, extractorId, grade])

  // ── The coach ──────────────────────────────────────────────────────────────
  //
  // One sentence naming the single next action, read off the current report
  // rather than off a fixed script — so it stays correct when the student does
  // something out of order, which on a lab with seven panels they will.
  const coach = useMemo(() => {
    if (!activeCount) {
      return {
        text: 'Every gate is switched off, so every qubit reads 0 on every shot. Switch at least one gate back on.',
        jump: 'hardware',
      }
    }
    if (!run) {
      return {
        text: `Press Run to measure the qubits ${shots.toLocaleString()} times. Each measurement is one shot.`
          + (forecastShots ? ` With this setup, GOLD needs about ${forecastShots.toLocaleString()} shots.` : ''),
      }
    }
    if (animating) return null
    if (result && !result.bits.length) {
      return {
        text: 'The extractor kept no bits. These bits are too predictable to give even one good output bit. Take more shots, or fix the hardware first.',
        jump: 'extractor',
      }
    }
    if (!report) return null

    if (coverage < 1) {
      return {
        text: `${n - activeCount} of ${n} qubits have no gate, so they always read 0. The grade cannot go above BRONZE until every qubit has a gate.`,
        cta: { label: 'Switch every gate on', do: 'wire-all' },
        jump: 'hardware',
      }
    }

    const failed = id => report.failures.some(t => t.id === id)
    if (physical && !calibrated && (failed('entropy') || failed('monobit') || failed('uniform'))) {
      return {
        text: `The gate angle is ${thetaDeg}°, not 90°. Each qubit reads 1 with probability ${p1.toFixed(3)} instead of 0.5. This fault is in the gate, so you can fix it.`,
        cta: { label: 'Set the angle to 90°', do: 'recalibrate' },
        jump: 'hardware',
      }
    }
    if (relax > 0 && extractorId === 'none' && report.failures.length) {
      return {
        text: `The detector reads ${(relax * 100).toFixed(0)}% of the true 1s as 0. This happens after the measurement, so changing the gate cannot fix it. Use an extractor to remove the bias.`,
        cta: { label: 'Try Von Neumann', do: 'von-neumann' },
        jump: 'extractor',
      }
    }
    if (report.failures.length) {
      const names = report.failures.map(t => t.label.split(' (')[0])
      return {
        text: `${report.failures.length} test${report.failures.length > 1 ? 's' : ''} failed: ${names.join(', ')}. Open Certify to see what each test found. Then change one setting and run again.`,
        jump: 'certify',
      }
    }

    if (report.n < GOLD_BITS) {
      // Extrapolate from the yield this run actually achieved, which beats any
      // forecast: it already accounts for the detector, the bias and the
      // extractor's real discard rate.
      const need = Math.ceil((visible.length * GOLD_BITS) / report.n / SHOT_STEP) * SHOT_STEP
      if (need <= SHOT_MAX) {
        return {
          text: `Every test passes, but only on ${report.n.toLocaleString()} output bits. GOLD needs ${GOLD_BITS.toLocaleString()}. A small sample can pass by luck, so the grade asks for more.`,
          cta: { label: `Set ${need.toLocaleString()} shots`, do: 'set-shots', value: need },
        }
      }
      if (n < MAX_QUBITS) {
        return {
          text: `Every test passes, but ${report.n.toLocaleString()} output bits is short of the ${GOLD_BITS.toLocaleString()} GOLD needs, and shots are already at the maximum. More qubits give more bits per shot.`,
          cta: { label: 'Add a qubit', do: 'add-qubit' },
          jump: 'hardware',
        }
      }
      return {
        text: `Every test passes, but this extractor throws away more bits than ${MAX_QUBITS} qubits at ${SHOT_MAX.toLocaleString()} shots can supply. Real generators pay the same price: they give out far fewer bits than they measure.`,
        jump: 'extractor',
      }
    }

    if (!asked) {
      return {
        text: 'GOLD. Now test what the grade is worth: let someone who knows how this box was built write down its next eight numbers before you run it.',
        cta: { label: 'Reveal the prediction', do: 'reveal' },
        jump: 'attack',
      }
    }
    if (attack && attack.matched === attack.of) {
      return {
        text: 'This box passed every test, and the attacker still wrote down its numbers before it ran. No test of the bits can catch this. Catching it takes a Bell test, which is the next project.',
        jump: 'attack',
      }
    }
    if (physical) {
      return {
        text: 'A quantum generator at GOLD, and the attacker had nothing to predict. Now load the vendor’s box and see it earn the same grade.',
        cta: { label: 'Load the vendor’s box', do: 'load-fake' },
        jump: 'source',
      }
    }
    return null
  }, [activeCount, run, animating, result, report, coverage, n, physical, calibrated, thetaDeg,
    p1, relax, extractorId, asked, attack, shots, visible.length, forecastShots])

  function runCoachAction(cta) {
    if (cta.do === 'wire-all') rebuild(() => setHadamards(p => p.map(() => true)))
    else if (cta.do === 'recalibrate') rebuild(() => setThetaDeg(FAIR_DEG))
    else if (cta.do === 'von-neumann') setExtractorId('vonneumann')
    else if (cta.do === 'set-shots') setShots(cta.value)
    else if (cta.do === 'add-qubit') rebuild(() => setHadamards(p => [...p, true]))
    else if (cta.do === 'reveal') revealPrediction()
    else if (cta.do === 'load-fake') applyPreset(DEVICE_PRESETS.find(p => p.id === 'fake'))
  }


  const stageIdx = STAGES.findIndex(s => s.id === stage)
  const prevStage = STAGES[stageIdx - 1] || null
  const nextStage = STAGES[stageIdx + 1] || null
  const canOpen = id => stageState[id]?.ready !== false

  // The display's headline number is the newest shot on screen, so during a run
  // it ticks over like a counter on a real front panel.
  const latest = visible.length ? visible[visible.length - 1] : null
  const status = animating
    ? { tone: 'busy', label: 'Measuring' }
    : run ? { tone: 'ok', label: 'Ready' } : { tone: 'idle', label: 'Idle' }
  // What a screen reader hears when a run lands: the result, not "Ready".
  // Silent while the reveal ticks over, so it never speaks per frame.
  const announcement = animating
    ? 'Measuring.'
    : live
      ? `${visible.length.toLocaleString()} shots measured. Chi-squared p value ${fmtP(live.chi.p)}.${grade ? ` Grade: ${grade.label}.` : ''}`
      : ''
  const sourceLabel = SOURCES.find(s => s.id === source)?.label

  return (
    <div className="qrng-lab">
      {/* ── The console: status, display and transport. Always on screen. ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name">
            <Cpu size={14} /> Random number generator
          </span>
          <span className="qrng-lamps">
            <span className={`qrng-lamp is-${physical ? 'ok' : 'warn'}`} title={`Source: ${sourceLabel}`}>
              <span className="qrng-lamp-dot" /> {sourceLabel}
            </span>
            <span className={`qrng-lamp is-${status.tone}`}>
              <span className="qrng-lamp-dot" /> {status.label}
            </span>
            <span className="sr-only" role="status">{announcement}</span>
            {grade && (
              <span className={`qrng-grade-pill is-${grade.tone}`}>
                <Award size={13} /> {grade.label}
              </span>
            )}
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> reach <strong>GOLD</strong>. That means every test passes on at
            least {GOLD_BITS.toLocaleString()} output bits, with every qubit in use. Then find out
            why passing every test still does not prove the bits are random.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Last number</span>
            <span className="qrng-readout-value">{latest ? bitsToValue(latest) : '--'}</span>
            <span className="qrng-readout-bits" aria-label="Bits of the last number">
              {hadamards.map((h, i) => (
                <span
                  key={i}
                  className={`qrng-bit${latest && latest[i] ? ' is-one' : ''}${h ? '' : ' is-dead'}`}
                  title={`q${i}`}
                >
                  {latest ? latest[i] : '·'}
                </span>
              ))}
            </span>
            <span className="qrng-readout-meta">
              {visible.length
                ? <>{visible.length.toLocaleString()}{animating && <> / {run.shots.length.toLocaleString()}</>} shots</>
                : 'No shots yet'}
            </span>
          </div>

          <div className="qrng-histogram">
            <div className="qrng-hist-head">
              <span className="qrng-screen-label">How often each number came up</span>
              {expected > 0 && (
                <span className="qrng-hist-key">
                  even split: {expected >= 10 ? Math.round(expected).toLocaleString() : expected.toFixed(1)} each
                </span>
              )}
            </div>
            <div className="qrng-bars" style={{ '--_bars': outcomes }}>
              {expected > 0 && (
                <div
                  className="qrng-hist-expected"
                  style={{ bottom: `calc(17px + (100% - 17px) * ${Math.min(1, expected / chartTop)})` }}
                  title={`Even split: ${expected.toFixed(1)} shots per value`}
                />
              )}
              {Array.from({ length: outcomes }, (_, v) => {
                const c = live?.counts[v] || 0
                return (
                  <div key={v} className={`qrng-bar-col${c === 0 ? ' is-empty' : ''}`} title={`${v}: ${c} shots`}>
                    <div className="qrng-bar-track">
                      {showCounts && c > 0 && <span className="qrng-bar-count">{c.toLocaleString()}</span>}
                      <div className="qrng-bar-fill" style={{ height: `${(c / chartTop) * 100}%` }} />
                    </div>
                    <span className="qrng-bar-label">{v}</span>
                  </div>
                )
              })}
            </div>
            <span className="qrng-screen-hint">
              {live
                ? 'A fair generator keeps every bar close to the dashed line. Small gaps are chance, and they shrink as you take more shots.'
                : 'Press Run to fill this chart.'}
            </span>
          </div>

          {visible.length > 0 && (
            <div className="qrng-stream">
              <span className="qrng-screen-label">Latest numbers</span>
              <div className="qrng-stream-values">
                {visible.slice(-16).reverse().map((bits, idx) => (
                  <span key={idx} className="qrng-chip">{bitsToValue(bits)}</span>
                ))}
                {visible.length > 16 && <span className="qrng-chip is-more">…</span>}
              </div>
            </div>
          )}
        </div>

        <div className="qrng-transport">
          <label className="qrng-shots">
            <span>
              Shots (measurements) <strong>{shots.toLocaleString()}</strong>
              <span className="qrng-shots-sub"> · {(shots * activeCount).toLocaleString()} raw bits</span>
            </span>
            <input
              type="range" min={SHOT_MIN} max={SHOT_MAX} step={SHOT_STEP} value={shots}
              aria-valuetext={`${shots.toLocaleString()} shots, ${(shots * activeCount).toLocaleString()} raw bits`}
              onChange={e => setShots(Number(e.target.value))}
            />
          </label>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-ghost" onClick={measureOnce} disabled={animating}>
              <Zap size={15} /> Measure once
            </button>
            <button type="button" className="qrng-btn-primary" onClick={() => measure(shots)} disabled={animating}>
              <Dices size={16} /> Run {shots.toLocaleString()}×
            </button>
            <button
              type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={reset}
              disabled={!run} aria-label="Clear results" title="Clear results"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* The coach: one action, never a list. */}
      {coach && (
        <div className="qrng-coach">
          <span className="qrng-coach-icon"><Compass size={15} /></span>
          <p className="qrng-coach-text">
            <span className="qrng-coach-label">Next step</span>
            {coach.text}
          </p>
          <div className="qrng-coach-actions">
            {coach.cta && (
              <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoachAction(coach.cta)}>
                <Wand2 size={13} /> {coach.cta.label}
              </button>
            )}
            {coach.jump && coach.jump !== stage && (
              <button
                type="button"
                className="qrng-btn-ghost qrng-btn-sm"
                onClick={() => jumpTo(coach.jump)}
              >
                Open {labelOf(coach.jump)} <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Modules: one open at a time. The tabs double as progress. ── */}
      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Lab modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => {
            const state = stageState[st.id]
            const reachable = canOpen(st.id)
            return (
              <button
                key={st.id}
                type="button"
                role="tab"
                aria-selected={stage === st.id}
                tabIndex={stage === st.id ? 0 : -1}
                className={`qrng-rail-step${state.done ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
                onClick={() => setStage(st.id)}
                disabled={!reachable}
                title={reachable ? `${i + 1}. ${st.label}` : `${st.label} opens after a run`}
              >
                <span className="qrng-rail-num">{state.done ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
                <span className="qrng-rail-label">{st.label}</span>
                {state.note && <span className="qrng-rail-note">{state.note}</span>}
                {state.done && <span className="sr-only"> (complete)</span>}
              </button>
            )
          })}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={labelOf(stage)}>
          {stage === 'source' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Source of the bits</span>
                <span className="qrng-stage-note">What makes the bits? Pick one.</span>
              </header>
              <div className="qrng-source-grid">
                {SOURCES.map(s => (
                  <button
                    key={s.id}
                    type="button"
                    className={`qrng-source${source === s.id ? ' is-on' : ''}${s.honest ? '' : ' is-fake'}`}
                    onClick={() => rebuild(() => setSource(s.id))}
                    aria-pressed={source === s.id}
                  >
                    <span className="qrng-source-title">
                      {s.honest ? <Cpu size={14} /> : <Radio size={14} />} {s.label}
                    </span>
                    <span className="qrng-source-blurb">{s.blurb}</span>
                    {/* The word carries the verdict; the card stays neutral. */}
                    {!s.honest && <span className="qrng-source-tag">Not quantum</span>}
                  </button>
                ))}
              </div>

              <div className="qrng-presets">
                <span className="qrng-stream-label">Or load a ready-made setup</span>
                <div className="qrng-preset-row">
                  {DEVICE_PRESETS.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      className={`qrng-preset${activePreset === p.id ? ' is-on' : ''}`}
                      onClick={() => applyPreset(p)}
                      aria-current={activePreset === p.id ? 'true' : undefined}
                    >
                      <span className="qrng-preset-label">{p.label}</span>
                      <span className="qrng-preset-blurb">{p.blurb}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {stage === 'hardware' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Qubits and hardware</span>
                <div className="qrng-qubit-stepper">
                  <button
                    type="button"
                    onClick={() => rebuild(() => setHadamards(p => (p.length > MIN_QUBITS ? p.slice(0, -1) : p)))}
                    disabled={n <= MIN_QUBITS}
                    aria-label="Remove a qubit"
                  >
                    <Minus size={14} />
                  </button>
                  <span>{n} qubit{n > 1 ? 's' : ''}</span>
                  <button
                    type="button"
                    onClick={() => rebuild(() => setHadamards(p => (p.length < MAX_QUBITS ? [...p, true] : p)))}
                    disabled={n >= MAX_QUBITS}
                    aria-label="Add a qubit"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </header>
              <p className="qrng-stage-lead">
                Click a gate to switch it on or off. A qubit with no gate stays in |0⟩ and always reads 0.
              </p>

              {hadamards.map((h, i) => (
                <div key={i} className={`qrng-lane${h ? ' is-super' : ''}`}>
                  <span className="qrng-lane-label">q{i}</span>
                  <span className="qrng-wire" aria-hidden="true" />
                  <button
                    type="button"
                    className={`qrng-gate${h ? ' is-on' : ''}${h && !calibrated ? ' is-warn' : ''}`}
                    onClick={() => rebuild(() => setHadamards(p => p.map((v, idx) => (idx === i ? !v : v))))}
                    aria-pressed={h}
                    title={h ? (calibrated ? 'Hadamard: a fair coin' : `RY(${thetaDeg}°): the angle is off`) : 'No gate: this qubit stays |0⟩'}
                  >
                    {h ? (calibrated ? 'H' : 'RY') : '·'}
                  </button>
                  <span className="qrng-wire" aria-hidden="true" />
                  <span className="qrng-meter" aria-hidden="true">M</span>
                  <span className="qrng-lane-state">
                    {!h ? '|0⟩, no randomness'
                      : calibrated ? '(|0⟩+|1⟩)/√2, P(1) = 0.500'
                        : `P(1) = sin²(θ/2) = ${p1.toFixed(3)}`}
                  </span>
                  {lastShot && (
                    <span className={`qrng-lane-readout${lastShot[i] ? ' is-one' : ''}`}>{lastShot[i]}</span>
                  )}
                </div>
              ))}

              {physical ? (
                <div className="qrng-fault-grid">
                  <label className="qrng-shots">
                    <span className={calibrated ? undefined : 'qrng-bias-hot'}>
                      <SlidersHorizontal size={13} /> Gate angle: <strong>{thetaDeg}°</strong>
                      {calibrated ? ' (a perfect H)' : ' (off target)'}
                    </span>
                    <input
                      type="range" min={DEG_MIN} max={DEG_MAX} step={1} value={thetaDeg}
                      aria-valuetext={`${thetaDeg} degrees${calibrated ? ', a perfect H' : ', off target'}`}
                      onChange={e => rebuild(() => setThetaDeg(Number(e.target.value)))}
                    />
                    <span className="qrng-fault-hint">
                      A fault in the gate. You <strong>can</strong> fix it: set the angle to 90°.
                      {!calibrated && (
                        <>
                          {' '}
                          <button
                            type="button"
                            className="qrng-inline-fix"
                            onClick={() => rebuild(() => setThetaDeg(FAIR_DEG))}
                          >
                            Set back to 90°
                          </button>
                        </>
                      )}
                    </span>
                  </label>
                  <label className="qrng-shots">
                    <span className={relax > 0 ? 'qrng-bias-hot' : undefined}>
                      <Gauge size={13} /> Detector error: <strong>{(relax * 100).toFixed(0)}%</strong>
                      {relax > 0 && ' (a true 1 can read as 0)'}
                    </span>
                    <input
                      type="range" min={0} max={0.5} step={0.02} value={relax}
                      aria-valuetext={`${(relax * 100).toFixed(0)} percent of true 1s read as 0`}
                      onChange={e => rebuild(() => setRelax(Number(e.target.value)))}
                    />
                    <span className="qrng-fault-hint">
                      A fault in the detector. You <strong>cannot</strong> fix it at the gate, because it
                      happens after the measurement. The Extractor tab deals with it.
                      {relax > 0 && (
                        <>
                          {' '}
                          <button
                            type="button"
                            className="qrng-inline-fix"
                            onClick={() => rebuild(() => setRelax(0))}
                          >
                            Reset to a perfect detector
                          </button>
                        </>
                      )}
                    </span>
                  </label>
                </div>
              ) : (
                <p className="qrng-inert">
                  <AlertTriangle size={14} /> This source is software, so gate and detector
                  faults do nothing to it. That is a clue about what it really is.
                </p>
              )}

              {physical && activeCount > 0 && (
                <details className="qrng-qasm">
                  <summary>Show this circuit in Qiskit</summary>
                  <pre>{describeCircuit(makeQrngCircuit(hadamards, theta), theta)}</pre>
                </details>
              )}
            </section>
          )}

          {stage === 'attack' && (
            <section
              className={`qrng-attack${attack ? (attack.matched === attack.of ? ' is-broken' : ' is-safe') : ''}`}
            >
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The attacker</span>
                <span className="qrng-stage-note">
                  Someone who knows how your box was built writes down its next {PREDICT_COUNT} numbers
                  before you press Run.
                </span>
              </header>

              {!asked && (
                <button type="button" className="qrng-btn-ghost" onClick={revealPrediction}>
                  <Eye size={15} /> Reveal the prediction
                </button>
              )}

              {asked && guess && (
                <div className="qrng-stream-values">
                  {guess.map((v, i) => (
                    <span
                      key={i}
                      className={`qrng-chip is-guess${attack ? (attack.actual[i] === v ? ' is-hit' : ' is-miss') : ''}`}
                    >
                      {v}
                    </span>
                  ))}
                </div>
              )}

              {asked && !guess && (
                <p className="qrng-attack-verdict is-safe">
                  <ShieldCheck size={15} /> <strong>No prediction possible.</strong> The result of a
                  quantum measurement does not exist before the measurement. There is no seed to
                  steal and no recording to copy. Only this source is like that, and no test of
                  the bits can show it.
                </p>
              )}

              {asked && guess && !attack && (
                <p className="qrng-attack-verdict">
                  The prediction is written down. Now press Run and compare.
                </p>
              )}

              {attack && (
                <p className={`qrng-attack-verdict${attack.matched === attack.of ? ' is-broken' : ''}`}>
                  <AlertTriangle size={15} />{' '}
                  <strong>{attack.matched} of {attack.of} predicted correctly.</strong>{' '}
                  {attack.matched === attack.of
                    ? 'This generator can pass every test, and anyone who knows how it was built can still predict it. A test checks what the bits look like. It cannot check whether someone else already has a copy.'
                    : 'Not a clean match. Take a fresh run and look again.'}
                </p>
              )}
            </section>
          )}

          {stage === 'extractor' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Randomness extractor</span>
                <span className="qrng-stage-note">
                  An extractor removes bias by throwing some bits away. You get fewer bits, but fairer ones.
                </span>
              </header>
              <div className="qrng-source-grid">
                {EXTRACTORS.map(x => (
                  <button
                    key={x.id}
                    type="button"
                    className={`qrng-source${extractorId === x.id ? ' is-on' : ''}`}
                    onClick={() => setExtractorId(x.id)}
                    aria-pressed={extractorId === x.id}
                  >
                    <span className="qrng-source-title"><Filter size={14} /> {x.label}</span>
                    <span className="qrng-source-blurb">{x.blurb}</span>
                  </button>
                ))}
              </div>

              {result && (
                <div className="qrng-pipeline">
                  <div className="qrng-pipe-stage">
                    <span className="qrng-pipe-value">{result.raw.length.toLocaleString()}</span>
                    <span className="qrng-pipe-label">raw bits</span>
                    <span className="qrng-pipe-sub">randomness per bit {result.rawEntropy.toFixed(3)}</span>
                  </div>
                  <span className="qrng-pipe-arrow" aria-hidden="true">→</span>
                  <div className="qrng-pipe-stage is-out">
                    <span className="qrng-pipe-value">{result.bits.length.toLocaleString()}</span>
                    <span className="qrng-pipe-label">output bits</span>
                    <span className="qrng-pipe-sub">
                      {(result.throughput * 100).toFixed(1)}% kept
                      {report && <> · randomness per bit {report.hMin.toFixed(3)}</>}
                    </span>
                  </div>
                </div>
              )}
              {result && (
                <p className="qrng-fault-hint">
                  Randomness per bit is the min-entropy: how random each bit is in the worst case. 1.000 is a perfect coin.
                </p>
              )}
              {result && !result.bits.length && (
                <p className="qrng-inert">
                  <AlertTriangle size={14} /> The extractor kept no bits. These bits are too
                  predictable to give even one good output bit. Take more shots, or fix
                  the hardware.
                </p>
              )}
              {!result && (
                <p className="qrng-stage-empty">
                  Press Run above. You will see how many bits go in and how many come out.
                </p>
              )}
            </section>
          )}

          {stage === 'certify' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Certification</span>
                <span className="qrng-stage-note">
                  The standard tests a real generator must pass. A p-value below {ALPHA} is a fail.
                </span>
              </header>

              {report && grade ? (
                <div className={`qrng-report is-${grade.tone}`}>
                  <div className="qrng-report-head">
                    <div className={`qrng-grade-badge is-${grade.tone}`}>
                      {grade.tone === 'fail' ? <AlertTriangle size={18} /> : <ShieldCheck size={18} />}
                      <div>
                        <span className="qrng-grade-title">{grade.label}</span>
                        <span className="qrng-grade-blurb">{grade.blurb}</span>
                      </div>
                    </div>
                  </div>

                  <div className="qrng-metrics">
                    <div className="qrng-metric">
                      <span className="qrng-metric-icon"><Activity size={15} /></span>
                      <span className="qrng-metric-value">{report.hMin.toFixed(4)}</span>
                      <span className="qrng-metric-label">randomness per bit</span>
                      <span className="qrng-metric-sub">1.0000 is perfect</span>
                    </div>
                    <div className="qrng-metric">
                      <span className="qrng-metric-icon"><Gauge size={15} /></span>
                      <span className="qrng-metric-value">{(report.mono.fraction * 100).toFixed(2)}%</span>
                      <span className="qrng-metric-label">share of 1s</span>
                      <span className="qrng-metric-sub">p = {fmtP(report.mono.p)}</span>
                    </div>
                    <div className="qrng-metric">
                      <span className="qrng-metric-icon"><BarChart3 size={15} /></span>
                      <span className="qrng-metric-value">{report.chi.reduced.toFixed(3)}</span>
                      <span className="qrng-metric-label">evenness (χ²)</span>
                      <span className="qrng-metric-sub">near 1 is even · p = {fmtP(report.chi.p)}</span>
                    </div>
                    <div className="qrng-metric">
                      <span className="qrng-metric-icon"><Target size={15} /></span>
                      <span className="qrng-metric-value">{report.n.toLocaleString()}</span>
                      <span className="qrng-metric-label">output bits</span>
                      <span className="qrng-metric-sub">GOLD needs {GOLD_BITS.toLocaleString()}</span>
                    </div>
                  </div>

                  <ul className="qrng-checklist">
                    {report.tests.map(t => (
                      <li key={t.id} className={`qrng-check${t.skipped ? ' is-skip' : t.ok ? ' is-ok' : ''}`}>
                        {t.skipped ? <Minus size={15} /> : t.ok ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                        <span>
                          <strong>{t.label}:</strong> {t.detail}
                          {!t.skipped && <em className="qrng-check-want"> (want {t.want})</em>}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {coverage < 1 && (
                    <p className="qrng-inert">
                      <AlertTriangle size={14} /> {n - activeCount} of {n} qubits have no gate, so they
                      always read 0. The grade cannot go above BRONZE until every
                      qubit has a gate.
                    </p>
                  )}
                  <p className="qrng-alpha-note">
                    The p-value is the chance that a fair generator would look at least this
                    uneven. A test fails when p &lt; {ALPHA}, so even a perfect generator fails a test
                    about 1 time in 100. If one test fails once, run again before you blame the device.
                  </p>
                </div>
              ) : (
                <p className="qrng-stage-empty">
                  Nothing to test yet. Press Run above and the test report appears here.
                </p>
              )}
            </section>
          )}

          {stage === 'use' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Use the bits</span>
                <span className="qrng-stage-note">Good bits can still be used badly. Here is the most common mistake.</span>
              </header>

              {!result?.bits.length && (
                <p className="qrng-stage-empty">No output bits yet. Press Run above.</p>
              )}

              {result?.bits.length > 0 && (
                <div className="qrng-key">
                  <span className="qrng-stream-label"><KeyRound size={13} /> 128-bit key</span>
                  <code className="qrng-key-value">{hexKey || 'not enough output bits'}</code>
                  {hexKey && (
                    <button type="button" className="qrng-btn-ghost" onClick={copyKey}>
                      {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>
              )}

              {dice && (
                <div className="qrng-dice">
                  <div className="qrng-dice-modes">
                    <span className="qrng-stream-label">Roll a six-sided die from your bits</span>
                    {DICE_MODES.map(m => (
                      <button
                        key={m.id}
                        type="button"
                        className={`qrng-mode${diceMode === m.id ? ' is-on' : ''}`}
                        onClick={() => setDiceMode(m.id)}
                        aria-pressed={diceMode === m.id}
                        title={m.blurb}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  {(() => {
                    const counts = [0, 0, 0, 0, 0, 0]
                    for (const r of dice.rolls) counts[r - 1]++
                    const peak = Math.max(1, ...counts)
                    const fair = chiSquareUniform(dice.rolls.map(r => r - 1), 6)
                    return (
                      <>
                        {/* The bars and the explanation are siblings, not grid rows
                            of the same fixed-height box — as one grid the paragraph
                            was squeezed into a 120px track and spilled out of it. */}
                        <div className="qrng-dice-bars">
                          {counts.map((c, i) => (
                            <div key={i} className="qrng-die-col" title={`${i + 1}: ${c} rolls`}>
                              <div className="qrng-bar-track">
                                <div
                                  className={`qrng-bar-fill${diceMode === 'modulo' && i < 2 ? ' is-hot' : ''}`}
                                  style={{ height: `${(c / peak) * 100}%` }}
                                />
                              </div>
                              <span className="qrng-bar-label">{i + 1}</span>
                            </div>
                          ))}
                        </div>
                        <p className={`qrng-dice-note${fair.p < ALPHA ? ' is-bad' : ''}`}>
                          {diceMode === 'modulo'
                            ? <>Three bits give 0 to 7. Taking <code>% 6</code> maps 6 to 0 and 7 to 1,
                              so faces 1 and 2 come up twice as often as the others (p = {fmtP(fair.p)}).
                              The bits were perfect. The arithmetic added the bias.</>
                            : <>Values of 6 or more are thrown away and drawn again:{' '}
                              {dice.discarded.toLocaleString()} of {dice.consumed.toLocaleString()} draws
                              discarded. Every face is equally likely (p = {fmtP(fair.p)}). Correct
                              code for a random number in a range always has this retry step.</>}
                        </p>
                      </>
                    )
                  })()}
                </div>
              )}
            </section>
          )}

          <footer className="qrng-module-nav">
            <button
              type="button"
              className="qrng-btn-ghost qrng-btn-sm"
              onClick={() => prevStage && setStage(prevStage.id)}
              disabled={!prevStage}
            >
              <ArrowLeft size={13} /> {prevStage ? prevStage.label : 'Back'}
            </button>
            <span className="qrng-module-count">{stageIdx + 1} / {STAGES.length}</span>
            <button
              type="button"
              className="qrng-btn-ghost qrng-btn-sm"
              onClick={() => nextStage && setStage(nextStage.id)}
              disabled={!nextStage || !canOpen(nextStage.id)}
            >
              {nextStage ? nextStage.label : 'Next'} <ArrowRight size={13} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}

/** The Qiskit the student would write for the build currently on screen. */
function describeCircuit(circuit, theta) {
  const n = circuit.numQubits
  const gates = circuit.gates.filter(g => g.type !== 'MEASURE')
  const lines = [
    'from qiskit import QuantumCircuit',
    '',
    `qc = QuantumCircuit(${n}, ${n})`,
  ]
  for (const g of gates) {
    lines.push(g.type === 'H' ? `qc.h(${g.targets[0]})` : `qc.ry(${theta.toFixed(4)}, ${g.targets[0]})`)
  }
  lines.push(`qc.measure(range(${n}), range(${n}))`)
  return lines.join('\n')
}
