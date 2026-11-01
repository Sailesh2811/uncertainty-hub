import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  T_HOP, bandEnergy, points, coneVelocity, dosTB, dosConeCell, densityFromEF, gatePerVolt, dosCone,
  moirePeriod, moireAtoms, bmAlpha, ALPHA_MAGIC, EXCITON_CASES, exciton, kT,
} from '../../lib/materials/twoD.js'
import { svgStyle, scales, path } from '../chapters/figures/deShared.js'
import Axes from '../chapters/figures/DeAxes.jsx'
import { TdBandPlot } from '../chapters/figures/TdBands.jsx'
import { num, whole } from '../chapters/figures/nlShared.js'

/*
 * The graphene lab: Two-Dimensional Materials on four benches.
 *
 * Bands: hopping t and sublattice mass Δ; E along Γ-K-M-Γ, the energies at
 * Γ and M, the gap at K and the cone velocity from t.
 *
 * Gating: the Fermi level and the oxide thickness; the tight-binding density
 * of states with the cone, the carrier density, the gate voltage and g(EF),
 * with the measured velocity 1.0 × 10⁶ m/s.
 *
 * Twist: the twist angle; the moiré period, atoms per moiré cell and the
 * Bistritzer-MacDonald coupling α, with a verdict against α = 0.586.
 *
 * Excitons: GaAs or a monolayer TMD in hBN, and the dielectric constant;
 * R, the 3D radius, the flat-layer binding 4R and its ratio to kT.
 *
 * Every number comes from lib/materials/twoD.js.
 */

const MODES = [['bands', 'Bands'], ['gate', 'Gating'], ['twist', 'Twist'], ['exciton', 'Excitons']]
const OXIDES = [[90, '90 nm'], [300, '300 nm']]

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

const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 96 }}>{label}</span>
      {options.map(([k, l]) => (
        <button key={String(k)} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={pill(value === k)}>{l}</button>
      ))}
    </div>
  )
}

function Fact({ id, label, children }) {
  return (
    <div>
      <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
      <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere' }} data-fact={id}>{children}</dd>
    </div>
  )
}

function Slider({ label, value, min, max, step, onChange, digits = 2, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 96 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={`${num(value, digits)}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 60, textAlign: 'right' }}>{num(value, digits)}{unit}</span>
    </label>
  )
}

/** Energies in meV below 0.1 eV, else in eV. */
const energy = (e) => (e < 0.1 ? `${num(e * 1000, 2)} meV` : `${num(e, 3)} eV`)

/** The twist verdict against the first magic value of α. */
function twistVerdict(alpha) {
  if (Math.abs(alpha - ALPHA_MAGIC) <= 0.02) return 'Near the first magic angle: flat bands'
  return alpha < ALPHA_MAGIC ? 'Bands still dispersive' : 'Past the first magic angle'
}

function BandsBench() {
  const [t, setT] = useState(T_HOP)
  const [delta, setDelta] = useState(0)
  const P = points()
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Hopping t" value={t} min={2.4} max={3.0} step={0.1} onChange={setT} digits={1} unit=" eV" />
      <Slider label="Mass Δ" value={delta} min={0} max={3} step={0.5} onChange={setDelta} digits={1} unit=" eV" />
      <TdBandPlot t={t} delta={delta} />
      <dl style={facts}>
        <Fact id="eg" label="E at Γ (eV)">±{num(bandEnergy(0, 0, { t, delta }), 2)}</Fact>
        <Fact id="em" label="E at M (eV)">±{num(bandEnergy(...P.M, { t, delta }), 2)}</Fact>
        <Fact id="gap" label="Gap at K (eV)">{num(2 * bandEnergy(...P.K, { t, delta }), 2)}</Fact>
        <Fact id="v" label="Cone velocity from t (10⁵ m/s)">{num(coneVelocity(t) * 1e-5, 2)}</Fact>
      </dl>
      <SettledReadout text={`t ${t} eV, mass ${delta} eV: gap at K ${num(2 * delta, 2)} electronvolts.`} />
    </div>
  )
}

let dosCache = null
const dosTable = () => (dosCache ??= dosTB({ N: 200, bins: 120 }))

function GateBench() {
  const [EF, setEF] = useState(0.1)
  const [d, setD] = useState(300)
  const n = densityFromEF(EF)
  const s = scales({ W: 280, H: 160, padL: 26, padR: 8, padT: 8, padB: 26, x0: -1.2, x1: 1.2, y0: 0, y1: 0.06 })
  const bars = dosTable().filter((b) => Math.abs(b.E) <= 1.2)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Fermi level" value={EF} min={0} max={0.3} step={0.01} onChange={setEF} unit=" eV" />
      <Choice label="Oxide" options={OXIDES} value={d} onChange={setD} />
      <svg viewBox="0 0 280 160" style={svgStyle(19)} role="img" aria-label={`Density of states of graphene near zero energy, with the Fermi level at ${num(EF, 2)} electronvolts.`}>
        <Axes s={s} xTicks={[-1, 0, 1]} fmtX={(v) => (v < 0 ? `−${-v}` : String(v))} yTicks={[0]} xLabel="E (eV)" yLabel="g(E)" />
        <path d={bars.map((b, i) => `${i ? 'L' : 'M'}${s.sx(b.E).toFixed(1)} ${s.sy(b.g).toFixed(1)}`).join('')} fill="none" stroke="var(--accent)" strokeWidth="1.6" />
        <path d={path((x) => dosConeCell(x), -1.2, 1.2, s.sx, s.sy, 120, 0, 0.06)} fill="none" stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <line x1={s.sx(EF)} y1={s.top} x2={s.sx(EF)} y2={s.bottom} stroke="var(--signal)" strokeWidth="1.2" />
      </svg>
      <dl style={facts}>
        <Fact id="n" label="Carriers (10¹² per cm²)">{num(n * 1e-16, 2)}</Fact>
        <Fact id="volts" label="Gate voltage (V)">{num(n / gatePerVolt(d), 1)}</Fact>
        <Fact id="dos" label="g(EF) (10¹³ per eV per cm²)">{num(dosCone(EF) * 1e-17, 2)}</Fact>
      </dl>
      <SettledReadout text={`Fermi level ${num(EF, 2)} eV: ${num(n * 1e-16, 2)} times ten to the twelve carriers per square centimetre.`} />
    </div>
  )
}

function TwistBench() {
  const [deg, setDeg] = useState(5)
  const a = bmAlpha(deg)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Twist θ" value={deg} min={0.5} max={5} step={0.05} onChange={setDeg} unit="°" />
      <dl style={facts}>
        <Fact id="L" label="Moiré period L (nm)">{num(moirePeriod(deg), 2)}</Fact>
        <Fact id="atoms" label="Atoms per moiré cell">{whole(moireAtoms(deg))}</Fact>
        <Fact id="alpha" label="Coupling α">{num(a, 3)}</Fact>
        <Fact id="verdict" label="Verdict">{twistVerdict(a)}</Fact>
      </dl>
      <SettledReadout text={`Twist ${num(deg, 2)} degrees: period ${num(moirePeriod(deg), 2)} nanometres, alpha ${num(a, 3)}.`} />
    </div>
  )
}

function ExcitonBench() {
  const [kind, setKind] = useState('GaAs')
  const [eps, setEps] = useState(EXCITON_CASES.GaAs.eps)
  const { mu } = EXCITON_CASES[kind]
  const x = exciton(mu, eps)
  const pick = (k) => { setKind(k); setEps(EXCITON_CASES[k].eps) }
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Material" options={Object.keys(EXCITON_CASES).map((k) => [k, EXCITON_CASES[k].label])} value={kind} onChange={pick} />
      <Slider label="Dielectric ε" value={eps} min={1} max={15} step={0.1} onChange={setEps} digits={1} />
      <dl style={facts}>
        <Fact id="mu" label="Reduced mass μ (m)">{num(mu, 3)}</Fact>
        <Fact id="R" label="3D binding R">{energy(x.R3)}</Fact>
        <Fact id="a3" label="3D radius (nm)">{num(x.a3, 2)}</Fact>
        <Fact id="E2" label="2D binding 4R">{energy(x.E2)}</Fact>
        <Fact id="a2" label="2D radius (nm)">{num(x.a2, 2)}</Fact>
        <Fact id="ratio" label="4R / kT at 300 K">{num(x.E2 / kT(300), 1)}</Fact>
      </dl>
      <SettledReadout text={`${EXCITON_CASES[kind].label}, epsilon ${num(eps, 1)}: flat-layer binding ${energy(x.E2)}.`} />
    </div>
  )
}

export default function GrapheneLab({ lesson }) {
  const [mode, setMode] = useState('bands')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'bands' && <BandsBench />}
      {mode === 'gate' && <GateBench />}
      {mode === 'twist' && <TwistBench />}
      {mode === 'exciton' && <ExcitonBench />}
    </div>
  )
}
