import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import PhChainView from '../chapters/figures/PhChainView.jsx'
import {
  monoOmega, groupVelocity, displacement, diatomicOmega, diatomicMode, diatomicPattern, zoneEdge,
  ringCheck, debyeFraction, einsteinFraction, debyeT3Fraction, molar, R_GAS, DEBYE_TEMPERATURES,
} from '../../lib/solid/phonons.js'
import { svgStyle, scales } from '../chapters/figures/deShared.js'
import Axes from '../chapters/figures/DeAxes.jsx'
import { num, sci, curve, relativeText } from '../chapters/figures/phShared.js'

/*
 * The phonon lab: Phonons on three benches.
 *
 * Chain: a monatomic chain, or a diatomic one with M1 from 1 to 4 times M2.
 * Choose a branch, a wavevector k and a phase ωt; read ω, the group velocity,
 * the gap and how the two atoms of a cell move, and see six to twelve atoms.
 *
 * Ring: a ring of N cells. The allowed k are marked on the dispersion curve,
 * and the ring's dynamical matrix is diagonalised to check every frequency.
 *
 * Heat capacity: five materials with Debye temperatures from Kittel's table,
 * the Debye or the Einstein model (with θE = θD), and a temperature; read
 * the heat capacity as a fraction of 3R, per mole, and the T³ law.
 *
 * Units: C = M2 = a = 1, so ω is in units of √(C/M2). Every number comes from
 * lib/solid/phonons.js.
 */

const MODES = [['chain', 'Chain'], ['ring', 'Ring'], ['heat', 'Heat capacity']]
const CHAINS = [['mono', 'Monatomic'], ['diatomic', 'Diatomic']]
const BRANCHES = [['acoustic', 'Acoustic'], ['optical', 'Optical']]
const SIZES = [4, 8, 16, 32].map((n) => [n, `N = ${n}`])
const MODELS = [['debye', 'Debye'], ['einstein', 'Einstein']]
const TEMPS = [4, 20, 77, 150, 300, 600].map((t) => [t, `${t} K`])
const MATERIALS = Object.entries(DEBYE_TEMPERATURES).map(([k, v]) => [k, v.label])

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
      <span className="font-mono" style={{ minWidth: 64, textAlign: 'right' }}>{show(value)}</span>
    </label>
  )
}

/** Group velocity of a diatomic branch, by a central difference. */
function diatomicGroup(k, branch, p) {
  const h = 1e-5
  const lo = Math.max(0, k - h)
  const hi = Math.min(Math.PI, k + h)
  return (diatomicOmega(hi, p)[branch] - diatomicOmega(lo, p)[branch]) / (hi - lo)
}

function ChainBench() {
  const [chain, setChain] = useState('mono')
  const [m1, setM1] = useState(2)
  const [branch, setBranch] = useState('acoustic')
  const [kk, setKk] = useState(0.5)
  const [phase, setPhase] = useState(0)
  const mono = chain === 'mono'
  const p = { C: 1, M1: m1, M2: 1, a: 1 }
  const k = kk * Math.PI
  const w = mono ? monoOmega(k) : diatomicOmega(k, p)[branch]
  const vg = mono ? (kk > 0 ? groupVelocity(k) : 1) : diatomicGroup(k, branch, p)
  const t = w > 0 ? ((phase * Math.PI) / 180) / w : 0
  const atoms = mono
    ? Array.from({ length: 12 }, (_, n) => ({ x: n, kind: 1, d: displacement(n, k, { omega: w, t }) }))
    : diatomicPattern(k, branch, { ...p, cells: 6, t })
  const z = zoneEdge(p)
  const s = scales({ W: 300, H: 140, x0: 0, x1: 1, y0: 0, y1: mono ? 2.2 : Math.max(2.2, Math.sqrt(2 * (1 / m1 + 1)) * 1.1) })

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Chain" options={CHAINS} value={chain} onChange={setChain} />
      {!mono && <Choice label="Branch" options={BRANCHES} value={branch} onChange={setBranch} />}
      {!mono && <Slider label="M1/M2" value={m1} min={1} max={4} step={0.5} onChange={setM1} show={(v) => num(v, 1)} />}
      <Slider label="k" value={kk} min={0} max={1} step={0.05} onChange={setKk} show={(v) => `${num(v, 2)}π/a`} />
      <Slider label="Phase ωt" value={phase} min={0} max={345} step={15} onChange={setPhase} show={(v) => `${v}°`} />
      <svg viewBox="0 0 300 140" style={svgStyle(20)} role="img" aria-label={`Dispersion with the chosen mode at k = ${num(kk, 2)} pi over a, frequency ${num(w)}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 1, 2]} xLabel="k (π/a)" yLabel="ω" fmtX={(v) => num(v, 1)} fmtY={(v) => num(v, 0)} />
        {mono ? (
          <path d={curve((x) => monoOmega(x * Math.PI), 0, 1, s.sx, s.sy)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="2" />
        ) : (
          <>
            <path d={curve((x) => diatomicOmega(x * Math.PI, p).acoustic, 0, 1, s.sx, s.sy)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="2" />
            <path d={curve((x) => diatomicOmega(x * Math.PI, p).optical, 0, 1, s.sx, s.sy)} fill="none" stroke="var(--text-primary)" strokeWidth="2" />
          </>
        )}
        <circle cx={s.sx(kk)} cy={s.sy(w)} r="4" fill="var(--signal)" />
      </svg>
      <PhChainView atoms={atoms} radii={{ 1: mono ? 6 : 4 + 2 * Math.min(m1, 3), 2: 6 }} label={`The atoms of the chosen mode at phase ${phase} degrees.`} />
      <dl style={facts}>
        <Fact id="omega" label="ω">{num(w)}</Fact>
        <Fact id="vg" label="Group velocity">{num(vg)}</Fact>
        {!mono && <Fact id="gap" label="Gap at the zone edge">{z.gap < 1e-9 ? 'closed' : `${num(z.low)} to ${num(z.high)}`}</Fact>}
        {!mono && <Fact id="motion" label="Atom 2 against atom 1">{relativeText(diatomicMode(k, branch, p))}</Fact>}
      </dl>
      <SettledReadout text={`${mono ? 'Monatomic' : `Diatomic ${branch}`} chain at k = ${num(kk, 2)} pi over a: frequency ${num(w)}, group velocity ${num(vg)}.`} />
    </div>
  )
}

function RingBench() {
  const [N, setN] = useState(8)
  const [chain, setChain] = useState('mono')
  const r = useMemo(() => ringCheck(N, chain), [N, chain])
  const s = scales({ W: 300, H: 140, x0: -1, x1: 1, y0: 0, y1: 2.2 })
  const lowest = Math.min(...r.dots.map((d) => d.w).filter((w) => w > 1e-9))
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Ring size" options={SIZES} value={N} onChange={setN} />
      <Choice label="Chain" options={CHAINS} value={chain} onChange={setChain} />
      <svg viewBox="0 0 300 140" style={svgStyle(20)} role="img" aria-label={`The ${r.modes} modes of a ring of ${N} cells.`}>
        <Axes s={s} xTicks={[-1, 0, 1]} yTicks={[0, 1, 2]} xLabel="k (π/a)" yLabel="ω" fmtX={(v) => num(v, 0)} fmtY={(v) => num(v, 0)} />
        {r.dots.map((d, i) => <circle key={i} cx={s.sx(d.k / Math.PI)} cy={s.sy(d.w)} r="2.5" fill="var(--ch-accent, var(--accent))" />)}
      </svg>
      <dl style={facts}>
        <Fact id="perbranch" label="Allowed k per branch">{N}</Fact>
        <Fact id="modes" label="Modes">{r.modes}</Fact>
        <Fact id="lowest" label="Lowest nonzero ω">{num(lowest)}</Fact>
        <Fact id="check" label="Matrix against formula">{r.maxDiff < 1e-6 ? 'agree to below 10⁻⁶' : `differ by ${sci(r.maxDiff)}`}</Fact>
      </dl>
      <SettledReadout text={`Ring of ${N} cells: ${r.modes} modes, lowest nonzero frequency ${num(lowest)}.`} />
    </div>
  )
}

function HeatBench() {
  const [mat, setMat] = useState('copper')
  const [model, setModel] = useState('debye')
  const [T, setT] = useState(300)
  const theta = DEBYE_TEMPERATURES[mat].theta
  const frac = model === 'debye' ? debyeFraction(T, theta) : einsteinFraction(T, theta)
  const t3 = debyeT3Fraction(T, theta)
  const s = scales({ W: 300, H: 140, x0: 0, x1: 600, y0: 0, y1: 1.1 })
  const f = model === 'debye' ? (x) => debyeFraction(x, theta) : (x) => einsteinFraction(x, theta)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Material" options={MATERIALS} value={mat} onChange={setMat} />
      <Choice label="Model" options={MODELS} value={model} onChange={setModel} />
      <Choice label="Temperature" options={TEMPS} value={T} onChange={setT} />
      <svg viewBox="0 0 300 140" style={svgStyle(20)} role="img" aria-label={`Heat capacity of ${DEBYE_TEMPERATURES[mat].label} against temperature in the ${model} model.`}>
        <Axes s={s} xTicks={[0, 300, 600]} yTicks={[0, 0.5, 1]} xLabel="T (K)" yLabel="C / 3R" fmtX={(v) => String(v)} fmtY={(v) => num(v, 1)} />
        <line x1={s.left} y1={s.sy(1)} x2={s.right} y2={s.sy(1)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <path d={curve(f, 1, 600, s.sx, s.sy, 150)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="2" />
        <circle cx={s.sx(T)} cy={s.sy(frac)} r="4" fill="var(--signal)" />
      </svg>
      <dl style={facts}>
        <Fact id="theta" label="θ">{theta} K</Fact>
        <Fact id="ratio" label="T/θ">{num(T / theta, 3)}</Fact>
        <Fact id="fraction" label="C / 3R">{frac < 1e-3 ? sci(frac, 1) : num(frac, 4)}</Fact>
        <Fact id="molar" label="C per mole">{`${molar(frac) < 0.01 ? sci(molar(frac), 1) : num(molar(frac), T / theta < 0.2 ? 3 : 1)} J/(mol K)`}</Fact>
        <Fact id="t3" label="T³ law">{T / theta < 0.2 ? `${molar(t3) < 0.01 ? sci(molar(t3), 1) : num(molar(t3), 3)} J/(mol K)` : 'not valid this warm'}</Fact>
        <Fact id="dp" label="Dulong-Petit 3R">{`${num(3 * R_GAS, 2)} J/(mol K)`}</Fact>
      </dl>
      <SettledReadout text={`${DEBYE_TEMPERATURES[mat].label} at ${T} K, ${model} model: ${num(frac, 4)} of 3R.`} />
    </div>
  )
}

export default function PhononLab({ lesson }) {
  const [mode, setMode] = useState('chain')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number on the bench." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'chain' && <ChainBench />}
      {mode === 'ring' && <RingBench />}
      {mode === 'heat' && <HeatBench />}
    </div>
  )
}
