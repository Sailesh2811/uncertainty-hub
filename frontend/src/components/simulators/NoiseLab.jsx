import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { CltChart } from '../chapters/figures/SnClt.jsx'
import { TracePlot, PsdPlot, AllanPlot } from '../chapters/figures/snPlots.jsx'
import {
  BASES, NOISE_KINDS, cltSums, standardise, fractionIn, describe, sumOf, ratio, tempOf, excitedPopulation,
  meanPhotons, johnsonVrms, volts, noiseTrace, psd, psdSlope, allanCurve, allanSlope, fmt,
} from '../../lib/toolkit/statisticsNoise.js'

/** Two decimals with a true minus sign. */
const signed = (v) => v.toFixed(2).replace('-', '−')

/*
 * The noise lab: the last lesson of QTM 01 in one bench.
 *
 * Central limit: sum n draws from a base distribution, 10,000 times from a
 * seed, and compare the standardised sums with the Gaussian.
 * Thermal: a frequency and a temperature give hf/kT, the excited
 * probability of a qubit, the mean photon number of a resonator, and the
 * Johnson noise of 50 Ω in 1 MHz.
 * Noise: a seeded record of 4,096 one-second readings of white, flicker,
 * random-walk or qubit-drift noise, with its spectrum and Allan deviation.
 *
 * Every number comes from lib/toolkit/statisticsNoise.js.
 */

const TRIALS = 10000
const NS = [1, 2, 5, 10, 30]
const TEMPS = [0.01, 0.02, 0.05, 0.1, 0.3, 1, 4, 300]
const tLabel = (t) => (t < 1 ? `${Math.round(t * 1000)} mK` : `${t} K`)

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

/** A probability: four decimals, or a power of ten when tiny. */
const prob = (v) => (v < 1e-3 ? fmt(v, 2) : v.toFixed(4))
/** A photon number: a power of ten when tiny, a comma-grouped count when large. */
const photons = (v) => (v < 1e-3 ? fmt(v, 2) : v < 10 ? v.toFixed(4) : fmt(v, 4))

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 90 }}>{label}</span>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} style={pill(o.value === value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Seed({ seed, setSeed }) {
  return (
    <div style={row}>
      <span className="section-eyebrow" style={{ minWidth: 90 }}>Seed</span>
      <span className="font-mono" aria-live="polite">seed {seed}</span>
      <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New seed</button>
      <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
    </div>
  )
}

function CltBench() {
  const [base, setBase] = useState('exponential')
  const [n, setN] = useState(1)
  const [seed, setSeed] = useState(1)
  const sums = useMemo(() => cltSums(base, n, TRIALS, seed), [base, n, seed])
  const z = useMemo(() => standardise(sums, base, n), [sums, base, n])
  const raw = describe(sums)
  const exact = sumOf(n, BASES[base].mean, BASES[base].variance)
  const in1 = fractionIn(z, -1, 1)
  const { skew } = describe(z)

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Choice label="Base" value={base} onChange={setBase} options={Object.entries(BASES).map(([k, v]) => ({ value: k, label: v.label }))} />
        <Choice label="Terms n" value={n} onChange={setN} options={NS.map((v) => ({ value: v, label: String(v) }))} />
        <Seed seed={seed} setSeed={setSeed} />
      </div>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <CltChart z={z} label={`${TRIALS} standardised sums of ${n} ${BASES[base].label} draws against a Gaussian.`} />
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Bars: 10,000 sums, each shifted by nμ and divided by σ√n. Curve: the standard Gaussian.
        </p>
        <dl style={facts}>
          <Fact label="Mean of the sums">{raw.mean.toFixed(3)}</Fact>
          <Fact label="Exact nμ">{exact.mean.toFixed(3)}</Fact>
          <Fact label="σ of the sums">{raw.sd.toFixed(3)}</Fact>
          <Fact label="Exact σ√n">{exact.sd.toFixed(3)}</Fact>
          <Fact label="Inside ±1">{in1.toFixed(3)}</Fact>
          <Fact label="Skewness">{skew.toFixed(2)}</Fact>
        </dl>
        <SettledReadout text={`${BASES[base].label}, n ${n}, seed ${seed}: inside one ${in1.toFixed(3)}, skewness ${skew.toFixed(2)}.`} />
      </div>
    </>
  )
}

function ThermalBench() {
  const [fGHz, setF] = useState(5)
  const [t, setT] = useState(0.02)
  const f = fGHz * 1e9
  const x = ratio(f, t)
  const pe = excitedPopulation(f, t)
  const nbar = meanPhotons(f, t)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
        <span style={{ minWidth: 130 }}>Frequency f</span>
        <input type="range" min="1" max="10" step="0.5" value={fGHz} onChange={(e) => setF(Number(e.target.value))}
          aria-label="Frequency in gigahertz" aria-valuetext={`${fGHz} GHz`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
        <span className="font-mono" style={{ minWidth: 60, textAlign: 'right' }}>{fGHz.toFixed(1)} GHz</span>
      </label>
      <Choice label="Temperature" value={t} onChange={setT} options={TEMPS.map((v) => ({ value: v, label: tLabel(v) }))} />
      <dl style={facts}>
        <Fact label="hf/k">{(tempOf(f) * 1000).toFixed(0)} mK</Fact>
        <Fact label="hf/kT">{x < 0.01 ? x.toFixed(4) : x.toFixed(2)}</Fact>
        <Fact label="Qubit p(excited)">{prob(pe)}</Fact>
        <Fact label="Resonator ⟨n⟩">{photons(nbar)}</Fact>
        <Fact label="Johnson noise, 50 Ω, 1 MHz">{volts(johnsonVrms(t, 50, 1e6))}</Fact>
      </dl>
      <SettledReadout text={`${fGHz} gigahertz at ${tLabel(t)}: excited probability ${prob(pe)}, mean photon number ${photons(nbar)}.`} />
    </div>
  )
}

function NoiseBench() {
  const [kind, setKind] = useState('white')
  const [seed, setSeed] = useState(1)
  const y = useMemo(() => noiseTrace(kind, 4096, seed), [kind, seed])
  const spectrum = useMemo(() => psd(y), [y])
  const curve = useMemo(() => allanCurve(y), [y])
  const sSlope = psdSlope(spectrum)
  const aSlope = allanSlope(curve, 4, 256)
  const best = curve.reduce((a, b) => (b.adev < a.adev ? b : a))
  const name = NOISE_KINDS[kind].label
  const unit = kind === 'drift' ? ' kHz' : ''

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Choice label="Noise" value={kind} onChange={setKind} options={Object.entries(NOISE_KINDS).map(([k, v]) => ({ value: k, label: v.label }))} />
        <Seed seed={seed} setSeed={setSeed} />
      </div>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <TracePlot y={y} label={`${name} noise, the first 512 of 4,096 readings.`} unit={kind === 'drift' ? 'kHz' : ''} />
        <PsdPlot spectrum={spectrum} slope={sSlope} label={`Spectrum of ${name} noise, slope ${signed(sSlope)}.`} />
        <AllanPlot curve={curve} mark={{ x: best.tau, y: best.adev }} label={`Allan deviation of ${name} noise, slope ${signed(aSlope)}.`} />
        <dl style={facts}>
          <Fact label="Spectrum slope">{signed(sSlope)}</Fact>
          <Fact label="Allan slope, 4 to 256 s">{signed(aSlope)}</Fact>
          <Fact label="Allan deviation at 1 s">{curve[0].adev.toFixed(3)}{unit}</Fact>
          <Fact label="Lowest Allan deviation">{best.adev.toFixed(3)}{unit} at {best.tau} s</Fact>
        </dl>
        <SettledReadout text={`${name}, seed ${seed}: spectrum slope ${signed(sSlope)}, Allan slope ${signed(aSlope)}.`} />
      </div>
    </>
  )
}

const MODES = [
  { value: 'clt', label: 'Central limit' },
  { value: 'thermal', label: 'Thermal' },
  { value: 'noise', label: 'Noise' },
]

export default function NoiseLab({ lesson }) {
  const [mode, setMode] = useState('clt')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        {MODES.map((m) => (
          <button key={m.value} type="button" aria-pressed={mode === m.value} onClick={() => setMode(m.value)} style={pill(mode === m.value)}>{m.label}</button>
        ))}
      </div>

      {mode === 'clt' && <CltBench />}
      {mode === 'thermal' && <ThermalBench />}
      {mode === 'noise' && <NoiseBench />}
    </div>
  )
}
