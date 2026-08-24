import { useEffect, useMemo, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * QuantumWalksHero — the animated hero for the "Quantum Walks" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * The single fact the lesson turns on is that a quantum walker spreads
 * *linearly* in time while a classical random walker only spreads as √t, and
 * that the difference is interference, not extra randomness. So this hero runs
 * both walks for real — a Hadamard-coined walk on a line, exact amplitudes,
 * against the binomial distribution of the coin-flipping walker — and steps
 * the clock forward through four beats:
 *
 *   t = 6    both distributions are still narrow and look alike
 *   t = 18   the quantum walk has grown two ballistic side lobes
 *   t = 36   the lobes are far outside anything the classical walk reaches
 *   t = 60   σ_quantum ≈ 0.54·t while σ_classical = √t — a quadratic gap
 *
 * The whole family of distributions is computed once on mount and the clock is
 * tweened through it, so the curves and both standard deviations on screen are
 * the physics, not an artist's impression.
 */

const T_MAX = 60
const SPAN = T_MAX // positions run −60 … +60
const PLOT = { x: 288, y: 108, w: 572, h: 208 }
const BASE_Y = PLOT.y + PLOT.h
const p2x = (pos) => PLOT.x + ((pos + SPAN) / (2 * SPAN)) * PLOT.w

const STEPS = [
  {
    t: 6,
    label: '6 steps — they still look alike',
    caption:
      'After a few steps both walkers are still bunched near the start. The quantum one is already lumpy instead of a smooth hill, but nothing dramatic has happened yet.',
  },
  {
    t: 18,
    label: '18 steps — two humps appear',
    caption:
      'The quantum walk has grown two humps that keep moving outwards, with a dip in the middle. That is interference — paths that meet in the middle cancel out, paths heading outwards add up.',
  },
  {
    t: 36,
    label: '36 steps — the classical walk falls behind',
    caption:
      'The classical walker is still hugging the start, because its spread only grows like √t. The quantum humps are already out where the classical walker has almost no chance of being.',
  },
  {
    t: 60,
    label: '60 steps — t against √t',
    caption:
      'The quantum spread grows in step with t, the classical one only with √t. At 60 steps that is about 32 sites against 8 — and that gap is what quantum-walk search algorithms cash in.',
  },
]

/**
 * Exact coined quantum walk on a line: Hadamard coin, then shift left/right.
 * The initial coin state (|L⟩ + i|R⟩)/√2 is the standard choice that keeps the
 * distribution symmetric — a plain |R⟩ coin drifts to one side.
 * Returns P(position) for every t from 0 to tMax.
 */
function quantumWalk(tMax) {
  const width = 2 * tMax + 1
  const off = tMax
  // amplitude[coin][position], as separate real/imaginary arrays
  let lRe = new Float64Array(width)
  let lIm = new Float64Array(width)
  let rRe = new Float64Array(width)
  let rIm = new Float64Array(width)
  lRe[off] = 1 / Math.SQRT2
  rIm[off] = 1 / Math.SQRT2

  const frames = []
  const snapshot = () => {
    const p = new Float64Array(width)
    for (let i = 0; i < width; i += 1) {
      p[i] = lRe[i] * lRe[i] + lIm[i] * lIm[i] + rRe[i] * rRe[i] + rIm[i] * rIm[i]
    }
    frames.push(p)
  }
  snapshot()

  const s = 1 / Math.SQRT2
  for (let t = 1; t <= tMax; t += 1) {
    const nlRe = new Float64Array(width)
    const nlIm = new Float64Array(width)
    const nrRe = new Float64Array(width)
    const nrIm = new Float64Array(width)
    for (let i = 0; i < width; i += 1) {
      // Hadamard coin: L' = (L + R)/√2, R' = (L − R)/√2
      const cLRe = s * (lRe[i] + rRe[i])
      const cLIm = s * (lIm[i] + rIm[i])
      const cRRe = s * (lRe[i] - rRe[i])
      const cRIm = s * (lIm[i] - rIm[i])
      // Shift: the L component moves one site left, the R component one right.
      if (i > 0) {
        nlRe[i - 1] += cLRe
        nlIm[i - 1] += cLIm
      }
      if (i < width - 1) {
        nrRe[i + 1] += cRRe
        nrIm[i + 1] += cRIm
      }
    }
    lRe = nlRe; lIm = nlIm; rRe = nrRe; rIm = nrIm
    snapshot()
  }
  return frames
}

/** Binomial distribution of the fair classical random walk after t steps. */
function classicalWalk(tMax) {
  const width = 2 * tMax + 1
  const off = tMax
  const frames = []
  for (let t = 0; t <= tMax; t += 1) {
    const p = new Float64Array(width)
    // log-binomial keeps the t = 60 coefficients from overflowing
    let logC = 0
    for (let k = 0; k <= t; k += 1) {
      if (k > 0) logC += Math.log((t - k + 1) / k)
      p[off + 2 * k - t] = Math.exp(logC - t * Math.LN2)
    }
    frames.push(p)
  }
  return frames
}

function stdDev(p, off) {
  let mean = 0
  let m2 = 0
  for (let i = 0; i < p.length; i += 1) {
    const x = i - off
    mean += p[i] * x
    m2 += p[i] * x * x
  }
  return Math.sqrt(Math.max(0, m2 - mean * mean))
}

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function QuantumWalksHero() {
  const rootRef = useRef(null)
  const slideRef = useRef(null)
  const qRef = useRef(null)
  const cRef = useRef(null)
  const clockRef = useRef(null)
  const sigQRef = useRef(null)
  const sigCRef = useRef(null)

  const [step, setStep] = useState(0)

  const walks = useMemo(() => ({ q: quantumWalk(T_MAX), c: classicalWalk(T_MAX) }), [])

  // Live clock, kept out of React state so anime.js can redraw both curves
  // every frame without re-rendering the SVG.
  const clock = useRef({ t: 0 }).current

  /**
   * Both distributions live only on sites whose parity matches t, so the curve
   * skips the empty sites between them rather than dropping to zero and back.
   */
  function polyline(p, t, scale) {
    const off = T_MAX
    const pts = []
    for (let pos = -t; pos <= t; pos += 2) {
      const y = BASE_Y - Math.min(PLOT.h - 6, (p[off + pos] / scale) * (PLOT.h - 16))
      pts.push(`${p2x(pos).toFixed(1)},${y.toFixed(1)}`)
    }
    return pts.join(' ')
  }

  function paint() {
    if (!qRef.current) return // unmounted mid-frame
    const t = Math.max(0, Math.min(T_MAX, Math.round(clock.t)))
    const q = walks.q[t]
    const c = walks.c[t]
    // One shared vertical scale per frame — the taller of the two peaks — so
    // the curves stay directly comparable and neither ever clips.
    let scale = 1e-3
    for (let i = 0; i < q.length; i += 1) {
      if (q[i] > scale) scale = q[i]
      if (c[i] > scale) scale = c[i]
    }
    qRef.current.setAttribute('points', polyline(q, t, scale))
    cRef.current.setAttribute('points', polyline(c, t, scale))
    if (clockRef.current) clockRef.current.textContent = String(t)
    if (sigQRef.current) sigQRef.current.textContent = stdDev(q, T_MAX).toFixed(1)
    if (sigCRef.current) sigCRef.current.textContent = stdDev(c, T_MAX).toFixed(1)
  }

  useEffect(() => {
    let cancelled = false
    const hold = (ms) => new Promise((res) => setTimeout(res, ms))

    if (prefersReduced()) {
      clock.t = T_MAX
      paint()
      return () => { cancelled = true }
    }

    const tick = (t, duration) =>
      new Promise((resolve) => {
        animate(clock, { t, duration, ease: 'inOutQuad', onUpdate: paint, onComplete: resolve })
      })

    async function cycle() {
      while (!cancelled) {
        for (let i = 0; i < STEPS.length; i += 1) {
          setStep(i)
          await tick(STEPS[i].t, 1400)
          if (cancelled) return
          await hold(2400)
          if (cancelled) return
        }
        clock.t = 0
        paint()
        await hold(400)
        if (cancelled) return
      }
    }

    paint()
    cycle()
    return () => { cancelled = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!slideRef.current || prefersReduced()) return
    animate(slideRef.current, { opacity: [0, 1], translateY: [10, 0], duration: 480, ease: 'outQuad' })
  }, [step])

  const active = STEPS[step]

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 460" fill="none" role="img"
        aria-label="The probability distribution of a Hadamard-coined quantum walk on a line, spreading into two ballistic lobes, drawn against the narrow bell curve of a classical random walk over the same number of steps.">
        <defs>
          <linearGradient id="qw-bg" x1="0" y1="0" x2="900" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#131316" />
            <stop offset="100%" stopColor="#242428" />
          </linearGradient>
        </defs>

        <rect width="900" height="460" rx="24" fill="url(#qw-bg)" />
        <rect width="900" height="460" rx="24" fill="none" stroke="#2A2A31" strokeWidth="1" />

        <text x="450" y="42" textAnchor="middle" fill="#D6D4CE" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Quantum Walks — Spreading Out Much Faster</text>
        <text x="450" y="66" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="13">Same number of steps, same line — one walker spreads like t, the other only like √t.</text>

        {/* ── the step operator ── */}
        <rect x="40" y="84" width="222" height="252" rx="16" fill="#17171A" stroke="#2A2A31" strokeWidth="1.5" />
        <text x="58" y="108" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">ONE STEP</text>
        <SvgFormula x="50" y="116" width="202" height="34" tex="U = S\,(C \otimes I)" color="#D6D4CE" fontSize={17} weight={700} />
        <text x="58" y="172" fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="12">1 · flip the coin with H</text>
        <SvgFormula x="50" y="180" width="202" height="42"
          tex="H = \tfrac{1}{\sqrt2}\begin{bmatrix}1&1\\1&-1\end{bmatrix}" color="#CFDAE3" fontSize={14} />
        <text x="58" y="244" fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="12">2 · move the way it says</text>
        <SvgFormula x="50" y="250" width="202" height="30" tex="S|c,x\rangle = |c, x \pm 1\rangle" color="#CFDAE3" fontSize={14} />
        <text x="58" y="298" fill="#475569" fontFamily="Outfit, sans-serif" fontSize="11">the coin is never looked at —</text>
        <text x="58" y="314" fill="#475569" fontFamily="Outfit, sans-serif" fontSize="11">that is the whole difference</text>

        {/* ── the two distributions ── */}
        <rect x={PLOT.x - 16} y={PLOT.y - 24} width={PLOT.w + 32} height={PLOT.h + 52} rx="16" fill="#17171A" stroke="#8FA6B8" strokeWidth="2" />
        <text x={PLOT.x} y={PLOT.y - 4} fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">CHANCE OF BEING AT EACH POSITION</text>

        <line x1={PLOT.x} y1={BASE_Y} x2={PLOT.x + PLOT.w} y2={BASE_Y} stroke="#2A2A31" strokeWidth="1.4" />
        <line x1={p2x(0)} y1={PLOT.y} x2={p2x(0)} y2={BASE_Y} stroke="#1B2432" strokeWidth="1" strokeDasharray="4 5" />
        <text x={PLOT.x} y={BASE_Y + 18} fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="10">−{SPAN}</text>
        <text x={p2x(0)} y={BASE_Y + 18} textAnchor="middle" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="10">0</text>
        <text x={PLOT.x + PLOT.w} y={BASE_Y + 18} textAnchor="end" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="10">+{SPAN}</text>

        <polyline ref={cRef} points="" fill="none" stroke="#6B655C" strokeWidth="2" strokeLinejoin="round" />
        <polyline ref={qRef} points="" fill="none" stroke="#B4C6D4" strokeWidth="2.4" strokeLinejoin="round" />

        {/* legend */}
        <line x1={PLOT.x + 250} y1={PLOT.y - 8} x2={PLOT.x + 274} y2={PLOT.y - 8} stroke="#B4C6D4" strokeWidth="2.4" />
        <text x={PLOT.x + 280} y={PLOT.y - 4} fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="11">quantum walk</text>
        <line x1={PLOT.x + 380} y1={PLOT.y - 8} x2={PLOT.x + 404} y2={PLOT.y - 8} stroke="#6B655C" strokeWidth="2" />
        <text x={PLOT.x + 410} y={PLOT.y - 4} fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="11">classical random walk</text>

        {/* ── the scoreboard ── */}
        <rect x="40" y="356" width="180" height="78" rx="14" fill="#17171A" stroke="#2A2A31" strokeWidth="1.5" />
        <text x="58" y="380" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">STEPS TAKEN</text>
        <text ref={clockRef} x="58" y="420" fill="#D6D4CE" fontFamily="JetBrains Mono, monospace" fontSize="28" fontWeight="800">0</text>

        <rect x="240" y="356" width="300" height="78" rx="14" fill="#17171A" stroke="#8FA6B8" strokeWidth="2" />
        <text x="258" y="380" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">QUANTUM SPREAD — GROWS LIKE t</text>
        <text ref={sigQRef} x="258" y="420" fill="#CFDAE3" fontFamily="JetBrains Mono, monospace" fontSize="26" fontWeight="800">0.0</text>
        <text x="330" y="420" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="13">sites from the start</text>

        <rect x="560" y="356" width="300" height="78" rx="14" fill="#17171A" stroke="#2A2A31" strokeWidth="1.5" />
        <text x="578" y="380" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">CLASSICAL SPREAD — GROWS LIKE √t</text>
        <text ref={sigCRef} x="578" y="420" fill="#A8A49C" fontFamily="JetBrains Mono, monospace" fontSize="26" fontWeight="800">0.0</text>
        <text x="650" y="420" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="13">sites from the start</text>
      </svg>

      <div className="qhero-slideshow">
        <div className="qhero-slide" ref={slideRef} key={step}>
          <span className="qhero-slide-index">{String(step + 1).padStart(2, '0')}</span>
          <div className="qhero-slide-body">
            <span className="qhero-slide-label">{active.label}</span>
            <p className="qhero-slide-text">{active.caption}</p>
          </div>
        </div>
        <div className="qhero-dots" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span key={s.t} className={i === step ? 'is-active' : ''} />
          ))}
        </div>
      </div>
    </div>
  )
}
