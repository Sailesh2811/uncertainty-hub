import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * QFTHero — the animated hero for the "Quantum Fourier Transform" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * QFT's core move is "amplitude information becomes phase information," so
 * this hero pairs a single localized computational-basis spike (left) with a
 * row of N=8 equal-height bars, each carrying a phase arrow (right). The one
 * live quantity is a continuous x — tweening it directly through the actual
 * formula θ_k = 2π·x·k/N spins every arrow at its own rate (k times faster
 * for bar k), so the physics itself produces the animation rather than a
 * hand-authored transition. It loops through four values of x:
 *
 *   x=0   the trivial case — QFT|0⟩ is just the flat, zero-phase superposition
 *   x=1   one full turn across the register — the simplest non-trivial case
 *   x=3   the phase winds three times as fast
 *   x=6   same pattern, and it wraps: x and x+N look identical after QFT
 *
 * Which x is "selected" on the left is React state (it only changes once per
 * beat); the 8 phase angles on the right are recomputed every frame from one
 * tweened number.
 */

const N = 8
const ARROW_R = 22
const COLS = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => 468 + k * 48)
const DIAL_Y = 300

const STEPS = [
  {
    x: 0,
    label: 'x = 0 — the trivial case',
    caption:
      'QFT|0⟩ is the flat equal superposition with zero relative phase in every term — the simplest case, and exactly what plain Hadamards alone would already give you.',
  },
  {
    x: 1,
    label: 'x = 1 — one full turn',
    caption:
      'For |1⟩, the phase of the k-th amplitude is 2π·k/8 — as k runs from 0 to 7 the arrows sweep exactly one full turn across the register. That single winding encodes "x = 1".',
  },
  {
    x: 3,
    label: 'x = 3 — winds three times as fast',
    caption:
      'For |3⟩ every arrow’s angle is 2π·3k/8, so the phase completes three full turns instead of one. Higher x doesn’t change the amplitudes’ size — only how fast the phase spins.',
  },
  {
    x: 6,
    label: 'x = 6 — and it wraps around',
    caption:
      'Six turns looks identical to negative two turns modulo 2π — QFT is exactly periodic in x. That periodicity is what phase estimation and Shor’s algorithm both read out.',
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function QFTHero() {
  const rootRef = useRef(null)
  const arrowRefs = useRef([])
  const spikeRefs = useRef([])
  const slideRef = useRef(null)

  const [step, setStep] = useState(() => (prefersReduced() ? 1 : 0))

  // Live continuous x. Kept out of React state so anime.js can mutate it
  // every frame without a re-render; each arrow's angle is recomputed from it.
  const xv = useRef({ x: 0 }).current

  function render() {
    const arrows = arrowRefs.current
    if (!arrows[0]) return // unmounted mid-frame
    for (let k = 0; k < N; k += 1) {
      const angleDeg = ((2 * Math.PI * xv.x * k) / N) * (180 / Math.PI)
      arrows[k].setAttribute('transform', `rotate(${-angleDeg} ${COLS[k]} ${DIAL_Y})`)
    }
  }

  useEffect(() => {
    let cancelled = false

    const tween = (x, duration) =>
      new Promise((resolve) => {
        animate(xv, { x, duration, ease: 'inOutCubic', onUpdate: render, onComplete: resolve })
      })
    const hold = (ms) => new Promise((r) => setTimeout(r, ms))

    if (prefersReduced()) {
      xv.x = 1
      render()
      return () => { cancelled = true }
    }

    async function cycle() {
      while (!cancelled) {
        for (let i = 0; i < STEPS.length; i += 1) {
          setStep(i)
          await tween(STEPS[i].x, 1300)
          if (cancelled) return
          await hold(2300)
          if (cancelled) return
        }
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
        aria-label="A single localized basis state transforming under the Quantum Fourier Transform into eight equal-amplitude terms whose phase arrows spin at a rate proportional to x.">
        <defs>
          <linearGradient id="qft-bg" x1="0" y1="0" x2="900" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B0F19" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <marker id="qft-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10Z" fill="#94A3B8" />
          </marker>
        </defs>

        <rect width="900" height="460" rx="24" fill="url(#qft-bg)" />
        <rect width="900" height="460" rx="24" fill="none" stroke="#273449" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#E2E8F0" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Quantum Fourier Transform: Amplitude Becomes Phase</text>
        <text x="450" y="76" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="13">Watch the phase arrows spin — each one k times faster than the last, at a rate set by x.</text>

        {/* Computational basis (left) — one localized spike */}
        <text x="180" y="112" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.08em">COMPUTATIONAL BASIS</text>
        <rect x="55" y="128" width="250" height="200" rx="16" fill="#111827" stroke="#273449" strokeWidth="1.5" />
        <line x1="80" y1="300" x2="280" y2="300" stroke="#273449" strokeWidth="1.4" />
        {Array.from({ length: N }, (_, k) => k).map((k) => {
          const on = k === active.x
          const x = 90 + k * 24
          return (
            <rect key={k} ref={(el) => { spikeRefs.current[k] = el }} x={x} y={on ? 168 : 292} width="16" height={on ? 132 : 8} rx="4"
              fill={on ? '#EC4899' : '#334155'} style={{ transition: 'y 0.4s, height 0.4s, fill 0.3s' }} />
          )
        })}
        <SvgFormula key={`spike-${active.x}`} x="55" y="336" width="250" height="26" tex={`|x\\rangle = |${active.x}\\rangle`} fontSize={16} weight={700} />

        {/* Arrow */}
        <path d="M320 220 L360 220" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" markerEnd="url(#qft-arrow)" />
        <text x="340" y="204" textAnchor="middle" fill="#94A3B8" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700">QFT</text>

        {/* Frequency basis (right) — 8 equal bars, each with a phase arrow */}
        <text x="656" y="112" textAnchor="middle" fill="#0891B2" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.08em">FREQUENCY BASIS &#x2014; EQUAL AMPLITUDE, DIFFERENT PHASE</text>
        <rect x="376" y="128" width="490" height="270" rx="16" fill="#111827" stroke="#06B6D4" strokeWidth="2" />

        {Array.from({ length: N }, (_, k) => k).map((k) => (
          <g key={k}>
            <circle cx={COLS[k]} cy={DIAL_Y} r={ARROW_R} fill="#0E3A44" stroke="#164E63" strokeWidth="1.2" />
            <g ref={(el) => { arrowRefs.current[k] = el }}>
              <line x1={COLS[k]} y1={DIAL_Y} x2={COLS[k] + ARROW_R - 4} y2={DIAL_Y} stroke="#F472B6" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx={COLS[k] + ARROW_R - 4} cy={DIAL_Y} r="3" fill="#EC4899" />
            </g>
            <text x={COLS[k]} y={DIAL_Y + 44} textAnchor="middle" fill="#64748B" fontFamily="JetBrains Mono, monospace" fontSize="11">k={k}</text>
          </g>
        ))}

        <text x="621" y="168" textAnchor="middle" fill="#94A3B8" fontFamily="Outfit, sans-serif" fontSize="11">every arrow the same length &#x2014; only its angle carries information</text>
      </svg>

      <div className="qhero-slideshow">
        <div className="qhero-slide" ref={slideRef} key={step}>
          <span className="qhero-slide-index">{active.x}</span>
          <div className="qhero-slide-body">
            <span className="qhero-slide-label">{active.label}</span>
            <p className="qhero-slide-text">{active.caption}</p>
          </div>
        </div>
        <div className="qhero-dots" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span key={s.x} className={i === step ? 'is-active' : ''} />
          ))}
        </div>
      </div>
    </div>
  )
}
