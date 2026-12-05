import { useMemo, useState } from 'react'
import {
  Search, RotateCcw, Dices, ArrowLeft, ArrowRight, Check, Compass, Wand2, Target,
  Flag, Waves, Timer, Undo2,
} from 'lucide-react'
import { groverTimeline, optimalIterations } from '../../lib/quantum/grover.js'
import {
  DATABASE, N_QUBITS, toBits, hitProbability, expectedClassicalQueries,
  expectedGroverQueries, race, sampleCounts, oracleFlips,
} from '../../lib/quantum/groverSearch.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the Grover's Search project.
//
// The project promises a search that beats checking items one by one, and the
// old lab never searched: you picked the answer yourself, pressed "Run
// iteration" and watched bars, with no measurement, no hidden item and no
// classical search to compare against. It also jumped a whole iteration at a
// time, so the step the brief leans on (the oracle's sign flip changes no
// probability) could not be seen. It is now laid out like the QRNG and Bell
// benches, with two modules:
//
//   1. **Amplify**: mark one of 8 items, then apply the oracle and the
//      diffuser one at a time. The display shows signed amplitudes and the
//      mean the diffuser reflects them about; the module draws the circuit so
//      far and the success chance after each iteration, peak and overshoot.
//   2. **Race**: the item is hidden. Grover and a one-by-one search each run
//      500 times at a chosen register size, and the average query counts land
//      on a log-log chart against the two expected curves (N and √N).
//
// Numerics: amplitudes from lib/quantum/grover.js, measurement and the race
// from lib/quantum/groverSearch.js, both in the code track's convention
// (bits written q2 q1 q0, best iteration count floor((π/4)·√N)).

const N = 2 ** N_QUBITS
const OPT = optimalIterations(N_QUBITS) // 2 for 8 items
const MAX_ITER = 5
const SHOT_MIN = 64
const SHOT_MAX = 4096
const SHOT_STEP = 64
const RACE_TRIALS = 500
const RACE_MIN = 2
const RACE_MAX = 12
const BIG_N = 10

const STAGES = [
  { id: 'amplify', label: 'Amplify' },
  { id: 'race', label: 'Race' },
]

const pct = (v) => `${(v * 100).toFixed(1)}%`
const fmtAmp = (a) => `${a < 0 ? '−' : '+'}${Math.abs(a).toFixed(3)}`
const fmtQ = (q) => (q >= 100 ? q.toFixed(0) : q.toFixed(1))
const itemsLabel = (count) => (count >= 1024 ? `${(count / 1024).toLocaleString()}K` : count.toLocaleString())

// Race chart geometry: x is qubits n (so N = 2^n), y is log2(queries).
const CH = { w: 340, h: 190, l: 38, r: 10, t: 10, b: 30 }
const chartX = (n) => CH.l + ((n - RACE_MIN) / (RACE_MAX - RACE_MIN)) * (CH.w - CH.l - CH.r)
const chartY = (q) => CH.t + (1 - Math.log2(Math.max(1, q)) / RACE_MAX) * (CH.h - CH.t - CH.b)
const RACE_SIZES = Array.from({ length: RACE_MAX - RACE_MIN + 1 }, (_, i) => RACE_MIN + i)
const curve = (fn) => RACE_SIZES.map((n) => `${chartX(n).toFixed(1)},${chartY(fn(n)).toFixed(1)}`).join(' ')
const CLASSICAL_CURVE = curve((n) => expectedClassicalQueries(2 ** n))
const GROVER_CURVE = curve((n) => expectedGroverQueries(n))

export default function GroverLab() {
  const [stage, setStage] = useState('amplify')

  const [target, setTarget] = useState(5) // fig, |101⟩, as in the code track
  const [step, setStep] = useState(0)
  const [shots, setShots] = useState(1024)
  const [counts, setCounts] = useState(null)
  const [sawPeak, setSawPeak] = useState(false)
  const [sawOvershoot, setSawOvershoot] = useState(false)

  const [raceN, setRaceN] = useState(N_QUBITS)
  const [results, setResults] = useState({})

  const timeline = useMemo(() => groverTimeline(N_QUBITS, target, MAX_ITER), [target])
  const current = timeline[step]
  const probs = current.amplitudes.map((a) => a * a)
  const pTarget = probs[target]
  const done = Math.floor(step / 2) // completed iterations
  const phase = step === 0 ? 'start' : step % 2 ? 'oracle' : 'diffusion'
  const item = DATABASE[target]
  const lastStep = 2 * MAX_ITER

  // Any change to the circuit throws the measured counts away: counts left
  // next to a different state read as that state's.
  function goTo(next) {
    setStep(next)
    setCounts(null)
    if (next % 2 === 0 && next / 2 > OPT) setSawOvershoot(true)
  }
  const advance = () => step < lastStep && goTo(step + 1)
  function pickTarget(i) {
    setTarget(i)
    setStep(0)
    setCounts(null)
  }
  function measure() {
    setCounts(sampleCounts(probs, shots))
    if (step === 2 * OPT) setSawPeak(true)
  }
  function runRace(n) {
    setResults((prev) => ({ ...prev, [n]: race(n, RACE_TRIALS) }))
  }

  const sizes = Object.keys(results).map(Number).sort((a, b) => a - b)
  const biggest = sizes.length ? results[sizes[sizes.length - 1]] : null
  const shown = results[raceN] || null

  // ── The coach: one next action, read off the current state ──────────────
  const coach = useMemo(() => {
    if (stage === 'amplify') {
      if (phase === 'start') {
        return {
          text: `The H gates gave all 8 items the same amplitude, 1/√8 ≈ 0.354, so each has a 12.5% chance. Nothing points at ${item} yet. Apply the oracle to mark it.`,
          cta: { label: 'Apply the oracle', do: 'next' },
        }
      }
      if (phase === 'oracle') {
        return {
          text: done === 0
            ? `${item}’s amplitude flipped to −0.354, but every chance is still 12.5%. A chance is a square, so the sign does not show. The mean dropped to ${current.mean.toFixed(3)}. Apply the diffuser, which flips every bar to the other side of that mean.`
            : `The oracle flipped ${item}’s sign again. No probability has moved yet. Apply the diffuser.`,
          cta: { label: 'Apply the diffuser', do: 'next' },
        }
      }
      if (done < OPT) {
        return {
          text: `One iteration lifted ${item} from 12.5% to ${pct(pTarget)}. The other seven fell to ${pct(probs[(target + 1) % N])} each. Run another iteration: oracle, then diffuser.`,
          cta: { label: 'Apply the oracle', do: 'next' },
        }
      }
      if (done === OPT && !counts) {
        return {
          text: `${OPT} iterations put ${item} at ${pct(pTarget)}. For 8 items no other number of iterations does better. Measure to see how often the search really finds it.`,
          cta: { label: `Measure ${shots.toLocaleString()} shots`, do: 'measure' },
        }
      }
      if (done === OPT) {
        return {
          text: `${item} came up in ${counts[target].toLocaleString()} of ${shots.toLocaleString()} shots. Not every time: a run can miss, and then you run it again. Now see what one more iteration does.`,
          cta: { label: 'Apply the oracle', do: 'next' },
        }
      }
      return {
        text: `Past the peak: after ${done} iterations ${item} is at ${pct(pTarget)}. Each iteration turns the state by the same angle, and now it has turned past the target. The right place to stop is ${OPT}. Next, hide the item and race a one-by-one search.`,
        cta: { label: `Back to ${OPT} iterations`, do: 'peak' },
        jump: 'race',
      }
    }

    if (!biggest) {
      return {
        text: `The item is now hidden in a random place for each search. Press Race to run ${RACE_TRIALS} searches each way at N = ${(2 ** raceN).toLocaleString()} and count the oracle queries.`,
      }
    }
    if (biggest.n < 8) {
      const ratio = biggest.classical / biggest.grover
      return {
        text: `At N = ${biggest.N.toLocaleString()} Grover averaged ${fmtQ(biggest.grover)} queries and the one-by-one search ${fmtQ(biggest.classical)}. ${ratio < 2 ? 'A small gain. ' : ''}The gap grows with N. Race at ${BIG_N} qubits.`,
        cta: { label: `Race at ${(2 ** BIG_N).toLocaleString()} items`, do: 'big' },
      }
    }
    if (sizes.length < 3) {
      return {
        text: `At N = ${biggest.N.toLocaleString()} Grover needed about ${fmtQ(biggest.grover)} queries against about ${fmtQ(biggest.classical)}. Race at one or two more sizes and check the dots sit on the two lines.`,
      }
    }
    return {
      text: 'Checking one by one costs about N/2 queries. Grover costs about (π/4)√N, so 4 times as many items only doubles the cost. This is called a quadratic speedup. It is large, but it is not exponential, and it does not come from checking every item at once.',
    }
  }, [stage, phase, done, item, current.mean, pTarget, probs, target, counts, shots, biggest, raceN, sizes.length])

  function runCoach(cta) {
    if (cta.do === 'next') advance()
    else if (cta.do === 'measure') measure()
    else if (cta.do === 'peak') goTo(2 * OPT)
    else if (cta.do === 'big') { setRaceN(BIG_N); runRace(BIG_N) }
  }

  const stageDone = {
    amplify: sawPeak && sawOvershoot,
    race: sizes.length >= 3 && sizes[sizes.length - 1] >= 8,
  }

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    oracle: step >= 1,
    diffuser: step >= 2,
    overshoot: sawPeak && sawOvershoot,
    raced: sizes.length >= 3,
  })
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  const lamp = stage === 'amplify'
    ? phase === 'diffusion' && done === OPT
      ? { tone: 'ok', label: `${done} iterations: the peak` }
      : done > OPT && phase === 'diffusion'
        ? { tone: 'warn', label: `${done} iterations: past the peak` }
        : { tone: 'idle', label: `Iteration ${phase === 'oracle' ? `${done + 1}, half done` : done}` }
    : { tone: shown ? 'ok' : 'idle', label: `N = ${(2 ** raceN).toLocaleString()} items` }

  const phaseLabel = phase === 'start'
    ? 'After the H gates'
    : phase === 'oracle'
      ? `Iteration ${done + 1}: after the oracle`
      : `Iteration ${done}: after the diffuser`

  const flips = oracleFlips(target)
  const nextKind = step >= lastStep ? null : step % 2 === 0 ? 'oracle' : 'diffuser'

  return (
    <div className="qrng-lab grover-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Search size={14} /> Grover search</span>
          <span className="qrng-lamps">
            <span className={`qrng-lamp is-${lamp.tone}`} role="status">
              <span className="qrng-lamp-dot" /> {lamp.label}
            </span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> find one marked item among N. Each question to the oracle (the
            checker) is one query. Use about <strong>(π/4)√N</strong> queries instead of the
            about <strong>N/2</strong> that checking one by one needs.
          </span>
        </p>

        {stage === 'amplify' ? (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Chance of finding {item}</span>
              <span className="qrng-readout-value">{pct(pTarget)}</span>
              <span className="qrng-readout-meta">
                {phaseLabel}
                {counts && <><br />measured {counts[target].toLocaleString()} of {shots.toLocaleString()}</>}
              </span>
            </div>

            <div className="grover-display">
              <div className="qrng-hist-head">
                <span className="qrng-screen-label">Amplitude of each item</span>
                <span className="grover-amp-key">
                  {item} {fmtAmp(current.amplitudes[target])} · others {fmtAmp(current.amplitudes[(target + 1) % N])}
                </span>
              </div>
              <div className="grover-plot" role="img" aria-label={`Amplitudes, ${phaseLabel.toLowerCase()}`}>
                <span className="grover-zero" />
                <span className="grover-mean" style={{ top: `${50 - current.mean * 50}%` }}>
                  <span>mean {current.mean.toFixed(3)}</span>
                </span>
                {current.amplitudes.map((a, i) => (
                  <div
                    key={i}
                    className={`grover-col${i === target ? ' is-target' : ''}`}
                    title={`${DATABASE[i]} |${toBits(i)}⟩: amplitude ${fmtAmp(a)}, chance ${pct(probs[i])}`}
                  >
                    <span className="grover-half is-pos">
                      <span className="grover-bar" style={{ height: `${Math.max(0, a) * 100}%` }} />
                    </span>
                    <span className="grover-half is-neg">
                      <span className="grover-bar is-neg" style={{ height: `${Math.max(0, -a) * 100}%` }} />
                    </span>
                  </div>
                ))}
              </div>
              <div className="grover-col-labels">
                {current.amplitudes.map((a, i) => (
                  <span key={i} className={i === target ? 'is-target' : undefined}>
                    {toBits(i)}
                    {counts && <small>{counts[i]}</small>}
                  </span>
                ))}
              </div>
              <span className="qrng-screen-hint">
                A bar above the middle line is a positive amplitude. A bar below it is negative.
                The chance of an item is its amplitude squared. The dashed line is the mean (the
                average of all 8 bars). The diffuser flips every bar to the other side of it.
              </span>
            </div>
          </div>
        ) : (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Speedup at N = {(2 ** raceN).toLocaleString()}</span>
              <span className="qrng-readout-value">{shown ? `${(shown.classical / shown.grover).toFixed(1)}×` : '--'}</span>
              <span className="qrng-readout-meta">
                {shown
                  ? <>Grover: {fmtQ(shown.grover)} queries<br />One by one: {fmtQ(shown.classical)} queries<br />Average of {shown.trials} searches each</>
                  : 'Not raced at this size yet'}
              </span>
            </div>

            <div className="grover-display">
              <div className="qrng-hist-head">
                <span className="qrng-screen-label">Oracle queries per search</span>
              </div>
              <svg className="grover-race-chart" viewBox={`0 0 ${CH.w} ${CH.h}`} role="img" aria-label="Average queries against the number of items">
                {[0, 2, 4, 6, 8, 10, 12].map((e) => (
                  <g key={`y${e}`}>
                    <line className="grover-grid" x1={CH.l} x2={CH.w - CH.r} y1={chartY(2 ** e)} y2={chartY(2 ** e)} />
                    <text className="grover-tick" x={CH.l - 5} y={chartY(2 ** e) + 3} textAnchor="end">{itemsLabel(2 ** e)}</text>
                  </g>
                ))}
                {[2, 4, 6, 8, 10, 12].map((n) => (
                  <text key={`x${n}`} className="grover-tick" x={chartX(n)} y={CH.h - CH.b + 14} textAnchor="middle">{itemsLabel(2 ** n)}</text>
                ))}
                <text className="grover-tick" x={(CH.l + CH.w - CH.r) / 2} y={CH.h - 3} textAnchor="middle">items N</text>
                <line className="grover-cursor" x1={chartX(raceN)} x2={chartX(raceN)} y1={CH.t} y2={CH.h - CH.b} />
                <polyline className="grover-line is-classical" points={CLASSICAL_CURVE} />
                <polyline className="grover-line is-grover" points={GROVER_CURVE} />
                {sizes.map((n) => (
                  <g key={n}>
                    <circle className="grover-dot is-classical" cx={chartX(n)} cy={chartY(results[n].classical)} r={4} />
                    <circle className="grover-dot is-grover" cx={chartX(n)} cy={chartY(results[n].grover)} r={4} />
                  </g>
                ))}
              </svg>
              <span className="grover-legend">
                <span className="is-classical">One by one, expected ≈ N/2</span>
                <span className="is-grover">Grover, expected ≈ (π/4)√N + 1</span>
                <span>dots: your races</span>
              </span>
              <span className="qrng-screen-hint">
                Each grid line is 4 times the one before, on both axes. On this chart the
                one-by-one line climbs twice as steeply as Grover’s: cost N against cost √N.
              </span>
            </div>
          </div>
        )}

        <div className="qrng-transport">
          {stage === 'amplify' ? (
            <>
              <label className="qrng-shots">
                <span>Shots <strong>{shots.toLocaleString()}</strong></span>
                <input
                  type="range" min={SHOT_MIN} max={SHOT_MAX} step={SHOT_STEP} value={shots}
                  aria-valuetext={`${shots.toLocaleString()} shots`}
                  onChange={(e) => { setShots(Number(e.target.value)); setCounts(null) }}
                />
              </label>
              <div className="qrng-control-btns">
                <button
                  type="button" className="qrng-btn-ghost qrng-btn-icon"
                  onClick={() => goTo(step - 1)} disabled={step === 0}
                  aria-label="Undo the last step" title="Undo the last step"
                >
                  <Undo2 size={14} />
                </button>
                <button type="button" className="qrng-btn-primary" onClick={advance} disabled={!nextKind}>
                  {nextKind === 'diffuser' ? <><Waves size={16} /> Apply the diffuser</> : <><Flag size={16} /> Apply the oracle</>}
                </button>
                <button type="button" className="qrng-btn-ghost" onClick={measure}>
                  <Dices size={15} /> Measure {shots.toLocaleString()}×
                </button>
                <button
                  type="button" className="qrng-btn-ghost qrng-btn-icon"
                  onClick={() => goTo(0)} disabled={step === 0}
                  aria-label="Back to the start" title="Back to the start"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </>
          ) : (
            <>
              <label className="qrng-shots">
                <span>Qubits <strong>{raceN}</strong> <span className="qrng-shots-sub">· N = {(2 ** raceN).toLocaleString()} items</span></span>
                <input
                  type="range" min={RACE_MIN} max={RACE_MAX} step={1} value={raceN}
                  aria-valuetext={`${raceN} qubits, ${(2 ** raceN).toLocaleString()} items`}
                  onChange={(e) => setRaceN(Number(e.target.value))}
                />
              </label>
              <div className="qrng-control-btns">
                <button type="button" className="qrng-btn-primary" onClick={() => runRace(raceN)}>
                  <Timer size={16} /> Race {RACE_TRIALS} searches
                </button>
                <button
                  type="button" className="qrng-btn-ghost qrng-btn-icon"
                  onClick={() => setResults({})} disabled={!sizes.length}
                  aria-label="Clear results" title="Clear results"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </>
          )}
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
              {st.id === 'amplify' && <span className="qrng-rail-note">{done} iteration{done === 1 ? '' : 's'}</span>}
              {st.id === 'race' && sizes.length > 0 && <span className="qrng-rail-note">{sizes.length} size{sizes.length === 1 ? '' : 's'}</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'amplify' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Mark an item</span>
                <span className="qrng-stage-note">
                  The item you pick is the one the oracle says yes to. Picking another starts the search again.
                </span>
              </header>
              <div className="grover-items" role="group" aria-label="Marked item">
                {DATABASE.map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    className={`grover-item${target === i ? ' is-on' : ''}`}
                    onClick={() => pickTarget(i)}
                    aria-pressed={target === i}
                  >
                    <span className="grover-item-name">{name}</span>
                    <span className="grover-item-bits">{i} · |{toBits(i)}⟩</span>
                  </button>
                ))}
              </div>

              <header className="qrng-stage-head">
                <span className="qrng-register-title">Circuit so far</span>
                <span className="qrng-stage-note">The dashed box is the next step. Results are written q2 q1 q0, the way Qiskit prints them.</span>
              </header>
              <div className="grover-circuit-scroll">
                <div className="grover-circuit" role="img" aria-label={`Circuit: Hadamards, then ${done} full iterations${phase === 'oracle' ? ' and one oracle' : ''}, then measurement`}>
                  <span className="grover-wires" aria-hidden="true"><span /><span /><span /></span>
                  <span className="grover-qlabels">{[0, 1, 2].map((q) => <span key={q}>q{q}</span>)}</span>
                  <span className="grover-stack">{[0, 1, 2].map((q) => <span key={q} className="grover-gate">H</span>)}</span>
                  {Array.from({ length: Math.min(step + 1, lastStep) }, (_, s) => {
                    const kind = s % 2 === 0 ? 'oracle' : 'diffuser'
                    const next = s === step
                    return (
                      <span key={s} className={`grover-block is-${kind}${next ? ' is-next' : ''}`}>
                        {kind === 'oracle' ? 'Oracle' : 'Diffuser'}
                        <small>{Math.floor(s / 2) + 1}</small>
                      </span>
                    )
                  })}
                  <span className="grover-stack">{[0, 1, 2].map((q) => <span key={q} className="qrng-meter">M</span>)}</span>
                </div>
              </div>
              <p className="qrng-fault-hint">
                <strong>Inside the oracle for {item} |{toBits(target)}⟩:</strong>{' '}
                {flips.length
                  ? <>X on {flips.map((q) => `q${q}`).join(' and ')}, a controlled-controlled-Z on all three qubits, then the same X again. The X gates turn |{toBits(target)}⟩ into |111⟩, the one state the controlled-controlled-Z flips.</>
                  : <>just a controlled-controlled-Z, which flips the sign of |111⟩ and nothing else.</>}
              </p>
              <p className="qrng-fault-hint">
                <strong>Inside the diffuser:</strong> H and X on every qubit, the same
                controlled-controlled-Z, then X and H again. Together they flip every amplitude to
                the other side of the mean. (They also flip the sign of every amplitude at once,
                which no measurement can see.)
              </p>

              <header className="qrng-stage-head">
                <span className="qrng-register-title">Chance of finding {item} after k iterations</span>
                <span className="qrng-stage-note">Each iteration turns the state by the same angle, about 41°. Two turns land closest to the item. A third goes past it. The formula is sin²((2k + 1)θ) with sin θ = 1/√8.</span>
              </header>
              <div className="qrng-bars grover-curve" style={{ '--_bars': MAX_ITER + 1 }}>
                {Array.from({ length: MAX_ITER + 1 }, (_, k) => {
                  const p = hitProbability(N_QUBITS, k)
                  const here = k === done && phase !== 'oracle'
                  return (
                    <div key={k} className={`qrng-bar-col${here ? ' is-current' : ''}${k === OPT ? ' is-best' : ''}`} title={`k = ${k}: ${pct(p)}`}>
                      <span className="grover-curve-val">{pct(p)}</span>
                      <div className="qrng-bar-track">
                        <div className="qrng-bar-fill" style={{ height: `${p * 100}%` }} />
                      </div>
                      <span className="qrng-bar-label">k = {k}{k === OPT ? ' best' : ''}</span>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {stage === 'race' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The rules</span>
                <span className="qrng-stage-note">
                  Each search hides one item among N at a random place. A query is one question to
                  the oracle, which only says whether an item is the marked one.
                </span>
              </header>
              <ul className="grover-rules">
                <li>
                  <strong>One by one:</strong> check items in a random order until one says yes. If
                  the first N − 1 all say no, the last one must be it, so it is never checked.
                </li>
                <li>
                  <strong>Grover:</strong> run ⌊(π/4)√N⌋ iterations (one query each), measure, then
                  spend one more query checking the result. If the check says no, start again.
                </li>
              </ul>

              {sizes.length > 0 ? (
                <div className="grover-table-wrap" tabIndex={0} role="region" aria-label="Race results table, scrolls sideways">
                  <table className="grover-table">
                    <thead>
                      <tr>
                        <th scope="col">Items N</th>
                        <th scope="col">Grover iterations</th>
                        <th scope="col">Chance per try</th>
                        <th scope="col">Grover queries</th>
                        <th scope="col">One by one</th>
                        <th scope="col">Speedup</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sizes.map((n) => {
                        const r = results[n]
                        return (
                          <tr key={n} className={n === raceN ? 'is-current' : undefined}>
                            <td>{r.N.toLocaleString()}</td>
                            <td>{r.k}</td>
                            <td>{pct(r.p)}</td>
                            <td>{fmtQ(r.grover)} <small>expected {fmtQ(expectedGroverQueries(n))}</small></td>
                            <td>{fmtQ(r.classical)} <small>expected {fmtQ(expectedClassicalQueries(r.N))}</small></td>
                            <td>{(r.classical / r.grover).toFixed(1)}×</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="qrng-stage-empty">No races yet. Set the number of qubits with the slider above and press Race.</p>
              )}

              <p className="qrng-alpha-note">
                Grover does not check every item at once. If it did, one query would be enough.
                It needs about √N of them, and each one moves a little amplitude toward the answer.
                No quantum algorithm can search a list with no order in fewer than about √N
                queries, so this speedup is the best possible.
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
