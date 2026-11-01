import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  KP_DEFAULT, kpBands, kpGaps, TB_DEFAULT, tbEnergy, tbBandwidth, tbEffectiveMass, tbFilling, tbVerdict,
  METALS, fermiGas, fermiDirac, dosShape, kT, heatCapacitySommerfeld,
} from '../../lib/solid/electrons.js'
import { svgStyle, scales, path } from '../chapters/figures/deShared.js'
import Axes from '../chapters/figures/DeAxes.jsx'
import { KpPlot } from '../chapters/figures/EsKronigPenney.jsx'
import { num, whole } from '../chapters/figures/nlShared.js'

/*
 * The band lab: Electrons in Solids on three benches.
 *
 * Kronig-Penney: barrier height V0 and barrier width c with the period kept
 * at a = 0.5 nm; E(k) in the reduced zone with the gaps shaded, and the band
 * and gap edges.
 *
 * Tight binding: hopping t and electrons per atom ν for one band
 * E0 − 2t cos(ka) with a = 0.3 nm; the band, its filled part, the Fermi
 * level, the effective mass and whether the solid is a metal.
 *
 * Fermi gas: sodium, copper or aluminium at 300, 3,000 or 30,000 K; kF, EF,
 * vF, TF, kT and the electron heat capacity per electron.
 *
 * Every number comes from lib/solid/electrons.js.
 */

const MODES = [['kp', 'Kronig-Penney'], ['tb', 'Tight binding'], ['fermi', 'Fermi gas']]
const WIDTHS = [[0.05, '0.05 nm'], [0.1, '0.1 nm'], [0.2, '0.2 nm']]
const NUS = [[0.5, 'ν = 0.5'], [1, 'ν = 1'], [1.5, 'ν = 1.5'], [2, 'ν = 2']]
const TEMPS = [[300, '300 K'], [3000, '3,000 K'], [30000, '30,000 K']]
const A = 0.5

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

function KpBench() {
  const [V0, setV0] = useState(KP_DEFAULT.V0)
  const [c, setC] = useState(KP_DEFAULT.c)
  const params = { V0, b: A - c, c }
  const EMAX = 9
  const bands = kpBands(params, EMAX)
  const gaps = kpGaps(bands)
  const b1 = bands[0]
  const s = scales({ W: 280, H: 220, padL: 26, padR: 10, padT: 8, padB: 26, x0: 0, x1: Math.PI / A, y0: 0, y1: EMAX })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Barrier V0" value={V0} min={0} max={8} step={0.5} onChange={setV0} digits={1} unit=" eV" />
      <Choice label="Barrier width" options={WIDTHS} value={c} onChange={setC} />
      <svg viewBox="0 0 280 220" style={svgStyle(19)} role="img" aria-label={`Kronig-Penney bands for V0 = ${V0} electronvolts and barriers ${c} nanometres wide.`}>
        <Axes s={s} xTicks={[0, Math.PI / A]} fmtX={(t) => (t === 0 ? '0' : 'π/a')} yTicks={[0, 3, 6, 9]} xLabel="k" yLabel="E (eV)" />
        <KpPlot params={params} s={s} emax={EMAX} />
      </svg>
      <dl style={facts}>
        <Fact id="b1-bottom" label="Band 1 bottom (eV)">{num(b1.bottom, 3)}</Fact>
        <Fact id="b1-top" label="Band 1 top (eV)">{b1.open ? 'no gap below 9 eV' : num(b1.top, 3)}</Fact>
        <Fact id="b1-width" label="Band 1 width (eV)">{b1.open ? '·' : num(b1.top - b1.bottom, 3)}</Fact>
        <Fact id="gap1" label="Gap 1 (eV)">{gaps[0] ? num(gaps[0].width, 3) : 'none'}</Fact>
        <Fact id="gap2" label="Gap 2 (eV)">{gaps[1] ? num(gaps[1].width, 3) : 'none'}</Fact>
      </dl>
      <SettledReadout text={`V0 ${V0} eV, barrier ${c} nm: ${gaps[0] ? `gap 1 is ${num(gaps[0].width, 3)} eV` : 'no gap'}.`} />
    </div>
  )
}

function TbBench() {
  const [t, setT] = useState(TB_DEFAULT.t)
  const [nu, setNu] = useState(1)
  const P = { ...TB_DEFAULT, t }
  const a = P.a
  const fill = tbFilling(nu, P)
  const s = scales({ W: 280, H: 200, padL: 26, padR: 10, padT: 8, padB: 26, x0: -Math.PI / a, x1: Math.PI / a, y0: -4.5, y1: 4.5 })
  const filled = path((k) => tbEnergy(k, P), -fill.kF, fill.kF, s.sx, s.sy, 120)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Hopping t" value={t} min={0.25} max={2} step={0.25} onChange={setT} unit=" eV" />
      <Choice label="Electrons per atom" options={NUS} value={nu} onChange={setNu} />
      <svg viewBox="0 0 280 200" style={svgStyle(19)} role="img" aria-label={`Tight-binding band with t = ${t} electronvolts and ${nu} electrons per atom.`}>
        <Axes s={s} xTicks={[-Math.PI / a, 0, Math.PI / a]} fmtX={(v) => (v === 0 ? '0' : v < 0 ? '−π/a' : 'π/a')} yTicks={[-4, 0, 4]} fmtY={(v) => (v < 0 ? `−${-v}` : String(v))} xLabel="k" yLabel="E − E0 (eV)" />
        <path d={path((k) => tbEnergy(k, P), -Math.PI / a, Math.PI / a, s.sx, s.sy, 120)} fill="none" stroke="var(--border-strong)" strokeWidth="1.2" />
        <path d={filled} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="3" />
        {!fill.full && <line x1={s.left} y1={s.sy(fill.EF)} x2={s.right} y2={s.sy(fill.EF)} stroke="var(--text-secondary)" strokeDasharray="4 3" />}
      </svg>
      <dl style={facts}>
        <Fact id="width" label="Bandwidth 4t (eV)">{num(tbBandwidth(t), 2)}</Fact>
        <Fact id="ef" label="Fermi level, E − E0 (eV)">{fill.full ? 'band full' : num(fill.EF, 3)}</Fact>
        <Fact id="mass" label="Effective mass (m)">{num(tbEffectiveMass(t, a), 3)}</Fact>
        <Fact id="verdict" label="Verdict">{tbVerdict(nu)}</Fact>
      </dl>
      <SettledReadout text={`t ${t} eV, ${nu} electrons per atom: ${tbVerdict(nu)}.`} />
    </div>
  )
}

function FermiBench() {
  const [metal, setMetal] = useState('Cu')
  const [T, setT] = useState(300)
  const g = fermiGas(METALS[metal].n)
  const s = scales({ W: 280, H: 160, padL: 26, padR: 8, padT: 8, padB: 26, x0: 0, x1: 16, y0: 0, y1: 4 })
  const shape = (E) => Math.min(dosShape(E, 3), 4)
  let area = `M${s.sx(0)} ${s.sy(0)}`
  for (let i = 1; i <= 240; i += 1) {
    const E = (16 * i) / 240
    area += `L${s.sx(E).toFixed(1)} ${s.sy(shape(E) * fermiDirac(E, g.EF, T)).toFixed(1)}`
  }
  area += `L${s.sx(16)} ${s.sy(0)}Z`
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Metal" options={Object.keys(METALS).map((k) => [k, METALS[k].name])} value={metal} onChange={setMetal} />
      <Choice label="Temperature" options={TEMPS} value={T} onChange={setT} />
      <svg viewBox="0 0 280 160" style={svgStyle(19)} role="img" aria-label={`Occupied states of ${METALS[metal].name} at ${T} kelvin, filled up to ${num(g.EF, 2)} electronvolts.`}>
        <Axes s={s} xTicks={[0, 4, 8, 12, 16]} yTicks={[0]} xLabel="E (eV)" yLabel="g(E) f(E)" />
        <path d={area} fill="var(--accent)" fillOpacity="0.25" stroke="none" />
        <path d={path(shape, 0.01, 16, s.sx, s.sy, 240)} fill="none" stroke="var(--accent)" strokeWidth="1.3" />
      </svg>
      <dl style={facts}>
        <Fact id="kf" label="kF (per nm)">{num(g.kF * 1e-9, 1)}</Fact>
        <Fact id="ef" label="EF (eV)">{num(g.EF, 2)}</Fact>
        <Fact id="vf" label="vF (10⁶ m/s)">{num(g.vF * 1e-6, 2)}</Fact>
        <Fact id="tf" label="TF (K)">{whole(Math.round(g.TF / 100) * 100)}</Fact>
        <Fact id="kt" label="kT (eV)">{num(kT(T), 4)}</Fact>
        <Fact id="heat" label="Heat capacity per electron (k)">{T > 0.1 * g.TF ? 'T too close to TF for the formula' : num(heatCapacitySommerfeld(T, g.TF), 4)}</Fact>
      </dl>
      <SettledReadout text={`${METALS[metal].name} at ${T} K: Fermi energy ${num(g.EF, 2)} electronvolts.`} />
    </div>
  )
}

export default function BandLab({ lesson }) {
  const [mode, setMode] = useState('kp')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'kp' && <KpBench />}
      {mode === 'tb' && <TbBench />}
      {mode === 'fermi' && <FermiBench />}
    </div>
  )
}
