import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * SuperdenseHero — the animated hero for the "Superdense Coding" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * The protocol only makes sense as a loop over its four possible messages, so
 * this hero cycles through all of them — the same shape SingleGatesHero uses
 * for its four gates — each one playing the same three-beat mini-story:
 *
 *   encode   Alice applies I / X / Z / XZ to her half of a shared EPR pair
 *   travel   that one physical qubit crosses to Bob (nothing else does)
 *   decode   Bob's Bell measurement (CNOT then H) recovers both bits exactly
 *
 * The travelling qubit's position is the one per-frame quantity, tweened by
 * anime.js every frame; which message is active, and whether Bob has
 * decoded yet, are React state since they only change once per beat — this
 * mirrors the sibling heroes' split between imperative per-frame geometry
 * and beat-level React state.
 */

const PATH_X0 = 322
const PATH_X1 = 578
const PATH_Y = 258

const MESSAGES = [
  {
    bits: '00',
    gate: 'I',
    gateLabel: 'I',
    bell: '|\\Phi^+\\rangle',
    caption:
      'To send 00, Alice applies the identity: she does nothing to her qubit at all. Bob still has to look at both qubits together to read anything, but what he reads back is 00.',
  },
  {
    bits: '01',
    gate: 'X',
    gateLabel: 'X',
    bell: '|\\Psi^+\\rangle',
    caption:
      'To send 01, Alice applies a single X gate to her half of the pair, rotating the shared state into a different, perfectly distinguishable Bell state. One local flip changes what Bob will measure on both qubits.',
  },
  {
    bits: '10',
    gate: 'Z',
    gateLabel: 'Z',
    bell: '|\\Phi^-\\rangle',
    caption:
      'To send 10, Alice applies a Z gate, a phase flip invisible on her qubit alone. Yet it moves the pair into a third orthogonal Bell state, one Bob can tell apart from the rest with certainty.',
  },
  {
    bits: '11',
    gate: 'X\\,Z',
    gateLabel: 'X \\, Z',
    bell: '|\\Psi^-\\rangle',
    caption:
      'To send 11, Alice applies X then Z. Four local operations on one qubit produce four orthogonal two-qubit states, and that mismatch is exactly what lets one qubit carry two classical bits.',
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function SuperdenseHero() {
  const rootRef = useRef(null)
  const dotRef = useRef(null)
  const progressRef = useRef(null)
  const slideRef = useRef(null)

  // Reduced-motion viewers get the '11' beat (index 3) already decoded;
  // derived here so the effect never has to setState on mount.
  const [step, setStep] = useState(() => (prefersReduced() ? 3 : 0))
  const [arrived, setArrived] = useState(prefersReduced())

  // Live travel progress (0 = still with Alice, 1 = reached Bob). Kept out of
  // React state so anime.js can mutate it every frame without a re-render.
  const travel = useRef({ t: 0 }).current

  function renderTravel() {
    if (!dotRef.current) return // unmounted mid-frame
    const x = PATH_X0 + (PATH_X1 - PATH_X0) * travel.t
    dotRef.current.setAttribute('cx', x)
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
        for (let i = 0; i < MESSAGES.length; i += 1) {
          setStep(i)
          setArrived(false)
          travel.t = 0
          renderTravel()
          await hold(900) // let the encode gate read
          if (cancelled) return
          await tweenTravel(1, 900) // the physical qubit crosses
          if (cancelled) return
          setArrived(true)
          await hold(2000) // let the decoded bits read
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

  const active = MESSAGES[step]

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 480" fill="none" role="img"
        aria-label="Alice encoding a two-bit message onto her half of a shared EPR pair and sending it to Bob, who decodes both bits with a Bell measurement.">
        <defs>
          <linearGradient id="sd-bg" x1="0" y1="0" x2="900" y2="480" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B0F19" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <marker id="sd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10Z" fill="#94A3B8" />
          </marker>
        </defs>

        <rect width="900" height="480" rx="24" fill="url(#sd-bg)" />
        <rect width="900" height="480" rx="24" fill="none" stroke="#273449" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#E2E8F0" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Superdense Coding: One Qubit, Two Bits</text>
        <text x="450" y="76" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="13">Watch all four messages travel on a single shared EPR pair, teleportation run in reverse.</text>

        {/* EPR pair shared in advance */}
        <text x="450" y="112" textAnchor="middle" fill="#67E8F9" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.06em">EPR PAIR SHARED IN ADVANCE</text>
        <path d="M280 132 C 360 112, 540 112, 620 132" stroke="#67E8F9" strokeWidth="2" strokeDasharray="5 5" fill="none" />
        <circle cx="280" cy="132" r="5" fill="#67E8F9" />
        <circle cx="620" cy="132" r="5" fill="#67E8F9" />

        {/* Alice panel */}
        <rect x="55" y="146" width="255" height="230" rx="18" fill="#111827" stroke="#06B6D4" strokeWidth="2" />
        <text x="182" y="174" textAnchor="middle" fill="#0891B2" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.06em">ALICE ENCODES</text>

        {/* message chips — the active one lights up pink */}
        {MESSAGES.map((m, i) => {
          const x = 88 + i * 58
          const on = i === step
          return (
            <g key={m.bits}>
              <rect x={x} y="188" width="46" height="32" rx="8" fill={on ? '#2A1A28' : '#0B0F19'} stroke={on ? '#EC4899' : '#273449'} strokeWidth={on ? 2 : 1.2} />
              <text x={x + 23} y="209" textAnchor="middle" fill={on ? '#F472B6' : '#64748B'} fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">{m.bits}</text>
            </g>
          )
        })}

        {/* the local gate she applies */}
        <text x="182" y="252" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="11">applies to her qubit only</text>
        <rect x="132" y="264" width="100" height="52" rx="12" fill="#0E3A44" stroke="#06B6D4" strokeWidth="2" />
        <SvgFormula key={`g-${active.gate}`} x="132" y="270" width="100" height="40" tex={active.gateLabel} fontSize={20} weight={700} />
        <SvgFormula key={`b-${active.bell}`} x="72" y="326" width="220" height="26" tex={`\\text{EPR} \\rightarrow ${active.bell}`} fontSize={13} color="#94A3B8" />

        {/* travel path */}
        <text x="450" y="230" textAnchor="middle" fill="#06B6D4" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">1 qubit travels</text>
        <line x1={PATH_X0} y1={PATH_Y} x2={PATH_X1} y2={PATH_Y} stroke="#273449" strokeWidth="3" strokeLinecap="round" />
        <line ref={progressRef} x1={PATH_X0} y1={PATH_Y} x2={PATH_X0} y2={PATH_Y} stroke="#EC4899" strokeWidth="3" strokeLinecap="round" />
        <path d={`M${PATH_X1 - 14} ${PATH_Y} L${PATH_X1} ${PATH_Y}`} stroke="#94A3B8" strokeWidth="2" markerEnd="url(#sd-arrow)" />
        <circle ref={dotRef} cx={PATH_X0} cy={PATH_Y} r="9" fill="#EC4899" stroke="#111827" strokeWidth="2" />

        {/* Bob panel */}
        <rect x="590" y="146" width="255" height="230" rx="18" fill="#111827" stroke={arrived ? '#EC4899' : '#06B6D4'} strokeWidth="2" style={{ transition: 'stroke 0.3s' }} />
        <text x="717" y="174" textAnchor="middle" fill="#0891B2" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.06em">BOB DECODES</text>
        <rect x="620" y="188" width="194" height="40" rx="10" fill="#0B0F19" stroke="#94A3B8" strokeWidth="1.5" />
        <text x="717" y="213" textAnchor="middle" fill="#94A3B8" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700">CNOT (0&#x2192;1), THEN H ON 0</text>

        <text x="717" y="290" textAnchor="middle" fill={arrived ? '#F472B6' : '#334155'} fontFamily="JetBrains Mono, monospace" fontSize="34" fontWeight="800" style={{ transition: 'fill 0.2s' }}>
          {arrived ? active.bits : '??'}
        </text>
        <text x="717" y="318" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="11">{arrived ? 'recovered exactly' : 'measuring both qubits…'}</text>
        <text x="717" y="356" textAnchor="middle" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">4 Bell states &#x2194; 4 messages</text>
      </svg>

      {/* narration slideshow — one message at a time, in sync with the animation */}
      <div className="qhero-slideshow">
        <div className="qhero-slide" ref={slideRef} key={step}>
          <span className="qhero-slide-index">{active.bits}</span>
          <div className="qhero-slide-body">
            <span className="qhero-slide-label">Sending {active.bits}</span>
            <p className="qhero-slide-text">{active.caption}</p>
          </div>
        </div>
        <div className="qhero-dots" aria-hidden="true">
          {MESSAGES.map((m, i) => (
            <span key={m.bits} className={i === step ? 'is-active' : ''} />
          ))}
        </div>
      </div>
    </div>
  )
}
