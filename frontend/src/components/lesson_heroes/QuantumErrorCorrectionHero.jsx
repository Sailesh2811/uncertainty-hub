import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'

/**
 * QuantumErrorCorrectionHero — the animated hero for the "Quantum Error
 * Correction" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * The 3-qubit bit-flip code's whole point is that two parity checks can
 * localize any single-qubit error without ever measuring the logical state,
 * so this hero cycles through the actual syndrome table — one loop per
 * possible error location:
 *
 *   no error     both parities read +1 — nothing to fix
 *   q0 flips     Z0Z1 breaks, Z1Z2 doesn't — the mismatch points at q0
 *   q1 flips     both parities break — the qubit common to both is q1
 *   q2 flips     Z1Z2 breaks, Z0Z1 doesn't — the mismatch points at q2
 *
 * Within each beat a small phase machine (clean -> errored -> syndrome ->
 * corrected) reveals the error, then the syndrome, then the fix — mirroring
 * the reveal timing TeleportationHero uses for its own measure/send/correct
 * beats. The syndrome table itself is exact, not illustrative.
 */

const SYNDROME = {
  null: [1, 1],
  0: [-1, 1],
  1: [-1, -1],
  2: [1, -1],
}

const QX = [280, 450, 620]
const QY = 200
const QR = 34

const STEPS = [
  {
    key: 'none',
    target: null,
    label: 'No error — syndrome stays silent',
    caption:
      'With no error, both parity checks return +1. The syndrome tells you nothing needs fixing, and the logical state is left completely undisturbed by the measurement.',
  },
  {
    key: 'q0',
    target: 0,
    label: 'Qubit 0 flips',
    caption:
      'An X error hits qubit 0. Z₀Z₁ breaks to −1 while Z₁Z₂ stays +1 — that specific pattern points at qubit 0 alone, and it gets flipped back without ever measuring ψ directly.',
  },
  {
    key: 'q1',
    target: 1,
    label: 'Qubit 1 flips',
    caption:
      'This time qubit 1 flips. Both parity checks touch it, so both break to −1 — a signature no other single-qubit error produces. The correction lands on qubit 1 exactly.',
  },
  {
    key: 'q2',
    target: 2,
    label: 'Qubit 2 flips',
    caption:
      'An error on qubit 2 only disturbs the Z₁Z₂ parity, leaving Z₀Z₁ untouched. Three possible single-qubit errors, three distinct syndromes — the code can always tell them apart.',
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function QuantumErrorCorrectionHero() {
  const rootRef = useRef(null)
  const slideRef = useRef(null)

  const [step, setStep] = useState(() => (prefersReduced() ? 1 : 0))
  // clean -> errored -> syndrome -> corrected
  const [phase, setPhase] = useState(prefersReduced() ? 'syndrome' : 'clean')

  useEffect(() => {
    let cancelled = false
    const hold = (ms) => new Promise((r) => setTimeout(r, ms))

    if (prefersReduced()) return () => { cancelled = true }

    async function cycle() {
      while (!cancelled) {
        for (let i = 0; i < STEPS.length; i += 1) {
          setStep(i)
          setPhase('clean')
          await hold(700)
          if (cancelled) return

          setPhase('errored')
          await hold(1100)
          if (cancelled) return

          setPhase('syndrome')
          await hold(1600)
          if (cancelled) return

          setPhase('corrected')
          await hold(2000)
          if (cancelled) return
        }
      }
    }

    cycle()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!slideRef.current || prefersReduced()) return
    animate(slideRef.current, { opacity: [0, 1], translateY: [10, 0], duration: 480, ease: 'outQuad' })
  }, [step])

  const active = STEPS[step]
  const target = active.target
  const showError = phase === 'errored' || phase === 'syndrome'
  const showSyndrome = phase === 'syndrome' || phase === 'corrected'
  const corrected = phase === 'corrected'
  const [s01, s12] = SYNDROME[target === null ? 'null' : target]

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 460" fill="none" role="img"
        aria-label="Three physical qubits encoding one logical qubit, cycling through which one an X error hits and showing how two parity checks localize it.">
        <defs>
          <linearGradient id="qec-bg" x1="0" y1="0" x2="900" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#131316" />
            <stop offset="100%" stopColor="#242428" />
          </linearGradient>
        </defs>

        <rect width="900" height="460" rx="24" fill="url(#qec-bg)" />
        <rect width="900" height="460" rx="24" fill="none" stroke="#2A2A31" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#D6D4CE" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Quantum Error Correction: Localize Without Looking</text>
        <text x="450" y="76" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="13">Two parity checks, three possible errors — each leaves a different fingerprint.</text>

        <text x="450" y="112" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.06em">LOGICAL QUBIT &#x2014; 3 PHYSICAL QUBITS</text>

        {/* three physical qubits */}
        {[0, 1, 2].map((i) => {
          const flipped = showError && target === i
          return (
            <g key={i}>
              <circle cx={QX[i]} cy={QY} r={QR} fill={flipped ? '#2A1A28' : '#0E3A44'} stroke={flipped ? '#CE8C79' : '#8FA6B8'} strokeWidth="2.2" style={{ transition: 'fill 0.3s, stroke 0.3s' }} />
              <text x={QX[i]} y={QY + 8} textAnchor="middle" fill={flipped ? '#E4B5A4' : '#D6D4CE'} fontFamily="JetBrains Mono, monospace" fontSize="22" fontWeight="800" style={{ transition: 'fill 0.3s' }}>
                {flipped ? '1' : '0'}
              </text>
              <text x={QX[i]} y={QY + QR + 24} textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700">q{i}</text>
            </g>
          )
        })}

        {/* the two stabilizer links */}
        <line x1={QX[0] + QR} y1={QY} x2={QX[1] - QR} y2={QY} stroke={showSyndrome && s01 < 0 ? '#CE8C79' : '#2A2A31'} strokeWidth="2.5" style={{ transition: 'stroke 0.3s' }} />
        <line x1={QX[1] + QR} y1={QY} x2={QX[2] - QR} y2={QY} stroke={showSyndrome && s12 < 0 ? '#CE8C79' : '#2A2A31'} strokeWidth="2.5" style={{ transition: 'stroke 0.3s' }} />

        {/* syndrome readout */}
        <rect x="230" y="280" width="180" height="50" rx="10" fill="#17171A" stroke={showSyndrome && s01 < 0 ? '#CE8C79' : '#2A2A31'} strokeWidth={showSyndrome && s01 < 0 ? 2 : 1.5} style={{ transition: 'stroke 0.3s' }} />
        <text x="320" y="310" textAnchor="middle" fill={showSyndrome ? (s01 < 0 ? '#E4B5A4' : '#CFDAE3') : '#475569'} fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700" style={{ transition: 'fill 0.3s' }}>
          Z&#x2080;Z&#x2081; = {showSyndrome ? (s01 > 0 ? '+1' : '−1') : '?'}
        </text>

        <rect x="490" y="280" width="180" height="50" rx="10" fill="#17171A" stroke={showSyndrome && s12 < 0 ? '#CE8C79' : '#2A2A31'} strokeWidth={showSyndrome && s12 < 0 ? 2 : 1.5} style={{ transition: 'stroke 0.3s' }} />
        <text x="580" y="310" textAnchor="middle" fill={showSyndrome ? (s12 < 0 ? '#E4B5A4' : '#CFDAE3') : '#475569'} fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700" style={{ transition: 'fill 0.3s' }}>
          Z&#x2081;Z&#x2082; = {showSyndrome ? (s12 > 0 ? '+1' : '−1') : '?'}
        </text>

        <text x="450" y="356" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11">syndrome measured on ancillas &#x2014; &#x3C8; itself is never touched</text>

        {/* verdict */}
        <text x="450" y="400" textAnchor="middle" fill={corrected ? '#CFDAE3' : '#3A3A40'} fontFamily="JetBrains Mono, monospace" fontSize="17" fontWeight="700" style={{ transition: 'fill 0.3s' }}>
          {corrected ? (target === null ? 'no correction needed' : `apply X to q${target} — corrected ✓`) : ' '}
        </text>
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
