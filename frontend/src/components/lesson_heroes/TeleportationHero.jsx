import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * TeleportationHero — the animated hero for the "Quantum Teleportation" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * The protocol's punchline is that it works no matter which of the four Bell
 * outcomes Alice happens to get, so — mirroring SuperdenseHero and
 * SingleGatesHero — this hero loops over all four outcomes, each one playing
 * the same three-beat mini-story:
 *
 *   measure   Alice's Bell measurement on |ψ⟩ and her half of the pair
 *             destroys her copy and yields one of 00 / 01 / 10 / 11 at random
 *   send      those two classical bits (never the qubit) cross an ordinary
 *             channel to Bob
 *   correct   Bob applies the one fixed correction — I, X, Z, or XZ — that
 *             outcome calls for, and his qubit becomes |ψ⟩ exactly
 *
 * The travelling bits' position is the one per-frame quantity, tweened by
 * anime.js every frame; which outcome is active and how far the beat has
 * progressed (measured / arrived / corrected) are React state since they only
 * change once per beat — the same split the sibling heroes use.
 */

const PATH_X0 = 322
const PATH_X1 = 578
const PATH_Y = 240

const OUTCOMES = [
  {
    bits: '00',
    gate: 'I',
    gateTex: 'I',
    label: 'Outcome 00 → apply I',
    caption:
      'Alice’s Bell measurement happens to land on 00. She sends the two bits over an ordinary channel, and Bob does nothing at all: his qubit is already exactly |ψ⟩.',
  },
  {
    bits: '01',
    gate: 'X',
    gateTex: 'X',
    label: 'Outcome 01 → apply X',
    caption:
      'This time the outcome is 01. The two classical bits tell Bob to apply an X gate, flipping his qubit’s amplitudes back into α|0⟩ + β|1⟩, the original state, restored.',
  },
  {
    bits: '10',
    gate: 'Z',
    gateTex: 'Z',
    label: 'Outcome 10 → apply Z',
    caption:
      'Outcome 10 means only a phase went wrong in the transfer. A single Z gate on Bob’s qubit corrects it, and once again his qubit is |ψ⟩, exactly.',
  },
  {
    bits: '11',
    gate: 'XZ',
    gateTex: 'X \\, Z',
    label: 'Outcome 11 → apply X then Z',
    caption:
      'The last case, 11, needs both corrections: X then Z. Whichever of the four outcomes Alice gets, one fixed correction always recovers |ψ⟩ perfectly on Bob’s side, and the qubit itself never made the trip.',
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function TeleportationHero() {
  const rootRef = useRef(null)
  const dotARef = useRef(null)
  const dotBRef = useRef(null)
  const progressRef = useRef(null)
  const slideRef = useRef(null)

  // Reduced-motion viewers get the '01' beat (index 1) fully corrected;
  // derived here so the effect never has to setState on mount.
  const [step, setStep] = useState(() => (prefersReduced() ? 1 : 0))
  const [phase, setPhase] = useState(prefersReduced() ? 'corrected' : 'idle') // idle -> measured -> arrived -> corrected

  // Live travel progress for the two classical bits. Kept out of React state
  // so anime.js can mutate it every frame without a re-render.
  const travel = useRef({ t: 0 }).current

  function renderTravel() {
    if (!dotARef.current) return // unmounted mid-frame
    const x = PATH_X0 + (PATH_X1 - PATH_X0) * travel.t
    dotARef.current.setAttribute('cx', x - 10)
    dotBRef.current.setAttribute('cx', x + 10)
    progressRef.current.setAttribute('x2', x)
  }

  useEffect(() => {
    let cancelled = false

    const tweenTravel = (t, duration) =>
      new Promise((resolve) => {
        animate(travel, { t, duration, ease: 'inOutCubic', onUpdate: renderTravel, onComplete: resolve })
      })
    const hold = (ms) => new Promise((r) => setTimeout(r, ms))

    if (prefersReduced()) {
      travel.t = 1
      renderTravel()
      return () => { cancelled = true }
    }

    async function cycle() {
      while (!cancelled) {
        for (let i = 0; i < OUTCOMES.length; i += 1) {
          setStep(i)
          setPhase('idle')
          travel.t = 0
          renderTravel()
          await hold(900) // |ψ⟩ intact, EPR pair shared
          if (cancelled) return

          setPhase('measured') // Bell measurement destroys Alice's copy, bits appear
          await hold(750)
          if (cancelled) return

          await tweenTravel(1, 850) // the two classical bits cross
          if (cancelled) return
          setPhase('arrived')
          await hold(350)
          if (cancelled) return

          setPhase('corrected') // Bob applies his correction and recovers |ψ⟩
          await hold(2100)
          if (cancelled) return
        }
      }
    }

    renderTravel()
    cycle()
    return () => { cancelled = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Slideshow transition: fade + slide each caption in as the beat changes.
  useEffect(() => {
    if (!slideRef.current || prefersReduced()) return
    animate(slideRef.current, { opacity: [0, 1], translateY: [10, 0], duration: 480, ease: 'outQuad' })
  }, [step])

  const active = OUTCOMES[step]
  const measured = phase === 'measured' || phase === 'arrived' || phase === 'corrected'
  const arrived = phase === 'arrived' || phase === 'corrected'
  const corrected = phase === 'corrected'

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 460" fill="none" role="img"
        aria-label="Alice performing a Bell measurement that destroys her copy of an unknown state, sending two classical bits to Bob, who applies a correction to reconstruct the exact state.">
        <defs>
          <linearGradient id="tp-bg" x1="0" y1="0" x2="900" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B0F19" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <marker id="tp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10Z" fill="#94A3B8" />
          </marker>
        </defs>

        <rect width="900" height="460" rx="24" fill="url(#tp-bg)" />
        <rect width="900" height="460" rx="24" fill="none" stroke="#273449" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#E2E8F0" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Quantum Teleportation: The State Moves, the Qubit Doesn&#x2019;t</text>
        <text x="450" y="76" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="13">Any of the four Bell outcomes works. Bob just needs the matching correction.</text>

        {/* EPR pair shared in advance */}
        <text x="450" y="112" textAnchor="middle" fill="#67E8F9" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.06em">EPR PAIR SHARED IN ADVANCE</text>
        <path d="M280 132 C 360 112, 540 112, 620 132" stroke="#67E8F9" strokeWidth="2" strokeDasharray="5 5" fill="none" />
        <circle cx="280" cy="132" r="5" fill="#67E8F9" />
        <circle cx="620" cy="132" r="5" fill="#67E8F9" />

        {/* Alice panel */}
        <rect x="55" y="146" width="255" height="230" rx="18" fill="#111827" stroke="#06B6D4" strokeWidth="2" />
        <text x="182" y="174" textAnchor="middle" fill="#0891B2" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.06em">ALICE HAS</text>
        <SvgFormula x="97" y="182" width="170" height="34" tex="|\psi\rangle = \alpha|0\rangle + \beta|1\rangle" fontSize={15} weight={700}
          color={measured ? '#3F4A5E' : '#E2E8F0'} />
        {measured && (
          <path d="M107 190 L257 210 M107 210 L257 190" stroke="#EC4899" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        )}
        <text x="182" y="230" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="11">
          {measured ? 'her copy is destroyed, no-cloning holds' : 'unknown state, about to be measured'}
        </text>

        <rect x="102" y="248" width="160" height="40" rx="10" fill="#0B0F19" stroke="#94A3B8" strokeWidth="1.5" />
        <text x="182" y="273" textAnchor="middle" fill="#94A3B8" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700">BELL MEASUREMENT</text>

        <text x="182" y="335" textAnchor="middle" fill={measured ? '#F472B6' : '#334155'} fontFamily="JetBrains Mono, monospace" fontSize="30" fontWeight="800" style={{ transition: 'fill 0.2s' }}>
          {measured ? active.bits : '??'}
        </text>
        <text x="182" y="358" textAnchor="middle" fill="#475569" fontFamily="Outfit, sans-serif" fontSize="11">her measurement outcome</text>

        {/* classical channel */}
        <text x="450" y="212" textAnchor="middle" fill="#EC4899" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">2 classical bits</text>
        <line x1={PATH_X0} y1={PATH_Y} x2={PATH_X1} y2={PATH_Y} stroke="#273449" strokeWidth="3" strokeLinecap="round" />
        <line ref={progressRef} x1={PATH_X0} y1={PATH_Y} x2={PATH_X0} y2={PATH_Y} stroke="#EC4899" strokeWidth="3" strokeLinecap="round" />
        <path d={`M${PATH_X1 - 14} ${PATH_Y} L${PATH_X1} ${PATH_Y}`} stroke="#94A3B8" strokeWidth="2" markerEnd="url(#tp-arrow)" />
        <circle ref={dotARef} cx={PATH_X0 - 10} cy={PATH_Y} r="8" fill="#EC4899" stroke="#111827" strokeWidth="2" opacity={measured ? 1 : 0} style={{ transition: 'opacity 0.2s' }} />
        <circle ref={dotBRef} cx={PATH_X0 + 10} cy={PATH_Y} r="8" fill="#EC4899" stroke="#111827" strokeWidth="2" opacity={measured ? 1 : 0} style={{ transition: 'opacity 0.2s' }} />
        <text x="450" y="272" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="11">ordinary channel, capped at the speed of light</text>

        {/* Bob panel */}
        <rect x="590" y="146" width="255" height="230" rx="18" fill="#111827" stroke={corrected ? '#EC4899' : '#06B6D4'} strokeWidth="2" style={{ transition: 'stroke 0.3s' }} />
        <text x="717" y="174" textAnchor="middle" fill="#0891B2" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.06em">BOB CORRECTS</text>

        <rect x="637" y="188" width="160" height="52" rx="10" fill={arrived ? '#0E3A44' : '#0B0F19'} stroke={arrived ? '#06B6D4' : '#94A3B8'} strokeWidth="1.5" style={{ transition: 'fill 0.2s, stroke 0.2s' }} />
        <text x="717" y="203" textAnchor="middle" fill="#94A3B8" fontFamily="Outfit, sans-serif" fontSize="10" fontWeight="700">APPLY</text>
        <SvgFormula key={`g-${active.gate}`} x="637" y="207" width="160" height="28" tex={active.gateTex} fontSize={17} weight={700} color={arrived ? '#67E8F9' : '#475569'} />

        <SvgFormula key={`p-${active.gate}`} x="617" y="284" width="200" height="34" tex="|\psi\rangle = \alpha|0\rangle + \beta|1\rangle" fontSize={15} weight={700}
          color={corrected ? '#E2E8F0' : '#334155'} />
        <text x="717" y="332" textAnchor="middle" fill={corrected ? '#94A3B8' : '#334155'} fontFamily="Outfit, sans-serif" fontSize="11" style={{ transition: 'fill 0.2s' }}>
          {corrected ? 'the same state, exactly ✓' : 'waiting for the bits…'}
        </text>
      </svg>

      {/* narration slideshow — one outcome at a time, in sync with the animation */}
      <div className="qhero-slideshow">
        <div className="qhero-slide" ref={slideRef} key={step}>
          <span className="qhero-slide-index">{active.bits}</span>
          <div className="qhero-slide-body">
            <span className="qhero-slide-label">{active.label}</span>
            <p className="qhero-slide-text">{active.caption}</p>
          </div>
        </div>
        <div className="qhero-dots" aria-hidden="true">
          {OUTCOMES.map((o, i) => (
            <span key={o.bits} className={i === step ? 'is-active' : ''} />
          ))}
        </div>
      </div>
    </div>
  )
}
