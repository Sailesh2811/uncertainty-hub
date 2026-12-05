import { useCallback, useMemo, useState } from 'react'
import {
  KeyRound, Compass, Wand2, ArrowRight, Check, Target, Play, Repeat,
  RotateCcw, Cpu, Dices,
} from 'lucide-react'
import {
  gcd, modpow, multiplicativeOrder, coprimes, orbit, factorsFromOrder,
  periodFromOutcome, sampleOutcome, workBits, textbookCounting, expectedPeaks,
  countingProbabilities, periodFindingState, noisyProbabilities, successFrom,
  circuitCost, ladder, expectedAttempts, TARGETS,
} from '../../lib/quantum/shor.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the Shor factoring project (intermediate).
//
// The lab this replaces reported a 100% success rate for every base on every
// number, which is not what the algorithm does. It recovered the period by
// trying every multiple of every convergent denominator until one of them
// satisfied a^r = 1, and that search is a classical hunt for the order: it
// succeeded even on the outcome 0, the one that carries no information at all.
// A student could therefore watch a quantum measurement contribute nothing and
// be told it had worked.
//
// Everything here comes from lib/quantum/shor.js, which the lesson chapter and
// its simulator already share, so a number in this lab is a number that module
// computed from a two register statevector. One measured integer gives one
// continued fraction expansion and one candidate period, which is right about
// half the time at best, and that is the point: the algorithm is a loop.
//
// Three modules, three questions:
//   1. **Target**: which N, which base, and can this base work at all.
//   2. **Order finding**: the circuit, the outcome, the fraction, the period.
//   3. **Cost and noise**: what the circuit would cost on a device, and which
//      half of it the noise actually damages.

const STAGES = [
  { id: 'target', label: 'Target' },
  { id: 'finding', label: 'Order finding' },
  { id: 'hardware', label: 'Cost and noise' },
]

const COUNT_MIN = 5
const COUNT_MAX = 10
const ERROR_STEPS = [0, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.02]
const LOOP_CAP = 40

const pct = (v, d = 0) => (v == null ? '--' : `${(v * 100).toFixed(d)}%`)

const REASONS = {
  'odd-order': 'the order is odd, so it cannot be halved',
  'minus-one': 'a to the power r over 2 is N minus 1, so both gcds only give 1 and N',
  trivial: 'both gcds only give 1 and N',
  'no-order': 'this base has no order mod N',
}

/* The circuit, drawn as a circuit. Counting wires on top, the work register as
   one thick wire below, and every controlled multiplier shown at its own
   counting qubit. A multiplier that came out as the identity is drawn dashed,
   because it is still in the algorithm: deleting it needs the order, which is
   the thing being looked for. */
function LadderCircuit({ N, a, n, rows }) {
  const rowH = 20
  const headW = 46
  const colW = 34
  const cols = rows.length + 3
  const W = headW + colW * cols + 10
  const H = 26 + n * rowH + 44
  const y = (q) => 22 + q * rowH
  const workY = 22 + n * rowH + 10
  const cx = (i) => headW + colW * i + colW / 2

  return (
    <div className="shor-circuit" tabIndex={0} role="region" aria-label="Order finding circuit, scrolls sideways">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img"
        aria-label={`Order finding circuit for ${N} with base ${a}`}>
        {Array.from({ length: n }, (_, q) => (
          <g key={q}>
            <text x="4" y={y(q) + 3} className="shor-wire-label">q{q}</text>
            <line x1={headW - 8} y1={y(q)} x2={W - 6} y2={y(q)} className="shor-wire" />
          </g>
        ))}
        <text x="4" y={workY - 3} className="shor-wire-label">work</text>
        <text x="4" y={workY + 8} className="shor-wire-label">|1⟩</text>
        <line x1={headW - 8} y1={workY} x2={W - 6} y2={workY} className="shor-wire is-bus" />

        {/* Hadamards on every counting qubit */}
        {Array.from({ length: n }, (_, q) => (
          <g key={`h${q}`}>
            <rect x={cx(0) - 9} y={y(q) - 8} width="18" height="16" rx="3" className="shor-gate" />
            <text x={cx(0)} y={y(q) + 4} textAnchor="middle" className="shor-gate-text">H</text>
          </g>
        ))}

        {/* The controlled multiplication ladder */}
        {rows.map((row, i) => (
          <g key={`m${row.q}`} className={row.trivial ? 'is-trivial' : undefined}>
            <line x1={cx(i + 1)} y1={y(row.q)} x2={cx(i + 1)} y2={workY}
              className={`shor-link${row.trivial ? ' is-trivial' : ''}`} />
            <circle cx={cx(i + 1)} cy={y(row.q)} r="3.2"
              className={`shor-dot${row.trivial ? ' is-trivial' : ''}`} />
            <rect x={cx(i + 1) - 14} y={workY - 9} width="28" height="18" rx="3"
              className={`shor-gate${row.trivial ? ' is-trivial' : ''}`} />
            <text x={cx(i + 1)} y={workY + 4} textAnchor="middle" className="shor-gate-text">
              ×{row.multiplier}
            </text>
          </g>
        ))}

        {/* Inverse QFT across the counting register */}
        <rect x={cx(rows.length + 1) - 15} y={y(0) - 10} width="30" height={(n - 1) * rowH + 20}
          rx="4" className="shor-gate is-block" />
        <text x={cx(rows.length + 1)} y={y(0) + (n - 1) * rowH / 2 + 4} textAnchor="middle"
          className="shor-gate-text">QFT†</text>

        {/* Measurement of the counting register */}
        {Array.from({ length: n }, (_, q) => (
          <g key={`m2${q}`}>
            <rect x={cx(rows.length + 2) - 9} y={y(q) - 8} width="18" height="16" rx="3" className="shor-gate is-meter" />
            <path d={`M${cx(rows.length + 2) - 5} ${y(q) + 3} a 5 5 0 0 1 10 0`} className="shor-meter-arc" />
            <line x1={cx(rows.length + 2)} y1={y(q) + 3} x2={cx(rows.length + 2) + 4} y2={y(q) - 3} className="shor-meter-arc" />
          </g>
        ))}
        <text x={W - 6} y={H - 4} textAnchor="end" className="shor-wire-label">
          read the counting register as one integer k
        </text>
      </svg>
    </div>
  )
}

/* The outcome distribution, with where the peaks belong marked separately from
   where the mass actually is. The two agree on a perfect device and come apart
   as soon as the gates do not. */
function OutcomeChart({ probs, n, peaks, last, usable }) {
  const W = 460
  const H = 190
  const pad = 26
  const size = 2 ** n
  const max = probs ? Math.max(...probs, 1e-12) : 1
  const xOf = (k) => pad + (k / (size - 1)) * (W - pad - 10)
  const yOf = (p) => H - pad - (p / max) * (H - pad - 18)

  return (
    <div className="shor-plot">
      <span className="qrng-screen-label">Chance of each result k on the counting qubits</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Counting register outcome distribution">
        <line x1={pad} y1={H - pad} x2={W - 8} y2={H - pad} className="shor-axis" />
        {usable && peaks.map((k) => (
          <line key={`p${k}`} x1={xOf(k)} y1={12} x2={xOf(k)} y2={H - pad} className="shor-peak-mark" />
        ))}
        {probs && Array.from(probs, (p, k) => (
          p > max * 0.004
            ? <line key={k} x1={xOf(k)} y1={H - pad} x2={xOf(k)} y2={yOf(p)} className="shor-bar" />
            : null
        ))}
        {last != null && (
          <g>
            <line x1={xOf(last)} y1={10} x2={xOf(last)} y2={H - pad} className="shor-shot" />
            <circle cx={xOf(last)} cy={10} r="3.5" className="shor-shot-dot" />
          </g>
        )}
        <text x={pad} y={H - 9} className="shor-axis-text">k = 0</text>
        <text x={W - 8} y={H - 9} textAnchor="end" className="shor-axis-text">{size}</text>
      </svg>
      <span className="qrng-screen-hint">
        {usable
          ? <>Each bar is the chance of one result. The dashed lines show where the tall bars (peaks) belong: at multiples of 2<sup>{n}</sup> / r. The marker is your last shot.</>
          : <>Pick a base that can work, and the peaks appear.</>}
      </span>
    </div>
  )
}

/* The sequence the whole algorithm is about, with one period shaded. */
function OrbitChart({ values, N, r, coprime }) {
  const W = 300
  const H = 120
  const pad = 20
  const bw = values.length ? (W - pad - 8) / values.length : 0
  const yOf = (v) => H - pad - (v / Math.max(1, N)) * (H - pad - 14)

  return (
    <div className="shor-plot">
      <span className="qrng-screen-label">The powers of a, mod N. The shaded block is one period.</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Powers of the base modulo N">
        {coprime && r > 0 && r <= values.length && (
          <rect x={pad} y={10} width={bw * r} height={H - pad - 10} className="shor-period-band" />
        )}
        {values.map((v, x) => (
          <rect key={x} x={pad + x * bw + 0.8} y={yOf(v)} width={Math.max(1.2, bw - 1.6)}
            height={H - pad - yOf(v)} className={`shor-orbit-bar${r && x % r === 0 ? ' is-tooth' : ''}`} />
        ))}
        <line x1={pad} y1={H - pad} x2={W - 8} y2={H - pad} className="shor-axis" />
        <text x={pad} y={H - 7} className="shor-axis-text">x = 0</text>
        <text x={W - 8} y={H - 7} textAnchor="end" className="shor-axis-text">x</text>
      </svg>
    </div>
  )
}

export default function ShorLab() {
  const [N, setN] = useState(15)
  const [a, setA] = useState(7)
  const [n, setN0] = useState(8)
  const [p2, setP2] = useState(0)
  const [stage, setStage] = useState('target')
  const [log, setLog] = useState([])

  const m = workBits(N)
  const common = gcd(a, N)
  const coprime = common === 1
  const order = useMemo(() => (coprime ? multiplicativeOrder(a, N) : null), [a, N, coprime])
  const reduction = useMemo(() => factorsFromOrder(N, a, order), [N, a, order])
  const usable = coprime && reduction.factors !== null

  const probs = useMemo(
    () => (usable ? noisyProbabilities(N, a, n, { p2 }) : null),
    [usable, N, a, n, p2],
  )
  const clean = useMemo(
    () => (usable ? countingProbabilities(periodFindingState(N, a, n)) : null),
    [usable, N, a, n],
  )
  const rate = useMemo(() => (probs ? successFrom(probs, N, a, n) : null), [probs, N, a, n])
  const cleanRate = useMemo(() => (clean ? successFrom(clean, N, a, n) : null), [clean, N, a, n])
  const cost = useMemo(() => circuitCost(N, a, n), [N, a, n])
  const allRows = useMemo(() => ladder(N, a, n), [N, a, n])
  const loop = useMemo(() => expectedAttempts(N, n), [N, n])
  const peaks = useMemo(() => (order ? expectedPeaks(n, order) : []), [n, order])
  const census = useMemo(() => coprimes(N).map((base) => {
    const r = multiplicativeOrder(base, N)
    const red = factorsFromOrder(N, base, r)
    return { base, r, reason: red.reason, ok: red.factors !== null }
  }), [N])
  const values = useMemo(
    () => (coprime ? orbit(a, N, Math.min(2 * (order || 8) + 1, 28)) : []),
    [a, N, coprime, order],
  )

  const found = log.find((row) => row.factors) || null
  const last = log.length ? log[0] : null

  const clear = useCallback(() => setLog([]), [])

  const shoot = useCallback((base, overP) => {
    const use = base ?? a
    const dev = overP ?? p2
    if (gcd(use, N) !== 1) {
      const f = [gcd(use, N), N / gcd(use, N)].sort((p, q) => p - q)
      return { id: Math.random(), a: use, k: null, r: null, factors: f, reason: 'lucky-gcd' }
    }
    const dist = noisyProbabilities(N, use, n, { p2: dev })
    const k = sampleOutcome(dist)
    const { r, convergents: chain } = periodFromOutcome(k, n, use, N)
    const red = factorsFromOrder(N, use, r)
    return { id: Math.random(), a: use, k, r, chain, factors: red.factors, reason: r ? red.reason : 'no-period' }
  }, [a, N, n, p2])

  const runShot = useCallback((over = {}) => {
    if (over.p2 != null) setP2(over.p2)
    setLog((prev) => [shoot(over.base, over.p2), ...prev].slice(0, 60))
  }, [shoot])

  const runLoop = useCallback(() => {
    const bases = coprimes(N)
    const out = []
    for (let i = 0; i < LOOP_CAP; i += 1) {
      const base = bases[Math.floor(Math.random() * bases.length)]
      const row = shoot(base)
      out.push(row)
      if (row.factors) break
    }
    if (out.length) setA(out[out.length - 1].a)
    // Newest first, built outside the updater: StrictMode runs an updater
    // twice, and an in-place reverse inside it undoes itself.
    const newest = [...out].reverse()
    setLog((prev) => [...newest, ...prev].slice(0, 60))
  }, [N, shoot])

  const changeN = useCallback((next) => {
    setN(next)
    const bases = coprimes(next)
    setA(next === 15 ? 7 : bases[Math.min(1, bases.length - 1)])
    setLog([])
  }, [])

  const pick = useCallback((base) => { setA(base); setLog([]) }, [])
  const changeCounting = useCallback((next) => { setN0(next); setLog([]) }, [])
  const changeError = useCallback((next) => { setP2(next); setLog([]) }, [])

  const stageDone = {
    target: usable,
    finding: log.length > 0,
    hardware: p2 > 0 && log.some((row) => row.k != null),
  }

  let coach = null
  if (!coprime) {
    coach = {
      text: <>The base {a} shares the factor {common} with {N}. So a greatest common divisor (gcd) already gives the answer, and no circuit is needed. The algorithm checks for this first. For the huge numbers RSA uses it almost never happens.</>,
      cta: { label: 'Pick a base with no shared factor', run: () => pick(census[0].base) },
      jump: 'target',
    }
  } else if (!usable) {
    coach = {
      text: <>Base {a} has order {order}, and {REASONS[reduction.reason] || 'it cannot produce factors'}. The quantum part would work perfectly, and the arithmetic after it would still give you nothing. So the loop throws this base away and draws another.</>,
      cta: { label: 'Pick a base that can work', run: () => pick((census.find((c) => c.ok) || census[0]).base) },
      jump: 'target',
    }
  } else if (!log.length) {
    coach = {
      text: <>Base {a} has order {order}, which is even and useful. Run one shot. The counting qubits give a number near a multiple of 2<sup>{n}</sup> / {order}. A method called continued fractions then turns that number into a guess for the period.</>,
      cta: { label: 'Run one shot', run: () => runShot() },
      jump: 'finding',
    }
  } else if (!found) {
    coach = {
      text: <>{log.length} shot{log.length === 1 ? '' : 's'} and no factors yet. That is normal, not a fault. This base returns the period about {pct(rate.period)} of the time. Keep shooting, or let the loop draw fresh bases for you.</>,
      cta: { label: 'Run one shot', run: () => runShot() },
      jump: 'finding',
    }
  } else if (p2 === 0) {
    coach = {
      text: <>You have {N} = {found.factors[0]} × {found.factors[1]} on a device with perfect gates. Now give it real ones. This circuit has {cost.cx.toLocaleString()} two-qubit gates. Watch which half of it the errors damage.</>,
      cta: { label: 'Set the gate error to 0.1%', run: () => { changeError(0.001); setStage('hardware') } },
      jump: 'hardware',
    }
  } else {
    coach = {
      text: <>At {(p2 * 100).toFixed(2)}% error per two-qubit gate this base returns the period {pct(rate.period)} of the time. With perfect gates it was {pct(cleanRate.period)}. Errors in the first half (the ladder of multiplications) leave the peaks standing. Errors in the second half (the inverse QFT) are what blur them.</>,
      cta: null,
      jump: 'hardware',
    }
  }

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    bases: a !== 7 || N !== 15,
    dud: coprime && !usable,
    shot: log.some((row) => row.k != null),
    factors: !!found,
    noisy: p2 > 0 && log.some((row) => row.k != null),
  })

  const stageIdx = STAGES.findIndex((s) => s.id === stage)
  const survive = (gates) => (1 - (p2 * 15) / 16) ** gates
  const onPeak = probs && order ? peaks.reduce((s, k) => s + probs[k], 0) : null

  return (
    <div className="qrng-lab shor-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><KeyRound size={14} /> Factoring by finding a period</span>
          <span className="qrng-lamps">
            <span className={`qrng-lamp is-${usable ? 'ok' : 'warn'}`}>
              <span className="qrng-lamp-dot" /> N = {N}, base {a}
            </span>
            <span className={`qrng-lamp is-${p2 ? 'warn' : 'idle'}`} role="status">
              <span className="qrng-lamp-dot" />
              {p2 ? `${(p2 * 100).toFixed(2)}% per two-qubit gate` : 'perfect gates'}
            </span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> the powers of a number, taken mod {N}, repeat. The length of the
            repeat is the period (also called the order, r). Find it with a quantum measurement, turn
            it into the factors of {N}, and count what the circuit would cost on a real machine.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Factors of {N}</span>
            <span className="qrng-readout-value">
              {found ? `${found.factors[0]} × ${found.factors[1]}` : '--'}
            </span>
            <span className="sr-only" aria-live="polite">
              {found
                ? `Factors of ${N} found: ${found.factors[0]} times ${found.factors[1]}, after ${log.length} shot${log.length === 1 ? '' : 's'}.`
                : log.length ? `${log.length} shot${log.length === 1 ? '' : 's'} taken, no factors yet.` : ''}
            </span>
            <span className="qrng-readout-meta">
              <span className="shor-meta-line">{log.length} shot{log.length === 1 ? '' : 's'} taken</span>
              <span className="shor-meta-line">
                {usable ? `this base works ${pct(rate.period)} of the time` : 'this base cannot work'}
              </span>
              <span className="shor-meta-line">order r = {order ?? '·'}, {n} counting qubits</span>
              {p2 > 0 && <span className="shor-meta-line">perfect gates would give {pct(cleanRate.period)}</span>}
            </span>
          </div>
          <div className="shor-display">
            <OutcomeChart probs={probs} n={n} peaks={peaks} last={last ? last.k : null} usable={usable} />
          </div>
        </div>

        <div className="qrng-transport">
          <label className="qrng-shots">
            <span>Counting qubits <strong>{n}</strong> (2<sup>{n}</sup> = {(2 ** n).toLocaleString()} outcomes)</span>
            <input type="range" min={COUNT_MIN} max={COUNT_MAX} step="1" value={n}
              onChange={(e) => changeCounting(Number(e.target.value))} aria-label="Counting qubits"
              aria-valuetext={`${n} counting qubits, ${(2 ** n).toLocaleString()} outcomes`} />
          </label>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-primary" onClick={() => runShot()} disabled={!coprime}>
              <Play size={15} /> Run one shot
            </button>
            <button type="button" className="qrng-btn-ghost" onClick={runLoop}>
              <Repeat size={14} /> Run the loop
            </button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={clear}
              disabled={!log.length} aria-label="Clear the shots" title="Clear the shots">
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
              <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={coach.cta.run}>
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
            <button key={st.id} type="button" role="tab" aria-selected={stage === st.id}
              tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}>
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'target' && <span className="qrng-rail-note">{census.filter((c) => c.ok).length} of {census.length} bases work</span>}
              {st.id === 'finding' && <span className="qrng-rail-note">{usable ? `${pct(cleanRate.period)} per shot` : 'no period'}</span>}
              {st.id === 'hardware' && <span className="qrng-rail-note">{cost.cx.toLocaleString()} two-qubit gates</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'target' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The number and the base</span>
              </header>
              <p className="qrng-alpha-note">
                Pick a number a (the base). Its order is the smallest r with a<sup>r</sup> = 1
                mod {N}. If you know r, you can usually work out the factors of {N}. None of the
                bases below shares a factor with {N}, so none gives the answer away. Only some of
                them can finish the job.
              </p>
              <div className="qrng-control-btns" style={{ flexWrap: 'wrap' }}>
                <span className="shor-inline-label">N =</span>
                {TARGETS.map((t) => (
                  <button key={t} type="button" aria-pressed={N === t} aria-label={`N = ${t}`} className={N === t ? 'qrng-btn-primary' : 'qrng-btn-ghost'}
                    onClick={() => changeN(t)}>{t}</button>
                ))}
                <button type="button" className="qrng-btn-ghost"
                  onClick={() => pick(census[Math.floor(Math.random() * census.length)].base)}>
                  <Dices size={14} /> Random base
                </button>
              </div>

              <div className="shor-census">
                {census.map((c) => (
                  <button key={c.base} type="button" aria-pressed={c.base === a}
                    className={`shor-base${c.ok ? ' is-ok' : ' is-dud'}${c.base === a ? ' is-active' : ''}`}
                    onClick={() => pick(c.base)}>
                    <span className="shor-base-a">a = {c.base}</span>
                    <span className="shor-base-r">order {c.r}</span>
                    <span className="shor-base-why">
                      {c.ok ? 'gives factors' : c.reason === 'odd-order' ? 'odd order' : 'half power is N minus 1'}
                    </span>
                  </button>
                ))}
              </div>

              <div className="shor-two">
                <OrbitChart values={values} N={N} r={order || 0} coprime={coprime} />
                <table className="lab-facts">
                  <tbody>
                    <tr><th>Order of {a} mod {N}</th><td>{order ?? 'shares a factor'}</td></tr>
                    <tr>
                      <th>a to the power r over 2</th>
                      <td>{order && order % 2 === 0 ? modpow(a, order / 2, N) : '·'}
                        {order && order % 2 !== 0 && <small> the order is odd</small>}</td>
                    </tr>
                    <tr>
                      <th>The two gcds to take</th>
                      <td>
                        {reduction.half != null
                          ? <>gcd({reduction.half - 1}, {N}) and gcd({reduction.half + 1}, {N})</>
                          : '·'}
                      </td>
                    </tr>
                    <tr>
                      <th>Factors</th>
                      <td className={usable ? 'shor-good' : 'shor-bad'}>
                        {usable ? `${reduction.factors[0]} and ${reduction.factors[1]}` : 'no factors from this base'}
                      </td>
                    </tr>
                    <tr>
                      <th>Bases that can work</th>
                      <td>{census.filter((c) => c.ok).length} of {census.length}<small> the rest are thrown away</small></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {stage === 'finding' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The circuit and what it returns</span>
              </header>
              <p className="qrng-alpha-note">
                Counting qubit j switches on one multiplication, by a<sup>2<sup>j</sup></sup> mod {N}.
                A multiplication by 1 is drawn dashed. It does nothing and could be deleted, but
                only by someone who already knows the order.
              </p>
              <LadderCircuit N={N} a={a} n={n} rows={allRows} />

              <div className="shor-two">
                <table className="lab-facts">
                  <tbody>
                    <tr><th>Counting qubits</th><td>{n}<small> the textbook asks for {textbookCounting(N)}</small></td></tr>
                    <tr><th>Work qubits</th><td>{m}<small> enough to hold a value below {N}</small></td></tr>
                    <tr><th>The peaks belong at k =</th><td>{order ? peaks.slice(0, 5).join(', ') + (peaks.length > 5 ? ' …' : '') : '·'}</td></tr>
                    <tr><th>One shot gives the order</th><td>{pct(cleanRate ? cleanRate.period : null, 1)}</td></tr>
                    <tr>
                      <th>Shots to the first factors</th>
                      <td>{loop.attempts.toFixed(1)}<small> on average, over every base, good and bad</small></td>
                    </tr>
                  </tbody>
                </table>

                <div className="shor-chain">
                  <span className="qrng-screen-label">The last shot, step by step</span>
                  {!last && <p className="qrng-empty">Run a shot and the expansion appears here.</p>}
                  {last && last.k == null && (
                    <p className="qrng-empty">
                      Base {last.a} shares a factor with {N}, so this one never reached the circuit.
                    </p>
                  )}
                  {last && last.k != null && (
                    <>
                      <p className="shor-chain-head">
                        Measured k = <strong>{last.k}</strong>, so the fraction is {last.k} / {2 ** n} = {(last.k / 2 ** n).toFixed(5)}.
                        Continued fractions list the simple fractions closest to it. The bottom
                        number q of the right one is the period.
                      </p>
                      <table className="lab-facts shor-chain-table">
                        <thead>
                          <tr><th>Close fraction</th><th>Bottom q</th><th>a<sup>q</sup> mod {N}</th></tr>
                        </thead>
                        <tbody>
                          {last.chain.map((row, i) => (
                            <tr key={i} className={row.q === last.r ? 'is-hit' : undefined}>
                              <td>{row.p} / {row.q}</td>
                              <td>{row.q}</td>
                              <td>{row.q < N ? modpow(last.a, row.q, N) : 'too large'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <p className={`qrng-attack-verdict ${last.factors ? 'is-ok' : 'is-warn'}`}>
                        {last.factors
                          ? `The first q with a to the power q equal to 1 is ${last.r}. That is the period, and it gives ${N} = ${last.factors[0]} × ${last.factors[1]}.`
                          : last.r
                            ? `The period came back as ${last.r}, and ${REASONS[last.reason] || 'it gives no factors'}. Draw another base.`
                            : 'No q passes the check, so this shot gives no period. This happens when the result is not near a peak. A result of k = 0 does it every time.'}
                      </p>
                    </>
                  )}
                </div>
              </div>

              {log.length > 0 && (
                <div className="qk-log shor-log">
                  <div className="qk-log-row shor-log-row qk-log-head">
                    <span>Base</span><span>Result k</span><span>Period</span><span>Outcome</span>
                  </div>
                  {log.slice(0, 8).map((row) => (
                    <div className="qk-log-row shor-log-row" key={row.id}>
                      <span>{row.a}</span>
                      <span>{row.k ?? 'gcd'}</span>
                      <span>{row.r ?? '·'}</span>
                      <span className={row.factors ? 'qk-log-good' : undefined}>
                        {row.factors ? `${row.factors[0]} × ${row.factors[1]}` : row.reason === 'no-period' ? 'no period' : REASONS[row.reason] ? 'unusable order' : '·'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {stage === 'hardware' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">What it would cost, and what breaks first</span>
              </header>
              <p className="qrng-alpha-note">
                The simple way to build a multiplication is to hand its matrix to a compiler.
                That costs about 4<sup>{m + 1}</sup> / 4 two-qubit gates each, a number that
                explodes as the work qubits grow. It is the honest price of the simple way, and
                nobody would do it at scale. A circuit built from adders, like long
                multiplication, costs far less: the gate count grows as the cube of the number
                of bits.
              </p>

              <div className="shor-two">
                <table className="lab-facts">
                  <tbody>
                    <tr><th>Qubits</th><td>{cost.qubits}<small> {n} counting and {m} work</small></td></tr>
                    <tr>
                      <th>Multipliers to build</th>
                      <td>{cost.multipliers} of {n}
                        {cost.trivial > 0 && <small> {cost.trivial} are the identity, which you only know once you know r</small>}</td>
                    </tr>
                    <tr><th>Two-qubit gates each</th><td>{cost.perMultiplier.toLocaleString()}</td></tr>
                    <tr><th>The ladder of multiplications</th><td>{cost.ladderCx.toLocaleString()}</td></tr>
                    <tr><th>The inverse QFT</th><td>{cost.qftCx.toLocaleString()}</td></tr>
                    <tr><th>Total</th><td className="shor-bad">{cost.cx.toLocaleString()}</td></tr>
                    <tr>
                      <th>If every multiplier is built</th>
                      <td>{circuitCost(N, a, n, { skipTrivial: false }).cx.toLocaleString()}
                        <small> what it costs if you do not already know r</small></td>
                    </tr>
                  </tbody>
                </table>

                <div className="shor-device">
                  <label className="qrng-shots">
                    <span>Error per two-qubit gate <strong>{p2 === 0 ? 'none' : `${(p2 * 100).toFixed(2)}%`}</strong></span>
                    <input type="range" min="0" max={ERROR_STEPS.length - 1} step="1"
                      value={ERROR_STEPS.indexOf(p2) < 0 ? 0 : ERROR_STEPS.indexOf(p2)}
                      onChange={(e) => changeError(ERROR_STEPS[Number(e.target.value)])}
                      aria-label="Error per two-qubit gate"
                      aria-valuetext={p2 === 0 ? 'no error' : `${(p2 * 100).toFixed(2)} percent per two-qubit gate`} />
                  </label>
                  <table className="lab-facts">
                    <tbody>
                      <tr><th>Ladder runs with no error</th><td>{pct(survive(cost.ladderCx), 1)}</td></tr>
                      <tr><th>Inverse QFT runs with no error</th><td>{pct(survive(cost.qftCx), 1)}</td></tr>
                      <tr>
                        <th>Chance still on the peaks</th>
                        <td>{pct(onPeak, 1)}<small> errors in the ladder do not move them</small></td>
                      </tr>
                      <tr>
                        <th>One shot gives the order</th>
                        <td className={rate && cleanRate && rate.period < cleanRate.period * 0.9 ? 'shor-bad' : 'shor-good'}>
                          {pct(rate ? rate.period : null, 1)}
                          <small> {pct(cleanRate ? cleanRate.period : null, 1)} on perfect gates</small>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <p className="qrng-attack-verdict is-warn">
                <Cpu size={13} style={{ verticalAlign: '-2px' }} />{' '}
                The two halves fail in different ways. An error in the ladder moves the work
                qubits onto a different repeating sequence. The peaks do not depend on where the
                sequence starts, so they stay where they were. An error in the inverse QFT hits
                the counting qubits themselves, and that is what blurs the peaks. This model
                counts every error as a total loss, so it is pessimistic. For 15 with base 7, at
                1% per two-qubit gate and eight counting qubits, it leaves 53% of the chance on
                the peaks. An Aer noise model measures 66%.
              </p>

              <p className="qrng-empty">
                An RSA key is the product of two primes, each hundreds of digits long. It is safe
                only because nobody can do this step for a number that large. Waiting longer on
                today's machines will not get there. A 2048 bit key needs a machine that corrects
                its own errors (a fault tolerant one). That is why new codes that quantum
                computers cannot break are being rolled out now.
              </p>
            </section>
          )}

          <footer className="qrng-module-nav">
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" disabled={stageIdx === 0}
              onClick={() => setStage(STAGES[stageIdx - 1].id)}>Back</button>
            <span className="shor-module-count">{stageIdx + 1} of {STAGES.length}</span>
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" disabled={stageIdx === STAGES.length - 1}
              onClick={() => setStage(STAGES[stageIdx + 1].id)}>Next</button>
          </footer>
        </div>
      </div>
    </div>
  )
}
