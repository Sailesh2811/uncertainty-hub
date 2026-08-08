import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'

/**
 * NoiseModelHero — the animated hero for the "Quantum Noise Models" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * Rather than a generic "the vector shrinks," this hero applies the actual
 * Bloch-vector transformation for each channel to a single starting state
 * and lets the geometry itself show why the four channels are different:
 *
 *   bit-flip           (x, y, z) -> (x, (1-2p)y, (1-2p)z)     — shrinks toward the x-axis
 *   phase-flip         (x, y, z) -> ((1-2p)x, (1-2p)y, z)     — shrinks toward the z-axis
 *   depolarizing       (x, y, z) -> ((1-p)x, (1-p)y, (1-p)z)  — shrinks uniformly toward the center
 *   amplitude damping  (x, y, z) -> (√(1-γ)x, √(1-γ)y, (1-γ)z+γ) — pulled toward |0⟩
 *
 * The live Bloch vector (bx, by, bz) is tweened every frame between the ideal
 * state and each channel's exact target; a dashed "ideal" ghost vector stays
 * fixed for comparison, and a live purity readout Tr(ρ²) = (1+|r|²)/2 makes
 * the shrinkage numeric as well as visual.
 */

const CX = 220
const CY = 250
const R = 118
const EQ = 0.32

// A generic off-axis starting state so every channel visibly does something
// different (a pole or an equator point would hide one of the four effects).
const THETA0 = (55 * Math.PI) / 180
const PHI0 = (25 * Math.PI) / 180
const IDEAL = {
  bx: Math.sin(THETA0) * Math.cos(PHI0),
  by: Math.sin(THETA0) * Math.sin(PHI0),
  bz: Math.cos(THETA0),
}

function project(bx, by, bz) {
  return { x: CX + R * bx, y: CY - R * bz + R * EQ * by }
}

const P_FLIP = 0.35
const P_DEPOL = 0.45
const GAMMA = 0.45

const CHANNELS = [
  {
    key: 'bit_flip',
    label: 'Bit-flip channel',
    target: { bx: IDEAL.bx, by: (1 - 2 * P_FLIP) * IDEAL.by, bz: (1 - 2 * P_FLIP) * IDEAL.bz },
    caption:
      'A bit-flip channel shrinks the y and z coordinates while leaving x alone — the state pulls toward the x-axis as |0⟩ and |1⟩ populations mix together.',
  },
  {
    key: 'phase_flip',
    label: 'Phase-flip channel',
    target: { bx: (1 - 2 * P_FLIP) * IDEAL.bx, by: (1 - 2 * P_FLIP) * IDEAL.by, bz: IDEAL.bz },
    caption:
      'A phase-flip channel leaves z untouched but shrinks x and y — the computational-basis readout looks almost the same, while the coherence that interference depends on quietly bleeds away.',
  },
  {
    key: 'depolarizing',
    label: 'Depolarizing channel',
    target: { bx: (1 - P_DEPOL) * IDEAL.bx, by: (1 - P_DEPOL) * IDEAL.by, bz: (1 - P_DEPOL) * IDEAL.bz },
    caption:
      'Depolarizing noise shrinks every direction by the same factor, pulling the state uniformly toward the fully random mixture at the center — a compact stand-in for many small imperfections at once.',
  },
  {
    key: 'amplitude_damping',
    label: 'Amplitude damping',
    target: {
      bx: Math.sqrt(1 - GAMMA) * IDEAL.bx,
      by: Math.sqrt(1 - GAMMA) * IDEAL.by,
      bz: (1 - GAMMA) * IDEAL.bz + GAMMA,
    },
    caption:
      'Amplitude damping pulls the vector up toward |0⟩ while its sideways spread shrinks — exactly what energy relaxation looks like as an excited qubit settles back to its ground state.',
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function NoiseModelHero() {
  const rootRef = useRef(null)
  const lineRef = useRef(null)
  const tipRef = useRef(null)
  const purityRef = useRef(null)
  const slideRef = useRef(null)

  const [step, setStep] = useState(() => (prefersReduced() ? 2 : 0))

  const viz = useRef({ ...IDEAL }).current

  function render() {
    if (!lineRef.current) return // unmounted mid-frame
    const { x, y } = project(viz.bx, viz.by, viz.bz)
    lineRef.current.setAttribute('x2', x)
    lineRef.current.setAttribute('y2', y)
    tipRef.current.setAttribute('cx', x)
    tipRef.current.setAttribute('cy', y)
    const r2 = viz.bx * viz.bx + viz.by * viz.by + viz.bz * viz.bz
    const purity = (1 + r2) / 2
    purityRef.current.textContent = purity.toFixed(2)
  }

  useEffect(() => {
    let cancelled = false

    const tween = (target, duration) =>
      new Promise((resolve) => {
        animate(viz, { ...target, duration, ease: 'inOutCubic', onUpdate: render, onComplete: resolve })
      })
    const hold = (ms) => new Promise((r) => setTimeout(r, ms))

    if (prefersReduced()) {
      Object.assign(viz, CHANNELS[1].target)
      render()
      return () => { cancelled = true }
    }

    async function cycle() {
      while (!cancelled) {
        for (let i = 0; i < CHANNELS.length; i += 1) {
          setStep(i)
          await tween(IDEAL, 500)
          if (cancelled) return
          await hold(600)
          await tween(CHANNELS[i].target, 900)
          if (cancelled) return
          await hold(2200)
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

  const active = CHANNELS[step]
  const ideal2D = project(IDEAL.bx, IDEAL.by, IDEAL.bz)

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 500" fill="none" role="img"
        aria-label="A Bloch vector shrinking under four different noise channels, each pulling it in a distinct direction: bit-flip, phase-flip, depolarizing, and amplitude damping.">
        <defs>
          <linearGradient id="nm-bg" x1="0" y1="0" x2="900" y2="500" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B0F19" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <radialGradient id="nm-sphere" cx="38%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="60%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#164E63" />
          </radialGradient>
        </defs>

        <rect width="900" height="500" rx="24" fill="url(#nm-bg)" />
        <rect width="900" height="500" rx="24" fill="none" stroke="#273449" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#E2E8F0" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Noise Models: Four Ways to Lose Purity</text>
        <text x="450" y="76" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="13">Same starting state, four channels — watch which coordinates each one shrinks.</text>

        {/* Bloch sphere */}
        <g transform={`translate(${CX}, ${CY})`}>
          <ellipse cx="0" cy="0" rx={R} ry={R} fill="url(#nm-sphere)" fillOpacity="0.42" stroke="#0891B2" strokeWidth="1.5" />
          <ellipse cx="0" cy="0" rx={R} ry={R * EQ} fill="none" stroke="#164E63" strokeWidth="1.2" opacity="0.4" />
          <ellipse cx="0" cy="0" rx={R * EQ} ry={R} fill="none" stroke="#164E63" strokeWidth="1.2" opacity="0.28" />
          <circle cx="0" cy="0" r="4" fill="#E2E8F0" opacity="0.8" />
          <text x="0" y={-(R + 16)} textAnchor="middle" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">|0&#x27E9;</text>
          <text x="0" y={R + 30} textAnchor="middle" fill="#E2E8F0" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">|1&#x27E9;</text>
        </g>

        {/* ideal ghost vector, fixed for comparison */}
        <line x1={CX} y1={CY} x2={ideal2D.x} y2={ideal2D.y} stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 5" opacity="0.6" />
        <circle cx={ideal2D.x} cy={ideal2D.y} r="5" fill="none" stroke="#94A3B8" strokeWidth="2" opacity="0.7" />

        {/* live noisy vector */}
        <line ref={lineRef} x1={CX} y1={CY} x2={ideal2D.x} y2={ideal2D.y} stroke="#EC4899" strokeWidth="3.5" strokeLinecap="round" />
        <circle ref={tipRef} cx={ideal2D.x} cy={ideal2D.y} r="8" fill="#F472B6" stroke="#111827" strokeWidth="2" />

        <text x={CX} y="428" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="11">dashed &#x2014; ideal (pure) &#x2003; solid &#x2014; after the channel</text>

        {/* purity readout */}
        <rect x="90" y="442" width="260" height="52" rx="12" fill="#111827" stroke="#273449" strokeWidth="1.5" />
        <text x="220" y="464" textAnchor="middle" fill="#94A3B8" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.06em">PURITY Tr(&#x3C1;&#xB2;)</text>
        <text ref={purityRef} x="220" y="485" textAnchor="middle" fill="#F472B6" fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700">1.00</text>

        {/* Channel list (right) */}
        <rect x="420" y="118" width="424" height="352" rx="20" fill="#111827" stroke="#06B6D4" strokeWidth="2" />
        <text x="442" y="150" fill="#0891B2" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.1em">NOISE CHANNELS</text>

        {CHANNELS.map((c, i) => {
          const on = i === step
          const y = 178 + i * 62
          return (
            <g key={c.key}>
              <rect x="442" y={y} width="380" height="48" rx="10" fill={on ? '#2A1A28' : '#0B0F19'} stroke={on ? '#EC4899' : '#273449'} strokeWidth={on ? 2 : 1.2} style={{ transition: 'fill 0.3s, stroke 0.3s' }} />
              <text x="462" y={y + 30} fill={on ? '#F472B6' : '#94A3B8'} fontFamily="Outfit, sans-serif" fontSize="14" fontWeight="700" style={{ transition: 'fill 0.3s' }}>{c.label}</text>
            </g>
          )
        })}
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
          {CHANNELS.map((c, i) => (
            <span key={c.key} className={i === step ? 'is-active' : ''} />
          ))}
        </div>
      </div>
    </div>
  )
}
