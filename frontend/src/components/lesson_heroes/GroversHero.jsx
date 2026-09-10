import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'

/**
 * GroversHero — the animated hero for the "Grover's Algorithm" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * N=4 with one marked item is the clean textbook case — exactly one Grover
 * iteration finds it with 100% certainty — so this hero plays that exact
 * case as a four-beat story instead of a hand-waved "amplitude goes up":
 *
 *   1. superpose   Hadamards give all four candidates equal 25% odds
 *   2. oracle      the marked state's phase flips to negative — its bar
 *                  height doesn't change (phase is invisible to probability)
 *                  but its color inverts to show the flip actually happened
 *   3. diffusion   reflecting every amplitude about the mean sends |11⟩ to
 *                  100% and the rest to 0% — exactly, because N=4
 *   4. measure     the readout matches the marked item with certainty
 *
 * The four histogram bars are driven from a single {p00,p01,p10,p11} object
 * every frame (mirrors EntanglementHero / DeutschJozsaHero); whether the
 * oracle has flipped the marked bar's phase is React state since it only
 * changes once per beat.
 */

const BASE_Y = 372
const MAXH = 150
const BAR_HW = 34
const COLS = [461, 561, 661, 761]
const BASIS = ['00', '01', '10', '11']
const MARK = 3 // |11>

const STEPS = [
  {
    key: 'superpose',
    label: 'Equal superposition',
    caption:
      'Hadamards on both qubits give every one of the 4 candidates the same 25% chance. No marked item has been used yet — this is pure, uninformed guessing.',
  },
  {
    key: 'oracle',
    label: 'Oracle flips the marked phase',
    caption:
      'The oracle flips the sign of |11⟩\'s amplitude and leaves everything else untouched. Notice the bar height doesn\'t move: flipping a phase is invisible to probability on its own.',
  },
  {
    key: 'diffusion',
    label: 'Diffusion reflects about the mean',
    caption:
      'The diffusion operator reflects every amplitude about their average. That hidden minus sign on |11⟩ is exactly what makes it end up furthest from the mean, so it grows to 100% while the rest collapse to 0%.',
  },
  {
    key: 'measure',
    label: 'Measure — found it',
    caption:
      'For N = 4 with one marked item, a single Grover iteration is enough to find it with certainty. In general it takes about (π/4)√N iterations, a quadratic speedup over classical search.',
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function GroversHero() {
  const rootRef = useRef(null)
  const barRefs = useRef([])
  const pctRefs = useRef([])
  const slideRef = useRef(null)

  const [step, setStep] = useState(() => (prefersReduced() ? 2 : 0))
  const [flipped, setFlipped] = useState(prefersReduced())

  const viz = useRef({ p00: 0.25, p01: 0.25, p10: 0.25, p11: 0.25 }).current

  function render() {
    const bars = barRefs.current
    const pcts = pctRefs.current
    if (!bars[0]) return // unmounted mid-frame
    const p = [viz.p00, viz.p01, viz.p10, viz.p11]
    for (let i = 0; i < 4; i += 1) {
      const h = Math.max(0, p[i] * MAXH)
      bars[i].setAttribute('y', BASE_Y - h)
      bars[i].setAttribute('height', h)
      pcts[i].textContent = `${Math.round(p[i] * 100)}%`
    }
  }

  useEffect(() => {
    let cancelled = false

    const tween = (props, duration) =>
      new Promise((resolve) => {
        animate(viz, { ...props, duration, ease: 'inOutCubic', onUpdate: render, onComplete: resolve })
      })
    const hold = (ms) => new Promise((r) => setTimeout(r, ms))

    if (prefersReduced()) {
      viz.p00 = 0; viz.p01 = 0; viz.p10 = 0; viz.p11 = 1
      render()
      return () => { cancelled = true }
    }

    async function cycle() {
      while (!cancelled) {
        // 1 — equal superposition
        setStep(0)
        setFlipped(false)
        await tween({ p00: 0.25, p01: 0.25, p10: 0.25, p11: 0.25 }, 700)
        if (cancelled) return
        await hold(1800)

        // 2 — oracle: phase flips, probability unchanged
        setStep(1)
        setFlipped(true)
        await hold(2000)
        if (cancelled) return

        // 3 — diffusion: reflect about the mean, marked state hits 100%
        setStep(2)
        await tween({ p00: 0, p01: 0, p10: 0, p11: 1 }, 1000)
        if (cancelled) return
        await hold(2200)

        // 4 — measure
        setStep(3)
        await hold(2400)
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

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 460" fill="none" role="img"
        aria-label="A four-outcome histogram showing Grover's algorithm: the marked state's phase flips invisibly, then diffusion amplifies it to 100% probability while the rest collapse to zero.">
        <defs>
          <linearGradient id="gr-bg" x1="0" y1="0" x2="900" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#131316" />
            <stop offset="100%" stopColor="#242428" />
          </linearGradient>
        </defs>

        <rect width="900" height="460" rx="24" fill="url(#gr-bg)" />
        <rect width="900" height="460" rx="24" fill="none" stroke="#2A2A31" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#D6D4CE" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Grover's Algorithm: One Iteration, Certain Answer</text>
        <text x="450" y="76" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="13">N = 4, one marked item: a phase flip you can't see, then amplification you can.</text>

        {/* Search space (left) — the 4 candidates, marked item fixed throughout */}
        <rect x="55" y="146" width="255" height="230" rx="18" fill="#17171A" stroke="#8FA6B8" strokeWidth="2" />
        <text x="182" y="174" textAnchor="middle" fill="#6E8698" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.06em">SEARCH SPACE</text>

        {BASIS.map((b, i) => {
          const marked = i === MARK
          const col = i % 2
          const row = Math.floor(i / 2)
          const x = 72 + col * 120
          const y = 200 + row * 62
          return (
            <g key={`cand-${b}`}>
              <rect x={x} y={y} width="100" height="46" rx="10" fill={marked ? '#2A1A28' : '#131316'} stroke={marked ? '#CE8C79' : '#2A2A31'} strokeWidth={marked ? 2 : 1.2} />
              <text x={x + 50} y={y + 29} textAnchor="middle" fill={marked ? '#E4B5A4' : '#A8A49C'} fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">|{b}&#x27E9;{marked ? ' ' : ''}</text>
            </g>
          )
        })}
        <text x="182" y="340" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11">1 of 4 marked by the oracle</text>

        {/* Measurement outcome histogram (right) */}
        <rect x="378" y="108" width="466" height="332" rx="20" fill="#17171A" stroke="#8FA6B8" strokeWidth="2" />
        <text x="400" y="138" fill="#6E8698" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.1em">MEASUREMENT OUTCOME</text>

        {/* mean line, drawn under the bars so it reads as a reference */}
        <line x1="407" y1={BASE_Y - 0.25 * MAXH} x2="815" y2={BASE_Y - 0.25 * MAXH} stroke="#475569" strokeWidth="1.2" strokeDasharray="4 5" opacity={step === 1 ? 0.9 : 0.35} style={{ transition: 'opacity 0.3s' }} />
        <text x="815" y={BASE_Y - 0.25 * MAXH - 8} textAnchor="end" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="10">mean</text>

        <line x1="407" y1={BASE_Y} x2="815" y2={BASE_Y} stroke="#2A2A31" strokeWidth="1.5" />

        {BASIS.map((b, i) => {
          const marked = i === MARK
          const showFlip = marked && flipped && active.key !== 'diffusion' && active.key !== 'measure'
          return (
            <g key={b}>
              {/* phase-flip badge: a thin bar dipping below the baseline, since a
                  sign flip has no height of its own to show */}
              {showFlip && (
                <rect x={COLS[i] - BAR_HW} y={BASE_Y} width={BAR_HW * 2} height="10" rx="3" fill="#E4B5A4" opacity="0.9" />
              )}
              <rect ref={(el) => { barRefs.current[i] = el }} x={COLS[i] - BAR_HW} y={BASE_Y} width={BAR_HW * 2} height="0" rx="7"
                fill={marked ? '#CE8C79' : '#8FA6B8'} />
              <text ref={(el) => { pctRefs.current[i] = el }} x={COLS[i]} y={BASE_Y - MAXH - 12} textAnchor="middle"
                fill="#D6D4CE" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">25%</text>
              {showFlip && (
                <text x={COLS[i]} y={BASE_Y - MAXH + 6} textAnchor="middle" fill="#E4B5A4" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">phase &#x2212;</text>
              )}
              <text x={COLS[i]} y={BASE_Y + 24} textAnchor="middle" fill="#A8A49C" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">|{b}&#x27E9;{marked ? ' ★' : ''}</text>
            </g>
          )
        })}

        <text x="611" y={BASE_Y + 48} textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11">target |11&#x27E9;, marked by the oracle</text>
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
