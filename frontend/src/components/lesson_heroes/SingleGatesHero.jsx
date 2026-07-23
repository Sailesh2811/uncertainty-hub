import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * SingleGatesHero — the animated hero for the "Single Qubit Gates" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * It runs a looping four-beat story, one gate per beat, that shows what each
 * single-qubit gate *does* to a state on the Bloch sphere:
 *
 *   1. X  |0> -> |1>            a 180° turn about the X-axis (the quantum NOT)
 *   2. H  |0> -> equator        builds an equal superposition
 *   3. Z  phase flip            180° about Z — probabilities hold, phase moves
 *   4. Y  |0> -> |1> + phase     180° about the Y-axis
 *
 * The Bloch vector and both probability bars are derived from a single
 * {theta, phi} state object every frame (P(0) = cos^2(theta/2) exactly), while
 * the gate panel (symbol, matrix, transformation) and the caption are driven by
 * React state since they only change once per beat. This mirrors QubitHero so
 * the two beginner heroes read as one family.
 */

// Bloch-sphere projection geometry (shared shape language with QubitHero).
const CX = 235
const CY = 265
const R = 112
const EQ = 0.3 // equator squash → the sphere reads as tilted, not flat
const BAR_X = 470
const BAR_W = 300

// (theta, phi) on the Bloch sphere → 2D screen point in the tilted projection.
function project(theta, phi) {
  const s = Math.sin(theta)
  const c = Math.cos(theta)
  return {
    x: CX + R * s * Math.cos(phi),
    y: CY - R * c + R * EQ * s * Math.sin(phi),
  }
}

// Each beat: an input state, the gate applied, and the output state. The
// axis vector is the screen-space direction of the rotation axis, used to draw
// the dashed axis the gate turns the qubit about.
const GATES = [
  {
    key: 'X',
    name: 'Pauli-X · NOT',
    matrixTex: '\\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}',
    transformTex: '|0\\rangle \\rightarrow |1\\rangle',
    caption: 'The Pauli-X gate is the quantum version of the classical NOT: it swaps the amplitudes of |0⟩ and |1⟩, so a definite |0⟩ is carried all the way to a definite |1⟩. Geometrically it is a 180° rotation about the X-axis, and unlike a classical NOT it keeps working the same way even when the qubit is in a superposition.',
    axis: [1, 0.06],
    from: { theta: 0, phi: 0 },
    to: { theta: Math.PI, phi: 0 },
  },
  {
    key: 'H',
    name: 'Hadamard',
    matrixTex: '\\tfrac{1}{\\sqrt{2}}\\begin{pmatrix} 1 & 1 \\\\ 1 & -1 \\end{pmatrix}',
    transformTex: '|0\\rangle \\rightarrow \\tfrac{|0\\rangle + |1\\rangle}{\\sqrt{2}}',
    caption: 'The Hadamard gate builds an equal superposition, tilting |0⟩ from the north pole down onto the equator so that measuring 0 or 1 becomes equally likely. It is the usual opening move of almost every quantum algorithm — the step that turns one definite bit into the genuine quantum parallelism that follows.',
    axis: [0.72, -0.66],
    from: { theta: 0, phi: 0 },
    to: { theta: Math.PI / 2, phi: 0 },
  },
  {
    key: 'Z',
    name: 'Pauli-Z',
    matrixTex: '\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}',
    transformTex: '|+\\rangle \\rightarrow |-\\rangle',
    caption: 'The Pauli-Z gate leaves the measurement probabilities completely untouched but flips the phase of the |1⟩ component, turning |+⟩ into |−⟩. That hidden 180° twist about the Z-axis is invisible on its own, yet it is exactly the kind of phase that interference — and every algorithm built on it — depends on.',
    axis: [0, 1],
    from: { theta: Math.PI / 2, phi: 0 },
    to: { theta: Math.PI / 2, phi: Math.PI },
  },
  {
    key: 'Y',
    name: 'Pauli-Y',
    matrixTex: '\\begin{pmatrix} 0 & -i \\\\ i & 0 \\end{pmatrix}',
    transformTex: '|0\\rangle \\rightarrow i\\,|1\\rangle',
    caption: 'The Pauli-Y gate performs a bit-flip and a phase-flip together in a single 180° rotation about the Y-axis, sending |0⟩ to i|1⟩. It is precisely an X followed by a Z up to a global phase — the third of the Pauli trio that, taken together, can build any rotation a single qubit can undergo.',
    axis: [0.42, 0.34],
    from: { theta: 0, phi: Math.PI / 2 },
    to: { theta: Math.PI, phi: Math.PI / 2 },
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function SingleGatesHero() {
  const rootRef = useRef(null)
  const lineRef = useRef(null)
  const tipRef = useRef(null)
  const ghostRef = useRef(null)
  const axisRef = useRef(null)
  const fill0Ref = useRef(null)
  const fill1Ref = useRef(null)
  const pct0Ref = useRef(null)
  const pct1Ref = useRef(null)
  const slideRef = useRef(null)

  // Reduced-motion viewers get the Hadamard beat (index 1), which shows a stable
  // superposition; derived here so the effect never has to setState on mount.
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

    // P(0) = cos^2(theta/2); bars + percentages read straight off the angle
    const p0 = (1 + Math.cos(q.theta)) / 2
    fill0Ref.current.setAttribute('width', Math.max(0, p0 * BAR_W))
    fill1Ref.current.setAttribute('width', Math.max(0, (1 - p0) * BAR_W))
    pct0Ref.current.textContent = `${Math.round(p0 * 100)}%`
    pct1Ref.current.textContent = `${Math.round((1 - p0) * 100)}%`
  }

  // Pin the ghost vector + dashed rotation axis for the gate about to play.
  function setBeat(gate) {
    // ghost = faint copy of the input state, so start→end is legible
    const g = project(gate.from.theta, gate.from.phi)
    if (ghostRef.current) {
      ghostRef.current.setAttribute('x2', g.x)
      ghostRef.current.setAttribute('y2', g.y)
    }
    // dashed line through the sphere centre along the rotation axis. Length is
    // capped at the sphere radius so the axis spans the sphere exactly and never
    // pokes out past its silhouette.
    const [ax, ay] = gate.axis
    const len = R
    if (axisRef.current) {
      axisRef.current.setAttribute('x1', CX - ax * len)
      axisRef.current.setAttribute('y1', CY - ay * len)
      axisRef.current.setAttribute('x2', CX + ax * len)
      axisRef.current.setAttribute('y2', CY + ay * len)
    }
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
      const gate = GATES[1]
      q.theta = gate.to.theta
      q.phi = gate.to.phi
      setBeat(gate)
      render()
      return () => { cancelled = true }
    }

    async function cycle() {
      let i = 0
      while (!cancelled) {
        const gate = GATES[i]
        setStep(i)
        // snap to the input state, show the axis + ghost, let it read a beat
        q.theta = gate.from.theta
        q.phi = gate.from.phi
        setBeat(gate)
        render()
        await hold(700)
        if (cancelled) return
        // apply the gate: rotate to the output state
        await tween({ ...gate.to, duration: 1000, ease: 'inOutCubic' })
        if (cancelled) return
        await hold(1700)
        i = (i + 1) % GATES.length
      }
    }

    setBeat(GATES[0])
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

  const active = GATES[step]

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 460" fill="none" role="img"
        aria-label="Animated Bloch sphere cycling through the X, H, Z and Y single-qubit gates.">
        <defs>
          <linearGradient id="sg-bg" x1="0" y1="0" x2="900" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B0F19" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <radialGradient id="sg-sphere" cx="38%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="60%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#164E63" />
          </radialGradient>
          <marker id="sg-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10Z" fill="#EC4899" />
          </marker>
        </defs>

        <rect width="900" height="460" rx="24" fill="url(#sg-bg)" />
        <rect width="900" height="460" rx="24" fill="none" stroke="#273449" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#E2E8F0" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Single-Qubit Gates: Rotations on the Bloch Sphere</text>
        <text x="450" y="76" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="13">Every gate is a reversible rotation — watch each one turn the state.</text>

        {/* dashed rotation axis for the active gate (endpoints driven per beat) */}
        <line ref={axisRef} x1={CX} y1={CY - R} x2={CX} y2={CY + R} stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="5 5" opacity="0.7" />

        {/* Bloch sphere */}
        <g transform={`translate(${CX}, ${CY})`}>
          <ellipse cx="0" cy="0" rx={R} ry={R} fill="url(#sg-sphere)" fillOpacity="0.5" stroke="#0891B2" strokeWidth="1.5" />
          <ellipse cx="0" cy="0" rx={R} ry={R * EQ} fill="none" stroke="#164E63" strokeWidth="1.2" opacity="0.45" />
          <ellipse cx="0" cy="0" rx={R * EQ} ry={R} fill="none" stroke="#164E63" strokeWidth="1.2" opacity="0.3" />
          <circle cx="0" cy="0" r="4.5" fill="#E2E8F0" opacity="0.8" />
          <text x="0" y={-(R + 18)} textAnchor="middle" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">|0⟩</text>
          <text x="0" y={R + 32} textAnchor="middle" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700">|1⟩</text>
        </g>

        {/* ghost of the input state (x2/y2 driven per beat) */}
        <line ref={ghostRef} x1={CX} y1={CY} x2={CX} y2={CY - R} stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="4 5" opacity="0.55" />

        {/* the live state vector (endpoint driven every frame) */}
        <line ref={lineRef} x1={CX} y1={CY} x2={CX} y2={CY - R} stroke="#DB2777" strokeWidth="3.5" strokeLinecap="round" />
        <circle ref={tipRef} cx={CX} cy={CY - R} r="8" fill="#EC4899" stroke="#111827" strokeWidth="2" />

        {/* connector: the sphere state feeds the gate panel on the right */}
        <path d="M372 265 L432 265" stroke="#EC4899" strokeWidth="2.5" strokeLinecap="round" markerEnd="url(#sg-arrow)" opacity="0.75" />

        {/* Gate panel */}
        <rect x="450" y="118" width="390" height="316" rx="20" fill="#111827" stroke="#06B6D4" strokeWidth="2" />
        <text x="470" y="150" fill="#0891B2" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.1em">SINGLE-QUBIT GATE</text>

        {/* gate symbol badge + name */}
        <rect x="470" y="166" width="52" height="52" rx="12" fill="#0B1220" stroke="#EC4899" strokeWidth="2" />
        <text x="496" y="201" textAnchor="middle" fill="#F472B6" fontFamily="JetBrains Mono, monospace" fontSize="26" fontWeight="700">{active.key}</text>
        <text x="540" y="188" fill="#E2E8F0" fontFamily="Outfit, sans-serif" fontSize="16" fontWeight="700">{active.name}</text>
        <SvgFormula key={`t-${active.key}`} x="540" y="197" width="300" height="22" tex={active.transformTex} fontSize={14} color="#94A3B8" align="start" />

        {/* 2×2 matrix (real KaTeX pmatrix) */}
        <SvgFormula key={`m-${active.key}`} x="472" y="234" width="250" height="76" tex={active.matrixTex} fontSize={18} weight={700} align="start" />

        {/* probability bars */}
        <text x={BAR_X} y="333" fill="#94A3B8" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="600">P(0)</text>
        <rect x={BAR_X} y="342" width={BAR_W} height="15" rx="7.5" fill="#273449" />
        <rect ref={fill0Ref} x={BAR_X} y="342" width={BAR_W} height="15" rx="7.5" fill="#06B6D4" />
        <text ref={pct0Ref} x="820" y="354" textAnchor="end" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">100%</text>

        <text x={BAR_X} y="384" fill="#94A3B8" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="600">P(1)</text>
        <rect x={BAR_X} y="393" width={BAR_W} height="15" rx="7.5" fill="#273449" />
        <rect ref={fill1Ref} x={BAR_X} y="393" width="0" height="15" rx="7.5" fill="#EC4899" />
        <text ref={pct1Ref} x="820" y="405" textAnchor="end" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">0%</text>
      </svg>

      {/* narration slideshow — one gate at a time, in sync with the animation */}
      <div className="qhero-slideshow">
        <div className="qhero-slide" ref={slideRef} key={step}>
          <span className="qhero-slide-index">{active.key}</span>
          <div className="qhero-slide-body">
            <span className="qhero-slide-label">{active.name}</span>
            <p className="qhero-slide-text">{active.caption}</p>
          </div>
        </div>
        <div className="qhero-dots" aria-hidden="true">
          {GATES.map((g, i) => (
            <span key={g.key} className={i === step ? 'is-active' : ''} />
          ))}
        </div>
      </div>
    </div>
  )
}
