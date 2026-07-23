import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * SuperpositionHero — the animated hero for the "Superposition" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * The sibling heroes cover the qubit, gates, and measurement; this one is about
 * the thing that makes a qubit quantum — amplitudes and their *phase* — told as
 * a looping four-beat story:
 *
 *   1. build       H sends |0⟩ to |+⟩ = (|0⟩+|1⟩)/√2 — an equal superposition
 *   2. amplitudes  both amplitudes are 1/√2; squaring gives the 50/50 odds
 *   3. phase       Z turns |+⟩ into |−⟩ — the |1⟩ phase flips, odds don't move
 *   4. interfere   a second H turns |−⟩ into |1⟩: the hidden phase decides it
 *
 * The Bloch vector, the two amplitude columns (height = |amplitude|), the phase
 * dials and the probability read-outs are all derived from a single {theta, phi}
 * every frame — so the amplitudes stay put through the phase beat while the |1⟩
 * dial rotates, making visible the one fact the lesson turns on: phase is real
 * even when it is invisible to a single measurement.
 */

// Bloch-sphere projection geometry (shared shape language with the sibling heroes).
const CX = 215
const CY = 282
const R = 110
const EQ = 0.3 // equator squash → the sphere reads as tilted, not flat

// Amplitude-column geometry, inside the right panel.
const BASE_Y = 366 // bar baseline (bars grow upward from here)
const MAXH = 104 // height of a full (|amp| = 1) bar
const COL0_X = 548 // |0⟩ column centre
const COL1_X = 752 // |1⟩ column centre
const BAR_HW = 46 // half-width of a bar
const DIAL_Y = 402 // phase-dial centre
const DIAL_R = 15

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
    key: 'build',
    label: 'Building a superposition',
    caption:
      'A Hadamard gate lifts the definite state |0⟩ down to the equator, producing |+⟩ = (|0⟩+|1⟩)/√2. The qubit now carries both answers at once — this is the move that opens almost every quantum algorithm.',
  },
  {
    key: 'amps',
    label: 'Amplitudes, not odds',
    caption:
      'Each basis state carries an amplitude, here 1/√2 ≈ 0.71 for both. The amplitudes are not the probabilities — you square them, |amplitude|², to get the 50/50 odds. Amplitudes are the deeper quantity, and unlike probabilities they can be negative.',
  },
  {
    key: 'phase',
    label: 'Phase is real',
    caption:
      'A Z gate turns |+⟩ into |−⟩ = (|0⟩−|1⟩)/√2. The |1⟩ amplitude flips sign — its phase rotates by 180° — yet both probabilities stay pinned at 50%. A single measurement cannot tell |+⟩ from |−⟩; the phase is genuinely there but hidden.',
  },
  {
    key: 'interfere',
    label: 'Interference reveals it',
    caption:
      'Apply the Hadamard a second time and the hidden phase decides everything: |+⟩ would return to |0⟩, but |−⟩ interferes the other way and lands on |1⟩. The amplitudes added or cancelled — that is interference, and it is the whole point of superposition.',
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function SuperpositionHero() {
  const rootRef = useRef(null)
  const lineRef = useRef(null)
  const tipRef = useRef(null)
  const bar0Ref = useRef(null)
  const bar1Ref = useRef(null)
  const pct0Ref = useRef(null)
  const pct1Ref = useRef(null)
  const needle1Ref = useRef(null)
  const sign1Ref = useRef(null)
  const slideRef = useRef(null)

  // Reduced-motion viewers get the equal-superposition beat (index 1); derived
  // here so the effect never has to setState on mount.
  const [step, setStep] = useState(() => (prefersReduced() ? 1 : 0))

  // Live qubit state. Kept out of React state so anime.js can mutate it every
  // frame without triggering re-renders; the DOM is updated imperatively.
  const q = useRef({ theta: 0, phi: 0 }).current

  function render() {
    if (!lineRef.current) return // unmounted mid-frame
    const { x, y } = project(q.theta, q.phi)
    lineRef.current.setAttribute('x2', x)
    lineRef.current.setAttribute('y2', y)
    tipRef.current.setAttribute('cx', x)
    tipRef.current.setAttribute('cy', y)

    // magnitudes: |α| = cos(θ/2), |β| = sin(θ/2) — always ≥ 0, so the bars stay
    // put through the phase beat while only the dial turns
    const a0 = Math.cos(q.theta / 2)
    const a1 = Math.sin(q.theta / 2)
    const h0 = a0 * MAXH
    const h1 = a1 * MAXH
    bar0Ref.current.setAttribute('y', BASE_Y - h0)
    bar0Ref.current.setAttribute('height', Math.max(0, h0))
    bar1Ref.current.setAttribute('y', BASE_Y - h1)
    bar1Ref.current.setAttribute('height', Math.max(0, h1))

    pct0Ref.current.textContent = `${Math.round(a0 * a0 * 100)}%`
    pct1Ref.current.textContent = `${Math.round(a1 * a1 * 100)}%`

    // |1⟩ phase dial + sign chip (|0⟩ phase is fixed at 0 for this story)
    const nx = COL1_X + DIAL_R * Math.cos(q.phi)
    const ny = DIAL_Y - DIAL_R * Math.sin(q.phi)
    needle1Ref.current.setAttribute('x2', nx)
    needle1Ref.current.setAttribute('y2', ny)
    if (sign1Ref.current) sign1Ref.current.textContent = Math.cos(q.phi) < 0 ? '−' : '+'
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
      q.theta = Math.PI / 2
      q.phi = 0
      render()
      return () => { cancelled = true }
    }

    async function cycle() {
      while (!cancelled) {
        // 1 — build: |0⟩ --H--> |+⟩ (down to the equator, phase 0)
        setStep(0)
        q.phi = 0
        await tween({ theta: 0, duration: 300, ease: 'inOutQuad' })
        if (cancelled) return
        await hold(700)
        await tween({ theta: Math.PI / 2, duration: 950, ease: 'inOutCubic' })
        if (cancelled) return
        await hold(1500)

        // 2 — amplitudes: hold |+⟩ while the panel names the amplitudes/odds
        setStep(1)
        await hold(2600)
        if (cancelled) return

        // 3 — phase: Z turns |+⟩ into |−⟩ (|1⟩ phase 0 → π, magnitudes hold)
        setStep(2)
        await tween({ phi: Math.PI, duration: 1200, ease: 'inOutCubic' })
        if (cancelled) return
        await hold(1900)

        // 4 — interference: second H sends |−⟩ to |1⟩ (amplitude moves fully to |1⟩)
        setStep(3)
        await tween({ theta: Math.PI, phi: 0, duration: 1050, ease: 'inOutCubic' })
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

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 500" fill="none" role="img"
        aria-label="Animated Bloch sphere with amplitude and phase read-outs: a qubit driven into an equal superposition, given a phase, then interfered by a second Hadamard.">
        <defs>
          <linearGradient id="sp-bg" x1="0" y1="0" x2="900" y2="500" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B0F19" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <radialGradient id="sp-sphere" cx="38%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="60%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#164E63" />
          </radialGradient>
          <marker id="sp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10Z" fill="#EC4899" />
          </marker>
        </defs>

        <rect width="900" height="500" rx="24" fill="url(#sp-bg)" />
        <rect width="900" height="500" rx="24" fill="none" stroke="#273449" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#E2E8F0" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Superposition: Amplitudes and Hidden Phase</text>
        <text x="450" y="76" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="13">A qubit holds both answers at once — and the phase between them is what interferes.</text>

        {/* Bloch sphere */}
        <g transform={`translate(${CX}, ${CY})`}>
          <ellipse cx="0" cy="0" rx={R} ry={R} fill="url(#sp-sphere)" fillOpacity="0.5" stroke="#0891B2" strokeWidth="1.5" />
          <ellipse cx="0" cy="0" rx={R} ry={R * EQ} fill="none" stroke="#164E63" strokeWidth="1.2" opacity="0.45" />
          <ellipse cx="0" cy="0" rx={R * EQ} ry={R} fill="none" stroke="#164E63" strokeWidth="1.2" opacity="0.3" />
          <line x1={-R} y1="0" x2={R} y2="0" stroke="#164E63" strokeWidth="1.1" opacity="0.4" />
          <line x1="0" y1={-R} x2="0" y2={R} stroke="#164E63" strokeWidth="1.3" opacity="0.5" />
          <circle cx="0" cy="0" r="4.5" fill="#E2E8F0" opacity="0.8" />
          <text x="0" y={-(R + 18)} textAnchor="middle" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">|0&#x27E9;</text>
          <text x="0" y={R + 32} textAnchor="middle" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">|1&#x27E9;</text>
          <text x={R + 14} y="5" textAnchor="middle" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">|+&#x27E9;</text>
          <text x={-(R + 14)} y="5" textAnchor="middle" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">|−&#x27E9;</text>
        </g>

        {/* state vector (endpoint driven every frame) */}
        <line ref={lineRef} x1={CX} y1={CY} x2={CX} y2={CY - R} stroke="#DB2777" strokeWidth="3.5" strokeLinecap="round" />
        <circle ref={tipRef} cx={CX} cy={CY - R} r="8" fill="#EC4899" stroke="#111827" strokeWidth="2" />

        {/* connector: the sphere state feeds the panel on the right */}
        <path d="M352 282 L422 282" stroke="#EC4899" strokeWidth="2.5" strokeLinecap="round" markerEnd="url(#sp-arrow)" opacity="0.75" />

        {/* Panel */}
        <rect x="440" y="112" width="410" height="352" rx="20" fill="#111827" stroke="#06B6D4" strokeWidth="2" />
        <text x="462" y="142" fill="#0891B2" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.1em">AMPLITUDE &amp; PHASE</text>
        <SvgFormula x="440" y="160" width="410" height="38" tex="|\psi\rangle = \alpha\,|0\rangle + \beta\,|1\rangle" fontSize={19} weight={700} />

        {/* baseline for the amplitude columns */}
        <line x1="480" y1={BASE_Y} x2="820" y2={BASE_Y} stroke="#273449" strokeWidth="1.5" />

        {/* |0⟩ amplitude column */}
        <rect ref={bar0Ref} x={COL0_X - BAR_HW} y={BASE_Y - MAXH} width={BAR_HW * 2} height={MAXH} rx="6" fill="#06B6D4" />
        <text x={COL0_X} y={BASE_Y + 20} textAnchor="middle" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">|0&#x27E9;</text>
        {/* |0⟩ phase dial (fixed at +) */}
        <circle cx={COL0_X} cy={DIAL_Y} r={DIAL_R} fill="#0B1220" stroke="#334155" strokeWidth="1.5" />
        <line x1={COL0_X} y1={DIAL_Y} x2={COL0_X + DIAL_R} y2={DIAL_Y} stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" />
        <text x={COL0_X} y={DIAL_Y + 40} textAnchor="middle" fill="#94A3B8" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">P(0) <tspan ref={pct0Ref} fill="#E2E8F0">50%</tspan></text>

        {/* |1⟩ amplitude column */}
        <rect ref={bar1Ref} x={COL1_X - BAR_HW} y={BASE_Y - MAXH} width={BAR_HW * 2} height={MAXH} rx="6" fill="#EC4899" />
        <text x={COL1_X} y={BASE_Y + 20} textAnchor="middle" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">|1&#x27E9;</text>
        {/* |1⟩ phase dial (driven by q.phi) with a live sign chip */}
        <circle cx={COL1_X} cy={DIAL_Y} r={DIAL_R} fill="#0B1220" stroke="#334155" strokeWidth="1.5" />
        <line ref={needle1Ref} x1={COL1_X} y1={DIAL_Y} x2={COL1_X + DIAL_R} y2={DIAL_Y} stroke="#F472B6" strokeWidth="2" strokeLinecap="round" />
        <text ref={sign1Ref} x={COL1_X - DIAL_R - 12} y={DIAL_Y + 5} textAnchor="middle" fill="#F472B6" fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="800">+</text>
        <text x={COL1_X} y={DIAL_Y + 40} textAnchor="middle" fill="#94A3B8" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">P(1) <tspan ref={pct1Ref} fill="#E2E8F0">50%</tspan></text>

        <text x="645" y="150" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="11">bar height = |amplitude| · dial = phase</text>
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
