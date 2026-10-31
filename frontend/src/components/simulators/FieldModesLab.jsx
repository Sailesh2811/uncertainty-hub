import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { fqNum } from '../chapters/figures/fqShared.js'
import {
  modeLadder, freeSpectralRange, count3D, countFormula, CAVITIES, fieldPerPhoton, meanSquareField, couplingHz,
  occupation, casimirPressure, casimirForce, E_CHARGE, A0,
} from '../../lib/optics/fieldQuantisation.js'

/*
 * The field modes lab: the Quantising the Field lesson on one bench.
 *
 * Cavity: set the mirror spacing L and read the first five modes of a 1D
 * cavity, then count the modes of a cube of side L up to a chosen frequency,
 * exactly and by the formula 8π f³ V / 3c³.
 * Field per photon: pick one of three cavities, read the vacuum field E1 and
 * the coupling to a dipole of e·a0, add photons to see the rms field grow as
 * √(2n + 1), and choose a temperature to see how many thermal photons the
 * mode holds.
 * Casimir: set the gap between two ideal mirrors and the plate area, and
 * read the pressure and force.
 *
 * Every number comes from lib/optics/fieldQuantisation.js.
 */

const MODES = [['cavity', 'Cavity'], ['field', 'Field per photon'], ['casimir', 'Casimir']]
const FMAX = [10e9, 30e9, 100e9, 200e9]
const TEMPS = [[0.02, '20 mK'], [4, '4 K'], [300, '300 K']]
const GAPS_NM = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]
const AREAS = [[1e-6, '1 mm²'], [1e-4, '1 cm²']]
const DIPOLE = E_CHARGE * A0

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
const hz = (v) => (v >= 1e9 ? `${(v / 1e9).toFixed(2)} GHz` : v >= 1e3 ? `${(v / 1e3).toFixed(2)} kHz` : `${v.toFixed(2)} Hz`)

function Dial({ label, value, min, max, step, onChange, aria, text }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 150 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={text} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 72, textAlign: 'right' }}>{text}</span>
    </label>
  )
}

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 110 }}>{label}</span>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => onChange(v)} style={pill(value === v)}>{l}</button>
      ))}
    </div>
  )
}

function CavityBench() {
  const [cm, setCm] = useState(2.5)
  const [fMax, setFMax] = useState(30e9)
  const L = cm / 100
  const ladder = modeLadder(L, 5)
  const exact = count3D(L, fMax)
  const smooth = countFormula(L ** 3, fMax)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Dial label="Mirror spacing L" value={cm} min={1} max={5} step={0.5} onChange={setCm} aria="Mirror spacing L in centimetres" text={`${cm.toFixed(1)} cm`} />
      <dl style={facts}>
        <Fact label="Lowest mode">{(ladder[0] / 1e9).toFixed(3)} GHz</Fact>
        <Fact label="Free spectral range">{(freeSpectralRange(L) / 1e9).toFixed(3)} GHz</Fact>
        <Fact label="First five modes (GHz)">{ladder.map((f) => (f / 1e9).toFixed(2)).join(', ')}</Fact>
      </dl>
      <Choice label="Count up to" options={FMAX.map((f) => [f, `${f / 1e9} GHz`])} value={fMax} onChange={setFMax} />
      <dl style={facts}>
        <Fact label="Cube modes, exact">{exact.toLocaleString('en-US')}</Fact>
        <Fact label="Formula 8πf³V/3c³">{smooth < 1e4 ? smooth.toFixed(1) : Math.round(smooth).toLocaleString('en-US')}</Fact>
        <Fact label="Exact / formula">{(exact / smooth).toFixed(3)}</Fact>
      </dl>
      <SettledReadout text={`L ${cm.toFixed(1)} centimetres: lowest mode ${(ladder[0] / 1e9).toFixed(3)} gigahertz; a cube of side L holds ${exact} modes up to ${fMax / 1e9} gigahertz.`} />
    </div>
  )
}

function FieldBench() {
  const [key, setKey] = useState('box')
  const [n, setN] = useState(0)
  const [T, setT] = useState(0.02)
  const c = CAVITIES.find((x) => x.key === key)
  const E1 = fieldPerPhoton(c.f, c.V)
  const rms = E1 * Math.sqrt(meanSquareField(n))
  const nbar = occupation(c.f, T)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Cavity" options={CAVITIES.map((x) => [x.key, x.label])} value={key} onChange={setKey} />
      <Dial label="Photons in the mode n" value={n} min={0} max={5} step={1} onChange={setN} aria="Photons in the mode n" text={String(n)} />
      <Choice label="Temperature" options={TEMPS} value={T} onChange={setT} />
      <dl style={facts}>
        <Fact label="Frequency">{c.f >= 1e12 ? `${(c.f / 1e12).toFixed(1)} THz` : `${(c.f / 1e9).toFixed(1)} GHz`}</Fact>
        <Fact label="Volume">{c.note}</Fact>
        <Fact label="Vacuum field E1 (V/m)">{fqNum(E1)}</Fact>
        <Fact label="rms field with n photons (V/m)">{fqNum(rms)}</Fact>
        <Fact label="g/2π for a dipole e·a0">{hz(couplingHz(DIPOLE, E1))}</Fact>
        <Fact label="Thermal photons n̄">{fqNum(nbar)}</Fact>
      </dl>
      <SettledReadout text={`${c.label}: vacuum field ${fqNum(E1)} volts per metre, with ${n} photons ${fqNum(rms)}; ${fqNum(nbar)} thermal photons at the chosen temperature.`} />
    </div>
  )
}

function CasimirBench() {
  const [i, setI] = useState(6)
  const [A, setA] = useState(1e-4)
  const nm = GAPS_NM[i]
  const d = nm * 1e-9
  const P = casimirPressure(d)
  const gap = nm >= 1000 ? `${nm / 1000} µm` : `${nm} nm`
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Dial label="Gap d" value={i} min={0} max={GAPS_NM.length - 1} step={1} onChange={setI} aria="Gap d between the mirrors" text={gap} />
      <Choice label="Plate area" options={AREAS} value={A} onChange={setA} />
      <dl style={facts}>
        <Fact label="Pressure (Pa)">{fqNum(P)}</Fact>
        <Fact label="Force (N)">{fqNum(casimirForce(d, A))}</Fact>
        <Fact label="Fraction of an atmosphere">{fqNum(P / 101325)}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Ideal mirrors. Real metals reflect less at short wavelengths, so measured forces fall below these values at the smallest gaps.
      </p>
      <SettledReadout text={`Gap ${gap}: pressure ${fqNum(P)} pascals.`} />
    </div>
  )
}

export default function FieldModesLab({ lesson }) {
  const [mode, setMode] = useState('cavity')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <div role="group" aria-label="Bench" style={row}>
        {MODES.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} style={pill(mode === k)}>{l}</button>
        ))}
      </div>
      {mode === 'cavity' && <CavityBench />}
      {mode === 'field' && <FieldBench />}
      {mode === 'casimir' && <CasimirBench />}
    </div>
  )
}
