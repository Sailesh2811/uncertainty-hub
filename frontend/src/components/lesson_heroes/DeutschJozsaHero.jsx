import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'

/**
 * DeutschJozsaHero — the animated hero for the "Deutsch-Jozsa Algorithm" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * The algorithm's whole point is a single interference pattern, so this hero
 * shows one live 2-qubit input register (4 basis states) and plays it as a
 * four-beat story:
 *
 *   1. superpose   Hadamards put every input on equal footing — 25% each
 *   2. constant f  one query, then Hadamards again — interference is fully
 *                  constructive at |00⟩, which rises to 100%
 *   3. reset       back to equal superposition, ready to try the other case
 *   4. balanced f  the same one query, but this time interference is fully
 *                  destructive at |00⟩ — it drops to 0%, and the other three
 *                  states share the rest
 *
 * The four histogram bars are driven from a single {p00,p01,p10,p11} object
 * every frame (mirrors EntanglementHero's histogram), while which oracle is
 * active and the readout verdict are React state since they only change once
 * per beat.
 */

const BASE_Y = 372
const MAXH = 150
const BAR_HW = 34
const COLS = [500, 600, 700, 800]
const BASIS = ['00', '01', '10', '11']

const STEPS = [
  {
    key: 'superpose',
    oracle: null,
    verdict: null,
    label: 'Equal superposition',
    caption:
      'Hadamards on every input qubit put all four possibilities on equal footing, 25% each. Nothing about the function has been queried yet.',
  },
  {
    key: 'constant',
    oracle: 'CONSTANT',
    verdict: '00 → constant',
    label: 'One query, constant f',
    caption:
      'A single query to a constant oracle, then Hadamards again. Every path interferes constructively at |00⟩, so it climbs to 100%, and only a constant function can do that.',
  },
  {
    key: 'reset',
    oracle: null,
    verdict: null,
    label: 'Reset, try balanced',
    caption:
      'Back to equal superposition. Same one query budget, same circuit; only the function inside the oracle box will differ this time.',
  },
  {
    key: 'balanced',
    oracle: 'BALANCED',
    verdict: 'not 00 → balanced',
    label: 'One query, balanced f',
    caption:
      'The identical circuit, but now f is balanced. The paths to |00⟩ cancel completely, it drops to 0%, while the other three states pick up the probability instead.',
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function DeutschJozsaHero() {
  const rootRef = useRef(null)
  const barRefs = useRef([])
  const pctRefs = useRef([])
  const slideRef = useRef(null)

  // Reduced-motion viewers get the constant-oracle beat (index 1), fully settled.
  const [step, setStep] = useState(() => (prefersReduced() ? 1 : 0))

  const viz = useRef({ p00: 0.25, p01: 0.25, p10: 0.25, p11: 0.25 }).current

  function render() {
    const bars = barRefs.current
    const pcts = pctRefs.current
    if (!bars[0]) return // unmounted mid-frame
    const p = [viz.p00, viz.p01, viz.p10, viz.p11]
    for (let i = 0; i < 4; i += 1) {
      const h = Math.max(0, p[i] * MAXH)
      bars[i].setAttribute('y', BASE_Y - h)
      bars[i].setAttribute('height', h)
      pcts[i].textContent = `${Math.round(p[i] * 100)}%`
    }
  }

  useEffect(() => {
    let cancelled = false

    const tween = (props) =>
      new Promise((resolve) => {
        animate(viz, { ...props, duration: 850, ease: 'inOutCubic', onUpdate: render, onComplete: resolve })
      })
    const hold = (ms) => new Promise((r) => setTimeout(r, ms))

    if (prefersReduced()) {
      viz.p00 = 1; viz.p01 = 0; viz.p10 = 0; viz.p11 = 0
      render()
      return () => { cancelled = true }
    }

    async function cycle() {
      while (!cancelled) {
        // 1 — equal superposition
        setStep(0)
        await tween({ p00: 0.25, p01: 0.25, p10: 0.25, p11: 0.25 })
        if (cancelled) return
        await hold(1700)

        // 2 — constant oracle: constructive interference at |00>
        setStep(1)
        await tween({ p00: 1, p01: 0, p10: 0, p11: 0 })
        if (cancelled) return
        await hold(2200)

        // 3 — reset
        setStep(2)
        await tween({ p00: 0.25, p01: 0.25, p10: 0.25, p11: 0.25 })
        if (cancelled) return
        await hold(1400)

        // 4 — balanced oracle: destructive interference at |00>
        setStep(3)
        await tween({ p00: 0, p01: 0.42, p10: 0.16, p11: 0.42 })
        if (cancelled) return
        await hold(2400)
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
  const constantOn = active.oracle === 'CONSTANT'
  const balancedOn = active.oracle === 'BALANCED'

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 520" fill="none" role="img"
        aria-label="A four-outcome histogram over two input qubits showing constructive interference at 00 for a constant oracle and destructive interference at 00 for a balanced oracle, using a single query each time.">
        <defs>
          <linearGradient id="dj-bg" x1="0" y1="0" x2="900" y2="520" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#131316" />
            <stop offset="100%" stopColor="#242428" />
          </linearGradient>
        </defs>

        <rect width="900" height="520" rx="24" fill="url(#dj-bg)" />
        <rect width="900" height="520" rx="24" fill="none" stroke="#2A2A31" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#D6D4CE" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Deutsch&#x2013;Jozsa: One Query, Total Certainty</text>
        <text x="450" y="76" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="13">Interference decides it. |00&#x27E9; means constant, anything else means balanced.</text>

        {/* Oracle cards (left) */}
        <rect x="55" y="140" width="250" height="100" rx="14" fill="#17171A" stroke={constantOn ? '#8FA6B8' : '#2A2A31'} strokeWidth={constantOn ? 2.5 : 1.5} style={{ transition: 'stroke 0.3s' }} />
        <text x="180" y="168" textAnchor="middle" fill={constantOn ? '#6E8698' : '#475569'} fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.06em">CONSTANT</text>
        <text x="180" y="196" textAnchor="middle" fill="#D6D4CE" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">f(x) = 0 for all x</text>
        <text x="180" y="216" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11">every input agrees</text>

        <rect x="55" y="256" width="250" height="100" rx="14" fill="#17171A" stroke={balancedOn ? '#CE8C79' : '#2A2A31'} strokeWidth={balancedOn ? 2.5 : 1.5} style={{ transition: 'stroke 0.3s' }} />
        <text x="180" y="284" textAnchor="middle" fill={balancedOn ? '#A85C46' : '#475569'} fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.06em">BALANCED</text>
        <text x="180" y="312" textAnchor="middle" fill="#D6D4CE" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">half 0, half 1</text>
        <text x="180" y="332" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11">exactly 2&#x207F;&#x207B;&#xB9; of each</text>

        <text x="180" y="386" textAnchor="middle" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">H&#x207F; &#x2192; U&#x1D69; &#x2192; H&#x207F; &#x2192; measure</text>
        <text x="180" y="410" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11">exactly one query, either way</text>

        {/* Histogram (right) */}
        <rect x="378" y="108" width="466" height="376" rx="20" fill="#17171A" stroke="#8FA6B8" strokeWidth="2" />
        <text x="400" y="138" fill="#6E8698" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.1em">INPUT REGISTER READOUT</text>

        <line x1="470" y1={BASE_Y} x2="838" y2={BASE_Y} stroke="#2A2A31" strokeWidth="1.5" />

        {BASIS.map((b, i) => (
          <g key={b}>
            <rect ref={(el) => { barRefs.current[i] = el }} x={COLS[i] - BAR_HW} y={BASE_Y} width={BAR_HW * 2} height="0" rx="7"
              fill={b === '00' ? '#8FA6B8' : '#CE8C79'} />
            <text ref={(el) => { pctRefs.current[i] = el }} x={COLS[i]} y={BASE_Y - MAXH - 12} textAnchor="middle"
              fill="#D6D4CE" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">25%</text>
            <text x={COLS[i]} y={BASE_Y + 24} textAnchor="middle" fill="#A8A49C" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">|{b}&#x27E9;</text>
          </g>
        ))}

        <text x="611" y={BASE_Y + 58} textAnchor="middle" fill={active.verdict ? '#F1F5F9' : '#475569'} fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="700" style={{ transition: 'fill 0.2s' }}>
          {active.verdict || 'no query yet'}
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
