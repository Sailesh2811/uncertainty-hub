import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * PhaseEstimationHero — the animated hero for the "Quantum Phase Estimation"
 * lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * QPE's job is to read out a hidden eigenphase as a binary fraction, so this
 * hero keeps one fixed "hidden" phase dial on the left and an 8-outcome
 * histogram over the 3-bit counting register on the right, playing the
 * algorithm as a four-beat story:
 *
 *   1. superpose     Hadamards put the counting register in equal
 *                    superposition — 1/8 for every outcome, no information yet
 *   2. controlled-U  controlled powers of U kick the hidden phase onto the
 *                    counting qubits (described, not separately animated)
 *   3. inverse QFT   interference concentrates almost all the probability
 *                    onto the one outcome matching the true phase
 *   4. read out      the binary readout matches the hidden dial exactly
 *
 * The 8 histogram bars are driven every frame by a single tweened blend
 * value between "flat" and "peaked" distributions (mirrors the bar-driven
 * heroes); the hidden phase dial is fixed throughout, since QPE's whole
 * point is that the state itself never changes — only what you learn about it.
 */

const N = 8
const TRUE_K = 5 // theta = 5/8 = 0.625 = 0.101 in binary — exact on 3 counting qubits
const THETA = TRUE_K / N

const BASE_Y = 372
const MAXH = 150
const BAR_W = 44
const COLS = [400, 454, 508, 562, 616, 670, 724, 778]

const FLAT = new Array(N).fill(1 / N)
const PEAKED = new Array(N).fill(0.02)
PEAKED[TRUE_K] = 1 - 0.02 * (N - 1)

const STEPS = [
  {
    key: 'superpose',
    t: 0,
    label: 'Counting register superposed',
    caption:
      'Hadamards put all three counting qubits into equal superposition: every one of the 8 possible readouts is equally likely, and no information about the hidden phase has arrived yet.',
  },
  {
    key: 'controlled-u',
    t: 0,
    label: 'Controlled powers of U',
    caption:
      'Controlled-U¹, U², U⁴ each kick a copy of the hidden phase e^{2πiθ} onto the counting register as a phase, conditioned on that qubit. The information is now encoded, just not yet readable.',
  },
  {
    key: 'iqft',
    t: 1,
    label: 'Inverse QFT sharpens the peak',
    caption:
      'The inverse QFT turns those scattered phases into interference: probability drains out of the wrong outcomes and piles up on the one that matches θ exactly.',
  },
  {
    key: 'read',
    t: 1,
    label: 'Read the binary phase',
    caption:
      'Measuring the counting register now returns 101 with near certainty: θ ≈ 0.101₂ = 5/8. More counting qubits would only sharpen this peak further.',
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function PhaseEstimationHero() {
  const rootRef = useRef(null)
  const barRefs = useRef([])
  const pctRefs = useRef([])
  const slideRef = useRef(null)

  const [step, setStep] = useState(() => (prefersReduced() ? 3 : 0))

  const viz = useRef({ t: 0 }).current

  function render() {
    const bars = barRefs.current
    const pcts = pctRefs.current
    if (!bars[0]) return // unmounted mid-frame
    for (let k = 0; k < N; k += 1) {
      const p = FLAT[k] * (1 - viz.t) + PEAKED[k] * viz.t
      const h = Math.max(0, p * MAXH)
      bars[k].setAttribute('y', BASE_Y - h)
      bars[k].setAttribute('height', h)
      pcts[k].textContent = `${Math.round(p * 100)}%`
    }
  }

  useEffect(() => {
    let cancelled = false

    const tween = (t, duration) =>
      new Promise((resolve) => {
        animate(viz, { t, duration, ease: 'inOutCubic', onUpdate: render, onComplete: resolve })
      })
    const hold = (ms) => new Promise((r) => setTimeout(r, ms))

    if (prefersReduced()) {
      viz.t = 1
      render()
      return () => { cancelled = true }
    }

    async function cycle() {
      while (!cancelled) {
        setStep(0)
        await tween(0, 500)
        if (cancelled) return
        await hold(1900)

        setStep(1)
        await hold(2000) // encoded, held flat while the caption explains
        if (cancelled) return

        setStep(2)
        await tween(1, 1300)
        if (cancelled) return
        await hold(2100)

        setStep(3)
        await hold(2600)
        if (cancelled) return
      }
    }

    render()
    cycle()
    return () => { cancelled = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!slideRef.current || prefersReduced()) return
    animate(slideRef.current, { opacity: [0, 1], translateY: [10, 0], duration: 480, ease: 'outQuad' })
  }, [step])

  const active = STEPS[step]
  const revealed = active.key === 'read'

  const dialX = 190
  const dialY = 260
  const dialR = 74
  const ax = dialX + dialR * Math.cos(2 * Math.PI * THETA - Math.PI / 2)
  const ay = dialY + dialR * Math.sin(2 * Math.PI * THETA - Math.PI / 2)

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 520" fill="none" role="img"
        aria-label="A fixed hidden phase dial next to an 8-outcome histogram over a 3-qubit counting register, which sharpens from flat to a single peak matching the hidden phase.">
        <defs>
          <linearGradient id="qpe-bg" x1="0" y1="0" x2="900" y2="520" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B0F19" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>

        <rect width="900" height="520" rx="24" fill="url(#qpe-bg)" />
        <rect width="900" height="520" rx="24" fill="none" stroke="#273449" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#E2E8F0" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Phase Estimation: Reading a Hidden Angle</text>
        <text x="450" y="76" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="13">The state never changes; interference just reveals what was always encoded in it.</text>

        {/* Hidden phase dial (left) — fixed throughout */}
        <text x="190" y="118" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.08em">HIDDEN EIGENPHASE</text>
        <SvgFormula x="55" y="128" width="270" height="48" tex="U|u\rangle = e^{2\pi i\theta}|u\rangle" fontSize={15} weight={700} />

        <circle cx={dialX} cy={dialY} r={dialR} fill="#0E3A44" fillOpacity="0.5" stroke="#0891B2" strokeWidth="1.5" />
        <circle cx={dialX} cy={dialY} r="3.5" fill="#E2E8F0" opacity="0.8" />
        <line x1={dialX} y1={dialY} x2={ax} y2={ay} stroke="#EC4899" strokeWidth="3" strokeLinecap="round" />
        <circle cx={ax} cy={ay} r="7" fill="#F472B6" stroke="#111827" strokeWidth="2" />

        <text x="190" y="366" textAnchor="middle" fill={revealed ? '#F472B6' : '#334155'} fontFamily="JetBrains Mono, monospace" fontSize="24" fontWeight="800" style={{ transition: 'fill 0.3s' }}>
          {revealed ? 'θ ≈ 0.101₂' : 'θ = ?'}
        </text>
        <text x="190" y="392" textAnchor="middle" fill="#475569" fontFamily="Outfit, sans-serif" fontSize="11">{revealed ? '= 5/8, exactly on 3 bits' : 'unknown until measured'}</text>

        {/* Counting-register histogram (right) */}
        <rect x="378" y="108" width="466" height="380" rx="20" fill="#111827" stroke="#06B6D4" strokeWidth="2" />
        <text x="400" y="138" fill="#0891B2" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.1em">COUNTING REGISTER READOUT</text>

        <line x1="390" y1={BASE_Y} x2="832" y2={BASE_Y} stroke="#273449" strokeWidth="1.5" />

        {Array.from({ length: N }, (_, k) => k).map((k) => (
          <g key={k}>
            <rect ref={(el) => { barRefs.current[k] = el }} x={COLS[k]} y={BASE_Y} width={BAR_W} height="0" rx="6"
              fill={k === TRUE_K ? '#EC4899' : '#06B6D4'} opacity={k === TRUE_K ? 1 : 0.75} />
            <text ref={(el) => { pctRefs.current[k] = el }} x={COLS[k] + BAR_W / 2} y={BASE_Y - MAXH - 12} textAnchor="middle"
              fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">13%</text>
            <text x={COLS[k] + BAR_W / 2} y={BASE_Y + 22} textAnchor="middle" fill="#94A3B8" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">{k.toString(2).padStart(3, '0')}</text>
          </g>
        ))}

        <text x="611" y={BASE_Y + 48} textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="11">3-bit counting register, 8 possible readouts</text>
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
            <span key={s.key} className={i === step ? 'is-active' : ''} />
          ))}
        </div>
      </div>
    </div>
  )
}
