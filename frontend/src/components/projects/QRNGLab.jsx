import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Dices, Zap, RotateCcw, Plus, Minus, Award, Target, Cpu, Filter, KeyRound,
  Gauge, Activity, BarChart3, ShieldCheck, AlertTriangle, CheckCircle2,
  Eye, Copy, Check, SlidersHorizontal, Radio, Compass, ArrowRight, Wand2,
} from 'lucide-react'
import {
  MIN_QUBITS, MAX_QUBITS, FAIR_THETA, SOURCES, EXTRACTORS, DICE_MODES,
  DEVICE_PRESETS, GOLD_BITS, ALPHA, harvest, predict, extract, certify,
  flatten, bitsToValue, bitsToHex, chunk, chiSquareUniform, minEntropyMCV,
  idealP1, rollDice, shotsForBits, makeQrngCircuit, fmtP,
} from '../../lib/quantum/qrng.js'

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
// Navigation is a first-class concern here and used not to be. Seven panels of
// controls in one scrolling column gave the student no way to tell where they
// were, which stage still wanted attention, or why the grade was not moving.
// Three things fix that, and none of them is decorative:
//
//   * a **stage rail** that is the table of contents and the progress readout
//     at once — sticky, because the lab panel is its own scroll container, so
//     the rail is the one element that can stay on screen;
//   * a **coach line** naming the single next action, derived from the actual
//     report rather than from a script, so it stays right when the student does
//     something the script did not expect;
//   * **device presets**, because a cold start here is six panels of knobs with
//     no reason to prefer any setting.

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

// The rail, the numbering and the on-screen order all read from this one list,
// so they cannot drift apart. They used to: the attacker, the report and the
// histogram were unnumbered sections wedged between numbered ones, the
// histogram sat *after* the verdict on the data it drew, and the last stage was
// labelled 5 in a lab with six.
const STAGES = [
  { id: 'source', label: 'Source' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'harvest', label: 'Harvest' },
  { id: 'attack', label: 'Attacker' },
  { id: 'extractor', label: 'Extractor' },
  { id: 'certify', label: 'Certify' },
  { id: 'use', label: 'Use the bits' },
]
const stepOf = id => STAGES.findIndex(s => s.id === id) + 1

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

  const frame = useRef(0)
  const sections = useRef({})

  const theta = toRadians(thetaDeg)
  const n = hadamards.length
  const outcomes = 1 << n
  const activeCount = hadamards.filter(Boolean).length
  const coverage = n ? activeCount / n : 0
  const calibrated = thetaDeg === FAIR_DEG
  const physical = source === 'quantum'
  const animating = run ? revealed < run.shots.length : false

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
    const el = sections.current[id]
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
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
    hardware: { done: activeCount > 0, note: `${activeCount}/${n} wired` },
    harvest: {
      done: visible.length > 0 && !animating,
      note: visible.length ? `${visible.length.toLocaleString()} shots` : null,
    },
    attack: { done: asked, note: attack ? `${attack.matched}/${attack.of} guessed` : null },
    extractor: { done: !!result?.bits.length, note: EXTRACTORS.find(x => x.id === extractorId)?.label },
    certify: { done: !!grade && grade.tone !== 'fail', note: grade?.label },
    use: { done: !!result?.bits.length, ready: !!result?.bits.length },
  }), [source, activeCount, n, visible.length, animating, asked, attack, result, extractorId, grade])

  // ── The coach ──────────────────────────────────────────────────────────────
  //
  // One sentence naming the single next action, read off the current report
  // rather than off a fixed script — so it stays correct when the student does
  // something out of order, which on a lab with seven panels they will.
  const coach = useMemo(() => {
    if (!activeCount) {
      return {
        text: 'Every wire has its gate switched off, so the register reads 0 on every shot. Turn at least one back on.',
        jump: 'hardware',
      }
    }
    if (!run) {
      return {
        text: `Press Run to harvest ${shots.toLocaleString()} shots and put them through certification.`
          + (forecastShots ? ` At this build GOLD needs about ${forecastShots.toLocaleString()} shots.` : ''),
        jump: 'harvest',
      }
    }
    if (animating) return null
    if (result && !result.bits.length) {
      return {
        text: 'The extractor emitted nothing: this stream does not carry enough measured entropy to justify a single output bit. Take more shots, or fix the hardware first.',
        jump: 'extractor',
      }
    }
    if (!report) return null

    if (coverage < 1) {
      return {
        text: `${n - activeCount} of ${n} wires carry no gate, so they contribute a constant 0 to every number. Certification caps at bronze until the whole register is generating.`,
        cta: { label: 'Wire every qubit', do: 'wire-all' },
        jump: 'hardware',
      }
    }

    const failed = id => report.failures.some(t => t.id === id)
    if (physical && !calibrated && (failed('entropy') || failed('monobit') || failed('uniform'))) {
      return {
        text: `The rotation is running at ${thetaDeg}°, not 90°, so each wire lands on 1 with probability ${p1.toFixed(3)} instead of 0.5. This one is a calibration error, and calibration errors are fixable.`,
        cta: { label: 'Recalibrate to 90°', do: 'recalibrate' },
        jump: 'hardware',
      }
    }
    if (relax > 0 && extractorId === 'none' && report.failures.length) {
      return {
        text: `The detector reads ${(relax * 100).toFixed(0)}% of your ones as zeros, and that happens after the quantum state is gone, so no calibration touches it. Buy the entropy back with an extractor instead.`,
        cta: { label: 'Try Von Neumann', do: 'von-neumann' },
        jump: 'extractor',
      }
    }
    if (report.failures.length) {
      const names = report.failures.map(t => t.label.split(' —')[0].split(' (')[0])
      return {
        text: `${report.failures.length} test${report.failures.length > 1 ? 's' : ''} failing: ${names.join(', ')}. Read the checklist for what each one measured, then change one thing and run again.`,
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
          text: `Every test passes, but on ${report.n.toLocaleString()} certified bits. GOLD needs ${GOLD_BITS.toLocaleString()}, because a small sample passes by luck about as often as it passes on merit.`,
          cta: { label: `Raise to ${need.toLocaleString()} shots`, do: 'set-shots', value: need },
          jump: 'harvest',
        }
      }
      if (n < MAX_QUBITS) {
        return {
          text: `Every test passes, but ${report.n.toLocaleString()} certified bits is short of the ${GOLD_BITS.toLocaleString()} GOLD needs and the shot slider is already at its maximum. A wider register harvests more bits per shot.`,
          cta: { label: 'Add a qubit', do: 'add-qubit' },
          jump: 'hardware',
        }
      }
      return {
        text: `Every test passes, but this extractor costs more throughput than ${MAX_QUBITS} qubits at ${SHOT_MAX.toLocaleString()} shots can cover. That trade is real: a deployed QRNG quotes a certified rate far below its raw sample rate for exactly this reason.`,
        jump: 'extractor',
      }
    }

    if (!asked) {
      return {
        text: 'Certified. Now find out what that is worth: let someone who knows how this box was built write down its next eight outputs before you run it.',
        cta: { label: 'Reveal the prediction', do: 'reveal' },
        jump: 'attack',
      }
    }
    if (attack && attack.matched === attack.of) {
      return {
        text: 'This box just earned a full certification and an attacker read its output before it ran. That gap is the whole reason device-independent certification exists: no test in the battery can see it.',
        jump: 'attack',
      }
    }
    if (physical) {
      return {
        text: 'A certified quantum generator, and the attacker had nothing to predict. Now load the vendor’s box and watch it earn the same grade.',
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

  const setSection = id => el => { sections.current[id] = el }

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        You are commissioning a <strong>Quantum Random Number Generator</strong> end to end:
        pick a <strong>source</strong>, wire the register, live with the <strong>detector</strong>{' '}
        you have, choose an <strong>extractor</strong>, and put the output through the same
        certification a real device must pass. Every quantum shot is a real statevector
        simulation — no <code>Math.random</code> anywhere in the signal path.
      </p>

      {/* Stage rail: table of contents and progress readout in one strip. */}
      <nav className="qrng-rail" aria-label="Commissioning stages">
        {STAGES.map((stage, i) => {
          const st = stageState[stage.id]
          const reachable = st.ready !== false
          return (
            <button
              key={stage.id}
              type="button"
              className={`qrng-rail-step${st.done ? ' is-done' : ''}`}
              onClick={() => jumpTo(stage.id)}
              disabled={!reachable}
              title={reachable
                ? `Go to stage ${i + 1}: ${stage.label}`
                : `${stage.label} opens once there are certified bits to work with`}
            >
              <span className="qrng-rail-num">{st.done ? <Check size={12} /> : i + 1}</span>
              <span className="qrng-rail-label">{stage.label}</span>
              {st.note && <span className="qrng-rail-note">{st.note}</span>}
            </button>
          )
        })}
      </nav>

      {/* Mission */}
      <div className="qrng-mission">
        <span className="qrng-mission-icon"><Target size={16} /></span>
        <div className="qrng-mission-body">
          <span className="qrng-mission-label">Mission</span>
          <span className="qrng-mission-text">
            Ship <strong>GOLD</strong>-certified bits: every test passing on at least{' '}
            {GOLD_BITS.toLocaleString()} certified bits, from a fully wired register. Then find out
            why passing every test still does not prove your generator is random.
          </span>
        </div>
        {grade && (
          <span className={`qrng-grade-pill is-${grade.tone}`}>
            <Award size={14} /> {grade.label}
          </span>
        )}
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
            {coach.jump && (
              <button
                type="button"
                className="qrng-btn-ghost qrng-btn-sm"
                onClick={() => jumpTo(coach.jump)}
              >
                Stage {stepOf(coach.jump)} <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Stage 1: the source ───────────────────────────────────────────── */}
      <section className="qrng-stage" ref={setSection('source')}>
        <header className="qrng-stage-head">
          <span className="qrng-stage-step">{stepOf('source')}</span>
          <span className="qrng-register-title">Entropy source</span>
          <span className="qrng-stage-note">What is actually producing the bits?</span>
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
            </button>
          ))}
        </div>

        <div className="qrng-presets">
          <span className="qrng-stream-label">Or load a device worth commissioning</span>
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

      {/* ── Stage 2: register + hardware ──────────────────────────────────── */}
      <section className="qrng-stage" ref={setSection('hardware')}>
        <header className="qrng-stage-head">
          <span className="qrng-stage-step">{stepOf('hardware')}</span>
          <span className="qrng-register-title">Register &amp; hardware</span>
          <div className="qrng-qubit-stepper">
            <button
              type="button"
              onClick={() => rebuild(() => setHadamards(p => (p.length < MAX_QUBITS ? [...p, true] : p)))}
              disabled={n >= MAX_QUBITS}
              aria-label="Add a qubit"
            >
              <Plus size={14} />
            </button>
            <span>{n} qubit{n > 1 ? 's' : ''}</span>
            <button
              type="button"
              onClick={() => rebuild(() => setHadamards(p => (p.length > MIN_QUBITS ? p.slice(0, -1) : p)))}
              disabled={n <= MIN_QUBITS}
              aria-label="Remove a qubit"
            >
              <Minus size={14} />
            </button>
          </div>
        </header>

        {hadamards.map((h, i) => (
          <div key={i} className={`qrng-lane${h ? ' is-super' : ''}`}>
            <span className="qrng-lane-label">q{i}</span>
            <span className="qrng-wire" aria-hidden="true" />
            <button
              type="button"
              className={`qrng-gate${h ? ' is-on' : ''}${h && !calibrated ? ' is-warn' : ''}`}
              onClick={() => rebuild(() => setHadamards(p => p.map((v, idx) => (idx === i ? !v : v))))}
              aria-pressed={h}
              title={h ? (calibrated ? 'Hadamard — a fair coin' : `RY(${thetaDeg}°) — miscalibrated`) : 'No gate: this wire stays |0⟩'}
            >
              {h ? (calibrated ? 'H' : 'RY') : '·'}
            </button>
            <span className="qrng-wire" aria-hidden="true" />
            <span className="qrng-lane-state">
              {!h ? '|0⟩ — no entropy'
                : calibrated ? '(|0⟩+|1⟩)/√2'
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
                <SlidersHorizontal size={13} /> Rotation calibration: <strong>{thetaDeg}°</strong>
                {calibrated ? ' — perfect H' : ' — drifted'}
              </span>
              <input
                type="range" min={DEG_MIN} max={DEG_MAX} step={1} value={thetaDeg}
                onChange={e => rebuild(() => setThetaDeg(Number(e.target.value)))}
              />
              <span className="qrng-fault-hint">
                A systematic error you <strong>can</strong> fix — recalibrate to 90°.
                {!calibrated && (
                  <>
                    {' '}
                    <button
                      type="button"
                      className="qrng-inline-fix"
                      onClick={() => rebuild(() => setThetaDeg(FAIR_DEG))}
                    >
                      Snap back to 90°
                    </button>
                  </>
                )}
              </span>
            </label>
            <label className="qrng-shots">
              <span className={relax > 0 ? 'qrng-bias-hot' : undefined}>
                <Gauge size={13} /> Detector relaxation: <strong>{(relax * 100).toFixed(0)}%</strong>
                {relax > 0 && ' — a true 1 can read as 0'}
              </span>
              <input
                type="range" min={0} max={0.5} step={0.02} value={relax}
                onChange={e => rebuild(() => setRelax(Number(e.target.value)))}
              />
              <span className="qrng-fault-hint">
                A fault you <strong>cannot</strong> calibrate away — it happens after the quantum
                state is gone. This is what stage {stepOf('extractor')} is for.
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
            <AlertTriangle size={14} /> This source has no physics in it, so calibration and
            detector faults do nothing to it — which is itself a tell, if you think to look.
          </p>
        )}
      </section>

      {/* ── Stage 3: harvest, with the picture of what was harvested ──────── */}
      <section className="qrng-stage" ref={setSection('harvest')}>
        <header className="qrng-stage-head">
          <span className="qrng-stage-step">{stepOf('harvest')}</span>
          <span className="qrng-register-title">Harvest</span>
          <span className="qrng-stage-note">
            Sample size is not a detail — it is what the certification is graded on.
          </span>
        </header>
        <div className="qrng-controls">
          <label className="qrng-shots">
            <span>
              Shots: <strong>{shots.toLocaleString()}</strong> ·{' '}
              {(shots * activeCount).toLocaleString()} raw bits
            </span>
            <input
              type="range" min={SHOT_MIN} max={SHOT_MAX} step={SHOT_STEP} value={shots}
              onChange={e => setShots(Number(e.target.value))}
            />
            <span className="qrng-fault-hint">
              {forecastShots
                ? <>At this build, GOLD needs roughly <strong>{forecastShots.toLocaleString()}</strong>{' '}
                  shots to clear {GOLD_BITS.toLocaleString()} certified bits.</>
                : <>This build cannot produce certified bits at all — check the register and the extractor.</>}
            </span>
          </label>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-ghost" onClick={measureOnce} disabled={animating}>
              <Zap size={15} /> Measure once
            </button>
            <button type="button" className="qrng-btn-primary" onClick={() => measure(shots)} disabled={animating}>
              <Dices size={16} /> Run {shots.toLocaleString()}×
            </button>
            <button type="button" className="qrng-btn-ghost" onClick={reset} disabled={!run} aria-label="Reset results">
              <RotateCcw size={14} />
            </button>
          </div>
        </div>

        {visible.length > 0 && (
          <div className="qrng-stream">
            <span className="qrng-stream-label">
              Harvested numbers{animating && <> · {visible.length.toLocaleString()} / {run.shots.length.toLocaleString()}</>}
            </span>
            <div className="qrng-stream-values">
              {visible.slice(-24).reverse().map((bits, idx) => (
                <span key={idx} className="qrng-chip">{bitsToValue(bits)}</span>
              ))}
              {visible.length > 24 && <span className="qrng-chip is-more">…</span>}
            </div>
          </div>
        )}

        {/* The histogram belongs to the run, so it sits with the run. It used
            to sit below the certification report, which put the picture of the
            data after the verdict on the data. */}
        {live && (
          <div className="qrng-histogram">
            <div className="qrng-hist-head">
              <span className="qrng-stream-label">
                Register distribution over {outcomes} values · {visible.length.toLocaleString()} shots
              </span>
              <span className="qrng-hist-chi">
                reduced χ² = {live.chi.reduced.toFixed(3)} · p = {fmtP(live.chi.p)}
              </span>
            </div>
            <div className="qrng-bars" style={{ '--_bars': outcomes }}>
              {expected > 0 && (
                <div
                  className="qrng-hist-expected"
                  style={{ bottom: `${Math.min(100, (expected / maxCount) * 100)}%` }}
                  title={`Even split: ${expected.toFixed(1)} shots per value`}
                />
              )}
              {Array.from({ length: outcomes }, (_, v) => {
                const c = live.counts[v] || 0
                return (
                  <div key={v} className={`qrng-bar-col${c === 0 ? ' is-empty' : ''}`} title={`${v}: ${c} shots`}>
                    <div className="qrng-bar-track">
                      <div className="qrng-bar-fill" style={{ height: `${(c / maxCount) * 100}%` }} />
                    </div>
                    <span className="qrng-bar-label">{v}</span>
                  </div>
                )
              })}
            </div>
            <span className="qrng-fault-hint">
              The dashed line is an even split. Watch how far the bars sit from it early in a run —
              that gap is sampling noise, not bias, and it is why sample size is graded.
            </span>
          </div>
        )}
      </section>

      {/* ── Stage 4: the attack ───────────────────────────────────────────── */}
      <section
        className={`qrng-attack${attack ? (attack.matched === attack.of ? ' is-broken' : ' is-safe') : ''}`}
        ref={setSection('attack')}
      >
        <header className="qrng-stage-head">
          <span className="qrng-stage-step is-alt">{stepOf('attack')}</span>
          <span className="qrng-register-title">The attacker</span>
          <span className="qrng-stage-note">
            Someone who knows how your box was built writes down its next {PREDICT_COUNT} outputs —
            before you press run.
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
            <ShieldCheck size={15} /> <strong>No prediction possible.</strong> A quantum measurement
            outcome is not written down anywhere before it happens, so there is no seed to steal and
            no state to copy. This is the only source here of which that is true — and it is the
            only property that matters, because it is the one no test below can check.
          </p>
        )}

        {asked && guess && !attack && (
          <p className="qrng-attack-verdict">
            Written down before the fact. Now run the generator and see how it does.
          </p>
        )}

        {attack && (
          <p className={`qrng-attack-verdict${attack.matched === attack.of ? ' is-broken' : ''}`}>
            <AlertTriangle size={15} />{' '}
            <strong>{attack.matched} of {attack.of} predicted correctly.</strong>{' '}
            {attack.matched === attack.of
              ? 'This generator will pass every test below and still hand your keys to anyone who knows how it was built. That is the whole problem: a statistical test measures what a stream looks like, never whether somebody else already has a copy of it.'
              : 'Not a clean break — take a fresh run and look again.'}
          </p>
        )}
      </section>

      {/* ── Stage 5: extractor ────────────────────────────────────────────── */}
      <section className="qrng-stage" ref={setSection('extractor')}>
        <header className="qrng-stage-head">
          <span className="qrng-stage-step">{stepOf('extractor')}</span>
          <span className="qrng-register-title">Randomness extractor</span>
          <span className="qrng-stage-note">
            No real device ships its raw bits. You buy entropy with throughput.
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
              <span className="qrng-pipe-sub">H∞ = {result.rawEntropy.toFixed(3)}</span>
            </div>
            <span className="qrng-pipe-arrow" aria-hidden="true">→</span>
            <div className="qrng-pipe-stage is-out">
              <span className="qrng-pipe-value">{result.bits.length.toLocaleString()}</span>
              <span className="qrng-pipe-label">certified bits</span>
              <span className="qrng-pipe-sub">
                {(result.throughput * 100).toFixed(1)}% throughput
                {report && <> · H∞ = {report.hMin.toFixed(3)}</>}
              </span>
            </div>
          </div>
        )}
        {result && !result.bits.length && (
          <p className="qrng-inert">
            <AlertTriangle size={14} /> The extractor emitted nothing: this source does not carry
            enough measured entropy to justify a single output bit. Take more shots, or fix the
            hardware.
          </p>
        )}
        {!result && (
          <p className="qrng-stage-empty">
            Harvest a run in stage {stepOf('harvest')} and the pipeline numbers appear here.
          </p>
        )}
      </section>

      {/* ── Stage 6: certification ────────────────────────────────────────── */}
      <section className="qrng-stage" ref={setSection('certify')}>
        <header className="qrng-stage-head">
          <span className="qrng-stage-step">{stepOf('certify')}</span>
          <span className="qrng-register-title">Certification</span>
          <span className="qrng-stage-note">
            NIST SP 800-90B min-entropy plus the SP 800-22 battery, read as p-values.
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
                <span className="qrng-metric-label">min-entropy / bit</span>
                <span className="qrng-metric-sub">SP 800-90B upper bound</span>
              </div>
              <div className="qrng-metric">
                <span className="qrng-metric-icon"><Gauge size={15} /></span>
                <span className="qrng-metric-value">{(report.mono.fraction * 100).toFixed(2)}%</span>
                <span className="qrng-metric-label">ones</span>
                <span className="qrng-metric-sub">p = {fmtP(report.mono.p)}</span>
              </div>
              <div className="qrng-metric">
                <span className="qrng-metric-icon"><BarChart3 size={15} /></span>
                <span className="qrng-metric-value">{report.chi.reduced.toFixed(3)}</span>
                <span className="qrng-metric-label">reduced χ²</span>
                <span className="qrng-metric-sub">p = {fmtP(report.chi.p)}</span>
              </div>
              <div className="qrng-metric">
                <span className="qrng-metric-icon"><Target size={15} /></span>
                <span className="qrng-metric-value">{report.n.toLocaleString()}</span>
                <span className="qrng-metric-label">certified bits</span>
                <span className="qrng-metric-sub">gold needs {GOLD_BITS.toLocaleString()}</span>
              </div>
            </div>

            <ul className="qrng-checklist">
              {report.tests.map(t => (
                <li key={t.id} className={`qrng-check${t.skipped ? ' is-skip' : t.ok ? ' is-ok' : ''}`}>
                  {t.skipped ? <Minus size={15} /> : t.ok ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                  <span>
                    <strong>{t.label}</strong> — {t.detail}
                    {!t.skipped && <em className="qrng-check-want"> (want {t.want})</em>}
                  </span>
                </li>
              ))}
            </ul>

            {coverage < 1 && (
              <p className="qrng-inert">
                <AlertTriangle size={14} /> {n - activeCount} of {n} wires carry no gate, so they
                contribute a constant 0 to every number. Certification caps at bronze until the whole
                register is generating.
              </p>
            )}
            <p className="qrng-alpha-note">
              A test fails at p &lt; {ALPHA}. One honest generator in a hundred fails any given test by
              luck, which is why a real suite runs many and reads the <em>pattern</em> of failures.
            </p>
          </div>
        ) : (
          <p className="qrng-stage-empty">
            Nothing to certify yet. Harvest a run in stage {stepOf('harvest')} and the full battery
            reports here.
          </p>
        )}
      </section>

      {/* ── Stage 7: use the bits ─────────────────────────────────────────── */}
      {result?.bits.length > 0 && (
        <section className="qrng-stage" ref={setSection('use')}>
          <header className="qrng-stage-head">
            <span className="qrng-stage-step">{stepOf('use')}</span>
            <span className="qrng-register-title">Use the bits</span>
            <span className="qrng-stage-note">Where perfect randomness is most often thrown away.</span>
          </header>

          <div className="qrng-key">
            <span className="qrng-stream-label"><KeyRound size={13} /> 128-bit key</span>
            <code className="qrng-key-value">{hexKey || '— not enough certified bits —'}</code>
            {hexKey && (
              <button type="button" className="qrng-btn-ghost" onClick={copyKey}>
                {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>

          {dice && (
            <div className="qrng-dice">
              <div className="qrng-dice-modes">
                <span className="qrng-stream-label">Roll a d6 from your bits</span>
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
                        ? <>Three bits give 0–7. Taking that <code>% 6</code> sends 6→1 and 7→2, so
                          two faces arrive twice as often — p = {fmtP(fair.p)}. Perfect quantum
                          bits, ruined by four characters of arithmetic.</>
                        : <>Values ≥ 6 are discarded and re-rolled: {dice.discarded.toLocaleString()} of{' '}
                          {dice.consumed.toLocaleString()} draws thrown away, and the result is
                          fair — p = {fmtP(fair.p)}. Every correct random-in-a-range routine has
                          this retry loop in it.</>}
                    </p>
                  </>
                )
              })()}
            </div>
          )}
        </section>
      )}

      {/* Circuit, for the record */}
      {physical && activeCount > 0 && (
        <details className="qrng-qasm">
          <summary>The circuit behind this run</summary>
          <pre>{describeCircuit(makeQrngCircuit(hadamards, theta), theta)}</pre>
        </details>
      )}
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
