import { useEffect, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * QAOAHero — the animated hero for the "QAOA" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * QAOA is a distribution being reshaped: the cost layer stamps a phase on good
 * bitstrings, the mixer turns that phase into amplitude, and a classical
 * optimizer keeps retuning (γ, β) until the good answers dominate. So this
 * hero runs the real p = 1 circuit on a 4-node ring Max-Cut — a genuine
 * 16-amplitude state vector, recomputed every frame from the live (γ, β) — and
 * tweens the angles along the optimizer's ascent:
 *
 *   γ = 0            the mixer does nothing useful — a flat 1/16 guess
 *   γ = 0.4·π/4      the first phases bite; the two max cuts start to rise
 *   γ = 0.7·π/4      the distribution is visibly lopsided toward good answers
 *   γ = π/4, β = π/8 the p = 1 optimum: ⟨C⟩ = 3.00 out of a maximum of 4
 *
 * Every bar height, the expectation value, and the highlighted best bitstring
 * are computed here — nothing is hand-authored, so the numbers on screen are
 * the ones the circuit actually produces.
 */

const N_QUBITS = 4
const DIM = 1 << N_QUBITS
const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0]] // the 4-node ring
const MAX_CUT = 4

// The p = 1 optimum for this graph, found by grid search: ⟨C⟩ = 3 exactly.
const GAMMA_OPT = Math.PI / 4
const BETA_OPT = Math.PI / 8

/** Number of ring edges cut by the bitstring z. */
function cutValue(z) {
  let c = 0
  for (const [a, b] of EDGES) if (((z >> a) & 1) !== ((z >> b) & 1)) c += 1
  return c
}
const COST = Array.from({ length: DIM }, (_, z) => cutValue(z))

/**
 * One p = 1 QAOA circuit: H^⊗4, then e^{-iγC}, then e^{-iβX} on every qubit.
 * Returns the exact measurement distribution and ⟨C⟩.
 */
function runQAOA(gamma, beta) {
  const re = new Array(DIM).fill(1 / Math.sqrt(DIM))
  const im = new Array(DIM).fill(0)

  // cost layer — a phase proportional to how good the bitstring is
  for (let z = 0; z < DIM; z += 1) {
    const p = -gamma * COST[z]
    const c = Math.cos(p)
    const s = Math.sin(p)
    const r = re[z] * c - im[z] * s
    im[z] = re[z] * s + im[z] * c
    re[z] = r
  }

  // mixer layer — an X rotation by 2β on each qubit, turning phase into amplitude
  const cb = Math.cos(beta)
  const sb = Math.sin(beta)
  for (let q = 0; q < N_QUBITS; q += 1) {
    for (let z = 0; z < DIM; z += 1) {
      if ((z >> q) & 1) continue
      const w = z | (1 << q)
      const r0 = re[z]
      const i0 = im[z]
      const r1 = re[w]
      const i1 = im[w]
      re[z] = cb * r0 + sb * i1
      im[z] = cb * i0 - sb * r1
      re[w] = cb * r1 + sb * i0
      im[w] = cb * i1 - sb * r0
    }
  }

  const probs = re.map((r, i) => r * r + im[i] * im[i])
  const expected = probs.reduce((acc, p, z) => acc + p * COST[z], 0)
  return { probs, expected }
}

const STEPS = [
  {
    s: 0,
    label: 'Round 0 — a pure guess',
    caption:
      'With γ = 0 nothing marks the good answers, so all 16 bitstrings are equally likely at 1 in 16. On average you cut 2 of the 4 edges — no better than tossing coins.',
  },
  {
    s: 0.4,
    label: 'The cost layer starts to work',
    caption:
      'Turning γ up marks each bitstring by how many edges it cuts. The mixer then turns those marks into taller bars, and the two perfect answers begin to pull ahead of the rest.',
  },
  {
    s: 0.7,
    label: 'The optimizer climbs',
    caption:
      'The ordinary computer checks the average cut, nudges γ and β up a little, and runs the circuit again. There is no quantum searching here — the quantum part only scores each guess.',
  },
  {
    s: 1,
    label: 'γ = π/4, β = π/8 — the best one layer can do',
    caption:
      'At the best angles the average cut is 3.00, and the two perfect answers — 0101 and 1010 — hold 53% of the probability between them. One layer cannot do better on this graph; that is what adding more layers buys you.',
  },
]

const BAR_X = (z) => 306 + z * 34
const BASE_Y = 330
const BAR_MAX = 150

// Ring node positions for the little Max-Cut graph on the left.
const NODES = [[110, 150], [200, 150], [200, 240], [110, 240]]

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function QAOAHero() {
  const rootRef = useRef(null)
  const slideRef = useRef(null)
  const barRefs = useRef([])
  const expRef = useRef(null)

  const [step, setStep] = useState(0)

  // Live optimizer position along the ascent, kept out of React state so
  // anime.js can rerun the circuit every frame without re-rendering the SVG.
  const s = useRef({ v: 0 }).current

  function paint() {
    const bars = barRefs.current
    if (!bars[0]) return // unmounted mid-frame
    const { probs, expected } = runQAOA(s.v * GAMMA_OPT, s.v * BETA_OPT)
    for (let z = 0; z < DIM; z += 1) {
      const el = bars[z]
      if (!el) continue
      // 0.27 is a little above the largest probability the optimum reaches, so
      // the tallest bar nearly fills the panel without ever clipping.
      const h = Math.max(2, (probs[z] / 0.28) * BAR_MAX)
      el.setAttribute('y', String(BASE_Y - h))
      el.setAttribute('height', String(h))
    }
    if (expRef.current) expRef.current.textContent = expected.toFixed(2)
  }

  useEffect(() => {
    let cancelled = false
    const hold = (ms) => new Promise((res) => setTimeout(res, ms))

    if (prefersReduced()) {
      s.v = 1
      paint()
      return () => { cancelled = true }
    }

    const tween = (v, duration) =>
      new Promise((resolve) => {
        animate(s, { v, duration, ease: 'inOutCubic', onUpdate: paint, onComplete: resolve })
      })

    async function cycle() {
      while (!cancelled) {
        for (let i = 0; i < STEPS.length; i += 1) {
          setStep(i)
          await tween(STEPS[i].s, 1200)
          if (cancelled) return
          await hold(2400)
          if (cancelled) return
        }
        // Snap back to the flat guess so the next loop starts from zero.
        s.v = 0
        paint()
      }
    }

    paint()
    cycle()
    return () => { cancelled = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!slideRef.current || prefersReduced()) return
    animate(slideRef.current, { opacity: [0, 1], translateY: [10, 0], duration: 480, ease: 'outQuad' })
  }, [step])

  const active = STEPS[step]
  // The partition drawn on the graph: the best bitstring once the optimizer has
  // moved at all, and the trivial all-zero assignment before that.
  const shown = active.s > 0 ? 0b0101 : 0
  const showCut = active.s > 0

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 460" fill="none" role="img"
        aria-label="A four-node ring Max-Cut graph beside the sixteen-bitstring measurement distribution of a p equals one QAOA circuit, reshaping as the classical optimizer tunes gamma and beta toward the optimum.">
        <defs>
          <linearGradient id="qaoa-bg" x1="0" y1="0" x2="900" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#131316" />
            <stop offset="100%" stopColor="#242428" />
          </linearGradient>
        </defs>

        <rect width="900" height="460" rx="24" fill="url(#qaoa-bg)" />
        <rect width="900" height="460" rx="24" fill="none" stroke="#2A2A31" strokeWidth="1" />

        <text x="450" y="42" textAnchor="middle" fill="#D6D4CE" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">QAOA — Nudging the Odds Toward Good Answers</text>
        <text x="450" y="66" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="13">The cost layer marks good answers, the mixer turns those marks into probability.</text>

        {/* ── the problem: Max-Cut on a 4-node ring ── */}
        <rect x="40" y="92" width="230" height="256" rx="16" fill="#17171A" stroke="#2A2A31" strokeWidth="1.5" />
        <text x="58" y="116" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">THE PUZZLE — SPLIT THE RING</text>

        {EDGES.map(([a, b], i) => {
          const cut = showCut && ((shown >> a) & 1) !== ((shown >> b) & 1)
          return (
            <line key={i} x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]}
              stroke={cut ? '#CE8C79' : '#3A3A40'} strokeWidth={cut ? 3 : 2}
              strokeDasharray={cut ? '' : '5 4'} style={{ transition: 'stroke 0.4s ease, stroke-width 0.4s ease' }} />
          )
        })}
        {NODES.map(([cx, cy], i) => {
          const one = showCut && ((shown >> i) & 1) === 1
          return (
            <g key={i}>
              <circle cx={cx} cy={cy} r="21"
                fill={showCut ? (one ? '#2A1A28' : '#0E3A44') : '#1B2432'}
                stroke={showCut ? (one ? '#CE8C79' : '#8FA6B8') : '#3A3A40'} strokeWidth="2.2"
                style={{ transition: 'fill 0.4s ease, stroke 0.4s ease' }} />
              <text x={cx} y={cy + 6} textAnchor="middle"
                fill={showCut ? (one ? '#E4B5A4' : '#CFDAE3') : '#475569'}
                fontFamily="JetBrains Mono, monospace" fontSize="15" fontWeight="800"
                style={{ transition: 'fill 0.4s ease' }}>{i}</text>
            </g>
          )
        })}

        <text x="155" y="292" textAnchor="middle" fill="#A8A49C" fontFamily="JetBrains Mono, monospace" fontSize="12">
          {showCut ? 'best answer — cuts all 4' : 'all on one side — cuts 0'}
        </text>
        <text x="155" y="316" textAnchor="middle" fill="#475569" fontFamily="Outfit, sans-serif" fontSize="11">colour = which side each node is on</text>

        {/* ── the distribution ── */}
        <rect x="286" y="92" width="574" height="256" rx="16" fill="#17171A" stroke="#8FA6B8" strokeWidth="2" />
        <text x="304" y="116" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">HOW LIKELY EACH ANSWER IS — ALL 16</text>

        <line x1="298" y1={BASE_Y} x2="848" y2={BASE_Y} stroke="#2A2A31" strokeWidth="1.4" />

        {Array.from({ length: DIM }, (_, z) => {
          const best = COST[z] === MAX_CUT
          return (
            <g key={z}>
              <rect ref={(el) => { barRefs.current[z] = el }} x={BAR_X(z) - 11} y={BASE_Y - 2} width="22" height="2" rx="3"
                fill={best ? '#CE8C79' : '#0E7490'} />
              {/* Only the two perfect cuts get a label — sixteen would be noise. */}
              {best && (
                <text x={BAR_X(z)} y={BASE_Y + 14} textAnchor="middle" fill="#E4B5A4"
                  fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">
                  {z.toString(2).padStart(4, '0')}
                </text>
              )}
            </g>
          )
        })}
        <text x="298" y={BASE_Y + 14} fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="10">0000</text>
        <text x="848" y={BASE_Y + 14} textAnchor="end" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="10">1111</text>
        <text x="848" y="132" textAnchor="end" fill="#E4B5A4" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700">pink = cuts all 4 edges</text>

        {/* ── the loop and the score ── */}
        <rect x="40" y="364" width="500" height="70" rx="14" fill="#17171A" stroke="#2A2A31" strokeWidth="1.5" />
        <text x="58" y="386" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">THE CIRCUIT — ONE LAYER</text>
        <SvgFormula key={`ansatz-${step}`} x="52" y="392" width="476" height="34"
          tex="|\gamma,\beta\rangle = e^{-i\beta B}\, e^{-i\gamma C}\, H^{\otimes 4}|0000\rangle"
          color="#A8A49C" fontSize={15} />

        <rect x="560" y="364" width="300" height="70" rx="14" fill="#17171A" stroke="#CE8C79" strokeWidth="2" />
        <text x="578" y="386" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">AVERAGE EDGES CUT</text>
        <text ref={expRef} x="578" y="422" fill="#E4B5A4" fontFamily="JetBrains Mono, monospace" fontSize="24" fontWeight="800">2.00</text>
        <text x="646" y="422" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="14">out of 4</text>
        <text x="846" y="422" textAnchor="end" fill="#CFDAE3" fontFamily="JetBrains Mono, monospace" fontSize="12">
          γ = {(active.s * GAMMA_OPT).toFixed(2)}  β = {(active.s * BETA_OPT).toFixed(2)}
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
          {STEPS.map((st, i) => (
            <span key={st.s} className={i === step ? 'is-active' : ''} />
          ))}
        </div>
      </div>
    </div>
  )
}
