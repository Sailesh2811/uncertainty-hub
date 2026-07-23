import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * EntanglementHero — the animated hero for the "Entanglement" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * Entanglement is a two-qubit fact, so this hero leaves the single Bloch sphere
 * behind: two qubit nodes on the left, a live amplitude histogram over the four
 * basis states |00⟩ |01⟩ |10⟩ |11⟩ on the right. It runs the canonical Bell-pair
 * build as a looping four-beat story:
 *
 *   1. separate    |00⟩ — two independent qubits, one bar
 *   2. superpose   H on A → (|00⟩+|10⟩)/√2 — A uncertain, B still 0
 *   3. entangle    CNOT → (|00⟩+|11⟩)/√2 — the bond lights up, A·B can't factor
 *   4. correlate   measuring gives 00 or 11, 50/50, always agreeing — never 01/10
 *
 * The four histogram bars and the bond glow are driven from one {p00,p01,p10,p11,
 * link} object every frame, while the qubit-node read-outs and the empirical
 * tally are React state (they change once per beat / per shot). The forbidden
 * outcomes |01⟩ and |10⟩ keep their own greyed bars so their staying-at-zero is
 * visible — that emptiness is the whole signature of entanglement.
 */

// Two-qubit node geometry (left).
const NODE_X = 214
const A_Y = 206
const B_Y = 372
const NODE_R = 46

// Histogram geometry, inside the right panel.
const BASE_Y = 372 // bar baseline (bars grow upward)
const MAXH = 128 // height of a full (p = 1) bar
const BAR_HW = 30
const COLS = [500, 592, 684, 776] // |00⟩ |01⟩ |10⟩ |11⟩ centres

const BASIS = ['00', '01', '10', '11']

const STEPS = [
  {
    key: 'separate',
    label: 'Two separate qubits',
    caption:
      'Start with |00⟩ — two independent qubits, each with a definite value. The pair factorizes: knowing one tells you nothing new about the other, exactly as with two ordinary classical bits.',
  },
  {
    key: 'superpose',
    label: 'Superpose the first',
    caption:
      'A Hadamard on qubit A makes it uncertain, giving (|00⟩+|10⟩)/√2. A is now a superposition of 0 and 1, while B still sits firmly at 0 — the state still factors as |+⟩⊗|0⟩.',
  },
  {
    key: 'entangle',
    label: 'Link them with CNOT',
    caption:
      'A CNOT flips B whenever A is 1, producing the Bell state (|00⟩+|11⟩)/√2. This state cannot be written as A⊗B at all — the information now lives in the relationship between the qubits, not in either one alone.',
  },
  {
    key: 'correlate',
    label: 'Perfectly correlated',
    caption:
      'Measure and you get 00 or 11 with equal odds — never 01 or 10. The outcomes are random yet always agree: reading one qubit instantly fixes the other, however far apart they are. That correlation is entanglement.',
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function EntanglementHero() {
  const rootRef = useRef(null)
  // Stable ref containers (arrays populated by callback refs in the bar map).
  const barRefs = useRef([])
  const pctRefs = useRef([])
  const bondRef = useRef(null)
  const bondGlowRef = useRef(null)
  const slideRef = useRef(null)

  // Reduced-motion viewers get the entangled Bell state (index 2); derived here
  // so the effect never has to setState on mount.
  const [step, setStep] = useState(() => (prefersReduced() ? 2 : 0))
  // Empirical tally + the most recent shot (drives the node read-outs on measure).
  const [counts, setCounts] = useState(() =>
    prefersReduced() ? { '00': 48, '11': 52 } : { '00': 0, '11': 0 },
  )
  const [last, setLast] = useState(null) // '00' | '11' | null

  // Live amplitudes-squared + bond strength. Out of React state so anime.js can
  // mutate every frame without re-rendering; the DOM is patched imperatively.
  const viz = useRef({ p00: 1, p01: 0, p10: 0, p11: 0, link: 0 }).current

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
    // entanglement bond: strengthens as `link` goes 0 → 1
    const w = 2 + viz.link * 4
    bondRef.current.setAttribute('stroke-width', w)
    bondRef.current.setAttribute('opacity', 0.18 + viz.link * 0.82)
    bondGlowRef.current.setAttribute('opacity', viz.link * 0.5)
    bondGlowRef.current.setAttribute('stroke-width', 8 + viz.link * 10)
  }

  // Drive the animation loop.
  useEffect(() => {
    let cancelled = false

    const tween = (props) =>
      new Promise((resolve) => {
        animate(viz, { ...props, onUpdate: render, onComplete: resolve })
      })
    const hold = (ms) => new Promise((r) => setTimeout(r, ms))

    if (prefersReduced()) {
      viz.p00 = 0.5; viz.p01 = 0; viz.p10 = 0; viz.p11 = 0.5; viz.link = 1
      render()
      return () => { cancelled = true }
    }

    async function cycle() {
      while (!cancelled) {
        // 1 — separate: |00⟩
        setStep(0)
        setLast(null)
        setCounts({ '00': 0, '11': 0 })
        viz.link = 0
        await tween({ p00: 1, p01: 0, p10: 0, p11: 0, duration: 500, ease: 'inOutQuad' })
        if (cancelled) return
        await hold(1900)

        // 2 — superpose A: H → (|00⟩+|10⟩)/√2
        setStep(1)
        await tween({ p00: 0.5, p10: 0.5, duration: 950, ease: 'inOutCubic' })
        if (cancelled) return
        await hold(2100)

        // 3 — entangle: CNOT → (|00⟩+|11⟩)/√2, bond lights up
        setStep(2)
        tween({ link: 1, duration: 900, ease: 'outCubic' })
        await tween({ p10: 0, p11: 0.5, duration: 900, ease: 'inOutCubic' })
        if (cancelled) return
        await hold(2300)

        // 4 — correlate: fire shots, always 00 or 11, tally builds
        setStep(3)
        for (let k = 0; k < 40 && !cancelled; k += 1) {
          const one = Math.random() < 0.5
          const outcome = one ? '11' : '00'
          setLast(outcome)
          setCounts((c) => ({ '00': c['00'] + (one ? 0 : 1), '11': c['11'] + (one ? 1 : 0) }))
          await hold(k < 10 ? 190 : 95)
        }
        if (cancelled) return
        await hold(1900)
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
  const linked = step >= 2

  // Qubit-node read-outs, derived from the current beat and the last shot.
  const measuring = step === 3 && last
  const aVal = measuring ? last[0] : step === 0 ? '0' : step === 1 ? '+' : '?'
  const bVal = measuring ? last[1] : step <= 1 ? '0' : '?'
  const total = counts['00'] + counts['11']

  const stateTex =
    step === 0 ? '|00\\rangle'
      : step === 1 ? '\\dfrac{|00\\rangle + |10\\rangle}{\\sqrt{2}}'
        : '\\dfrac{|00\\rangle + |11\\rangle}{\\sqrt{2}}'

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 520" fill="none" role="img"
        aria-label="Two qubits being entangled into a Bell pair, with a four-outcome histogram showing measurements land only on 00 or 11.">
        <defs>
          <linearGradient id="en-bg" x1="0" y1="0" x2="900" y2="520" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B0F19" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <radialGradient id="en-node" cx="38%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="60%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#164E63" />
          </radialGradient>
          <radialGradient id="en-node-idle" cx="38%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1E293B" />
          </radialGradient>
        </defs>

        <rect width="900" height="520" rx="24" fill="url(#en-bg)" />
        <rect width="900" height="520" rx="24" fill="none" stroke="#273449" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#E2E8F0" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Entanglement: One State for Two Qubits</text>
        <text x="450" y="76" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="13">The information lives in the link — measuring one qubit instantly fixes the other.</text>

        {/* entanglement bond between the two nodes (driven by viz.link) */}
        <line ref={bondGlowRef} x1={NODE_X} y1={A_Y + NODE_R} x2={NODE_X} y2={B_Y - NODE_R} stroke="#EC4899" strokeWidth="8" strokeLinecap="round" opacity="0" />
        <line ref={bondRef} x1={NODE_X} y1={A_Y + NODE_R} x2={NODE_X} y2={B_Y - NODE_R} stroke="#F472B6" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 9" opacity="0.18" />

        {/* Qubit A */}
        <circle cx={NODE_X} cy={A_Y} r={NODE_R} fill={linked ? 'url(#en-node)' : 'url(#en-node-idle)'} fillOpacity="0.55" stroke={linked ? '#22D3EE' : '#334155'} strokeWidth="2" />
        <text x={NODE_X} y={A_Y + 9} textAnchor="middle" fill="#F1F5F9" fontFamily="JetBrains Mono, monospace" fontSize="26" fontWeight="800">{aVal}</text>
        <text x={NODE_X - NODE_R - 16} y={A_Y + 5} textAnchor="middle" fill="#94A3B8" fontFamily="Outfit, sans-serif" fontSize="13" fontWeight="700">A</text>

        {/* Qubit B */}
        <circle cx={NODE_X} cy={B_Y} r={NODE_R} fill={linked ? 'url(#en-node)' : 'url(#en-node-idle)'} fillOpacity="0.55" stroke={linked ? '#22D3EE' : '#334155'} strokeWidth="2" />
        <text x={NODE_X} y={B_Y + 9} textAnchor="middle" fill="#F1F5F9" fontFamily="JetBrains Mono, monospace" fontSize="26" fontWeight="800">{bVal}</text>
        <text x={NODE_X - NODE_R - 16} y={B_Y + 5} textAnchor="middle" fill="#94A3B8" fontFamily="Outfit, sans-serif" fontSize="13" fontWeight="700">B</text>

        {/* current two-qubit state */}
        <SvgFormula x={NODE_X - 190} y={B_Y + NODE_R + 8} width="380" height="52" tex={stateTex} fontSize={17} weight={700} />

        {/* Panel */}
        <rect x="428" y="108" width="436" height="388" rx="20" fill="#111827" stroke="#06B6D4" strokeWidth="2" />
        <text x="450" y="138" fill="#0891B2" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.1em">OUTCOME AMPLITUDES</text>
        <SvgFormula x="640" y="127" width="190" height="20" tex="P = |\text{amplitude}|^2" fontSize={13} color="#0891B2" weight={600} align="end" />

        {/* baseline */}
        <line x1="462" y1={BASE_Y} x2="828" y2={BASE_Y} stroke="#273449" strokeWidth="1.5" />

        {/* four basis-state bars — 00 & 11 are the allowed pair, 01 & 10 stay grey */}
        {BASIS.map((b, i) => {
          const allowed = b === '00' || b === '11'
          return (
            <g key={b}>
              <rect ref={(el) => { barRefs.current[i] = el }} x={COLS[i] - BAR_HW} y={BASE_Y} width={BAR_HW * 2} height="0" rx="6"
                fill={allowed ? (b === '00' ? '#06B6D4' : '#EC4899') : '#334155'} />
              <text ref={(el) => { pctRefs.current[i] = el }} x={COLS[i]} y={BASE_Y - MAXH - 8} textAnchor="middle"
                fill={allowed ? '#E2E8F0' : '#475569'} fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">0%</text>
              <SvgFormula x={COLS[i] - 34} y={BASE_Y + 8} width="68" height="24"
                tex={`|${b}\\rangle`} fontSize={14} weight={700} color={allowed ? '#CBD5E1' : '#475569'} />
            </g>
          )
        })}

        {/* empirical correlation tally */}
        <text x="450" y={BASE_Y + 62} fill="#94A3B8" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.06em">MEASURED · {total} shot{total === 1 ? '' : 's'}</text>
        <text x="462" y={BASE_Y + 88} fill="#22D3EE" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">00 &#x25B8; {counts['00']}</text>
        <text x="596" y={BASE_Y + 88} fill="#F472B6" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">11 &#x25B8; {counts['11']}</text>
        <text x="720" y={BASE_Y + 88} fill="#64748B" fontFamily="JetBrains Mono, monospace" fontSize="14" fontWeight="700">01·10 &#x25B8; 0</text>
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
