import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * MultiQubitHero — the animated hero for the "Multi-Qubit Systems" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * The lesson's one idea is that qubits combine by tensor product, not by
 * addition, so this hero grows a register one qubit at a time and watches the
 * basis explode, as a looping four-beat story:
 *
 *   1. one qubit     |0>,|1> — a 2-dimensional space, nothing surprising
 *   2. two qubits     ⊗ a second qubit → |00> |01> |10> |11>, 2x2 = 4
 *   3. three qubits   ⊗ a third qubit → 8 basis states, the space doubles again
 *   4. n qubits       zoom out to a bar chart of 2^n for n=1..10 — the bars for
 *                     2, 4, 8 are barely visible next to 1024, which is the
 *                     whole point: doubling per qubit is explosive, not gradual
 *
 * The register (left) is a small stack of qubit boxes joined by ⊗, swapped per
 * beat since it only changes once per beat (like the gate panel in
 * SingleGatesHero). The dimension counter (right) is a single live number
 * tweened by anime.js every frame so "4 -> 8" visibly counts up rather than
 * jumping, and the bar chart in beat 4 is driven by one 0->1 "growth" value so
 * every bar rises together on entry.
 */

const REG_X = 205
const BOX_W = 220
const BOX_H = 60
const PANEL_CX = 617
const BASE_Y = 448 // bar-chart baseline
const MAXH = 130 // height of the n=10 (dim=1024) bar — every other bar is drawn to scale against it

// n=1..10, dimension 2^n, height scaled so only the n=10 bar reaches MAXH —
// this is what makes the explosion visible instead of merely stated.
const BAR_N = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const BAR_DIM = BAR_N.map((n) => 2 ** n)
const BAR_TARGET_H = BAR_DIM.map((d) => (MAXH * d) / 1024)
const BAR_X0 = 420
const BAR_GAP = 4
const BAR_W = 22

function binaryLabels(n) {
  const out = []
  for (let i = 0; i < 2 ** n; i += 1) out.push(i.toString(2).padStart(n, '0'))
  return out
}

const QUBIT_COLORS = ['#8FA6B8', '#CE8C79', '#F59E0B']

const STEPS = [
  {
    key: 'one',
    n: 1,
    dim: 2,
    label: 'One qubit: 2 states',
    caption:
      'A single qubit’s state lives in a 2-dimensional space: any superposition is just some mix of |0⟩ and |1⟩. One qubit, two basis states, nothing surprising yet.',
  },
  {
    key: 'two',
    n: 2,
    dim: 4,
    label: 'Two qubits: 4 states',
    caption:
      'Tensor in a second qubit and the joint system’s basis becomes every pairing: |00⟩, |01⟩, |10⟩, |11⟩. The dimension didn’t add, it multiplied: 2×2 = 4.',
  },
  {
    key: 'three',
    n: 3,
    dim: 8,
    label: 'Three qubits: 8 states',
    caption:
      'One more qubit tensors in and the basis doubles again to 8 states, |000⟩ through |111⟩. Every qubit you add doubles the whole space; it never just adds two more states.',
  },
  {
    key: 'scale',
    n: 10,
    dim: 1024,
    label: 'n qubits: 2ⁿ states',
    caption:
      'The pattern is exponential: n qubits span 2ⁿ dimensions. Just 10 qubits already need 1024 numbers to describe the state fully; the bars for 2, 4 and 8 barely register next to it. That explosion is both the promise of quantum computing and the reason it is so hard to simulate classically.',
  },
]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function MultiQubitHero() {
  const rootRef = useRef(null)
  const counterRef = useRef(null)
  const registerRef = useRef(null)
  const slideRef = useRef(null)
  const barRefs = useRef([])

  // Reduced-motion viewers get the two-qubit beat (index 1), which already
  // shows the ⊗ idea without the busiest visuals; derived here so the effect
  // never has to setState on mount.
  const [step, setStep] = useState(() => (prefersReduced() ? 1 : 0))

  // Live counter value, kept out of React state so anime.js can mutate it
  // every frame without a re-render; the DOM is patched imperatively.
  const counter = useRef({ val: 2 }).current
  const growth = useRef({ g: 0 }).current

  function renderCounter() {
    if (!counterRef.current) return // unmounted mid-frame
    counterRef.current.textContent = Math.round(counter.val).toLocaleString()
  }

  function renderBars() {
    const bars = barRefs.current
    if (!bars[0]) return
    for (let i = 0; i < BAR_TARGET_H.length; i += 1) {
      const h = BAR_TARGET_H[i] * growth.g
      bars[i].setAttribute('y', BASE_Y - h)
      bars[i].setAttribute('height', Math.max(0.5, h))
    }
  }

  useEffect(() => {
    let cancelled = false

    const tweenCounter = (val, duration) =>
      new Promise((resolve) => {
        animate(counter, { val, duration, ease: 'outCubic', onUpdate: renderCounter, onComplete: resolve })
      })
    const tweenGrowth = (g, duration) =>
      new Promise((resolve) => {
        animate(growth, { g, duration, ease: 'outCubic', onUpdate: renderBars, onComplete: resolve })
      })
    const hold = (ms) => new Promise((r) => setTimeout(r, ms))

    if (prefersReduced()) {
      counter.val = STEPS[1].dim
      renderCounter()
      return () => { cancelled = true }
    }

    async function cycle() {
      while (!cancelled) {
        for (let i = 0; i < STEPS.length; i += 1) {
          setStep(i)
          if (i === 3) {
            growth.g = 0
            renderBars()
            tweenCounter(STEPS[i].dim, 1300)
            await tweenGrowth(1, 1500)
          } else {
            await tweenCounter(STEPS[i].dim, 650)
          }
          if (cancelled) return
          await hold(i === 3 ? 3200 : 2000)
          if (cancelled) return
          if (i === 3) {
            growth.g = 0
            renderBars()
          }
        }
      }
    }

    renderCounter()
    cycle()
    return () => { cancelled = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Slideshow transition: fade + slide each caption in as the beat changes.
  useEffect(() => {
    if (prefersReduced()) return
    if (slideRef.current) {
      animate(slideRef.current, { opacity: [0, 1], translateY: [10, 0], duration: 480, ease: 'outQuad' })
    }
    if (registerRef.current) {
      animate(registerRef.current, { opacity: [0, 1], duration: 420, ease: 'outQuad' })
    }
  }, [step])

  const active = STEPS[step]
  const scaling = active.key === 'scale'

  // Register box y-centres per beat: 1, 2 or 3 stacked qubits.
  const boxYs = active.key === 'one' ? [265]
    : active.key === 'two' ? [190, 340]
      : active.key === 'three' ? [150, 265, 380]
        : [265]

  const pillLabels = scaling ? [] : binaryLabels(active.n)
  const pillCols = Math.min(pillLabels.length, 4)
  const pillRows = Math.ceil(pillLabels.length / pillCols) || 1
  const pillW = 76
  const pillH = 36
  const pillGap = 12
  const gridW = pillCols * pillW + (pillCols - 1) * pillGap
  const gridH = pillRows * pillH + (pillRows - 1) * pillGap
  const gridX0 = PANEL_CX - gridW / 2
  const gridY0 = 340 - gridH / 2 + gridH / 2 - (pillRows > 1 ? pillGap / 2 : 0)

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 520" fill="none" role="img"
        aria-label="A qubit register growing from one to three qubits, then zooming out to a bar chart showing how the state space doubles with every qubit added.">
        <defs>
          <linearGradient id="mq-bg" x1="0" y1="0" x2="900" y2="520" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#131316" />
            <stop offset="100%" stopColor="#242428" />
          </linearGradient>
        </defs>

        <rect width="900" height="520" rx="24" fill="url(#mq-bg)" />
        <rect width="900" height="520" rx="24" fill="none" stroke="#2A2A31" strokeWidth="1" />

        <text x="450" y="52" textAnchor="middle" fill="#D6D4CE" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Multi-Qubit Systems: The Space Doubles, Not Adds</text>
        <text x="450" y="76" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="13">Qubits combine via the tensor product. Watch the basis explode as the register grows.</text>

        {/* Register (left) */}
        <text x={REG_X} y="118" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.08em">QUBIT REGISTER</text>

        <g ref={registerRef}>
          {scaling ? (
            <>
              <rect x={REG_X - BOX_W / 2} y="235" width={BOX_W} height="60" rx="14" fill="#17171A" stroke="#A8A49C" strokeWidth="1.8" />
              <text x={REG_X} y="272" textAnchor="middle" fill="#D6D4CE" fontFamily="JetBrains Mono, monospace" fontSize="18" fontWeight="700">n qubits</text>
              <text x={REG_X} y="330" textAnchor="middle" fill="#475569" fontFamily="Outfit, sans-serif" fontSize="12">|q&#x2080;&#x27E9; &#x2297; |q&#x2081;&#x27E9; &#x2297; &#x2026; &#x2297; |q&#x2099;&#x208B;&#x2081;&#x27E9;</text>
            </>
          ) : (
            boxYs.map((y, i) => (
              <g key={i}>
                {i > 0 && (
                  <text x={REG_X} y={(boxYs[i - 1] + y) / 2 + 6} textAnchor="middle" fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="22" fontWeight="700">&#x2297;</text>
                )}
                <rect x={REG_X - BOX_W / 2} y={y - BOX_H / 2} width={BOX_W} height={BOX_H} rx="14" fill="#17171A" stroke={QUBIT_COLORS[i]} strokeWidth="1.8" />
                <text x={REG_X} y={y + 8} textAnchor="middle" fill="#D6D4CE" fontFamily="JetBrains Mono, monospace" fontSize="22" fontWeight="700">|q{i}&#x27E9;</text>
              </g>
            ))
          )}
        </g>

        {/* Dimension panel (right) */}
        <rect x="390" y="108" width="455" height="352" rx="20" fill="#17171A" stroke="#8FA6B8" strokeWidth="2" />
        <text x="410" y="140" fill="#6E8698" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="700" letterSpacing="0.1em">HILBERT SPACE DIMENSION</text>
        <SvgFormula x="390" y="146" width="435" height="34" tex="\dim(\mathcal{H}) = 2^{n}" fontSize={19} weight={700} />

        <text ref={counterRef} x={PANEL_CX} y="248" textAnchor="middle" fill="#CE8C79" fontFamily="JetBrains Mono, monospace" fontSize="66" fontWeight="800">2</text>
        <text x={PANEL_CX} y="272" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="12" fontWeight="600">n = {active.n} qubit{active.n === 1 ? '' : 's'}</text>

        {scaling ? (
          <g>
            <line x1={BAR_X0 - 10} y1={BASE_Y} x2="820" y2={BASE_Y} stroke="#2A2A31" strokeWidth="1.5" />
            {BAR_N.map((n, i) => (
              <g key={n}>
                <rect ref={(el) => { barRefs.current[i] = el }} x={BAR_X0 + i * (BAR_W + BAR_GAP)} y={BASE_Y} width={BAR_W} height="0.5" rx="3"
                  fill={n === 10 ? '#CE8C79' : '#8FA6B8'} opacity={n === 10 ? 1 : 0.85} />
                <text x={BAR_X0 + i * (BAR_W + BAR_GAP) + BAR_W / 2} y={BASE_Y + 16} textAnchor="middle" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="10">{n}</text>
              </g>
            ))}
            <text x={PANEL_CX} y={BASE_Y + 34} textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11">number of qubits (n) &#x2192; dimension 2&#x207F;</text>
          </g>
        ) : (
          <g>
            {pillLabels.map((label, i) => {
              const col = i % pillCols
              const row = Math.floor(i / pillCols)
              const x = gridX0 + col * (pillW + pillGap)
              const y = gridY0 - gridH / 2 + row * (pillH + pillGap)
              return (
                <g key={label}>
                  <rect x={x} y={y} width={pillW} height={pillH} rx="9" fill="#0E3A44" stroke="#8FA6B8" strokeWidth="1.2" />
                  <text x={x + pillW / 2} y={y + pillH / 2 + 5} textAnchor="middle" fill="#DDE5EB" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">|{label}&#x27E9;</text>
                </g>
              )
            })}
          </g>
        )}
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
