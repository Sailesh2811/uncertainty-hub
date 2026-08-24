import { useEffect, useMemo, useRef, useState } from 'react'
import { animate } from 'animejs'

/**
 * SurfaceCodeHero — the animated hero for the "Surface Codes" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * The surface code's defining behaviour is that stabilizers see only the *ends*
 * of an error chain, never its interior — which is simultaneously why it can
 * correct long chains and why a chain reaching all the way across the lattice
 * is invisible to it. So this hero puts real X errors on a 5×5 data lattice and
 * lets the syndrome fall out of the parity arithmetic:
 *
 *   quiet        every plaquette reads +1 — nothing to decode
 *   one error    the two Z-plaquettes touching that qubit both fire
 *   a chain      the interior detections cancel; only the endpoints light up
 *   edge to edge a chain joining both boundaries fires nothing at all — a
 *                logical X̄ has happened and the code cannot tell
 *
 * The lit plaquettes are computed from the error set every render, never listed
 * by hand, so the last beat's silence is a real consequence of the parity rule
 * rather than a claim the picture makes.
 */

const D = 5 // data qubits per side
const CELL = 54
const X0 = 356
const Y0 = 104
const dx = (c) => X0 + c * CELL
const dy = (r) => Y0 + r * CELL

const STEPS = [
  {
    key: 'quiet',
    errors: [],
    label: 'A quiet grid',
    caption:
      '25 ordinary qubits together store one protected qubit. Every square is checked again and again, and while nothing is wrong they all report +1 — and the stored information itself is never looked at.',
  },
  {
    key: 'single',
    errors: [[2, 2]],
    label: 'One error, two alarms',
    caption:
      'A single qubit flips in the middle of the grid. It sits on the corner of two Z squares, and both of them report −1. Two alarms a known distance apart is all the decoder needs to find it.',
  },
  {
    key: 'chain',
    errors: [[2, 1], [2, 2], [2, 3]],
    label: 'A chain — only the ends show',
    caption:
      'Three flips in a row. Each square in the middle now touches two flipped qubits, so their alarms cancel out and stay quiet. Only the two ends light up, and that is still enough to fix it.',
  },
  {
    key: 'logical',
    errors: [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4]],
    label: 'Edge to edge — the code is fooled',
    caption:
      'Stretch the chain until it touches both sides and every alarm cancels — the checks see nothing at all. The stored qubit has been flipped and the code cannot tell. The only defence is a bigger grid.',
  },
]

/** Plaquettes are checkerboarded: (r+c) even measures Z, odd measures X. */
const PLAQUETTES = []
for (let r = 0; r < D - 1; r += 1) {
  for (let c = 0; c < D - 1; c += 1) {
    PLAQUETTES.push({
      r,
      c,
      type: (r + c) % 2 === 0 ? 'Z' : 'X',
      corners: [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]],
    })
  }
}

/**
 * Which plaquettes fire, straight from the parity rule: a Z-type stabilizer
 * anticommutes with an X error, so it flips once per errored corner and reads
 * −1 exactly when that count is odd. X-type plaquettes never see an X error.
 */
function syndrome(errors) {
  const hit = new Set(errors.map(([r, c]) => `${r},${c}`))
  return PLAQUETTES.map((p) => {
    if (p.type !== 'Z') return false
    const n = p.corners.filter(([r, c]) => hit.has(`${r},${c}`)).length
    return n % 2 === 1
  })
}

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function SurfaceCodeHero() {
  const rootRef = useRef(null)
  const slideRef = useRef(null)
  const detectorRefs = useRef([])

  const [step, setStep] = useState(0)
  // clean -> error -> syndrome -> verdict
  const [phase, setPhase] = useState(prefersReduced() ? 'verdict' : 'clean')

  const active = STEPS[step]
  const lit = useMemo(() => syndrome(active.errors), [active])
  const litCount = lit.filter(Boolean).length

  useEffect(() => {
    let cancelled = false
    const hold = (ms) => new Promise((res) => setTimeout(res, ms))

    if (prefersReduced()) return () => { cancelled = true }

    async function cycle() {
      while (!cancelled) {
        for (let i = 0; i < STEPS.length; i += 1) {
          setStep(i)
          setPhase('clean')
          await hold(800)
          if (cancelled) return

          setPhase('error')
          await hold(1300)
          if (cancelled) return

          setPhase('syndrome')
          await hold(1800)
          if (cancelled) return

          setPhase('verdict')
          await hold(2200)
          if (cancelled) return
        }
      }
    }

    cycle()
    return () => { cancelled = true }
  }, [])

  // Pulse whichever detectors are firing, so the syndrome reads as a live
  // repeated measurement rather than a static highlight.
  useEffect(() => {
    if (prefersReduced()) return undefined
    const nodes = detectorRefs.current.filter((el) => el && el.isConnected)
    if (!nodes.length) return undefined
    const anim = animate(nodes, {
      opacity: [0.5, 1],
      duration: 760,
      loop: true,
      alternate: true,
      ease: 'inOutSine',
    })
    return () => anim.pause()
  }, [step, phase])

  useEffect(() => {
    if (!slideRef.current || prefersReduced()) return
    animate(slideRef.current, { opacity: [0, 1], translateY: [10, 0], duration: 480, ease: 'outQuad' })
  }, [step])

  const showError = phase !== 'clean'
  const showSyndrome = phase === 'syndrome' || phase === 'verdict'
  const showVerdict = phase === 'verdict'
  const errored = new Set(active.errors.map(([r, c]) => `${r},${c}`))

  const verdict = !showVerdict
    ? ' '
    : litCount === 0 && active.errors.length === 0
      ? 'nothing to fix'
      : litCount === 0
        ? 'no alarms at all — the code is fooled'
        : `${litCount} alarms — the decoder pairs them up and fixes it`

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 460" fill="none" role="img"
        aria-label="A five by five lattice of data qubits with checkerboarded stabilizer plaquettes, showing how a single bit flip fires two detectors, a chain of flips fires only at its endpoints, and a chain spanning the lattice fires nothing at all.">
        <defs>
          <linearGradient id="sc-bg" x1="0" y1="0" x2="900" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#131316" />
            <stop offset="100%" stopColor="#242428" />
          </linearGradient>
        </defs>

        <rect width="900" height="460" rx="24" fill="url(#sc-bg)" />
        <rect width="900" height="460" rx="24" fill="none" stroke="#2A2A31" strokeWidth="1" />

        <text x="450" y="42" textAnchor="middle" fill="#D6D4CE" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Surface Codes — The Checks Only See the Ends</text>
        <text x="450" y="66" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="13">That is the code’s greatest strength — and, at the last step, exactly how it fails.</text>

        {/* ── the lattice ── */}
        <rect x="316" y="80" width="284" height="284" rx="16" fill="#17171A" stroke="#2A2A31" strokeWidth="1.5" />

        {/* boundaries the logical operator has to connect */}
        <line x1={dx(0) - 22} y1={dy(0) - 20} x2={dx(0) - 22} y2={dy(D - 1) + 20} stroke={showVerdict && litCount === 0 && active.errors.length ? '#CE8C79' : '#3A3A40'} strokeWidth="3" strokeDasharray="3 5" style={{ transition: 'stroke 0.4s ease' }} />
        <line x1={dx(D - 1) + 22} y1={dy(0) - 20} x2={dx(D - 1) + 22} y2={dy(D - 1) + 20} stroke={showVerdict && litCount === 0 && active.errors.length ? '#CE8C79' : '#3A3A40'} strokeWidth="3" strokeDasharray="3 5" style={{ transition: 'stroke 0.4s ease' }} />

        {/* plaquettes */}
        {PLAQUETTES.map((p, i) => {
          const on = showSyndrome && lit[i]
          const isZ = p.type === 'Z'
          return (
            <g key={`${p.r}-${p.c}`}>
              <rect x={dx(p.c)} y={dy(p.r)} width={CELL} height={CELL}
                fill={on ? 'rgba(236,72,153,0.22)' : isZ ? 'rgba(6,182,212,0.07)' : 'rgba(148,163,184,0.04)'}
                stroke={on ? '#CE8C79' : '#2A2A31'} strokeWidth={on ? 2 : 1}
                style={{ transition: 'fill 0.35s ease, stroke 0.35s ease' }} />
              {on && (
                <g ref={(el) => { detectorRefs.current[i] = el }}>
                  <circle cx={dx(p.c) + CELL / 2} cy={dy(p.r) + CELL / 2} r="13" fill="#CE8C79" opacity="0.85" />
                  <text x={dx(p.c) + CELL / 2} y={dy(p.r) + CELL / 2 + 5} textAnchor="middle" fill="#131316" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="800">−1</text>
                </g>
              )}
              {!on && (
                <text x={dx(p.c) + CELL / 2} y={dy(p.r) + CELL / 2 + 5} textAnchor="middle"
                  fill={isZ ? '#1E4A57' : '#243044'} fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">{p.type}</text>
              )}
            </g>
          )
        })}

        {/* the error chain, drawn along the qubits it flipped */}
        {showError && active.errors.length > 1 && (
          <polyline
            points={active.errors.map(([r, c]) => `${dx(c)},${dy(r)}`).join(' ')}
            fill="none" stroke="#CE8C79" strokeWidth="4" strokeLinecap="round" opacity="0.5" />
        )}

        {/* data qubits */}
        {Array.from({ length: D }, (_, r) =>
          Array.from({ length: D }, (_, c) => {
            const bad = showError && errored.has(`${r},${c}`)
            return (
              <g key={`${r}-${c}`}>
                <circle cx={dx(c)} cy={dy(r)} r={bad ? 12 : 8}
                  fill={bad ? '#CE8C79' : '#0E3A44'} stroke={bad ? '#E4B5A4' : '#8FA6B8'} strokeWidth="2"
                  style={{ transition: 'fill 0.3s ease, stroke 0.3s ease, r 0.3s ease' }} />
                {bad && (
                  <text x={dx(c)} y={dy(r) + 5} textAnchor="middle" fill="#131316" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="800">X</text>
                )}
              </g>
            )
          }),
        )}

        {/* ── left legend ── */}
        <rect x="40" y="92" width="248" height="200" rx="16" fill="#17171A" stroke="#2A2A31" strokeWidth="1.5" />
        <text x="58" y="116" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">THE GRID</text>
        <circle cx="70" cy="146" r="8" fill="#0E3A44" stroke="#8FA6B8" strokeWidth="2" />
        <text x="90" y="151" fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="12">a qubit — 25 of them</text>
        <rect x="60" y="170" width="20" height="20" fill="rgba(6,182,212,0.07)" stroke="#2A2A31" strokeWidth="1" />
        <text x="90" y="185" fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="12">Z square — catches flips</text>
        <rect x="60" y="204" width="20" height="20" fill="rgba(148,163,184,0.04)" stroke="#2A2A31" strokeWidth="1" />
        <text x="90" y="219" fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="12">X square — catches phase errors</text>
        <circle cx="70" cy="248" r="9" fill="#CE8C79" opacity="0.85" />
        <text x="90" y="253" fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="12">an alarm — the square reads −1</text>
        <text x="58" y="280" fill="#475569" fontFamily="Outfit, sans-serif" fontSize="11">only flip errors are shown here</text>

        {/* ── right readout ── */}
        <rect x="628" y="92" width="232" height="200" rx="16" fill="#17171A" stroke={showSyndrome ? '#8FA6B8' : '#2A2A31'} strokeWidth={showSyndrome ? 2 : 1.5} style={{ transition: 'stroke 0.35s ease' }} />
        <text x="646" y="116" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">WHAT THE CHECKS SEE</text>

        <text x="646" y="158" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="12">errors on the grid</text>
        <text x="646" y="190" fill={showError && active.errors.length ? '#E4B5A4' : '#475569'} fontFamily="JetBrains Mono, monospace" fontSize="26" fontWeight="800" style={{ transition: 'fill 0.3s ease' }}>
          {showError ? active.errors.length : 0}
        </text>

        <line x1="646" y1="210" x2="842" y2="210" stroke="#2A2A31" strokeWidth="1" />

        <text x="646" y="238" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="12">alarms raised</text>
        <text x="646" y="270" fill={showSyndrome && litCount ? '#CFDAE3' : '#475569'} fontFamily="JetBrains Mono, monospace" fontSize="26" fontWeight="800" style={{ transition: 'fill 0.3s ease' }}>
          {showSyndrome ? litCount : 0}
        </text>

        {/* ── verdict ── */}
        <text x="450" y="404" textAnchor="middle"
          fill={showVerdict ? (litCount === 0 && active.errors.length ? '#E4B5A4' : '#CFDAE3') : '#3A3A40'}
          fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700" style={{ transition: 'fill 0.35s ease' }}>
          {verdict}
        </text>
        <text x="450" y="430" textAnchor="middle" fill="#475569" fontFamily="Outfit, sans-serif" fontSize="11">
          the dashed edges are the two sides a chain has to join to fool the code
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
