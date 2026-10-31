import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  PRESSURES, meanFreePath, monolayerTime, impingementFlux, CELL,
  vapourPressure, cellFlux, growthRate, micronsPerHour, rheedIntensity, impurityRatio,
  ingaas, ingaasCritical, mismatch, LATTICE,
  cvdRate, cvdRegime, cvdSensitivity, doublingRise,
  SEGREGATION, scheil,
} from '../../lib/materials/growth.js'
import { svgStyle, scales, path } from '../chapters/figures/deShared.js'
import Axes from '../chapters/figures/DeAxes.jsx'
import { num, sci } from '../chapters/figures/nlShared.js'
import { sig3, length, duration } from '../chapters/figures/grShared.js'

/*
 * The growth lab: Growing Quantum Materials on five benches.
 *
 * Vacuum: a rung of the pressure ladder; the mean free path, the arrival
 * rate and the monolayer time of nitrogen at 300 K, and whether a beam
 * crosses the 0.2 m from cell to substrate.
 *
 * MBE: the gallium cell temperature and the growth mode; the vapour
 * pressure, flux, growth rate and the RHEED trace with its period, and the
 * background gas per gallium atom at 10⁻⁸ Pa.
 *
 * Strain: the indium fraction of InGaAs on GaAs; lattice constant, mismatch
 * and Matthews-Blakeslee critical thickness.
 *
 * CVD: substrate temperature; rate, regime and change per kelvin.
 *
 * Czochralski: dopant and fraction solidified; Cs/C0 from Scheil.
 *
 * Every number comes from lib/materials/growth.js.
 */

const MODES = [['vacuum', 'Vacuum'], ['mbe', 'MBE'], ['strain', 'Strain'], ['cvd', 'CVD'], ['cz', 'Czochralski']]
const CELLS = [[1150, '1150 K'], [1200, '1200 K'], [1250, '1250 K'], [1300, '1300 K']]
const GROWTH = [['layer', 'Layer by layer'], ['random', 'Random deposition']]
const XS = [[0.05, 'x = 0.05'], [0.1, 'x = 0.1'], [0.2, 'x = 0.2'], [0.3, 'x = 0.3']]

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

function Slider({ label, value, min, max, step, onChange, show }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 96 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={show(value)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 60, textAlign: 'right' }}>{show(value)}</span>
    </label>
  )
}

function VacuumBench() {
  const [key, setKey] = useState('high')
  const rung = PRESSURES.find((r) => r.key === key)
  const lam = meanFreePath(rung.p)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Pressure" options={PRESSURES.map((r) => [r.key, r.name])} value={key} onChange={setKey} />
      <dl style={facts}>
        <Fact id="mfp" label="Mean free path">{length(lam)}</Fact>
        <Fact id="flux" label="Arrivals (per m² per s)">{sci(impingementFlux(rung.p), 2)}</Fact>
        <Fact id="tau" label="Monolayer time">{duration(monolayerTime(rung.p))}</Fact>
        <Fact id="beam" label="Beam across 0.2 m">{lam > CELL.L ? 'Yes' : 'No'}</Fact>
      </dl>
      <SettledReadout text={`${rung.name}: mean free path ${length(lam)}, monolayer in ${duration(monolayerTime(rung.p))}.`} />
    </div>
  )
}

function MbeBench() {
  const [T, setT] = useState(1200)
  const [mode, setMode] = useState('layer')
  const rate = growthRate(T)
  const s = scales({ W: 280, H: 150, padL: 26, padR: 8, padT: 8, padB: 26, x0: 0, x1: 12, y0: 0, y1: 1.05 })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Gallium cell" options={CELLS} value={T} onChange={setT} />
      <Choice label="Growth mode" options={GROWTH} value={mode} onChange={setMode} />
      <svg viewBox="0 0 280 150" style={svgStyle(19)} role="img" aria-label={`RHEED intensity over 12 seconds, ${mode === 'layer' ? `period ${sig3(1 / rate)} seconds` : 'no oscillation'}.`}>
        <Axes s={s} xTicks={[0, 3, 6, 9, 12]} yTicks={[0, 1]} xLabel="time (s)" yLabel="RHEED intensity" />
        <path d={path((t) => rheedIntensity(rate * t, mode), 0, 12, s.sx, s.sy, 900)} fill="none" stroke="var(--signal)" strokeWidth="1.4" />
      </svg>
      <dl style={facts}>
        <Fact id="vp" label="Vapour pressure (Pa)">{sig3(vapourPressure(T))}</Fact>
        <Fact id="gaflux" label="Gallium flux (per m² per s)">{sci(cellFlux(T), 2)}</Fact>
        <Fact id="rate" label="Growth rate (ML/s)">{sig3(rate)}</Fact>
        <Fact id="umh" label="Growth rate (µm/h)">{sig3(micronsPerHour(rate))}</Fact>
        <Fact id="period" label="RHEED period">{mode === 'layer' ? `${sig3(1 / rate)} s` : 'no oscillation'}</Fact>
        <Fact id="impurity" label="Gas per Ga atom at 10⁻⁸ Pa">{sci(impurityRatio(1e-8, T), 2)}</Fact>
      </dl>
      <SettledReadout text={`Cell ${T} K: ${sig3(rate)} monolayers a second.`} />
    </div>
  )
}

function StrainBench() {
  const [x, setX] = useState(0.2)
  const f = mismatch(ingaas(x), LATTICE.GaAs)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Indium fraction" options={XS} value={x} onChange={setX} />
      <dl style={facts}>
        <Fact id="a" label="Lattice constant (nm)">{num(ingaas(x) * 1e9, 4)}</Fact>
        <Fact id="f" label="Mismatch">{num(f * 100, 2)}%</Fact>
        <Fact id="hc" label="Critical thickness (nm)">{sig3(ingaasCritical(x))}</Fact>
      </dl>
      <SettledReadout text={`x = ${x}: critical thickness ${sig3(ingaasCritical(x))} nanometres.`} />
    </div>
  )
}

function CvdBench() {
  const [T, setT] = useState(800)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Temperature" value={T} min={700} max={1300} step={50} onChange={setT} show={(v) => `${v} K`} />
      <dl style={facts}>
        <Fact id="g" label="Rate (nm/min)">{sig3(cvdRate(T))}</Fact>
        <Fact id="regime" label="Regime">{cvdRegime(T)}</Fact>
        <Fact id="sens" label="Change per kelvin">{sig3(cvdSensitivity(T) * 100)}%</Fact>
        <Fact id="double" label="Rise that doubles a pure reaction rate (K)">{num(doublingRise(T), 1)}</Fact>
      </dl>
      <SettledReadout text={`${T} K: ${sig3(cvdRate(T))} nanometres a minute, ${cvdRegime(T).toLowerCase()}.`} />
    </div>
  )
}

function CzBench() {
  const [dop, setDop] = useState('B')
  const [fs, setFs] = useState(0.5)
  const k = SEGREGATION[dop].k
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Dopant" options={Object.keys(SEGREGATION).map((d) => [d, SEGREGATION[d].name])} value={dop} onChange={setDop} />
      <Slider label="Fraction solidified" value={fs} min={0} max={0.9} step={0.1} onChange={setFs} show={(v) => num(v, 1)} />
      <dl style={facts}>
        <Fact id="k" label="Segregation coefficient k">{k}</Fact>
        <Fact id="seed" label="Cs/C0 at the seed">{sig3(scheil(0, k))}</Fact>
        <Fact id="cs" label="Cs/C0 here">{sig3(scheil(fs, k))}</Fact>
        <Fact id="ratio" label="Here over seed">{sig3(scheil(fs, k) / scheil(0, k))}</Fact>
      </dl>
      <SettledReadout text={`${SEGREGATION[dop].name} at ${num(fs, 1)} solidified: ${sig3(scheil(fs, k))} of the melt.`} />
    </div>
  )
}

export default function GrowthLab({ lesson }) {
  const [mode, setMode] = useState('vacuum')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'vacuum' && <VacuumBench />}
      {mode === 'mbe' && <MbeBench />}
      {mode === 'strain' && <StrainBench />}
      {mode === 'cvd' && <CvdBench />}
      {mode === 'cz' && <CzBench />}
    </div>
  )
}
