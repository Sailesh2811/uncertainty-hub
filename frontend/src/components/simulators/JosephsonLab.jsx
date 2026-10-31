import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  MATERIALS, gap0Ev, gapRatio, pairBreakingGhz,
  ivCurve, overdampedV, stepRange,
  squidIc, tunableEj, tunableF01,
} from '../../lib/materials/superconductivity.js'
import { svgStyle, scales, path } from '../chapters/figures/deShared.js'
import Axes from '../chapters/figures/DeAxes.jsx'
import { GapCurve } from '../chapters/figures/SupGap.jsx'
import { IvPlot } from '../chapters/figures/SupRcsj.jsx'
import { RCSJ_CURVES, SQUID_EJ, SQUID_EC, SQUID_ASYM, SUP_GAP_MATERIALS } from '../chapters/figures/supShared.js'
import { num } from '../chapters/figures/nlShared.js'

/*
 * The Josephson lab: Superconductivity on three benches.
 *
 * Gap: aluminium, niobium or an NbTiN film at T/Tc from 0 to 1; the BCS gap
 * from the numerically solved gap equation, and the pair-breaking frequency.
 *
 * Junction: the RCSJ current-voltage curve, overdamped with no drive, with
 * microwaves at ωc (iac = 0.5 or 1), or underdamped with βc = 4 swept up and
 * down; the bias slider reads the mean voltage on the curve's own grid.
 *
 * SQUID: a transmon whose junction is a SQUID, EJΣ = 20 GHz, EC = 0.25 GHz;
 * flux and asymmetry set Ic/2Ic0, EJ and f01.
 *
 * Every number comes from lib/materials/superconductivity.js.
 */

const MODES = [['gap', 'Gap'], ['iv', 'Junction'], ['squid', 'SQUID']]
const STEP = 0.05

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

function Slider({ label, value, min, max, step, onChange, digits = 2 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 96 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={num(value, digits)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 60, textAlign: 'right' }}>{num(value, digits)}</span>
    </label>
  )
}

function GapBench() {
  const [mat, setMat] = useState('Al')
  const [t, setT] = useState(0)
  const m = MATERIALS[mat]
  const d0 = gap0Ev(m.Tc)
  const r = gapRatio(t)
  const s = scales({ W: 280, H: 190, padL: 26, padR: 10, padT: 8, padB: 26, x0: 0, x1: 1, y0: 0, y1: 1.05 })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Material" options={SUP_GAP_MATERIALS.map((k) => [k, MATERIALS[k].name])} value={mat} onChange={setMat} />
      <Slider label="T/Tc" value={t} min={0} max={1} step={0.05} onChange={setT} />
      <svg viewBox="0 0 280 190" style={svgStyle(19)} role="img" aria-label={`BCS gap of ${m.name} against temperature, marked at T/Tc = ${num(t, 2)}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="T/Tc" yLabel="Δ(T)/Δ(0)" />
        <GapCurve s={s} t={t} />
      </svg>
      <dl style={facts}>
        <Fact id="temp" label="T (K)">{num(t * m.Tc, 2)}</Fact>
        <Fact id="ratio" label="Δ/Δ(0)">{num(r, 3)}</Fact>
        <Fact id="gap" label="Δ(T) (µeV)">{num(d0 * r * 1e6, 1)}</Fact>
        <Fact id="freq" label="2Δ/h (GHz)">{num(pairBreakingGhz(d0 * r), 1)}</Fact>
      </dl>
      <SettledReadout text={`${m.name} at T/Tc ${num(t, 2)}: gap ${num(d0 * r * 1e6, 1)} microelectronvolts.`} />
    </div>
  )
}

function IvBench() {
  const [key, setKey] = useState('none')
  const [i, setI] = useState(0.5)
  const curve = RCSJ_CURVES[key]
  const c = ivCurve(curve)
  const k = Math.round(i / STEP)
  const vUp = curve.beta === 0 && curve.iac === 0 ? overdampedV(i) : c.up[k][1]
  const vDown = c.down ? c.down[k][1] : null
  let step = '·'
  if (curve.iac > 0) {
    const n = [0, 1, 2].find((m) => {
      const range = stepRange(c.up, m)
      return range && i >= range[0] - 1e-9 && i <= range[1] + 1e-9
    })
    step = n == null ? 'between steps' : `on step ${n}`
  }
  const s = scales({ W: 280, H: 210, padL: 26, padR: 10, padT: 8, padB: 26, x0: 0, x1: 3, y0: 0, y1: 3 })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Junction" options={Object.keys(RCSJ_CURVES).map((x) => [x, RCSJ_CURVES[x].label])} value={key} onChange={setKey} />
      <Slider label="Bias I/Ic" value={i} min={0} max={3} step={STEP} onChange={setI} />
      <svg viewBox="0 0 280 210" style={svgStyle(19)} role="img" aria-label={`Current-voltage curve, ${curve.label}, bias ${num(i, 2)} Ic.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3]} yTicks={[0, 1, 2, 3]} xLabel="bias I/Ic" yLabel="V/(Ic Rn)" />
        <IvPlot curve={curve} s={s} bias={i} />
      </svg>
      <dl style={facts}>
        <Fact id="v-up" label="V (sweep up), Ic Rn">{num(vUp, 3)}</Fact>
        <Fact id="v-down" label="V (sweep down), Ic Rn">{vDown == null ? '·' : num(vDown, 3)}</Fact>
        <Fact id="step" label="Shapiro step">{step}</Fact>
      </dl>
      <SettledReadout text={`Bias ${num(i, 2)}: voltage ${num(vUp, 3)}.`} />
    </div>
  )
}

function SquidBench() {
  const [d, setD] = useState(0)
  const [phi, setPhi] = useState(0)
  const ej = tunableEj(SQUID_EJ, phi, d)
  const f = tunableF01(SQUID_EJ, SQUID_EC, phi, d)
  const s = scales({ W: 280, H: 170, padL: 26, padR: 10, padT: 8, padB: 26, x0: 0, x1: 1, y0: 0, y1: 1.05 })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Asymmetry" options={SQUID_ASYM.map((v) => [v, `d = ${v}`])} value={d} onChange={setD} />
      <Slider label="Flux Φ/Φ0" value={phi} min={0} max={1} step={0.05} onChange={setPhi} />
      <svg viewBox="0 0 280 170" style={svgStyle(19)} role="img" aria-label={`SQUID critical current against flux, asymmetry ${d}, marked at ${num(phi, 2)} flux quanta.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="Φ/Φ0" yLabel="Ic/2Ic0" />
        <path d={path((p) => squidIc(p, d), 0, 1, s.sx, s.sy, 200)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <circle cx={s.sx(phi)} cy={s.sy(squidIc(phi, d))} r="3" fill="var(--ch-accent, var(--accent))" />
      </svg>
      <dl style={facts}>
        <Fact id="ic" label="Ic/2Ic0">{num(squidIc(phi, d), 3)}</Fact>
        <Fact id="ej" label="EJ (GHz)">{num(ej, 2)}</Fact>
        <Fact id="ratio" label="EJ/EC">{num(ej / SQUID_EC, 1)}</Fact>
        <Fact id="f01" label="f01 (GHz)">{f == null ? 'not a transmon' : num(f, 3)}</Fact>
      </dl>
      <SettledReadout text={`Flux ${num(phi, 2)}: ${f == null ? 'not a transmon' : `f01 ${num(f, 3)} gigahertz`}.`} />
    </div>
  )
}

export default function JosephsonLab({ lesson }) {
  const [mode, setMode] = useState('gap')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'gap' && <GapBench />}
      {mode === 'iv' && <IvBench />}
      {mode === 'squid' && <SquidBench />}
    </div>
  )
}
