import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  solidAngle, berryDeg, berryDiscreteDeg,
  sshWinding, sshGap, sshEdgeEnergies, sshEdgeProfile, sshLocalisation, sshOpenSpectrum, SSH_N,
  qwzChern, qwzGap, qwzStripMinEnergy, qwzStripPoints, STRIP_NY,
} from '../../lib/materials/topology.js'
import { svgStyle, scales } from '../chapters/figures/deShared.js'
import Axes from '../chapters/figures/DeAxes.jsx'
import { StripPlot } from '../chapters/figures/TmStrip.jsx'
import { num, sci } from '../chapters/figures/nlShared.js'

/*
 * The Berry phase lab: Topological Matter on three benches.
 *
 * Berry phase: a spin-1/2 follows a field around a cone of half-angle θ; the
 * solid angle, the exact phase −Ω/2 and the gauge-invariant product of N
 * overlaps.
 *
 * SSH chain: an open chain of 10 cells with w = 1 and intracell hopping v;
 * the winding number, the bulk gap, the energy nearest zero, the weight of
 * that state on the first site and the decay length of the edge state.
 *
 * Chern insulator: the QWZ model with mass m; the Chern number from the
 * Fukui-Hatsugai-Suzuki sum, the bulk gap, and the spectrum of a strip 12
 * rows wide with the smallest |E| on it.
 *
 * Every number comes from lib/materials/topology.js.
 */

const MODES = [['berry', 'Berry phase'], ['ssh', 'SSH chain'], ['chern', 'Chern insulator']]
const NS = [[3, 'N = 3'], [4, 'N = 4'], [8, 'N = 8'], [32, 'N = 32']]
const tick = (t) => (t < 0 ? `−${-t}` : String(t))
/** Three significant figures, or powers of ten below 0.01. */
const small = (v) => (v < 0.01 ? sci(v, 2) : Number(v.toPrecision(3)).toString())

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

function BerryBench() {
  const [th, setTh] = useState(60)
  const [N, setN] = useState(8)
  const t = (th * Math.PI) / 180
  const exact = berryDeg(t)
  const s = scales({ W: 280, H: 170, padL: 30, padR: 10, padT: 8, padB: 26, x0: 0, x1: 180, y0: -360, y1: 0 })
  let curve = ''
  let disc = ''
  for (let d = 0; d <= 180; d += 3) {
    const r = (d * Math.PI) / 180
    curve += `${d ? 'L' : 'M'}${s.sx(d).toFixed(1)} ${s.sy(berryDeg(r)).toFixed(1)}`
    disc += `${d ? 'L' : 'M'}${s.sx(d).toFixed(1)} ${s.sy(berryDiscreteDeg(r, N)).toFixed(1)}`
  }
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Cone angle θ" value={th} min={0} max={180} step={15} onChange={setTh} digits={0} unit="°" />
      <Choice label="Points" options={NS} value={N} onChange={setN} />
      <svg viewBox="0 0 280 170" style={svgStyle(19)} role="img" aria-label={`Berry phase against cone angle; at ${th} degrees it is ${num(exact, 1)} degrees.`}>
        <Axes s={s} xTicks={[0, 90, 180]} fmtX={(v) => `${v}°`} yTicks={[-360, -180, 0]} fmtY={(v) => `${tick(v)}°`} xLabel="θ" yLabel="γ" />
        <path d={curve} fill="none" stroke="var(--border-strong)" strokeDasharray="4 3" />
        <path d={disc} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" />
        <circle cx={s.sx(th)} cy={s.sy(exact)} r="3.5" fill="var(--text-primary)" />
      </svg>
      <dl style={facts}>
        <Fact id="omega" label="Solid angle Ω (units of π)">{num(solidAngle(t) / Math.PI, 3)}</Fact>
        <Fact id="exact" label="Exact phase −Ω/2 (°)">{num(exact, 1)}</Fact>
        <Fact id="discrete" label={`Product of ${N} overlaps (°)`}>{num(berryDiscreteDeg(t, N), 1)}</Fact>
      </dl>
      <SettledReadout text={`θ ${th} degrees: Berry phase ${num(exact, 1)} degrees, product of ${N} overlaps ${num(berryDiscreteDeg(t, N), 1)}.`} />
    </div>
  )
}

function SshBench() {
  const [v, setV] = useState(0.5)
  const w = 1
  const { E, prof, low } = useMemo(() => ({
    E: sshOpenSpectrum(SSH_N, v, w),
    prof: sshEdgeProfile(SSH_N, v, w),
    low: sshEdgeEnergies(SSH_N, v, w)[0],
  }), [v])
  const n = sshWinding(v, w)
  const s = scales({ W: 280, H: 160, padL: 26, padR: 10, padT: 8, padB: 26, x0: 0, x1: 2 * SSH_N - 1, y0: -2.2, y1: 2.2 })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Intracell v" value={v} min={0} max={2} step={0.25} onChange={setV} />
      <svg viewBox="0 0 280 160" style={svgStyle(19)} role="img" aria-label={`Energies of an open SSH chain with v = ${v}.`}>
        <Axes s={s} xTicks={[0, 2 * SSH_N - 1]} fmtX={(t) => String(t + 1)} yTicks={[-2, 0, 2]} fmtY={tick} xLabel="state" yLabel="E" y0Line={0} />
        {E.map((e, i) => (
          <circle key={i} cx={s.sx(i)} cy={s.sy(e)} r={Math.abs(e) < 0.01 ? 3.4 : 2}
            fill={Math.abs(e) < 0.01 ? 'var(--ch-accent, var(--accent))' : 'var(--text-secondary)'} />
        ))}
      </svg>
      <dl style={facts}>
        <Fact id="winding" label="Winding number">{n === null ? 'undefined' : n}</Fact>
        <Fact id="gap" label="Bulk gap 2|v − w|">{num(sshGap(v, w), 2)}</Fact>
        <Fact id="lowest" label="Smallest |E| of the open chain">{low < 1e-12 ? '0' : small(low)}</Fact>
        <Fact id="site1" label="Weight on site 1">{num(prof[0], 3)}</Fact>
        <Fact id="decay" label="Edge decay length (cells)">{v > 0 && v < w ? num(sshLocalisation(v, w), 2) : '·'}</Fact>
      </dl>
      <SettledReadout text={`v ${v}: winding ${n === null ? 'undefined' : n}, smallest energy ${low < 1e-12 ? '0' : small(low)}.`} />
    </div>
  )
}

function ChernBench() {
  const [m, setM] = useState(1)
  const c = useMemo(() => qwzChern(m), [m])
  const pts = useMemo(() => qwzStripPoints(m, STRIP_NY), [m])
  const low = useMemo(() => qwzStripMinEnergy(m, STRIP_NY), [m])
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Mass m" value={m} min={-3} max={3} step={0.5} onChange={setM} digits={1} />
      <StripPlot m={m} pts={pts} />
      <dl style={facts}>
        <Fact id="chern" label="Chern number">{c === null ? 'undefined, gap closed' : tick(c)}</Fact>
        <Fact id="gap" label="Bulk gap">{num(qwzGap(m), 2)}</Fact>
        <Fact id="strip" label={`Smallest |E| on a ${STRIP_NY}-row strip`}>{num(low, 3)}</Fact>
      </dl>
      <SettledReadout text={`m ${m}: Chern number ${c === null ? 'undefined' : c}, smallest strip energy ${num(low, 3)}.`} />
    </div>
  )
}

export default function BerryPhaseLab({ lesson }) {
  const [mode, setMode] = useState('berry')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'berry' && <BerryBench />}
      {mode === 'ssh' && <SshBench />}
      {mode === 'chern' && <ChernBench />}
    </div>
  )
}
