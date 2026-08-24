import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * MeasurementHero — the animated hero for the "Measurement" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * Where QubitHero shows a qubit's whole lifecycle and SingleGatesHero shows what
 * gates do, this hero zooms in on the single act the lesson is about — reading a
 * qubit — and its consequences, as a looping four-beat story:
 *
 *   1. superposition   the state is α|0⟩ + β|1⟩, both outcomes still possible
 *   2. Born rule       P(x) = |amplitude|² — the tilt fixes the odds (here 70/30)
 *   3. collapse        one measurement snaps the state to a pole, at random
 *   4. statistics      repeat it and the empirical frequencies converge to Born
 *
 * The Bloch vector and the two *theory* probability bars are derived from a
 * single {theta} every frame (P(0) = cos²(theta/2) exactly), so collapse visibly
 * drives the odds to 100/0. The *empirical* bars are a separate live tally that
 * fills as shots are fired — putting "what the amplitudes predict" next to "what
 * measuring actually produced," which is the whole point of the Born rule. This
 * mirrors the two beginner heroes so all three read as one family.
 */

// Bloch-sphere projection geometry (shared shape language with the sibling heroes).
const CX = 225
const CY = 268
const R = 112
const EQ = 0.3 // equator squash → the sphere reads as tilted, not flat

// The fixed pre-measurement bias for the story: 70% |0⟩, 30% |1⟩.
const P0 = 0.7
const SUPER_THETA = 2 * Math.acos(Math.sqrt(P0)) // θ with cos²(θ/2) = 0.7

// Theory-probability bar geometry, inside the right panel.
const BAR_X = 470
const BAR_W = 285

// (theta, phi) on the Bloch sphere → 2D screen point in the tilted projection.
function project(theta, phi) {
  const s = Math.sin(theta)
  const c = Math.cos(theta)
  return {
    x: CX + R * s * Math.cos(phi),
    y: CY - R * c + R * EQ * s * Math.sin(phi),
  }
}

const STEPS = [
  {
    key: 'super',
    label: 'Superposition',
    caption:
      'Before measurement the qubit is genuinely α|0⟩ + β|1⟩ — not secretly one or the other. Both outcomes are live possibilities, held at once, and nothing about the state has picked a value yet.',
  },
  {
    key: 'born',
    label: 'The Born rule',
    caption:
      'The amplitudes are not the odds — their squares are. The Born rule says P(x) = |amplitude|², so this tilt toward the north pole makes 0 the likelier reading: 70% for |0⟩, 30% for |1⟩.',
  },
  {
    key: 'collapse',
    label: 'Collapse',
    caption:
      'Reading the qubit forces a single definite outcome and snaps the state onto that pole. The choice is irreversibly random, weighted by the Born rule — measure again and you just get the same value back.',
  },
  {
    key: 'stats',
    label: 'Statistics',
    caption:
      'One shot tells you almost nothing. Prepare the same state and measure it many times, and the empirical frequencies close in on the Born probabilities — the amplitudes reveal themselves only in the long run.',
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function MeasurementHero() {
  const rootRef = useRef(null)
  const lineRef = useRef(null)
  const tipRef = useRef(null)
  const ringRef = useRef(null)
  const fill0Ref = useRef(null)
  const fill1Ref = useRef(null)
  const pct0Ref = useRef(null)
  const pct1Ref = useRef(null)
  const slideRef = useRef(null)

  // Reduced-motion viewers get the Born-rule beat (index 1): a stable superposition
  // with a settled tally; derived here so the effect never has to setState on mount.
  const [step, setStep] = useState(() => (prefersReduced() ? 1 : 0))

  // Empirical tally — changes only at discrete measurement events, so it lives in
  // React state (unlike the per-frame Bloch state below).
  const [counts, setCounts] = useState(() =>
    prefersReduced() ? { n0: 71, n1: 29 } : { n0: 0, n1: 0 },
  )

  // Live qubit state. Kept out of React state so anime.js can mutate it every
  // frame without triggering re-renders; the DOM is updated imperatively.
  const q = useRef({ theta: SUPER_THETA, phi: 0, ring: 0 }).current

  function render() {
    if (!lineRef.current) return // unmounted mid-frame
    const { x, y } = project(q.theta, q.phi)
    lineRef.current.setAttribute('x2', x)
    lineRef.current.setAttribute('y2', y)
    tipRef.current.setAttribute('cx', x)
    tipRef.current.setAttribute('cy', y)

    // measurement burst ring, centred on the tip
    ringRef.current.setAttribute('cx', x)
    ringRef.current.setAttribute('cy', y)
    ringRef.current.setAttribute('r', 8 + q.ring * 34)
    ringRef.current.setAttribute('opacity', q.ring > 0 ? (1 - q.ring) * 0.75 : 0)

    // theory bars: P(0) = cos²(θ/2), read straight off the live angle
    const p0 = (1 + Math.cos(q.theta)) / 2
    fill0Ref.current.setAttribute('width', Math.max(0, p0 * BAR_W))
    fill1Ref.current.setAttribute('width', Math.max(0, (1 - p0) * BAR_W))
    pct0Ref.current.textContent = `${Math.round(p0 * 100)}%`
    pct1Ref.current.textContent = `${Math.round((1 - p0) * 100)}%`
  }

  // Drive the animation loop.
  useEffect(() => {
    let cancelled = false

    const tween = (props) =>
      new Promise((resolve) => {
        animate(q, { ...props, onUpdate: render, onComplete: resolve })
      })
    const hold = (ms) => new Promise((r) => setTimeout(r, ms))

    if (prefersReduced()) {
      q.theta = SUPER_THETA
      q.phi = 0
      q.ring = 0
      render()
      return () => { cancelled = true }
    }

    // one random outcome, Born-weighted; true → measured |1⟩
    const draw = () => Math.random() >= P0

    async function cycle() {
      while (!cancelled) {
        // 1 — superposition: settle onto the biased state, clear the tally
        setStep(0)
        setCounts({ n0: 0, n1: 0 })
        q.phi = 0
        q.ring = 0
        await tween({ theta: SUPER_THETA, duration: 700, ease: 'inOutCubic' })
        if (cancelled) return
        await hold(1600)

        // 2 — Born rule: hold the state while the panel names the odds
        setStep(1)
        await hold(2600)
        if (cancelled) return

        // 3 — collapse: burst ring + snap to a pole, record the one outcome
        setStep(2)
        const one = draw()
        q.ring = 0
        tween({ ring: 1, duration: 640, ease: 'outQuad' })
        await tween({ theta: one ? Math.PI : 0, duration: 520, ease: 'outExpo' })
        if (cancelled) return
        setCounts((c) => ({ n0: c.n0 + (one ? 0 : 1), n1: c.n1 + (one ? 1 : 0) }))
        await hold(1700)

        // 4 — statistics: reset to the state, then fire many quick shots so the
        // empirical bars visibly converge on 70/30
        setStep(3)
        q.ring = 0
        await tween({ theta: SUPER_THETA, duration: 420, ease: 'inOutQuad' })
        if (cancelled) return
        for (let k = 0; k < 60 && !cancelled; k++) {
          const oneK = draw()
          setCounts((c) => ({ n0: c.n0 + (oneK ? 0 : 1), n1: c.n1 + (oneK ? 1 : 0) }))
          // flick the burst at each shot, fading as shots speed up
          q.ring = 0
          tween({ ring: 1, duration: 260, ease: 'outQuad' })
          await hold(k < 12 ? 150 : 70)
        }
        if (cancelled) return
        await hold(2100)
      }
    }

    render()
    cycle()
    return () => { cancelled = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Slideshow transition: fade + slide each caption in as the beat changes.
  useEffect(() => {
    if (!slideRef.current || prefersReduced()) return
    animate(slideRef.current, {
      opacity: [0, 1],
      translateY: [10, 0],
      duration: 480,
      ease: 'outQuad',
    })
  }, [step])

  const active = STEPS[step]

  // Empirical frequency bars (from the live tally). Panel geometry: EBAR spans
  // the same column as the theory bars so "predicted" and "observed" line up.
  const total = counts.n0 + counts.n1
  const f0 = total ? counts.n0 / total : 0
  const f1 = total ? counts.n1 / total : 0
  const EBAR_X = 470
  const EBAR_W = 285

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 500" fill="none" role="img"
        aria-label="Animated Bloch sphere: a qubit in superposition collapsing on measurement, with empirical outcome frequencies converging on the Born-rule probabilities.">
        <defs>
          <linearGradient id="ms-bg" x1="0" y1="0" x2="900" y2="500" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#131316" />
            <stop offset="100%" stopColor="#242428" />
          </linearGradient>
          <radialGradient id="ms-sphere" cx="38%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#CFDAE3" />
            <stop offset="60%" stopColor="#8FA6B8" />
            <stop offset="100%" stopColor="#164E63" />
          </radialGradient>
          <marker id="ms-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10Z" fill="#CE8C79" />
          </marker>
        </defs>

        <rect width="900" height="500" rx="24" fill="url(#ms-bg)" />
        <rect width="900" height="500" rx="24" fill="none" stroke="#2A2A31" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#D6D4CE" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Measurement: Reading a Qubit Collapses It</text>
        <text x="450" y="76" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="13">Amplitudes set the odds — measuring forces one outcome and destroys the rest.</text>

        {/* Bloch sphere */}
        <g transform={`translate(${CX}, ${CY})`}>
          <ellipse cx="0" cy="0" rx={R} ry={R} fill="url(#ms-sphere)" fillOpacity="0.5" stroke="#6E8698" strokeWidth="1.5" />
          <ellipse cx="0" cy="0" rx={R} ry={R * EQ} fill="none" stroke="#164E63" strokeWidth="1.2" opacity="0.45" />
          <ellipse cx="0" cy="0" rx={R * EQ} ry={R} fill="none" stroke="#164E63" strokeWidth="1.2" opacity="0.3" />
          <line x1="0" y1={-R} x2="0" y2={R} stroke="#164E63" strokeWidth="1.3" opacity="0.5" />
          <circle cx="0" cy="0" r="4.5" fill="#D6D4CE" opacity="0.8" />
          <text x="0" y={-(R + 18)} textAnchor="middle" fill="#D6D4CE" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">|0&#x27E9;</text>
          <text x="0" y={R + 32} textAnchor="middle" fill="#D6D4CE" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">|1&#x27E9;</text>
        </g>

        {/* measurement burst ring (driven by q.ring) */}
        <circle ref={ringRef} cx={CX} cy={CY - R} r="8" fill="none" stroke="#CE8C79" strokeWidth="2.5" opacity="0" />

        {/* state vector (endpoint driven every frame) */}
        <line ref={lineRef} x1={CX} y1={CY} x2={CX} y2={CY - R} stroke="#A85C46" strokeWidth="3.5" strokeLinecap="round" />
        <circle ref={tipRef} cx={CX} cy={CY - R} r="8" fill="#CE8C79" stroke="#17171A" strokeWidth="2" />

        {/* connector: the sphere state feeds the panel on the right */}
        <path d="M362 268 L432 268" stroke="#CE8C79" strokeWidth="2.5" strokeLinecap="round" markerEnd="url(#ms-arrow)" opacity="0.75" />

        {/* Panel */}
        <rect x="450" y="112" width="390" height="352" rx="20" fill="#17171A" stroke="#8FA6B8" strokeWidth="2" />
        <text x="470" y="142" fill="#6E8698" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.1em">MEASURING</text>
        <SvgFormula x="450" y="152" width="390" height="40" tex="|\psi\rangle = \alpha\,|0\rangle + \beta\,|1\rangle" fontSize={20} weight={700} />

        {/* — predicted (Born) probabilities — */}
        <text x="470" y="210" fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.06em">PREDICTED</text>
        <SvgFormula x="548" y="199" width="282" height="20" tex="P(x) = |\text{amplitude}|^2" fontSize={13} color="#A8A49C" weight={600} align="end" />

        <text x={BAR_X} y="234" fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="600">P(0)</text>
        <rect x={BAR_X} y="240" width={BAR_W} height="13" rx="6.5" fill="#2A2A31" />
        <rect ref={fill0Ref} x={BAR_X} y="240" width={BAR_W} height="13" rx="6.5" fill="#8FA6B8" />
        <text ref={pct0Ref} x="828" y="251" textAnchor="end" fill="#D6D4CE" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">70%</text>

        <text x={BAR_X} y="272" fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="600">P(1)</text>
        <rect x={BAR_X} y="278" width={BAR_W} height="13" rx="6.5" fill="#2A2A31" />
        <rect ref={fill1Ref} x={BAR_X} y="278" width="0" height="13" rx="6.5" fill="#CE8C79" />
        <text ref={pct1Ref} x="828" y="289" textAnchor="end" fill="#D6D4CE" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">30%</text>

        <line x1="470" y1="308" x2="828" y2="308" stroke="#2A2A31" strokeWidth="1" />

        {/* — observed (empirical) frequencies — */}
        <text x="470" y="330" fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.06em">OBSERVED · {total} shot{total === 1 ? '' : 's'}</text>

        <text x={EBAR_X} y="354" fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="600">measured 0</text>
        <rect x={EBAR_X} y="360" width={EBAR_W} height="16" rx="8" fill="#2A2A31" />
        <rect x={EBAR_X} y="360" width={Math.max(0, f0 * EBAR_W)} height="16" rx="8" fill="#B4C6D4" style={{ transition: 'width 0.14s linear' }} />
        <text x="828" y="373" textAnchor="end" fill="#D6D4CE" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">{counts.n0} · {Math.round(f0 * 100)}%</text>

        <text x={EBAR_X} y="398" fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="600">measured 1</text>
        <rect x={EBAR_X} y="404" width={EBAR_W} height="16" rx="8" fill="#2A2A31" />
        <rect x={EBAR_X} y="404" width={Math.max(0, f1 * EBAR_W)} height="16" rx="8" fill="#E4B5A4" style={{ transition: 'width 0.14s linear' }} />
        <text x="828" y="417" textAnchor="end" fill="#D6D4CE" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">{counts.n1} · {Math.round(f1 * 100)}%</text>

        <text x="645" y="448" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11">More shots → observed frequencies approach the predicted odds.</text>
      </svg>

      {/* narration slideshow — one beat at a time, in sync with the animation */}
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
