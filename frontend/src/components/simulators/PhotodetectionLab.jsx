import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  coherentDist, fockDist, thermalDist, thin, meanOf, fano, g2, clickProbability, hbt, homodyne, homodyneSamples,
  sampleStats, dbRelShot, differenceVariance, rFromDb, deg, measuredSqueezing, squeezingLimit, etaNeeded, fmt,
} from '../../lib/sensing/photodetection.js'

/*
 * The photodetection lab: the Quantum Photodetection lesson in three benches.
 *
 * Counting: a Fock, coherent or thermal state meets a detector of efficiency
 * η. The table is the count distribution after binomial thinning; beside it
 * the mean, the Fano factor and g2 read by a number-resolving detector, the
 * click probability with dark counts, and g2 as two click detectors in a
 * Hanbury Brown and Twiss setup measure it (each detector of efficiency η).
 *
 * Homodyne: vacuum, a coherent state α = 2, squeezed vacuum or thermal light
 * on a balanced homodyne at phase θ and efficiency η. Exact quadrature
 * statistics beside 2,000 seeded samples, in dB relative to shot noise.
 *
 * Efficiency: how much injected squeezing a detector of efficiency η shows.
 *
 * Every number comes from lib/sensing/photodetection.js.
 */

const N_LO = 1e6
const SAMPLES = 2000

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
const cell = { padding: '4px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }
const f3 = (v) => fmt(v, 3)
const f2 = (v) => fmt(v, 2)

function Dial({ label, value, min, max, step, onChange, aria, show = String }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={show(value)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 52, textAlign: 'right' }}>{show(value)}</span>
    </label>
  )
}

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 90 }}>{label}</span>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} style={pill(o.value === value)}>{o.label}</button>
      ))}
    </div>
  )
}

const DARK = [
  { value: 0, label: 'None' },
  { value: 1e-4, label: '10⁻⁴' },
  { value: 1e-2, label: '10⁻²' },
]

function CountingBench() {
  const [kind, setKind] = useState('fock')
  const [N, setN] = useState(2)
  const [mean, setMean] = useState(2)
  const [eta, setEta] = useState(1)
  const [dark, setDark] = useState(0)

  const dist = kind === 'fock' ? fockDist(N, 60) : kind === 'coherent' ? coherentDist(mean, 80) : thermalDist(mean, 300)
  const counts = thin(dist, eta)
  const h = hbt(dist, eta, dark)
  const darkLabel = DARK.find((d) => d.value === dark).label

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="State" value={kind} onChange={setKind} options={[
        { value: 'fock', label: 'Fock |N⟩' },
        { value: 'coherent', label: 'Coherent' },
        { value: 'thermal', label: 'Thermal' },
      ]} />
      {kind === 'fock'
        ? <Dial label="Photons N" value={N} min={1} max={5} step={1} onChange={setN} aria="Photon number N" />
        : <Dial label="Mean photons n̄" value={mean} min={0.1} max={5} step={0.1} onChange={setMean} aria="Mean photon number" show={(v) => v.toFixed(1)} />}
      <Dial label="Efficiency η" value={eta} min={0.05} max={1} step={0.05} onChange={setEta} aria="Detection efficiency eta" show={(v) => v.toFixed(2)} />
      <Choice label="Dark count" value={dark} onChange={setDark} options={DARK} />

      <div style={{ overflowX: 'auto' }}>
        <table aria-label="Count distribution" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)' }}>
              <th scope="col" style={{ ...cell, textAlign: 'left' }}>Counts</th>
              {[0, 1, 2, 3, 4, 5].map((k) => <th key={k} scope="col" style={cell}>{k}</th>)}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" style={{ ...cell, textAlign: 'left' }}>P(k)</th>
              {[0, 1, 2, 3, 4, 5].map((k) => <td key={k} style={cell} data-k={k}>{f3(counts[k])}</td>)}
            </tr>
          </tbody>
        </table>
      </div>

      <dl style={facts}>
        <Fact label="Mean counts">{f3(meanOf(counts))}</Fact>
        <Fact label="Fano factor">{f3(fano(counts))}</Fact>
        <Fact label="g2, number resolving">{f3(g2(counts))}</Fact>
        <Fact label="Click probability">{f3(clickProbability(dist, eta, dark))}</Fact>
        <Fact label="g2, two click detectors">{fmt(h.g2, 4)}</Fact>
      </dl>
      <SettledReadout text={`${kind}, efficiency ${eta.toFixed(2)}, dark ${darkLabel}: Fano ${f3(fano(counts))}, g2 ${f3(g2(counts))}, HBT g2 ${fmt(h.g2, 4)}.`} />
    </div>
  )
}

/* A histogram of the samples with the vacuum's Gaussian drawn over it. */
function Histogram({ xs }) {
  const W = 300
  const H = 120
  const B = 40
  const lo = -5
  const hi = 5
  const bins = Array(B).fill(0)
  for (const x of xs) {
    const i = Math.floor(((x - lo) / (hi - lo)) * B)
    if (i >= 0 && i < B) bins[i] += 1
  }
  const w = (hi - lo) / B
  const dens = bins.map((c) => c / (xs.length * w))
  const vac = (x) => Math.exp(-x * x) / Math.sqrt(Math.PI)
  const top = Math.max(0.6, ...dens)
  const sx = (x) => 10 + ((W - 20) * (x - lo)) / (hi - lo)
  const sy = (y) => H - 16 - ((H - 26) * y) / top
  let d = ''
  for (let i = 0; i <= 100; i += 1) {
    const x = lo + ((hi - lo) * i) / 100
    d += `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(vac(x)).toFixed(1)}`
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label="Histogram of homodyne samples, with the vacuum distribution drawn as a dashed curve.">
      <line x1="10" y1={sy(0)} x2={W - 10} y2={sy(0)} stroke="var(--border-strong)" />
      {dens.map((v, i) => (
        <rect key={i} x={sx(lo + i * w) + 0.5} y={sy(v)} width={sx(lo + w) - sx(lo) - 1} height={sy(0) - sy(v)} fill="var(--signal)" opacity="0.6" />
      ))}
      <path d={d} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
      <text x={W / 2} y={H - 3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">samples of x<tspan baselineShift="sub" fontSize="7">θ</tspan>; dashed: vacuum</text>
    </svg>
  )
}

const signalState = (kind, sqDb) => (kind === 'coherent'
  ? { kind: 'coherent', alpha: 2, phase: 0 }
  : kind === 'squeezed' ? { kind: 'squeezed', r: rFromDb(sqDb) }
    : kind === 'thermal' ? { kind: 'thermal', nbar: 1 } : { kind: 'vacuum' })

function HomodyneBench() {
  const [kind, setKind] = useState('vacuum')
  const [sqDb, setSqDb] = useState(10)
  const [th, setTh] = useState(0)
  const [eta, setEta] = useState(1)
  const [seed, setSeed] = useState(1)

  const state = signalState(kind, sqDb)
  const exact = homodyne(state, deg(th), eta)
  const xs = homodyneSamples(state, deg(th), eta, SAMPLES, seed)
  const sample = sampleStats(xs)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Signal" value={kind} onChange={setKind} options={[
        { value: 'vacuum', label: 'Vacuum' },
        { value: 'coherent', label: 'Coherent, α = 2' },
        { value: 'squeezed', label: 'Squeezed' },
        { value: 'thermal', label: 'Thermal, n̄ = 1' },
      ]} />
      {kind === 'squeezed' && <Dial label="Squeezing" value={sqDb} min={0} max={15} step={1} onChange={setSqDb} aria="Squeezing in decibels" show={(v) => `${v} dB`} />}
      <Dial label="LO phase θ" value={th} min={0} max={180} step={5} onChange={setTh} aria="Local oscillator phase theta" show={(v) => `${v}°`} />
      <Dial label="Efficiency η" value={eta} min={0.5} max={1} step={0.05} onChange={setEta} aria="Homodyne efficiency eta" show={(v) => v.toFixed(2)} />
      <div style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>Samples</span>
        <span className="font-mono" aria-live="polite">{SAMPLES.toLocaleString('en-US')}, seed {seed}</span>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New seed</button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
      </div>

      <Histogram xs={xs} />

      <dl style={facts}>
        <Fact label={<>Variance of x<sub>θ</sub>, exact</>}>{f3(exact.variance)}</Fact>
        <Fact label="Noise vs shot noise, exact">{f2(dbRelShot(exact.variance))} dB</Fact>
        <Fact label="Variance, sampled">{f3(sample.variance)}</Fact>
        <Fact label="Noise vs shot noise, sampled">{f2(dbRelShot(sample.variance))} dB</Fact>
        <Fact label={<>Mean of x<sub>θ</sub>, exact</>}>{f3(exact.mean)}</Fact>
        <Fact label="Difference-count variance">{Math.round(differenceVariance(exact.variance, N_LO)).toLocaleString('en-US')}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        The difference-count variance assumes a local oscillator of 1,000,000 photons per window, so shot noise is 1,000,000.
      </p>
      <SettledReadout text={`${kind}, theta ${th} degrees, efficiency ${eta.toFixed(2)}: ${f2(dbRelShot(exact.variance))} dB exact, ${f2(dbRelShot(sample.variance))} dB sampled.`} />
    </div>
  )
}

function EfficiencyBench() {
  const [inj, setInj] = useState(10)
  const [eta, setEta] = useState(0.9)
  const m = measuredSqueezing(inj, eta)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Dial label="Injected squeezing" value={inj} min={0} max={20} step={1} onChange={setInj} aria="Injected squeezing in decibels" show={(v) => `${v} dB`} />
      <Dial label="Efficiency η" value={eta} min={0.5} max={0.99} step={0.01} onChange={setEta} aria="Total efficiency eta" show={(v) => v.toFixed(2)} />
      <dl style={facts}>
        <Fact label="Measured squeezing">{f2(m.squeezed)} dB</Fact>
        <Fact label="Measured anti-squeezing">{f2(m.anti)} dB</Fact>
        <Fact label="Floor at this η">{f2(squeezingLimit(eta))} dB</Fact>
        <Fact label="η needed to see 15 dB">{f3(etaNeeded(15))}</Fact>
      </dl>
      <SettledReadout text={`${inj} dB injected at efficiency ${eta.toFixed(2)}: ${f2(m.squeezed)} dB measured, floor ${f2(squeezingLimit(eta))} dB.`} />
    </div>
  )
}

export default function PhotodetectionLab({ lesson }) {
  const [mode, setMode] = useState('counting')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        <button type="button" aria-pressed={mode === 'counting'} onClick={() => setMode('counting')} style={pill(mode === 'counting')}>Counting</button>
        <button type="button" aria-pressed={mode === 'homodyne'} onClick={() => setMode('homodyne')} style={pill(mode === 'homodyne')}>Homodyne</button>
        <button type="button" aria-pressed={mode === 'efficiency'} onClick={() => setMode('efficiency')} style={pill(mode === 'efficiency')}>Efficiency</button>
      </div>

      {mode === 'counting' && <CountingBench />}
      {mode === 'homodyne' && <HomodyneBench />}
      {mode === 'efficiency' && <EfficiencyBench />}
    </div>
  )
}
