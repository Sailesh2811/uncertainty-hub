import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  MATERIALS, bandGap, bandDos, intrinsicDensity, fermiLevel, pnBands, quantumWell, infiniteWellLevel, bandOffsets,
} from '../../lib/materials/bands.js'
import { svgStyle, scales, path } from '../chapters/figures/deShared.js'
import Axes from '../chapters/figures/DeAxes.jsx'
import { num, sci } from '../chapters/figures/nlShared.js'

/*
 * The band structure lab: Band Theory on three benches.
 *
 * Carriers: silicon, germanium or gallium arsenide at 4, 77, 300 or 400 K,
 * pure or with 10¹⁵ or 10¹⁶ donors per cm³; the band diagram with EF, and
 * Eg, ni, n, p, Ec − EF and the fraction of donors ionised.
 *
 * Junction: a silicon p-n junction at 300 K with chosen Na and Nd and a bias
 * slider; the band diagram, Vbi, W, xn, xp and the peak field.
 *
 * Quantum well: a GaAs well of width 2 to 20 nm in AlxGa(1−x)As with
 * x = 0.1, 0.2 or 0.3; the levels, the depth and the infinite well's E1.
 *
 * Every number comes from lib/materials/bands.js.
 */

const MODES = [['carriers', 'Carriers'], ['junction', 'Junction'], ['well', 'Quantum well']]
const TEMPS = [[4, '4 K'], [77, '77 K'], [300, '300 K'], [400, '400 K']]
const DONORS = [[0, 'None'], [1e15, '10¹⁵'], [1e16, '10¹⁶']]
const ACCEPT = [[1e16, '10¹⁶'], [1e17, '10¹⁷'], [1e18, '10¹⁸']]
const DOPE_N = [[1e15, '10¹⁵'], [1e16, '10¹⁶'], [1e17, '10¹⁷']]
const ALLOYS = [[0.1, 'x = 0.1'], [0.2, 'x = 0.2'], [0.3, 'x = 0.3']]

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

/** A density per cm³, or a plain statement when it is below one carrier. */
const density = (v) => (v < 1 ? 'below 1' : sci(v, 2))

function CarrierBench() {
  const [mat, setMat] = useState('Si')
  const [T, setT] = useState(300)
  const [Nd, setNd] = useState(0)
  const r = fermiLevel(mat, T, { Nd })
  const ni = intrinsicDensity(mat, T)
  const { Nc } = bandDos(mat, T)
  const W = 260
  const Hh = 180
  const sy = (E) => Hh - 20 - ((Hh - 40) * (E + 0.15)) / (r.Eg + 0.3)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Material" options={Object.keys(MATERIALS).map((k) => [k, MATERIALS[k].name])} value={mat} onChange={setMat} />
      <Choice label="Temperature" options={TEMPS} value={T} onChange={setT} />
      <Choice label="Donors per cm³" options={DONORS} value={Nd} onChange={setNd} />
      <svg viewBox={`0 0 ${W} ${Hh}`} style={svgStyle(16)} role="img" aria-label={`${MATERIALS[mat].name} at ${T} kelvin: Fermi level ${num(r.belowEc, 3)} electronvolts below the conduction band.`}>
        <rect x={40} y={14} width={180} height={sy(r.Eg) - 14} fill="none" stroke="var(--border-strong)" />
        <rect x={40} y={sy(0)} width={180} height={Hh - 6 - sy(0)} fill="var(--ch-accent)" fillOpacity="0.35" stroke="var(--border-strong)" />
        <line x1={34} y1={sy(r.EF)} x2={226} y2={sy(r.EF)} stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <text x={36} y={sy(r.Eg) + 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">Ec</text>
        <text x={36} y={sy(0) + 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">Ev</text>
        <text x={230} y={sy(r.EF) + 3} fontSize="8" fill="var(--text-secondary)">EF</text>
        <text x={130} y={sy(r.Eg) - 6} fontSize="8" textAnchor="middle" fill="var(--text-muted)">conduction band</text>
        <text x={130} y={sy(0) + 14} fontSize="8" textAnchor="middle" fill="var(--text-muted)">valence band</text>
      </svg>
      <dl style={facts}>
        <Fact id="eg" label="Gap Eg (eV)">{num(r.Eg, 4)}</Fact>
        <Fact id="nc" label="Nc per cm³">{sci(Nc, 2)}</Fact>
        <Fact id="ni" label="ni per cm³">{density(ni)}</Fact>
        <Fact id="n" label="Electrons n per cm³">{density(r.n)}</Fact>
        <Fact id="p" label="Holes p per cm³">{density(r.p)}</Fact>
        <Fact id="ecef" label="Ec − EF (eV)">{num(r.belowEc, 3)}</Fact>
        <Fact id="ion" label="Donors ionised">{Nd > 0 ? `${num(r.ionised * 100, 1)}%` : '·'}</Fact>
      </dl>
      <SettledReadout text={`${MATERIALS[mat].name}, ${T} K: n ${density(r.n)}, p ${density(r.p)} per cubic centimetre.`} />
    </div>
  )
}

function JunctionBench() {
  const [Na, setNa] = useState(1e17)
  const [Nd, setNd] = useState(1e16)
  const [V, setV] = useState(0)
  const b = pnBands('Si', 300, { Na, Nd, V })
  const span = Math.max(1.2 * b.W, 0.4)
  const s = scales({ W: 280, H: 200, padL: 30, padR: 12, padT: 10, padB: 26, x0: -span, x1: span, y0: -3.6, y1: 1.4 })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Acceptors Na" options={ACCEPT} value={Na} onChange={setNa} />
      <Choice label="Donors Nd" options={DOPE_N} value={Nd} onChange={setNd} />
      <Slider label="Bias V" value={V} min={-3} max={0.6} step={0.1} onChange={setV} digits={1} unit=" V" />
      <svg viewBox="0 0 280 200" style={svgStyle(19)} role="img" aria-label={`Silicon p-n junction, bands bent by ${num(b.drop, 2)} volts over ${num(b.W, 3)} micrometres.`}>
        <Axes s={s} xTicks={[-span, 0, span]} fmtX={(v) => (v === 0 ? '0' : `${v < 0 ? '−' : ''}${num(Math.abs(v), 2)}`)} yTicks={[-3, -2, -1, 0, 1]} fmtY={(v) => (v < 0 ? `−${-v}` : String(v))} xLabel="x (µm)" yLabel="E (eV)" />
        <rect x={s.sx(-b.xp)} y={s.top} width={s.sx(b.xn) - s.sx(-b.xp)} height={s.bottom - s.top} fill="var(--ch-accent)" fillOpacity="0.08" />
        <path d={path(b.Ec, -span, span, s.sx, s.sy, 200)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="2" />
        <path d={path(b.Ev, -span, span, s.sx, s.sy, 200)} fill="none" stroke="var(--text-secondary)" strokeWidth="2" />
        <line x1={s.left} y1={s.sy(b.EFp)} x2={s.sx(0)} y2={s.sy(b.EFp)} stroke="var(--text-muted)" strokeDasharray="4 3" />
        <line x1={s.sx(0)} y1={s.sy(b.EFn)} x2={s.right} y2={s.sy(b.EFn)} stroke="var(--text-muted)" strokeDasharray="4 3" />
      </svg>
      <dl style={facts}>
        <Fact id="vbi" label="Built-in Vbi (V)">{num(b.Vbi, 3)}</Fact>
        <Fact id="w" label="Depletion width W (µm)">{num(b.W, 3)}</Fact>
        <Fact id="xn" label="n side xn (µm)">{num(b.xn, 3)}</Fact>
        <Fact id="xp" label="p side xp (µm)">{num(b.xp, 3)}</Fact>
        <Fact id="emax" label="Peak field (kV/cm)">{num(b.Emax, 1)}</Fact>
      </dl>
      <SettledReadout text={`Bias ${num(V, 1)} volts: depletion width ${num(b.W, 3)} micrometres.`} />
    </div>
  )
}

function WellBench() {
  const [L, setL] = useState(10)
  const [x, setX] = useState(0.3)
  const w = quantumWell(L, x)
  const off = bandOffsets(x)
  const W = 260
  const Hh = 190
  const bottom = Hh - 20
  const top = 16
  const sy = (E) => bottom - ((bottom - top) * E) / 0.28
  const half = 6 + L * 4.5
  const cx = W / 2
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Well width" value={L} min={2} max={20} step={1} onChange={setL} digits={0} unit=" nm" />
      <Choice label="Barrier alloy" options={ALLOYS} value={x} onChange={setX} />
      <svg viewBox={`0 0 ${W} ${Hh}`} style={svgStyle(17)} role="img" aria-label={`A ${L} nanometre GaAs well with ${w.levels.length} bound levels.`}>
        <path d={`M10 ${sy(w.depth)}H${cx - half}V${sy(0)}H${cx + half}V${sy(w.depth)}H${W - 10}`} fill="none" stroke="var(--border-strong)" strokeWidth="1.6" />
        {w.levels.map((E) => <line key={E} x1={cx - half} y1={sy(E)} x2={cx + half} y2={sy(E)} stroke="var(--ch-accent, var(--accent))" strokeWidth="2" />)}
      </svg>
      <dl style={facts}>
        <Fact id="depth" label="Well depth (meV)">{num(w.depth * 1000, 1)}</Fact>
        <Fact id="dev" label="Valence offset (meV)">{num(off.dEv * 1000, 1)}</Fact>
        <Fact id="count" label="Bound levels">{w.levels.length}</Fact>
        <Fact id="e1" label="E1 (meV)">{num(w.levels[0] * 1000, 1)}</Fact>
        <Fact id="e2" label="E2 (meV)">{w.levels[1] != null ? num(w.levels[1] * 1000, 1) : 'none'}</Fact>
        <Fact id="inf" label="Infinite well E1 (meV)">{num(infiniteWellLevel(1, L) * 1000, 1)}</Fact>
      </dl>
      <SettledReadout text={`${L} nanometre well: ${w.levels.length} levels, lowest at ${num(w.levels[0] * 1000, 1)} millielectronvolts.`} />
    </div>
  )
}

export default function BandStructureLab({ lesson }) {
  const [mode, setMode] = useState('carriers')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'carriers' && <CarrierBench />}
      {mode === 'junction' && <JunctionBench />}
      {mode === 'well' && <WellBench />}
      <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
        Model: 300 K textbook constants, effective masses held fixed with temperature, the gap following the Varshni fit, and one donor level per material ({num(MATERIALS.Si.Ed * 1000, 0)} meV in silicon). Gap at 300 K: silicon {num(bandGap('Si', 300), 3)} eV.
      </p>
    </div>
  )
}
