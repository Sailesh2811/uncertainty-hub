import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'

/**
 * QubitHero — the animated hero for the "Qubits and States" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * It runs a looping four-beat story that teaches the whole lesson in one glance:
 *
 *   1. |0>            a qubit starts in a definite basis state
 *   2. superposition  a gate tilts it to the equator: alpha|0> + beta|1>
 *   3. phase          the state precesses; probabilities stay put, phase moves
 *   4. measurement    it collapses to |0> or |1>, probabilities snap to 0/100
 *
 * The Bloch vector, both probability bars, and both percentages are all derived
 * from a single {theta, phi} state object every frame, so the picture is always
 * internally consistent — P(0) = cos^2(theta/2) exactly, never a hardcoded number.
 * The narration below the figure runs as a slideshow, one beat at a time.
 */

// Bloch-sphere projection geometry.
const CX = 230
const CY = 250
const R = 110
const EQ = 0.3 // equator squash → the sphere reads as tilted, not flat
const BAR_X = 500
const BAR_W = 290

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
  { key: 'ground', label: 'Basis state', caption: 'A qubit starts in |0⟩ — a single, definite, readable value.' },
  { key: 'super', label: 'Superposition', caption: 'A gate tilts it to the equator: α|0⟩ + β|1⟩, both at once.' },
  { key: 'phase', label: 'Phase', caption: 'It precesses — the phase turns while the probabilities hold.' },
  { key: 'measure', label: 'Measurement', caption: 'Reading it collapses the state to one outcome, at random.' },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function QubitHero() {
  const rootRef = useRef(null)
  const lineRef = useRef(null)
  const tipRef = useRef(null)
  const ringRef = useRef(null)
  const fill0Ref = useRef(null)
  const fill1Ref = useRef(null)
  const pct0Ref = useRef(null)
  const pct1Ref = useRef(null)
  const slideRef = useRef(null)

  // Reduced-motion viewers get the static superposition beat (index 1); the
  // initial step is derived here so the effect never has to setState on mount.
  const [step, setStep] = useState(() => (prefersReduced() ? 1 : 0))

  // Live qubit state. Kept out of React state so anime.js can mutate it every
  // frame without triggering re-renders; the DOM is updated imperatively.
  const q = useRef({ theta: 0, phi: 0, ring: 0 }).current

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
    ringRef.current.setAttribute('opacity', q.ring > 0 ? (1 - q.ring) * 0.7 : 0)

    // P(0) = cos^2(theta/2); bars + percentages read straight off the angle
    const p0 = (1 + Math.cos(q.theta)) / 2
    fill0Ref.current.setAttribute('width', Math.max(0, p0 * BAR_W))
    fill1Ref.current.setAttribute('width', Math.max(0, (1 - p0) * BAR_W))
    pct0Ref.current.textContent = `${Math.round(p0 * 100)}%`
    pct1Ref.current.textContent = `${Math.round((1 - p0) * 100)}%`
  }

  // Drive the Bloch-sphere animation loop.
  useEffect(() => {
    let cancelled = false

    const tween = (props) =>
      new Promise((resolve) => {
        animate(q, { ...props, onUpdate: render, onComplete: resolve })
      })
    const hold = (ms) => new Promise((r) => setTimeout(r, ms))

    if (prefersReduced()) {
      q.theta = Math.PI / 2
      q.phi = -Math.PI / 4
      render()
      return () => { cancelled = true }
    }

    async function cycle() {
      while (!cancelled) {
        // 1 — ground state |0>
        setStep(0)
        q.phi = 0
        q.ring = 0
        await tween({ theta: 0, duration: 500, ease: 'inOutQuad' })
        if (cancelled) return
        await hold(1500)

        // 2 — into superposition (down to the equator)
        setStep(1)
        await tween({ theta: Math.PI / 2, duration: 950, ease: 'inOutCubic' })
        if (cancelled) return
        await hold(1100)

        // 3 — phase precession around the equator
        setStep(2)
        q.phi = 0
        await tween({ phi: Math.PI * 2, duration: 2800, ease: 'linear' })
        if (cancelled) return
        q.phi = 0

        // 4 — measurement: collapse to |0> or |1>, with a burst ring
        setStep(3)
        const toOne = Math.random() < 0.5
        q.ring = 0
        tween({ ring: 1, duration: 620, ease: 'outQuad' })
        await tween({ theta: toOne ? Math.PI : 0, duration: 560, ease: 'outExpo' })
        if (cancelled) return
        await hold(1600)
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

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 420" fill="none" role="img"
        aria-label="Animated Bloch sphere: a qubit moving from |0> into superposition and collapsing on measurement.">
        <defs>
          <linearGradient id="qh-bg" x1="0" y1="0" x2="900" y2="420" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B0F19" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <radialGradient id="qh-sphere" cx="38%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="60%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#164E63" />
          </radialGradient>
          <marker id="qh-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10Z" fill="#EC4899" />
          </marker>
        </defs>

        <rect width="900" height="420" rx="24" fill="url(#qh-bg)" />
        <rect width="900" height="420" rx="24" fill="none" stroke="#273449" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#E2E8F0" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">The Qubit: Unit of Quantum Information</text>
        <text x="450" y="76" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="13">A single qubit lives on the Bloch sphere — a superposition of |0&#x27E9; and |1&#x27E9;</text>

        {/* Bloch sphere */}
        <g transform={`translate(${CX}, ${CY})`}>
          <ellipse cx="0" cy="0" rx={R} ry={R} fill="url(#qh-sphere)" fillOpacity="0.5" stroke="#0891B2" strokeWidth="1.5" />
          <ellipse cx="0" cy="0" rx={R} ry={R * EQ} fill="none" stroke="#164E63" strokeWidth="1.2" opacity="0.45" />
          <ellipse cx="0" cy="0" rx={R * EQ} ry={R} fill="none" stroke="#164E63" strokeWidth="1.2" opacity="0.3" />
          <line x1="0" y1={-R} x2="0" y2={R} stroke="#164E63" strokeWidth="1.3" opacity="0.5" />
          <circle cx="0" cy="0" r="4.5" fill="#E2E8F0" opacity="0.8" />
          <text x="0" y={-(R + 20)} textAnchor="middle" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">|0&#x27E9;</text>
          <text x="0" y={R + 34} textAnchor="middle" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">|1&#x27E9;</text>
        </g>

        {/* measurement burst ring (driven by q.ring) */}
        <circle ref={ringRef} cx={CX} cy={CY - R} r="8" fill="none" stroke="#EC4899" strokeWidth="2.5" opacity="0" />

        {/* state vector (endpoint driven every frame) */}
        <line ref={lineRef} x1={CX} y1={CY} x2={CX} y2={CY - R} stroke="#DB2777" strokeWidth="3.5" strokeLinecap="round" />
        <circle ref={tipRef} cx={CX} cy={CY - R} r="8" fill="#EC4899" stroke="#111827" strokeWidth="2" />

        {/* connector: the sphere state maps to the vector on the right */}
        <path d="M366 250 L430 250" stroke="#EC4899" strokeWidth="2.5" strokeLinecap="round" markerEnd="url(#qh-arrow)" opacity="0.75" />

        {/* State + amplitudes panel */}
        <rect x="450" y="135" width="390" height="230" rx="20" fill="#111827" stroke="#06B6D4" strokeWidth="2" />
        <text x="645" y="171" textAnchor="middle" fill="#0891B2" fontFamily="Outfit, sans-serif" fontSize="13" fontWeight="700" letterSpacing="0.08em">STATE VECTOR</text>
        <text x="645" y="206" textAnchor="middle" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="22" fontWeight="700">|&#x3C8;&#x27E9; = &#x3B1;|0&#x27E9; + &#x3B2;|1&#x27E9;</text>

        <text x={BAR_X} y="249" fill="#94A3B8" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="600">P(0) = |&#x3B1;|&#xB2;</text>
        <rect x={BAR_X} y="258" width={BAR_W} height="16" rx="8" fill="#273449" />
        <rect ref={fill0Ref} x={BAR_X} y="258" width={BAR_W} height="16" rx="8" fill="#06B6D4" />
        <text ref={pct0Ref} x="810" y="270" textAnchor="end" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">100%</text>

        <text x={BAR_X} y="306" fill="#94A3B8" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="600">P(1) = |&#x3B2;|&#xB2;</text>
        <rect x={BAR_X} y="315" width={BAR_W} height="16" rx="8" fill="#273449" />
        <rect ref={fill1Ref} x={BAR_X} y="315" width="0" height="16" rx="8" fill="#EC4899" />
        <text ref={pct1Ref} x="810" y="327" textAnchor="end" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">0%</text>

        <text x="645" y="355" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="11">Normalization: |&#x3B1;|&#xB2; + |&#x3B2;|&#xB2; = 1</text>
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
