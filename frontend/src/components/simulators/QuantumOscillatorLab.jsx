import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  classicalDensity, coherentCentre, commutator, countNodes, density, energy, forbiddenProbability, lowerFactor,
  numberStats, photonNumbers, raiseFactor, transition, turningPoint, uncertaintyProduct, x2,
} from '../../lib/qm/harmonicOscillator.js'

/*
 * The quantum oscillator lab: the Quantum Harmonic Oscillator lesson in one
 * bench, four modes.
 *
 * Number state: |n⟩ for n up to 20, its density against the classical one,
 * energy, spread, nodes and the chance beyond the turning points.
 * Coherent state: |α⟩ with its Poisson photon numbers and its centre in
 * phase space at a chosen ωt.
 * Ladder: a and a† on a basis state, with the ladder cut after N levels,
 * and what the cut does at the top.
 * Transmon: f01 and the anharmonicity α, and the gaps f12 and f23.
 *
 * Every number comes from lib/qm/harmonicOscillator.js.
 */

const MODES = [['number', 'Number state'], ['coherent', 'Coherent state'], ['ladder', 'Ladder'], ['transmon', 'Transmon']]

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const num = (v, d = 3) => {
  if (!Number.isFinite(v)) return '·'
  if (Math.abs(v) < 5 * 10 ** -(d + 1)) return (0).toFixed(d)
  return `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`
}
const sqrtText = (f) => {
  const sq = Math.round(f * f)
  if (Math.abs(f - Math.round(f)) < 1e-9) return String(Math.round(f))
  return `√${sq}`
}

function Dial({ label, value, min, max, step, onChange, aria, digits = 0, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value.toFixed(digits)}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 52, textAlign: 'right' }}>{num(value, digits)}{unit}</span>
    </label>
  )
}

/* |ψ|² as a solid line, the classical density as a dashed line. */
function DensityPlot({ f, classical, A, label }) {
  const W = 320
  const H = 150
  const L = 8
  const PAD = 24
  const xs = Array.from({ length: 601 }, (_, i) => -L + (2 * L * i) / 600)
  const ys = xs.map(f)
  const top = Math.max(0.2, ...ys) * 1.15
  const sx = (x) => PAD + ((W - PAD - 8) * (x + L)) / (2 * L)
  const sy = (y) => H - 18 - ((H - 30) * Math.min(y, top)) / top
  const line = (vals, from) => vals.map((y, i) => `${i ? 'L' : 'M'}${sx(from[i]).toFixed(1)} ${sy(y).toFixed(1)}`).join('')
  const cx = classical ? xs.filter((x) => Math.abs(x) < A - 0.02) : []
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '28rem', display: 'block', margin: '0 auto', width: '100%' }} role="img" aria-label={label}>
      <line x1={PAD} y1={H - 18} x2={W - 8} y2={H - 18} stroke="var(--border-strong)" />
      {[-8, -4, 0, 4, 8].map((t) => <text key={t} x={sx(t)} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t < 0 ? `−${-t}` : t}</text>)}
      <text x={W - 8} y={H - 22} fontSize="9" textAnchor="end" fill="var(--text-secondary)">ξ = x/x0</text>
      {classical && [-A, A].map((x) => <line key={x} x1={sx(x)} y1={10} x2={sx(x)} y2={H - 18} stroke="var(--text-muted)" strokeDasharray="2 3" />)}
      {classical && <path d={line(cx.map((x) => classicalDensity(A, x)), cx)} fill="none" stroke="var(--text-secondary)" strokeDasharray="4 3" strokeWidth="1.5" />}
      <path d={line(ys, xs)} fill="none" stroke="var(--accent)" strokeWidth="2" />
    </svg>
  )
}

function NumberBench() {
  const [n, setN] = useState(0)
  const A = turningPoint(n)
  const pf = forbiddenProbability(n)
  const nodes = countNodes(n)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Dial label="Level n" value={n} min={0} max={20} step={1} onChange={setN} aria="Level n" />
      <DensityPlot f={(x) => density(n, x)} classical A={A}
        label={`Probability density of level ${n}, with the classical density and turning points at plus and minus ${A.toFixed(2)}.`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Solid: |ψn|². Dashed: the classical density at the same energy. Dotted lines: the turning points ±√(2n + 1).
      </p>
      <dl style={facts}>
        <Fact label="Energy (ħω)">{num(energy(n), 1)}</Fact>
        <Fact label="⟨ξ²⟩">{num(x2(n), 1)}</Fact>
        <Fact label="Δx (x0)">{num(Math.sqrt(x2(n)), 3)}</Fact>
        <Fact label="Δx Δp (ħ)">{num(uncertaintyProduct(n), 3)}</Fact>
        <Fact label="Nodes">{nodes}</Fact>
        <Fact label="Turning points">±{num(A, 3)}</Fact>
        <Fact label="Chance beyond them">{num(pf, 3)}</Fact>
      </dl>
      <SettledReadout text={`Level ${n}: energy ${num(energy(n), 1)}, ${nodes} nodes, chance beyond the turning points ${num(pf, 3)}.`} />
    </div>
  )
}

function CoherentBench() {
  const [size, setSize] = useState(2)
  const [deg, setDeg] = useState(0)
  const ps = photonNumbers(size, 40)
  const stats = numberStats(photonNumbers(size, 120))
  const c = coherentCentre(size, 0, (deg * Math.PI) / 180)
  const W = 320
  const H = 130
  const NMAX = 30
  const bw = (W - 30) / (NMAX + 1)
  const top = Math.max(0.2, ...ps)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Dial label="|α|" value={size} min={0} max={5} step={0.5} onChange={setSize} aria="Size of alpha" digits={1} />
      <Dial label="ωt" value={deg} min={0} max={360} step={15} onChange={setDeg} aria="Time omega t in degrees" unit="°" />
      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '28rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
        aria-label={`Photon number distribution with mean ${num(stats.mean, 2)}.`}>
        <line x1={20} y1={H - 18} x2={W - 8} y2={H - 18} stroke="var(--border-strong)" />
        {ps.slice(0, NMAX + 1).map((p, k) => (
          <rect key={k} x={22 + k * bw} y={H - 18 - ((H - 30) * p) / top} width={bw - 1.5} height={((H - 30) * p) / top} fill="var(--accent)" opacity="0.85" />
        ))}
        {[0, 10, 20, 30].map((k) => <text key={k} x={22 + k * bw + bw / 2} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{k}</text>)}
        <text x={W - 8} y={H - 22} fontSize="9" textAnchor="end" fill="var(--text-secondary)">photon number n</text>
      </svg>
      <dl style={facts}>
        <Fact label="Mean n">{num(stats.mean, 2)}</Fact>
        <Fact label="Variance">{num(stats.variance, 2)}</Fact>
        <Fact label="Relative spread Δn/n̄">{size === 0 ? '·' : num(Math.sqrt(stats.variance) / stats.mean, 2)}</Fact>
        <Fact label="p(0)">{num(ps[0], 3)}</Fact>
        <Fact label="Centre ⟨ξ⟩">{num(c.x, 2)}</Fact>
        <Fact label="Centre ⟨p⟩">{num(c.p, 2)}</Fact>
      </dl>
      <SettledReadout text={`Size ${size}: mean ${num(stats.mean, 2)}, variance ${num(stats.variance, 2)}, p(0) ${num(ps[0], 3)}.`} />
    </div>
  )
}

function LadderBench() {
  const [N, setN] = useState(5)
  const [k, setK] = useState(2)
  const kk = Math.min(k, N - 1)
  const top = kk === N - 1
  const c = commutator(N)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <div role="group" aria-label="Levels kept" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>Levels kept N</span>
        {[3, 4, 5, 6, 8].map((v) => (
          <button key={v} type="button" aria-pressed={N === v} onClick={() => setN(v)} style={pill(N === v)}>{v}</button>
        ))}
      </div>
      <div role="group" aria-label="Basis state" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>State |k⟩</span>
        {Array.from({ length: N }, (_, v) => (
          <button key={v} type="button" aria-pressed={kk === v} onClick={() => setK(v)} style={pill(kk === v)}>{v}</button>
        ))}
      </div>
      <dl style={facts}>
        <Fact label="a†|k⟩">{top ? 'leaves the kept levels' : `${sqrtText(raiseFactor(kk))} |${kk + 1}⟩`}</Fact>
        <Fact label="a|k⟩">{kk === 0 ? '0' : `${sqrtText(lowerFactor(kk))} |${kk - 1}⟩`}</Fact>
        <Fact label="Energy of |k⟩ (ħω)">{num(energy(kk), 1)}</Fact>
        <Fact label="[a, a†] diagonal">{c.map((r, i) => (r[i] < 0 ? `−${-Math.round(r[i])}` : Math.round(r[i]))).join(', ')}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Keeping only N levels makes a and a† into N × N matrices. On the top level a† has nowhere to go, and the last entry of the commutator is −(N − 1) instead of 1. Results are trustworthy only well below the top.
      </p>
      <SettledReadout text={`N ${N}, state ${kk}: ${top ? 'raising leaves the kept levels' : `raising factor ${sqrtText(raiseFactor(kk))}`}.`} />
    </div>
  )
}

function TransmonBench() {
  const [f01, setF01] = useState(5)
  const [mhz, setMhz] = useState(0)
  const a = mhz / 1000
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Dial label="Qubit frequency (GHz)" value={f01} min={4} max={6} step={0.1} onChange={setF01} aria="Qubit frequency f01 in gigahertz" digits={1} />
      <Dial label="α (MHz)" value={mhz} min={-400} max={0} step={10} onChange={setMhz} aria="Anharmonicity alpha in megahertz" />
      <dl style={facts}>
        <Fact label="f01 (GHz)">{num(transition(0, f01, a), 2)}</Fact>
        <Fact label="f12 (GHz)">{num(transition(1, f01, a), 2)}</Fact>
        <Fact label="f23 (GHz)">{num(transition(2, f01, a), 2)}</Fact>
        <Fact label="Drive at f01 misses f12 by (MHz)">{num(Math.abs(mhz), 0)}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        At α = 0 the oscillator is harmonic and a drive at f01 is also resonant with f12. A transmon has α of a few hundred megahertz, negative.
      </p>
      <SettledReadout text={`f01 ${num(f01, 1)} gigahertz, alpha ${mhz} megahertz: f12 ${num(transition(1, f01, a), 2)} gigahertz.`} />
    </div>
  )
}

export default function QuantumOscillatorLab({ lesson }) {
  const [mode, setMode] = useState('number')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        {MODES.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} style={pill(mode === k)}>{l}</button>
        ))}
      </div>

      {mode === 'number' && <NumberBench />}
      {mode === 'coherent' && <CoherentBench />}
      {mode === 'ladder' && <LadderBench />}
      {mode === 'transmon' && <TransmonBench />}
    </div>
  )
}
