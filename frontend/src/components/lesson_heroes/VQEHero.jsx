import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * VQEHero — the animated hero for the "Variational Quantum Eigensolver" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * VQE's whole idea is a hybrid loop that walks downhill on an energy
 * landscape, so this hero shows a literal ball rolling into a valley — the
 * one live per-frame quantity is the ball's position θ, and everything else
 * (its height, its energy readout, the purity of "convergence") is derived
 * from it every frame. It plays as a four-beat story:
 *
 *   1. start      a random initial guess for θ, sitting high on the curve
 *   2. descend    several quick measure → optimize hops, each one lowering
 *                 the energy a little more — the actual hybrid loop in motion
 *   3. converged  the ball settles at the bottom — the ground-state energy
 *   4. reset      jump to a new random start and do it again
 */

const PLOT_X0 = 90
const PLOT_X1 = 330
const PLOT_TOP = 150
const PLOT_BOTTOM = 340
const E_MIN = -2
const E_MAX = 2

function energyOf(x) {
  return 4 * x * x + E_MIN
}
function screenX(x) {
  return PLOT_X0 + ((x + 1) / 2) * (PLOT_X1 - PLOT_X0)
}
function screenY(e) {
  return PLOT_BOTTOM - ((e - E_MIN) / (E_MAX - E_MIN)) * (PLOT_BOTTOM - PLOT_TOP)
}

// precomputed valley curve (static geometry, drawn once)
const CURVE_POINTS = Array.from({ length: 41 }, (_, i) => {
  const x = -1 + (i / 40) * 2
  return `${screenX(x)},${screenY(energyOf(x))}`
}).join(' ')

const HOPS = [0.86, 0.4, 0.17, 0.06] // successive gradient-descent-ish steps toward 0
const RESTART_X = -0.78

const STEPS = [
  {
    key: 'start',
    label: 'Random initial guess',
    caption:
      'The ansatz starts with random parameters θ — a random point on the energy landscape, usually nowhere near the minimum.',
  },
  {
    key: 'descend',
    label: 'Measure, then optimize — repeat',
    caption:
      'Each hop is one full loop: prepare |ψ(θ)⟩, measure ⟨H⟩, hand that number to a classical optimizer, and update θ. Repeating this walks the energy downhill.',
  },
  {
    key: 'converged',
    label: 'Converged near the ground state',
    caption:
      'Once the steps stop making progress, θ has settled near the minimum — an estimate of the ground-state energy, found without ever diagonalizing H directly.',
  },
  {
    key: 'reset',
    label: 'A fresh run',
    caption:
      'Run it again from a different random start and you should land in the same valley — good practice on NISQ hardware, since no single run has to be perfect.',
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function VQEHero() {
  const rootRef = useRef(null)
  const ballRef = useRef(null)
  const trailRef = useRef(null)
  const energyRef = useRef(null)
  const slideRef = useRef(null)

  const [step, setStep] = useState(() => (prefersReduced() ? 2 : 0))
  const [iteration, setIteration] = useState(0)

  const viz = useRef({ x: 0.86 }).current

  function render() {
    if (!ballRef.current) return // unmounted mid-frame
    const e = energyOf(viz.x)
    const sx = screenX(viz.x)
    const sy = screenY(e)
    ballRef.current.setAttribute('cx', sx)
    ballRef.current.setAttribute('cy', sy)
    trailRef.current.setAttribute('x2', sx)
    trailRef.current.setAttribute('y2', sy)
    energyRef.current.textContent = `E(θ) = ${e.toFixed(2)}`
  }

  useEffect(() => {
    let cancelled = false

    const tween = (x, duration) =>
      new Promise((resolve) => {
        animate(viz, { x, duration, ease: 'inOutCubic', onUpdate: render, onComplete: resolve })
      })
    const hold = (ms) => new Promise((r) => setTimeout(r, ms))

    if (prefersReduced()) {
      viz.x = 0
      render()
      return () => { cancelled = true }
    }

    async function cycle() {
      while (!cancelled) {
        // 1 — random start
        setStep(0)
        setIteration(0)
        await tween(0.86, 500)
        if (cancelled) return
        await hold(1600)

        // 2 — descend: a handful of measure -> optimize hops
        setStep(1)
        for (let i = 0; i < HOPS.length; i += 1) {
          setIteration(i + 1)
          await tween(HOPS[i], 550)
          if (cancelled) return
          await hold(650)
        }
        if (cancelled) return

        // 3 — converged
        setStep(2)
        await hold(2200)
        if (cancelled) return

        // 4 — reset for a fresh run
        setStep(3)
        await tween(RESTART_X, 500)
        if (cancelled) return
        await hold(1400)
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
        aria-label="A ball rolling down an energy landscape as a variational quantum eigensolver repeatedly measures and optimizes its parameters toward the ground-state energy.">
        <defs>
          <linearGradient id="vqe-bg" x1="0" y1="0" x2="900" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#131316" />
            <stop offset="100%" stopColor="#242428" />
          </linearGradient>
        </defs>

        <rect width="900" height="460" rx="24" fill="url(#vqe-bg)" />
        <rect width="900" height="460" rx="24" fill="none" stroke="#2A2A31" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#D6D4CE" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">VQE: A Hybrid Loop Walking Downhill</text>
        <text x="450" y="76" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="13">Measure ⟨H⟩, let a classical optimizer move θ, repeat — the energy only ever trends down.</text>

        {/* Energy landscape (left) */}
        <text x="210" y="112" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.08em">ENERGY LANDSCAPE E(&#x3B8;)</text>
        <rect x="60" y="126" width="300" height="230" rx="16" fill="#17171A" stroke="#2A2A31" strokeWidth="1.5" />
        <polyline points={CURVE_POINTS} fill="none" stroke="#8FA6B8" strokeWidth="2.5" strokeLinecap="round" />
        <line x1={PLOT_X0} y1={screenY(E_MIN)} x2={PLOT_X1} y2={screenY(E_MIN)} stroke="#475569" strokeWidth="1" strokeDasharray="4 5" />
        <text x={PLOT_X1 + 4} y={screenY(E_MIN) + 4} fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="10">E&#x2098;&#x1D62;&#x2099;</text>

        <line ref={trailRef} x1={screenX(0.86)} y1={screenY(energyOf(0.86))} x2={screenX(0.86)} y2={screenY(energyOf(0.86))} stroke="#CE8C79" strokeWidth="2" opacity="0.5" />
        <circle ref={ballRef} cx={screenX(0.86)} cy={screenY(energyOf(0.86))} r="9" fill="#CE8C79" stroke="#17171A" strokeWidth="2" />

        <text ref={energyRef} x="210" y="392" textAnchor="middle" fill="#E4B5A4" fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700">E(θ) = 1.96</text>
        <text x="210" y="414" textAnchor="middle" fill="#475569" fontFamily="Outfit, sans-serif" fontSize="11">
          {step === 1 ? `iteration ${iteration} of ${HOPS.length}` : active.key === 'converged' ? 'converged' : ' '}
        </text>

        {/* Hybrid loop (right) */}
        <rect x="400" y="126" width="440" height="230" rx="16" fill="#17171A" stroke="#8FA6B8" strokeWidth="2" />
        <text x="620" y="156" textAnchor="middle" fill="#6E8698" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.08em">THE HYBRID LOOP</text>
        <SvgFormula x="420" y="168" width="400" height="30" tex="E(\theta) = \langle\psi(\theta)|H|\psi(\theta)\rangle" fontSize={16} weight={700} />

        <g fontFamily="Outfit, sans-serif" fontSize="13" fontWeight="700">
          <rect x="420" y="220" width="180" height="34" rx="8" fill={step === 0 ? '#0E3A44' : '#131316'} stroke={step === 0 ? '#8FA6B8' : '#2A2A31'} strokeWidth="1.5" style={{ transition: 'fill 0.3s, stroke 0.3s' }} />
          <text x="510" y="242" textAnchor="middle" fill={step === 0 ? '#CFDAE3' : '#6B655C'}>1. ansatz |ψ(θ)⟩</text>

          <rect x="420" y="264" width="180" height="34" rx="8" fill={step === 1 ? '#0E3A44' : '#131316'} stroke={step === 1 ? '#8FA6B8' : '#2A2A31'} strokeWidth="1.5" style={{ transition: 'fill 0.3s, stroke 0.3s' }} />
          <text x="510" y="286" textAnchor="middle" fill={step === 1 ? '#CFDAE3' : '#6B655C'}>2. measure ⟨H⟩</text>

          <rect x="640" y="220" width="180" height="34" rx="8" fill={step === 1 ? '#2A1A28' : '#131316'} stroke={step === 1 ? '#CE8C79' : '#2A2A31'} strokeWidth="1.5" style={{ transition: 'fill 0.3s, stroke 0.3s' }} />
          <text x="730" y="242" textAnchor="middle" fill={step === 1 ? '#E4B5A4' : '#6B655C'}>3. classical optimizer</text>

          <rect x="640" y="264" width="180" height="34" rx="8" fill={step === 1 || step === 2 ? '#2A1A28' : '#131316'} stroke={step === 1 || step === 2 ? '#CE8C79' : '#2A2A31'} strokeWidth="1.5" style={{ transition: 'fill 0.3s, stroke 0.3s' }} />
          <text x="730" y="286" textAnchor="middle" fill={step === 1 || step === 2 ? '#E4B5A4' : '#6B655C'}>4. update θ &#x2192; back to 1</text>
        </g>

        <text x="620" y="336" textAnchor="middle" fill="#475569" fontFamily="Outfit, sans-serif" fontSize="11">the loop only stops once E(θ) stops improving</text>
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
