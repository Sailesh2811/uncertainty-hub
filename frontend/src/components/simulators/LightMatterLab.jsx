import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import Axes from '../chapters/figures/DeAxes.jsx'
import { svgStyle, scales } from '../chapters/figures/deShared.js'
import {
  rabiP1, rabiMax, generalisedRabi, exactTwoLevel, exactResonance, blochSiegert, steadyPop, powerWidth,
  blochEvolution, fieldWeights, inversionCurve, collapseTime, revivalTime, revivalPeak, fmt,
} from '../../lib/optics/lightMatter.js'

/*
 * The light and matter lab: the lesson's three models in three benches.
 *
 * Rabi: a two-level atom driven at Rabi frequency Ω and detuning Δ, both in
 * units of ω0. The rotating wave curve over one Rabi period, and on request
 * the exact lab-frame evolution with the counter-rotating terms, its largest
 * gap from the RWA, and the exact resonance from the Floquet calculation.
 *
 * Bloch: the optical Bloch equations with radiative damping (Γ = 1). The
 * excited population from |g⟩ by RK4, settling to the steady state; the
 * steady value, scattering rate and power-broadened width.
 *
 * Jaynes-Cummings: an atom starting in |e⟩ in a cavity holding a Fock state
 * |n⟩ or a coherent state of mean n̄, on resonance; the inversion W(t) with
 * time in units of 1/g, and the swap, collapse and revival times.
 *
 * Every number comes from lib/optics/lightMatter.js.
 */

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

/** One or two curves, each a list of { t, y }. */
function Plot({ curves, x1, y0, y1, xLabel, yLabel, yTicks, label, hline }) {
  const W = 320
  const H = 170
  const s = scales({ W, H, x0: 0, x1, y0, y1 })
  const d = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${s.sx(p.t).toFixed(1)} ${s.sy(p.y).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(26)} role="img" aria-label={label}>
      <Axes s={s} xTicks={[0, x1 / 2, x1]} fmtX={(t) => fmt(t, 1)} yTicks={yTicks} fmtY={(t) => (t < 0 ? `−${-t}` : String(t))} xLabel={xLabel} yLabel={yLabel} y0Line={y0 < 0 ? 0 : null} />
      {hline != null && <line x1={s.left} y1={s.sy(hline)} x2={s.right} y2={s.sy(hline)} stroke="var(--text-secondary)" strokeDasharray="4 3" />}
      {curves.map((c) => (
        <path key={c.key} d={d(c.pts)} fill="none" stroke={c.color} strokeWidth={c.width ?? 1.6} strokeDasharray={c.dash} />
      ))}
    </svg>
  )
}

function RabiBench() {
  const [omega, setOmega] = useState(0.1)
  const [delta, setDelta] = useState(0)
  const [exact, setExact] = useState(false)
  const wp = generalisedRabi(omega, delta)
  const tEnd = (2 * Math.PI) / wp
  const peak = rabiMax(omega, delta)
  const rwaPts = Array.from({ length: 301 }, (_, i) => {
    const t = (tEnd * i) / 300
    return { t, y: rabiP1(t, omega, delta) }
  })
  let exactPts = null
  let gap = null
  let res = null
  if (exact) {
    const raw = exactTwoLevel({ w0: 1, w: 1 + delta, Omega: omega, tEnd, steps: 120, every: 1 })
    exactPts = raw.map((p) => ({ t: p.t, y: p.pe }))
    gap = Math.max(...raw.map((p) => Math.abs(p.pe - rabiP1(p.t, omega, delta))))
    res = exactResonance({ w0: 1, Omega: omega, span: omega * omega * 0.6 + 0.002, points: 13, steps: 1200 }).w
  }
  const curves = [{ key: 'rwa', pts: rwaPts, color: exact ? 'var(--text-secondary)' : 'var(--accent)', dash: exact ? '4 3' : undefined, width: 1.8 }]
  if (exactPts) curves.push({ key: 'exact', pts: exactPts, color: 'var(--accent)', width: 1.2 })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Dial label="Rabi frequency Ω/ω0" value={omega} min={0.02} max={0.4} step={0.02} onChange={setOmega} aria="Rabi frequency in units of omega0" show={(v) => fmt(v, 2)} />
      <Dial label="Detuning Δ/ω0" value={delta} min={-0.2} max={0.2} step={0.01} onChange={setDelta} aria="Detuning in units of omega0" show={(v) => fmt(v, 2)} />
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
        <input type="checkbox" checked={exact} onChange={(e) => setExact(e.target.checked)} aria-label="Show the exact evolution" />
        Show the exact evolution, with the counter-rotating terms
      </label>
      <Plot curves={curves} x1={tEnd} y0={0} y1={1.08} yTicks={[0, 0.5, 1]} xLabel="ω0 t" yLabel="P(e)" label={`Excited probability over one Rabi period. Peak ${fmt(peak)}.`} />
      <dl style={facts}>
        <Fact label="Generalised Rabi Ω′/ω0">{fmt(wp)}</Fact>
        <Fact label="Peak Ω²/Ω′²">{fmt(peak)}</Fact>
        <Fact label="π pulse time ω0 t">{fmt(Math.PI / omega, 2)}</Fact>
        <Fact label="Largest gap from the RWA">{gap == null ? '·' : fmt(gap)}</Fact>
        <Fact label="Exact resonance ω/ω0">{res == null ? '·' : fmt(res, 4)}</Fact>
        <Fact label="Bloch-Siegert estimate ω/ω0">{fmt(1 + blochSiegert(omega, 1), 4)}</Fact>
      </dl>
      <SettledReadout text={`Omega ${fmt(omega, 2)}, detuning ${fmt(delta, 2)}: peak ${fmt(peak)}.${gap == null ? '' : ` Largest gap from the RWA ${fmt(gap)}.`}`} />
    </div>
  )
}

function BlochBench() {
  const [sat, setSat] = useState(1)
  const [delta, setDelta] = useState(0)
  const pts = blochEvolution({ s: sat, Delta: delta, tEnd: 10, h: 0.01, every: 5 }).map((p) => ({ t: p.t, y: p.pe }))
  const steady = steadyPop(sat, delta, 1)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Dial label="Saturation s" value={sat} min={0} max={20} step={0.5} onChange={setSat} aria="Saturation parameter" show={(v) => fmt(v, 1)} />
      <Dial label="Detuning Δ/Γ" value={delta} min={-5} max={5} step={0.5} onChange={setDelta} aria="Detuning in units of Gamma" show={(v) => fmt(v, 1)} />
      <Plot curves={[{ key: 'pe', pts, color: 'var(--accent)' }]} hline={steady} x1={10} y0={0} y1={0.6} yTicks={[0, 0.25, 0.5]} xLabel="Γ t" yLabel="ρee"
        label={`Excited population from the ground state, settling to ${fmt(steady)}.`} />
      <dl style={facts}>
        <Fact label="Steady ρee">{fmt(steady)}</Fact>
        <Fact label="Scattering rate R/Γ">{fmt(steady)}</Fact>
        <Fact label="Line width Γ√(1 + s)">{fmt(powerWidth(sat, 1))} Γ</Fact>
        <Fact label="ρee at Γt = 10">{fmt(pts[pts.length - 1].y)}</Fact>
      </dl>
      <SettledReadout text={`s ${fmt(sat, 1)}, detuning ${fmt(delta, 1)} gamma: steady excited population ${fmt(steady)}.`} />
    </div>
  )
}

function JcBench() {
  const [kind, setKind] = useState('fock')
  const [n, setN] = useState(0)
  const [nbar, setNbar] = useState(16)
  const fock = kind === 'fock'
  const weights = fock ? fieldWeights('fock', n) : fieldWeights('coherent', nbar)
  const tEnd = fock ? 12 : 1.4 * revivalTime(1, nbar)
  const pts = inversionCurve(1, weights, tEnd, fock ? 400 : 1200).map((p) => ({ t: p.t, y: p.w }))
  const peak = fock ? null : revivalPeak(1, nbar)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Field" options={[{ value: 'fock', label: 'Fock |n⟩' }, { value: 'coherent', label: 'Coherent' }]} value={kind} onChange={setKind} />
      {fock
        ? <Dial label="Photons n" value={n} min={0} max={10} step={1} onChange={setN} aria="Photon number n" />
        : <Dial label="Mean photons n̄" value={nbar} min={1} max={40} step={1} onChange={setNbar} aria="Mean photon number" />}
      <Plot curves={[{ key: 'w', pts, color: 'var(--accent)', width: 1.2 }]} x1={tEnd} y0={-1} y1={1} yTicks={[-1, 0, 1]} xLabel="g t" yLabel="W"
        label={fock ? `Inversion for ${n} photons, swapping at ${fmt(2 * Math.sqrt(n + 1))} g.` : `Inversion for a coherent field of mean ${nbar}: collapse and revival.`} />
      <dl style={facts}>
        {fock ? (
          <>
            <Fact label="Swap frequency 2g√(n + 1)">{fmt(2 * Math.sqrt(n + 1))} g</Fact>
            <Fact label="Swap period g t">{fmt(Math.PI / Math.sqrt(n + 1))}</Fact>
          </>
        ) : (
          <>
            <Fact label="Collapse time g t">{fmt(collapseTime(1, nbar))}</Fact>
            <Fact label="Revival 2π√n̄, g t">{fmt(revivalTime(1, nbar), 2)}</Fact>
            <Fact label="Revival peak, g t">{fmt(peak.t, 2)}</Fact>
          </>
        )}
      </dl>
      <SettledReadout text={fock ? `${n} photons: swap frequency ${fmt(2 * Math.sqrt(n + 1))} g.` : `Mean ${nbar} photons: collapse by ${fmt(collapseTime(1, nbar))}, revival peak at ${fmt(peak.t, 2)} over g.`} />
    </div>
  )
}

export default function LightMatterLab({ lesson }) {
  const [mode, setMode] = useState('rabi')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <Choice label="Bench" value={mode} onChange={setMode} options={[
        { value: 'rabi', label: 'Rabi' },
        { value: 'bloch', label: 'Bloch' },
        { value: 'jc', label: 'Jaynes-Cummings' },
      ]} />
      {mode === 'rabi' && <RabiBench />}
      {mode === 'bloch' && <BlochBench />}
      {mode === 'jc' && <JcBench />}
    </div>
  )
}
