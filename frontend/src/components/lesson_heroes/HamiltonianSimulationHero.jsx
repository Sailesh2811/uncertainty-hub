import { useEffect, useMemo, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * HamiltonianSimulationHero — the animated hero for the "Hamiltonian
 * Simulation" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * The lesson's load-bearing idea is Trotter: e^{-i(A+B)t} is *not* the same as
 * e^{-iAt}e^{-iBt}, but chopping the evolution into n thin alternating slices
 * makes the difference vanish as 1/n. So this hero shows one qubit under
 * H = X + Z and plots ⟨Z(t)⟩ two ways — the exact continuous curve, and the
 * jagged path a Trotterized circuit actually traces — while stepping n up:
 *
 *   n = 1   one slice — the zig-zag barely resembles the true evolution
 *   n = 2   halving the slice already halves the worst-case gap
 *   n = 4   the shape is right; only the corners are still visible
 *   n = 12  indistinguishable at this scale — the 1/n convergence in action
 *
 * The curves are not drawn by hand. Because both e^{-iXΔ} and e^{-iZΔ} are
 * rotations of the Bloch vector, the whole thing reduces to real 3-D rotations
 * (Rodrigues for the exact axis n̂ = (1,0,1)/√2), so the plotted points and the
 * quoted max error are computed from the physics on every step.
 */

// One full revolution of the exact evolution: e^{-iHt} turns the Bloch vector
// through 2√2·t, so t = π/√2 closes the loop exactly.
const T = Math.PI / Math.SQRT2
const SAMPLES = 160
const PLOT = { x: 308, y: 116, w: 538, h: 232 }
const t2x = (t) => PLOT.x + (t / T) * PLOT.w
const z2y = (z) => PLOT.y + PLOT.h / 2 - z * (PLOT.h / 2 - 12)

// Gate-strip geometry. The strip caps at eight slice blocks; past that the
// boxes would be too narrow to read, so the rest are summarised as "… ×n".
const MAX_SHOWN_SLICES = 8
const GATE_W = 28
const GATE_GAP = 24

const STEPS = [
  {
    n: 1,
    label: '1 slice — one big step, way off',
    caption:
      'A single step does the whole X turn, then the whole Z turn. Doing them one after the other is not the same as doing both at once, so the path leaves the true curve straight away.',
  },
  {
    n: 2,
    label: '2 slices — smaller steps, smaller error',
    caption:
      'Two thinner slices swap between the two turns, so neither one gets to run far ahead of the other. The worst gap drops from 1.27 to 0.61 — smaller steps, less error.',
  },
  {
    n: 4,
    label: '4 slices — the shape comes back',
    caption:
      'Four slices follow the dip and the climb of the true curve and end up close to where they should. The path still cuts corners in between, so it is only right at a rough level.',
  },
  {
    n: 12,
    label: '12 slices — close, but it costs you',
    caption:
      'Twelve slices sit almost on top of the true curve. But that needs twelve times as many gates, and longer circuits pick up more noise — picking the number of slices is the real trade-off.',
  },
]

/** Rotate a Bloch vector about x̂ by θ (right-hand rule). */
function rotX([x, y, z], th) {
  const c = Math.cos(th)
  const s = Math.sin(th)
  return [x, y * c - z * s, y * s + z * c]
}

/** Rotate a Bloch vector about ẑ by θ. */
function rotZ([x, y, z], th) {
  const c = Math.cos(th)
  const s = Math.sin(th)
  return [x * c - y * s, x * s + y * c, z]
}

/** Rodrigues rotation about a unit axis — used for the exact H = X + Z axis. */
function rotAxis([x, y, z], [nx, ny, nz], th) {
  const c = Math.cos(th)
  const s = Math.sin(th)
  const dot = nx * x + ny * y + nz * z
  const cx = ny * z - nz * y
  const cy = nz * x - nx * z
  const cz = nx * y - ny * x
  return [
    x * c + cx * s + nx * dot * (1 - c),
    y * c + cy * s + ny * dot * (1 - c),
    z * c + cz * s + nz * dot * (1 - c),
  ]
}

// H = X + Z = √2 (n̂·σ) with n̂ = (1,0,1)/√2, so e^{-iHt} is a rotation about
// n̂ through 2√2·t. Starting state |0⟩ sits at the north pole.
const AXIS = [1 / Math.SQRT2, 0, 1 / Math.SQRT2]
const START = [0, 0, 1]
const exactZ = (t) => rotAxis(START, AXIS, 2 * Math.SQRT2 * t)[2]

/** ⟨Z⟩ at every slice boundary of an n-step first-order Trotter run to time T. */
function trotterPath(n) {
  const d = T / n
  let v = START
  const pts = [{ t: 0, z: 1 }]
  for (let k = 1; k <= n; k += 1) {
    // e^{-iZd} e^{-iXd} — the X rotation acts on the state first.
    v = rotZ(rotX(v, 2 * d), 2 * d)
    pts.push({ t: k * d, z: v[2] })
  }
  return pts
}

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function HamiltonianSimulationHero() {
  const rootRef = useRef(null)
  const slideRef = useRef(null)
  const walkerRef = useRef(null)

  const [step, setStep] = useState(0)

  // Live walker position along the Trotter path, kept out of React state so
  // anime.js can move it every frame without re-rendering the plot.
  const pos = useRef({ u: 0 }).current

  const exactPath = useMemo(() => {
    const pts = []
    for (let i = 0; i <= SAMPLES; i += 1) {
      const t = (i / SAMPLES) * T
      pts.push(`${t2x(t).toFixed(2)},${z2y(exactZ(t)).toFixed(2)}`)
    }
    return pts.join(' ')
  }, [])

  const active = STEPS[step]

  const trot = useMemo(() => {
    const pts = trotterPath(active.n)
    const err = Math.max(...pts.map((p) => Math.abs(p.z - exactZ(p.t))))
    return { pts, err }
  }, [active.n])

  function paintWalker() {
    const el = walkerRef.current
    if (!el) return // unmounted mid-frame
    const pts = trot.pts
    const u = Math.min(pts.length - 1.0001, Math.max(0, pos.u))
    const i = Math.floor(u)
    const f = u - i
    const a = pts[i]
    const b = pts[i + 1] ?? pts[i]
    el.setAttribute('cx', String(t2x(a.t + (b.t - a.t) * f)))
    el.setAttribute('cy', String(z2y(a.z + (b.z - a.z) * f)))
  }

  useEffect(() => {
    let cancelled = false
    const hold = (ms) => new Promise((res) => setTimeout(res, ms))

    if (prefersReduced()) {
      pos.u = trot.pts.length - 1
      paintWalker()
      return () => { cancelled = true }
    }

    const walk = (len) =>
      new Promise((resolve) => {
        pos.u = 0
        paintWalker()
        animate(pos, { u: len, duration: 1500, ease: 'inOutSine', onUpdate: paintWalker, onComplete: resolve })
      })

    async function cycle() {
      while (!cancelled) {
        for (let i = 0; i < STEPS.length; i += 1) {
          setStep(i)
          // Let React commit the new path before the walker traces it.
          await hold(60)
          if (cancelled) return
          await walk(trotterPath(STEPS[i].n).length - 1)
          if (cancelled) return
          await hold(2400)
          if (cancelled) return
        }
      }
    }

    cycle()
    return () => { cancelled = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!slideRef.current || prefersReduced()) return
    animate(slideRef.current, { opacity: [0, 1], translateY: [10, 0], duration: 480, ease: 'outQuad' })
  }, [step])

  const trotPoly = trot.pts.map((p) => `${t2x(p.t).toFixed(2)},${z2y(p.z).toFixed(2)}`).join(' ')
  const shownSlices = Math.min(active.n, MAX_SHOWN_SLICES)

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 460" fill="none" role="img"
        aria-label="The exact evolution of a single qubit under H = X + Z plotted against the jagged path a Trotterized circuit traces, for one, two, four and twelve Trotter slices.">
        <defs>
          <linearGradient id="ham-bg" x1="0" y1="0" x2="900" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#131316" />
            <stop offset="100%" stopColor="#242428" />
          </linearGradient>
        </defs>

        <rect width="900" height="460" rx="24" fill="url(#ham-bg)" />
        <rect width="900" height="460" rx="24" fill="none" stroke="#2A2A31" strokeWidth="1" />

        <text x="450" y="42" textAnchor="middle" fill="#D6D4CE" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Hamiltonian Simulation — Slice Time Into Small Steps</text>
        <text x="450" y="66" textAnchor="middle" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="13">Doing X then Z is not the same as doing both at once — but thin enough slices get very close.</text>

        {/* ── the Hamiltonian, the goal, and the approximation ── */}
        <rect x="40" y="92" width="236" height="256" rx="16" fill="#17171A" stroke="#2A2A31" strokeWidth="1.5" />
        <text x="58" y="116" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">WHAT WE WANT</text>
        <SvgFormula x="52" y="126" width="212" height="30" tex="H = X + Z" color="#D6D4CE" fontSize={19} weight={700} />
        <SvgFormula x="52" y="160" width="212" height="30" tex="U(t) = e^{-iHt}" color="#CFDAE3" fontSize={16} />

        <line x1="58" y1="200" x2="258" y2="200" stroke="#2A2A31" strokeWidth="1" />
        <text x="58" y="224" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">WHAT WE CAN BUILD</text>
        <SvgFormula key={`trot-${active.n}`} x="46" y="234" width="224" height="40"
          tex={`\\left(e^{-iZ\\frac{t}{${active.n}}} e^{-iX\\frac{t}{${active.n}}}\\right)^{${active.n}}`}
          color="#E4B5A4" fontSize={16} weight={700} />

        <text x="58" y="296" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11">biggest gap during the run</text>
        <text x="58" y="326" fill={trot.err < 0.05 ? '#CFDAE3' : '#E4B5A4'} fontFamily="JetBrains Mono, monospace" fontSize="21" fontWeight="800" style={{ transition: 'fill 0.4s ease' }}>
          {trot.err.toFixed(3)}
        </text>
        <text x="132" y="326" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="12">max |Δ⟨Z⟩|</text>

        {/* ── the plot ── */}
        <rect x={PLOT.x - 24} y={PLOT.y - 24} width={PLOT.w + 40} height={PLOT.h + 56} rx="16" fill="#17171A" stroke="#2A2A31" strokeWidth="1.5" />
        <text x={PLOT.x} y={PLOT.y - 4} fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">⟨Z⟩ — WHERE THE QUBIT POINTS</text>

        {/* axes */}
        <line x1={PLOT.x} y1={z2y(0)} x2={PLOT.x + PLOT.w} y2={z2y(0)} stroke="#2A2A31" strokeWidth="1.2" />
        <line x1={PLOT.x} y1={z2y(1)} x2={PLOT.x + PLOT.w} y2={z2y(1)} stroke="#1B2432" strokeWidth="1" strokeDasharray="4 5" />
        <line x1={PLOT.x} y1={z2y(-1)} x2={PLOT.x + PLOT.w} y2={z2y(-1)} stroke="#1B2432" strokeWidth="1" strokeDasharray="4 5" />
        <text x={PLOT.x - 8} y={z2y(1) + 4} textAnchor="end" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="10">+1</text>
        <text x={PLOT.x - 8} y={z2y(-1) + 4} textAnchor="end" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="10">−1</text>

        {/* exact evolution */}
        <polyline points={exactPath} fill="none" stroke="#B4C6D4" strokeWidth="2.4" strokeLinejoin="round" opacity="0.95" />

        {/* Trotterized path */}
        <polyline key={`poly-${active.n}`} points={trotPoly} fill="none" stroke="#CE8C79" strokeWidth="2.2" strokeLinejoin="round" strokeDasharray="6 4" />
        {trot.pts.map((p, i) => (
          <circle key={i} cx={t2x(p.t)} cy={z2y(p.z)} r="3.4" fill="#131316" stroke="#CE8C79" strokeWidth="1.8" />
        ))}
        <circle ref={walkerRef} r="6" fill="#E4B5A4" opacity="0.9" cx={t2x(0)} cy={z2y(1)} />

        <text x={PLOT.x + PLOT.w} y={PLOT.y + PLOT.h + 26} textAnchor="end" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="10">t = π/√2 (one full turn)</text>
        <text x={PLOT.x} y={PLOT.y + PLOT.h + 26} fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="10">t = 0</text>

        {/* legend */}
        <line x1={PLOT.x + 240} y1={PLOT.y - 8} x2={PLOT.x + 264} y2={PLOT.y - 8} stroke="#B4C6D4" strokeWidth="2.4" />
        <text x={PLOT.x + 270} y={PLOT.y - 4} fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="11">true evolution</text>
        <line x1={PLOT.x + 370} y1={PLOT.y - 8} x2={PLOT.x + 394} y2={PLOT.y - 8} stroke="#CE8C79" strokeWidth="2.2" strokeDasharray="6 4" />
        <text x={PLOT.x + 400} y={PLOT.y - 4} fill="#A8A49C" fontFamily="Outfit, sans-serif" fontSize="11">sliced version, {active.n} {active.n === 1 ? 'slice' : 'slices'}</text>

        {/* ── the circuit the slices actually compile to ── */}
        <text x="40" y="382" fill="#6B655C" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">THE GATES THIS TURNS INTO</text>
        <line x1="40" y1="412" x2="860" y2="412" stroke="#2A2A31" strokeWidth="1.6" />
        {Array.from({ length: shownSlices }, (_, k) => {
          // Centred rather than spread across the full wire, so a single slice
          // doesn't sit alone at the far left of an empty line.
          const pair = 2 * GATE_W + 6
          const total = shownSlices * pair + (shownSlices - 1) * GATE_GAP
          const x = 450 - total / 2 + k * (pair + GATE_GAP)
          return (
            <g key={k}>
              <rect x={x} y="394" width={GATE_W} height="36" rx="7" fill="#0E3A44" stroke="#8FA6B8" strokeWidth="1.6" />
              <text x={x + GATE_W / 2} y="418" textAnchor="middle" fill="#CFDAE3" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">Rx</text>
              <rect x={x + GATE_W + 6} y="394" width={GATE_W} height="36" rx="7" fill="#2A1A28" stroke="#CE8C79" strokeWidth="1.6" />
              <text x={x + GATE_W * 1.5 + 6} y="418" textAnchor="middle" fill="#E4B5A4" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">Rz</text>
            </g>
          )
        })}
        {active.n > shownSlices && (
          <text x="852" y="418" textAnchor="end" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="12">… ×{active.n}</text>
        )}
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
            <span key={s.n} className={i === step ? 'is-active' : ''} />
          ))}
        </div>
      </div>
    </div>
  )
}
