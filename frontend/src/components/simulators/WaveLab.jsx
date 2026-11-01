import { useEffect, useRef, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  STRING, stringSpeed, modeFrequency, pluckShape, pluckCoefficients, modeSum, energyShares, pluckEnergyShare,
  cpwEffective, SILICON_EPS, halfWaveFrequency, speedInMedium, modeShape,
} from '../../lib/toolkit/waveEquation.js'

/*
 * The wave lab: the Wave Equation lesson in one bench.
 *
 * String mode: the chapter's string (0.6 m, 300 m/s, fundamental 250 Hz),
 * released from rest. The starting shape is a pluck at a chosen point or a
 * mix of the first four modes. The string is drawn as the sum of its first N
 * modes at time t, given as a fraction of the fundamental period T1 = 4 ms.
 * Play advances t; it is hidden when the reader prefers reduced motion, and
 * the time slider does the same job.
 * Resonator mode: a half-wave line of length L on vacuum or silicon, with
 * f_n = n c / (2 L √εeff).
 *
 * Displacements are in units of the pluck height h (or of the mode mix's
 * own amplitudes). Every number comes from lib/toolkit/waveEquation.js.
 */

const { L } = STRING
const c = stringSpeed(STRING.T, STRING.mu)
const F1 = modeFrequency(1, c, L)
const T1 = 1 / F1
const MODE_COUNTS = [1, 3, 10, 30]
const SUBSTRATES = [
  { key: 'vac', label: 'Vacuum', eps: 1 },
  { key: 'si', label: 'Silicon line', eps: cpwEffective(SILICON_EPS) },
]

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 13,
    cursor: 'pointer',
  }
}

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, margin: '12px 0 0', fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const f3 = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

function Dial({ label, value, min, max, step, onChange, aria, digits = 2, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value.toFixed(digits)}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 52, textAlign: 'right' }}>{value.toFixed(digits)}{unit}</span>
    </label>
  )
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => (typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false))
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])
  return reduced
}

const xs = Array.from({ length: 241 }, (_, i) => (i * L) / 240)

function StringPlot({ initial, now, scale }) {
  const W = 320
  const H = 150
  const PAD = 22
  const sx = (x) => PAD + ((W - 2 * PAD) * x) / L
  const sy = (u) => H / 2 - ((H / 2 - 14) * u) / scale
  const path = (fn) => xs.map((x, i) => `${i ? 'L' : 'M'} ${sx(x).toFixed(1)} ${sy(fn(x)).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '26rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label="The string now (solid) and its starting shape (dashed).">
      <line x1={sx(0)} y1={H / 2} x2={sx(L)} y2={H / 2} stroke="var(--border)" />
      <path d={path(initial)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
      <path d={path(now)} fill="none" stroke="var(--accent)" strokeWidth="2" />
      <circle cx={sx(0)} cy={H / 2} r="3" fill="var(--text-primary)" />
      <circle cx={sx(L)} cy={H / 2} r="3" fill="var(--text-primary)" />
    </svg>
  )
}

function ModeBars({ coeffs, shown }) {
  const W = 320
  const H = 90
  const PAD = 18
  const bw = (W - 2 * PAD) / coeffs.length
  const top = Math.max(0.2, ...coeffs.map((b) => Math.abs(b)))
  const by = (b) => H / 2 - ((H / 2 - 12) * b) / top
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '26rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`Mode coefficients: ${coeffs.map((b, i) => `b${i + 1} ${f3(b)}`).join(', ')}.`}>
      <line x1={PAD} y1={H / 2} x2={W - PAD} y2={H / 2} stroke="var(--border-strong)" />
      {coeffs.map((b, i) => {
        const x = PAD + i * bw + bw * 0.2
        return (
          <g key={i}>
            <rect x={x} y={Math.min(by(b), H / 2)} width={bw * 0.6} height={Math.abs(by(b) - H / 2)} fill="var(--accent)" opacity={i < shown ? 0.85 : 0.3} />
            <text x={x + bw * 0.3} y={H - 2} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{i + 1}</text>
          </g>
        )
      })}
    </svg>
  )
}

function StringBench() {
  const [shape, setShape] = useState('pluck')
  const [a, setA] = useState(0.5)
  const [mix, setMix] = useState([1, 0, 0, 0])
  const [N, setN] = useState(10)
  const [phase, setPhase] = useState(0)
  const [playing, setPlaying] = useState(false)
  const reduced = usePrefersReducedMotion()
  const raf = useRef(0)

  useEffect(() => {
    if (!playing || reduced) return undefined
    let last = performance.now()
    const tick = (now) => {
      // One fundamental period every 4 s of screen time.
      setPhase((p) => (p + (now - last) / 4000) % 1)
      last = now
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [playing, reduced])

  const isPluck = shape === 'pluck'
  const all = isPluck ? pluckCoefficients(30, a * L, L) : [...mix, ...Array(26).fill(0)]
  const used = all.slice(0, N)
  const t = phase * T1
  const initial = isPluck ? pluckShape(a * L, L) : (x) => modeSum(mix, x, 0, c, L)
  const now = (x) => modeSum(used, x, t, c, L)
  const share1 = isPluck ? pluckEnergyShare(1, a * L, L) : energyShares(mix)[0]
  const mid = now(L / 2)
  // The largest the string can reach: h for a pluck, Σ|b| for a mode mix.
  const scale = isPluck ? 1.05 : Math.max(0.2, mix.reduce((s, b) => s + Math.abs(b), 0))

  return (
    <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div role="group" aria-label="Starting shape" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>Shape</span>
        <button type="button" aria-pressed={isPluck} onClick={() => setShape('pluck')} style={pill(isPluck)}>Pluck</button>
        <button type="button" aria-pressed={!isPluck} onClick={() => setShape('mix')} style={pill(!isPluck)}>Mode mix</button>
      </div>
      {isPluck ? (
        <Dial label="Pluck position a / L" value={a} min={0.05} max={0.95} step={0.05} onChange={setA} aria="Pluck position as a fraction of the length" />
      ) : (
        mix.map((b, i) => (
          <Dial key={i} label={`Amplitude b${i + 1}`} value={b} min={-1} max={1} step={0.05} aria={`Amplitude of mode ${i + 1}`}
            onChange={(v) => setMix(mix.map((y, j) => (j === i ? v : y)))} />
        ))
      )}
      <div role="group" aria-label="Modes in the sum" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>Modes</span>
        {MODE_COUNTS.map((k) => (
          <button key={k} type="button" aria-pressed={N === k} onClick={() => setN(k)} style={pill(N === k)}>{k}</button>
        ))}
      </div>
      <Dial label="Time t / T1" value={phase} min={0} max={1} step={0.05} onChange={(v) => { setPlaying(false); setPhase(v) }} aria="Time as a fraction of the fundamental period" />
      {!reduced && (
        <div style={row}>
          <button type="button" className="btn-secondary btn-sm" onClick={() => setPlaying((p) => !p)}>{playing ? 'Pause' : 'Play'}</button>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>One fundamental period every 4 seconds.</span>
        </div>
      )}

      <StringPlot initial={initial} now={now} scale={scale} />
      <ModeBars coeffs={all.slice(0, 10)} shown={N} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Dashed: the starting shape. Solid: the sum of the first {N} {N === 1 ? 'mode' : 'modes'} at time t. Bars: b1 to b10; pale bars are left out of the sum.
      </p>
      <dl style={facts}>
        <Fact label="Fundamental f1">{F1.toFixed(0)} Hz</Fact>
        {all.slice(0, 4).map((b, i) => <Fact key={i} label={`b${i + 1}`}>{f3(b)}</Fact>)}
        <Fact label="Energy in mode 1">{f3(share1)}</Fact>
        <Fact label="Middle displacement">{f3(mid)}</Fact>
      </dl>
      <SettledReadout text={`${isPluck ? `Pluck at ${a.toFixed(2)}` : 'Mode mix'}, ${N} modes, t ${phase.toFixed(2)} of a period: middle displacement ${f3(mid)}.`} />
    </div>
  )
}

function ResonatorBench() {
  const [Lmm, setLmm] = useState(10)
  const [sub, setSub] = useState('si')
  const eps = SUBSTRATES.find((s) => s.key === sub).eps
  const len = Lmm / 1000
  const f = [1, 2, 3].map((n) => halfWaveFrequency(n, len, eps) / 1e9)
  const W = 320
  const H = 100
  const lenPx = ((W - 40) * Lmm) / 20
  const x0 = (W - lenPx) / 2
  const pts = Array.from({ length: 81 }, (_, i) => i / 80)
  const curve = (n) => pts.map((s, i) => `${i ? 'L' : 'M'} ${(x0 + s * lenPx).toFixed(1)} ${(46 - 26 * modeShape(n, s, 1)).toFixed(1)}`).join(' ')

  return (
    <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div role="group" aria-label="Substrate" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>Substrate</span>
        {SUBSTRATES.map((s) => (
          <button key={s.key} type="button" aria-pressed={sub === s.key} onClick={() => setSub(s.key)} style={pill(sub === s.key)}>{s.label}</button>
        ))}
      </div>
      <Dial label="Length L" value={Lmm} min={2} max={20} step={0.5} onChange={setLmm} aria="Resonator length in millimetres" digits={1} unit=" mm" />
      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '26rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
        aria-label={`A resonator ${Lmm.toFixed(1)} mm long, with the current of modes 1 and 2.`}>
        <rect x={x0} y={76} width={lenPx} height="8" fill="var(--text-secondary)" rx="1" />
        <path d={curve(1)} fill="none" stroke="var(--accent)" strokeWidth="2" />
        <path d={curve(2)} fill="none" stroke="var(--accent)" strokeDasharray="4 3" opacity="0.7" />
      </svg>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        The curves are the current in modes 1 (solid) and 2 (dashed). The current is zero at each open end, the same boundary condition as a fixed string. On silicon, εeff = (1 + 11.7)/2.
      </p>
      <dl style={facts}>
        <Fact label="εeff">{eps.toFixed(2)}</Fact>
        <Fact label="Wave speed">{(speedInMedium(eps) / 1e8).toFixed(2)} × 10⁸ m/s</Fact>
        <Fact label="f1">{f[0].toFixed(2)} GHz</Fact>
        <Fact label="f2">{f[1].toFixed(2)} GHz</Fact>
        <Fact label="f3">{f[2].toFixed(2)} GHz</Fact>
      </dl>
      <SettledReadout text={`Length ${Lmm.toFixed(1)} mm, effective permittivity ${eps.toFixed(2)}: f1 ${f[0].toFixed(2)} GHz.`} />
    </div>
  )
}

export default function WaveLab({ lesson }) {
  const [mode, setMode] = useState('string')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        <button type="button" aria-pressed={mode === 'string'} onClick={() => setMode('string')} style={pill(mode === 'string')}>String</button>
        <button type="button" aria-pressed={mode === 'resonator'} onClick={() => setMode('resonator')} style={pill(mode === 'resonator')}>Resonator</button>
      </div>

      {mode === 'string' ? <StringBench /> : <ResonatorBench />}
    </div>
  )
}
