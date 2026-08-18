import { useEffect, useMemo, useRef, useState } from 'react'
import { animate } from 'animejs'
import SvgFormula from './SvgFormula.jsx'

/**
 * ShorsHero — the animated hero for the "Shor's Algorithm" lesson.
 *
 * Rendered inline (not as <img>) so anime.js can drive the SVG DOM directly.
 * Shor's whole trick is that factoring is period finding in disguise, so this
 * hero animates that reduction end to end on real numbers: a cursor sweeps
 * across x = 0…15 plotting f(x) = aˣ mod N, the repeat is bracketed the moment
 * it shows up, the QFT comb that reads it out appears at j·Q/r, and the gcd
 * finally hands back genuine factors. Every value on screen — the sequence,
 * the period, the peak positions, the factors — is computed here from (a, N),
 * never hand-authored, so the four beats are four honest worked examples:
 *
 *   N=15, a=7   r=4 — the textbook case
 *   N=15, a=2   r=4 — a different base, same period
 *   N=21, a=2   r=6 — r no longer divides Q, so the peaks broaden
 *   N=15, a=11  r=2 — a short period, found in two steps
 *
 * Within each beat a small phase machine (sweep → period → readout → factors)
 * reveals the sequence, then the repeat, then the measurement, then the answer.
 */

const Q = 16 // counting-register size: x runs 0…15
const COL_X = (k) => 74 + k * 49.5
const BASE_Y = 286
const MAX_H = 150

const STEPS = [
  {
    N: 15,
    a: 7,
    label: 'N = 15, a = 7 — the basic example',
    caption:
      'Keep multiplying by 7 and keep only the remainder after dividing by 15. You get 1, 7, 4, 13, then 1 again. It repeats every 4 steps, so r = 4 — and finding that 4 is the only job the quantum computer has.',
  },
  {
    N: 15,
    a: 2,
    label: 'N = 15, a = 2 — new base, same repeat',
    caption:
      'Change the base and the numbers change completely — 1, 2, 4, 8 — but it still comes back to 1 after 4 steps. The repeat length depends mostly on N, which is why almost any base works.',
  },
  {
    N: 21,
    a: 2,
    label: 'N = 21, a = 2 — when the repeat doesn’t fit',
    caption:
      'Here the sequence repeats every 6 steps, but 6 does not divide evenly into our 16 slots. The peaks land close to where they should instead of exactly on it, so the reading is blurry and needs a little extra maths to clean up.',
  },
  {
    N: 15,
    a: 11,
    label: 'N = 15, a = 11 — a very short repeat',
    caption:
      '11 × 11 = 121, and 121 leaves a remainder of 1 when divided by 15. So it repeats after just 2 steps. Short repeats give sharp peaks and easy maths — but you don’t get to pick which base you land on.',
  },
]

function gcd(x, y) {
  let a = Math.abs(x)
  let b = Math.abs(y)
  while (b) {
    const t = b
    b = a % b
    a = t
  }
  return a
}

/** Order of a modulo N — the period r of f(x) = aˣ mod N. */
function periodOf(a, N) {
  let v = a % N
  let r = 1
  while (v !== 1 && r < N * 2) {
    v = (v * a) % N
    r += 1
  }
  return r
}

/** The full sequence f(0…Q-1), computed the way the modular exponentiation circuit would. */
function sequenceOf(a, N) {
  const out = []
  let v = 1
  for (let k = 0; k < Q; k += 1) {
    out.push(v)
    v = (v * a) % N
  }
  return out
}

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function ShorsHero() {
  const rootRef = useRef(null)
  const slideRef = useRef(null)
  const colRefs = useRef([])
  const cursorRef = useRef(null)

  const [step, setStep] = useState(() => (prefersReduced() ? 0 : 0))
  // sweep -> period -> readout -> factors
  const [phase, setPhase] = useState(prefersReduced() ? 'factors' : 'sweep')

  // Live sweep position, kept out of React state so anime.js can move it every
  // frame without re-rendering the whole lattice of columns.
  const sweep = useRef({ k: 0 }).current

  const active = STEPS[step]

  const math = useMemo(() => {
    const { a, N } = active
    const seq = sequenceOf(a, N)
    const r = periodOf(a, N)
    const half = Math.pow(a, r / 2) % N
    const f1 = gcd(half - 1, N)
    const f2 = gcd(half + 1, N)
    // Peak positions of the QFT readout: j·Q/r, fractional when r ∤ Q.
    const peaks = Array.from({ length: r }, (_, j) => (j * Q) / r)
    return { seq, r, half, f1, f2, peaks, exact: Q % r === 0 }
  }, [active])

  function paint() {
    const cols = colRefs.current
    if (!cols[0]) return // unmounted mid-frame
    for (let k = 0; k < Q; k += 1) {
      if (!cols[k]) continue
      const t = Math.min(1, Math.max(0, sweep.k - k))
      cols[k].setAttribute('opacity', String(t))
    }
    if (cursorRef.current) {
      const x = COL_X(Math.min(Q - 0.4, sweep.k)) - 6
      cursorRef.current.setAttribute('transform', `translate(${x} 0)`)
      cursorRef.current.setAttribute('opacity', sweep.k >= Q - 0.2 ? '0' : '0.75')
    }
  }

  useEffect(() => {
    let cancelled = false
    const hold = (ms) => new Promise((res) => setTimeout(res, ms))

    if (prefersReduced()) {
      sweep.k = Q
      paint()
      return () => { cancelled = true }
    }

    const runSweep = () =>
      new Promise((resolve) => {
        sweep.k = 0
        paint()
        animate(sweep, { k: Q, duration: 1700, ease: 'inOutQuad', onUpdate: paint, onComplete: resolve })
      })

    async function cycle() {
      while (!cancelled) {
        for (let i = 0; i < STEPS.length; i += 1) {
          setStep(i)
          setPhase('sweep')
          await runSweep()
          if (cancelled) return

          setPhase('period')
          await hold(1600)
          if (cancelled) return

          setPhase('readout')
          await hold(1800)
          if (cancelled) return

          setPhase('factors')
          await hold(2200)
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

  const { seq, r, half, f1, f2, peaks, exact } = math
  const showPeriod = phase !== 'sweep'
  const showReadout = phase === 'readout' || phase === 'factors'
  const showFactors = phase === 'factors'

  return (
    <div className="qubit-hero" ref={rootRef}>
      <svg viewBox="0 0 900 460" fill="none" role="img"
        aria-label="The sequence a to the power x modulo N plotted across sixteen values, its repeat bracketed as the period, the Fourier readout that measures it, and the greatest common divisor that turns the period into factors.">
        <defs>
          <linearGradient id="shor-bg" x1="0" y1="0" x2="900" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B0F19" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>

        <rect width="900" height="460" rx="24" fill="url(#shor-bg)" />
        <rect width="900" height="460" rx="24" fill="none" stroke="#273449" strokeWidth="1" />

        <text x="450" y="42" textAnchor="middle" fill="#E2E8F0" fontFamily="Outfit, sans-serif" fontSize="20" fontWeight="700">Shor’s Algorithm — Factoring by Finding a Repeat</text>
        <text x="450" y="66" textAnchor="middle" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="13">The quantum part never factors anything — it just finds how often the sequence repeats.</text>

        {/* ── the modular exponentiation sequence ── */}
        <rect x="40" y="86" width="820" height="228" rx="16" fill="#111827" stroke="#273449" strokeWidth="1.5" />
        <SvgFormula x="56" y="92" width="240" height="26" tex={`f(x) = ${active.a}^{\\,x} \\bmod ${active.N}`} fontSize={16} weight={700} align="start" />

        {/* period brackets — the first two repeats, once the sweep has landed */}
        {[0, 1].map((rep) => {
          const start = rep * r
          if (start + r > Q) return null
          const x0 = COL_X(start) - 14
          const w = r * 49.5 - 21
          return (
            <g key={rep} opacity={showPeriod ? 1 : 0} style={{ transition: 'opacity 0.45s ease' }}>
              <rect x={x0} y={126} width={w} height={168} rx="10"
                fill={rep === 0 ? 'rgba(236,72,153,0.10)' : 'rgba(236,72,153,0.05)'}
                stroke="#EC4899" strokeWidth={rep === 0 ? 1.8 : 1} strokeDasharray={rep === 0 ? '' : '4 4'} />
            </g>
          )
        })}

        <line x1="60" y1={BASE_Y} x2="850" y2={BASE_Y} stroke="#273449" strokeWidth="1.4" />

        {/* sweep cursor */}
        <g ref={cursorRef} opacity="0">
          <rect x={COL_X(0) - 6} y="122" width="2" height="168" fill="#67E8F9" />
        </g>

        {seq.map((v, k) => {
          const h = Math.max(4, (v / active.N) * MAX_H)
          const inFirst = showPeriod && k < r
          return (
            <g key={k} ref={(el) => { colRefs.current[k] = el }} opacity="0">
              <rect x={COL_X(k) - 12} y={BASE_Y - h} width="24" height={h} rx="4"
                fill={inFirst ? '#EC4899' : '#0E7490'} style={{ transition: 'fill 0.35s ease' }} />
              <text x={COL_X(k)} y={BASE_Y - h - 7} textAnchor="middle" fill={inFirst ? '#F472B6' : '#67E8F9'}
                fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700" style={{ transition: 'fill 0.35s ease' }}>{v}</text>
              <text x={COL_X(k)} y={BASE_Y + 17} textAnchor="middle" fill="#475569" fontFamily="JetBrains Mono, monospace" fontSize="10">{k}</text>
            </g>
          )
        })}

        {/* ── QFT readout ── */}
        <rect x="40" y="330" width="400" height="104" rx="14" fill="#111827" stroke={showReadout ? '#06B6D4' : '#273449'} strokeWidth={showReadout ? 2 : 1.5} style={{ transition: 'stroke 0.35s ease' }} />
        <text x="58" y="350" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">WHAT THE QUANTUM STEP READS OUT</text>
        <line x1="58" y1="410" x2="422" y2="410" stroke="#273449" strokeWidth="1.2" />
        {peaks.map((p, j) => {
          const x = 58 + (p / Q) * 364
          return (
            <g key={j} opacity={showReadout ? 1 : 0} style={{ transition: `opacity 0.4s ease ${j * 60}ms` }}>
              <rect x={x - (exact ? 3 : 6)} y="362" width={exact ? 6 : 12} height="48" rx="3"
                fill={exact ? '#22D3EE' : 'rgba(34,211,238,0.55)'} />
            </g>
          )
        })}
        <text x="240" y="428" textAnchor="middle" fill={showReadout ? '#94A3B8' : '#334155'} fontFamily="JetBrains Mono, monospace" fontSize="11" style={{ transition: 'fill 0.35s ease' }}>
          {showReadout ? (exact ? `repeats every ${r} — peaks land ${Q / r} apart, sharp` : `repeats every ${r} — 16 doesn’t split into ${r}, so they blur`) : ' '}
        </text>

        {/* ── classical post-processing ── */}
        <rect x="460" y="330" width="400" height="104" rx="14" fill="#111827" stroke={showFactors ? '#EC4899' : '#273449'} strokeWidth={showFactors ? 2 : 1.5} style={{ transition: 'stroke 0.35s ease' }} />
        <text x="478" y="350" fill="#64748B" fontFamily="Outfit, sans-serif" fontSize="11" fontWeight="700" letterSpacing="0.08em">ORDINARY MATHS FINISHES THE JOB</text>
        {showFactors ? (
          <>
            <SvgFormula key={`half-${step}`} x="470" y="356" width="380" height="24"
              tex={`${active.a}^{${r}/2} \\bmod ${active.N} = ${half}`} color="#94A3B8" fontSize={14} />
            <SvgFormula key={`fac-${step}`} x="470" y="382" width="380" height="28"
              tex={`\\gcd(${half - 1}, ${active.N}) = ${f1} \\quad \\gcd(${half + 1}, ${active.N}) = ${f2}`}
              color="#F472B6" fontSize={15} weight={700} />
            <text x="660" y="426" textAnchor="middle" fill="#67E8F9" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="700">
              {active.N} = {f1} × {f2} ✓
            </text>
          </>
        ) : (
          <text x="660" y="392" textAnchor="middle" fill="#334155" fontFamily="JetBrains Mono, monospace" fontSize="13">waiting for the repeat…</text>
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
            <span key={`${s.N}-${s.a}`} className={i === step ? 'is-active' : ''} />
          ))}
        </div>
      </div>
    </div>
  )
}
