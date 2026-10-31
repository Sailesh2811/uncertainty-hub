import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  g1Mag, linewidth, C_LIGHT, photonStream, correlate, g2TheoryBin, homCoincidence, homCounts, homDipWidth,
} from '../../lib/optics/coherence.js'

/*
 * The coherence lab: the Optical Coherence lesson on three benches.
 *
 * First order: a Lorentzian or Gaussian line of coherence time τc, read at
 * a delay τ: visibility |g1(τ)|, linewidth and coherence length.
 * Correlator: a seeded stream of simulated photons from thermal light
 * (τc = 1 ns), an ideal laser, or one atom driven at Ω (Γ = 1 per ns),
 * counted for 10 or 40 µs, turned into g2(τ) by histogramming every pair
 * of delays. Hong-Ou-Mandel: two photons of rms length σ and likeness D at
 * a delay τ, with seeded coincidence counts from 10,000 pairs.
 *
 * Every number comes from lib/optics/coherence.js.
 */

const MODES = [['first', 'First order'], ['corr', 'Correlator'], ['hom', 'Hong-Ou-Mandel']]
const SOURCES = [['thermal', 'Thermal'], ['laser', 'Laser'], ['emitter', 'One atom']]
const BIN = 0.25
const TAU_MAX = 6
const PAIRS = 10000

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const num = (v, d = 3) => {
  if (v == null || !Number.isFinite(v)) return '·'
  if (Math.abs(v) < 0.5 * 10 ** -d) return (0).toFixed(d)
  return `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`
}

function Dial({ label, value, min, max, step, onChange, aria, digits = 0, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 150 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value.toFixed(digits)}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 64, textAlign: 'right' }}>{num(value, digits)}{unit}</span>
    </label>
  )
}

function Pills({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 90 }}>{label}</span>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => onChange(v)} style={pill(value === v)}>{l}</button>
      ))}
    </div>
  )
}

function FirstOrderBench() {
  const [shape, setShape] = useState('lorentzian')
  const [tc, setTc] = useState(1)
  const [tau, setTau] = useState(1)
  const v = g1Mag(shape, tau, tc)
  const dnu = linewidth(shape, tc * 1e-12) / 1e12
  const lc = C_LIGHT * tc * 1e-12 * 1e6
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Pills label="Line shape" options={[['lorentzian', 'Lorentzian'], ['gaussian', 'Gaussian']]} value={shape} onChange={setShape} />
      <Dial label="Coherence time τc (ps)" value={tc} min={0.5} max={4} step={0.5} onChange={setTc} aria="Coherence time in picoseconds" digits={1} />
      <Dial label="Delay τ (ps)" value={tau} min={0} max={4} step={0.1} onChange={setTau} aria="Delay in picoseconds" digits={1} />
      <dl style={facts}>
        <Fact label="Visibility |g1(τ)|">{num(v)}</Fact>
        <Fact label="Linewidth (THz)">{num(dnu)}</Fact>
        <Fact label="Coherence length cτc (µm)">{num(lc, 1)}</Fact>
        <Fact label="g2(τ) if thermal">{num(1 + v * v)}</Fact>
      </dl>
      <SettledReadout text={`${shape} line, coherence time ${tc} picoseconds, delay ${tau.toFixed(1)}: visibility ${num(v)}.`} />
    </div>
  )
}

function Histogram({ h, source, opts }) {
  const W = 320
  const H = 170
  const L = 30
  const B = 24
  const top = 10
  const yMax = 2.2
  const sx = (t) => L + ((W - L - 8) * t) / TAU_MAX
  const sy = (g) => H - B - ((H - B - top) * Math.min(g, yMax)) / yMax
  const bw = sx(BIN) - sx(0)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '26rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`Measured g2 against delay from ${h.n} photons. First bin ${num(h.g2[0], 2)}.`}>
      <line x1={L} y1={sy(0)} x2={W - 8} y2={sy(0)} stroke="var(--border-strong)" />
      <line x1={L} y1={top} x2={L} y2={sy(0)} stroke="var(--border-strong)" />
      <line x1={L} y1={sy(1)} x2={W - 8} y2={sy(1)} stroke="var(--border)" strokeDasharray="3 3" />
      {[0, 1, 2].map((g) => <text key={g} x={L - 4} y={sy(g) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{g}</text>)}
      {[0, 2, 4, 6].map((t) => <text key={t} x={sx(t)} y={sy(0) + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
      <text x={W - 8} y={H - 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">τ (ns)</text>
      {h.g2.map((g, k) => (
        <rect key={k} x={sx(k * BIN) + 0.5} y={sy(g)} width={bw - 1} height={sy(0) - sy(g)} fill="var(--signal)" opacity="0.55" />
      ))}
      <polyline fill="none" stroke="var(--accent)" strokeWidth="2"
        points={h.centres.map((c, k) => `${sx(c).toFixed(1)},${sy(g2TheoryBin(source, k * BIN, (k + 1) * BIN, opts)).toFixed(1)}`).join(' ')} />
    </svg>
  )
}

function CorrelatorBench() {
  const [source, setSource] = useState('thermal')
  const [duration, setDuration] = useState(10000)
  const [omega, setOmega] = useState(1)
  const [seed, setSeed] = useState(1)
  const opts = { duration, rate: 0.4, tauC: 1, omega, gamma: 1, dt: 0.02, seed, tauMax: TAU_MAX, bin: BIN }
  // The React Compiler memoises this on its inputs; a manual useMemo is
  // refused by its lint rule.
  const h = correlate(photonStream(source, { duration, rate: 0.4, tauC: 1, omega, gamma: 1, dt: 0.02, seed }), duration, { tauMax: TAU_MAX, bin: BIN })
  const th0 = g2TheoryBin(source, 0, BIN, opts)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Pills label="Source" options={SOURCES} value={source} onChange={setSource} />
      {source === 'emitter' && (
        <Pills label="Drive Ω" options={[[0.25, '0.25 per ns'], [1, '1 per ns'], [3, '3 per ns']]} value={omega} onChange={setOmega} />
      )}
      <Pills label="Counting time" options={[[10000, '10 µs'], [40000, '40 µs']]} value={duration} onChange={setDuration} />
      <div style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>Seed</span>
        <span className="font-mono" aria-live="polite">seed {seed}</span>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((x) => x + 1)}>New seed</button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
      </div>
      <Histogram h={h} source={source} opts={opts} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Bars: measured g2 in 0.25 ns bins, every pair of photons divided by what independent photons would give. Line: theory averaged over each bin. Thermal light has τc = 1 ns; the atom has Γ = 1 per ns.
      </p>
      <dl style={facts}>
        <Fact label="Photons counted">{h.n}</Fact>
        <Fact label="Rate (per ns)">{num(h.rate)}</Fact>
        <Fact label="Pairs expected per bin">{num(h.expected, 1)}</Fact>
        <Fact label="First bin, measured">{num(h.g2[0], 2)}</Fact>
        <Fact label="First bin, theory">{num(th0, 2)}</Fact>
        <Fact label="Last bin, measured">{num(h.g2[h.g2.length - 1], 2)}</Fact>
      </dl>
      <SettledReadout text={`${source} light, ${h.n} photons: first bin ${num(h.g2[0], 2)} against theory ${num(th0, 2)}.`} />
    </div>
  )
}

function HomBench() {
  const [sigma, setSigma] = useState(0.5)
  const [D, setD] = useState(1)
  const [tau, setTau] = useState(0)
  const [seed, setSeed] = useState(1)
  const p = homCoincidence(tau, sigma, D)
  const k = homCounts(tau, sigma, D, PAIRS, seed)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Dial label="Photon length σ (ps)" value={sigma} min={0.1} max={1} step={0.1} onChange={setSigma} aria="Photon length sigma in picoseconds" digits={1} />
      <Dial label="Likeness D" value={D} min={0} max={1} step={0.1} onChange={setD} aria="Indistinguishability D" digits={1} />
      <Dial label="Delay τ (ps)" value={tau} min={-3} max={3} step={0.1} onChange={setTau} aria="Delay between the photons in picoseconds" digits={1} />
      <div style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>Seed</span>
        <span className="font-mono" aria-live="polite">seed {seed}</span>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((x) => x + 1)}>New seed</button>
      </div>
      <dl style={facts}>
        <Fact label="Coincidence probability">{num(p)}</Fact>
        <Fact label="Coincidences in 10,000 pairs">{k}</Fact>
        <Fact label="Dip width (ps)">{num(homDipWidth(sigma))}</Fact>
        <Fact label="Dip visibility">{num(D, 2)}</Fact>
      </dl>
      <SettledReadout text={`Delay ${tau.toFixed(1)} picoseconds: coincidence probability ${num(p)}, ${k} coincidences.`} />
    </div>
  )
}

export default function CoherenceLab({ lesson }) {
  const [mode, setMode] = useState('first')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <div role="group" aria-label="Bench" style={row}>
        {MODES.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} style={pill(mode === k)}>{l}</button>
        ))}
      </div>
      {mode === 'first' && <FirstOrderBench />}
      {mode === 'corr' && <CorrelatorBench />}
      {mode === 'hom' && <HomBench />}
    </div>
  )
}
