import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import CrPlane from '../chapters/figures/CrPlane.jsx'
import { LATTICE_OPTIONS, STRUCTURE_OPTIONS, fix } from '../chapters/figures/crShared.js'
import {
  lattice2DReport, latticePoints, MATERIALS, STRUCTURE_NAMES, CU_KALPHA, MO_KALPHA, powderPattern, visibleLines,
  aFromPeak, ewald2D, laueAngle10,
} from '../../lib/solid/crystal.js'

/*
 * The crystal lab: the Crystal Structure lesson on three benches.
 *
 * Lattice: any of the five plane lattices, with its Wigner-Seitz cell, its
 * reciprocal lattice and its first Brillouin zone, side by side.
 * Diffraction: a cubic crystal's powder pattern with copper or molybdenum
 * Kα X-rays: which families reflect, where, and which are missing.
 * Ewald: the Laue condition drawn as a circle in k-space for a square
 * lattice.
 *
 * Every number comes from lib/solid/crystal.js.
 */

const MODES = [['lattice', 'Lattice'], ['diffraction', 'Diffraction'], ['ewald', 'Ewald']]
const WAVES = [[CU_KALPHA, 'Cu Kα'], [MO_KALPHA, 'Mo Kα']]
// The lab sits outside a chapter, where --ch-accent is not defined.
const ACC = 'var(--accent)'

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
const note = { margin: 0, fontSize: 12, color: 'var(--text-muted)' }

function Pills({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 110 }}>{label}</span>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => onChange(v)} style={pill(value === v)}>{l}</button>
      ))}
    </div>
  )
}

function Dial({ label, value, min, max, step, onChange, show = String }) {
  return (
    <label style={{ ...row, fontSize: 13 }}>
      <span style={{ minWidth: 150 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={show(value)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 60, textAlign: 'right' }}>{show(value)}</span>
    </label>
  )
}

function LatticeBench() {
  const [type, setType] = useState('square')
  const [ratio, setRatio] = useState(1.5)
  const [gamma, setGamma] = useState(70)
  const r = lattice2DReport(type, { a: 1, ratio, gamma })
  const real = latticePoints(r.a1, r.a2, 3.4).map((x) => x.p)
  const recip = latticePoints(r.b1, r.b2, 20).map((x) => [...x.p, 2.6, 'var(--signal)'])
  const name = LATTICE_OPTIONS.find((o) => o.value === type).label

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Pills label="Lattice" options={LATTICE_OPTIONS.map((o) => [o.value, o.label])} value={type} onChange={setType} />
      <Dial label="Side ratio b/a" value={ratio} min={1.1} max={2} step={0.1} onChange={setRatio} show={(v) => fix(v, 1)} />
      <Dial label="Angle γ (oblique)" value={gamma} min={60} max={85} step={1} onChange={setGamma} show={(v) => `${v}°`} />
      <p style={note}>The side ratio applies to the rectangular, centred and oblique lattices, the angle to the oblique one; a = 1 throughout.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(10rem, 1fr))', gap: 10 }}>
        <CrPlane R={2.6} rem={13} title="Real space" points={real} polygons={[{ pts: r.ws, fill: ACC, stroke: ACC }]}
          vectors={[{ to: r.a1, label: 'a1', colour: ACC }, { to: r.a2, label: 'a2', colour: ACC }]} label={`${name} lattice with its Wigner-Seitz cell.`} />
        <CrPlane R={15} rem={13} title="k-space" points={recip} polygons={[{ pts: r.bz, fill: ACC, stroke: ACC }]}
          vectors={[{ to: r.b1, label: 'b1', colour: ACC }, { to: r.b2, label: 'b2', colour: ACC }]} label={`Its reciprocal lattice with the first Brillouin zone.`} />
      </div>
      <dl style={facts}>
        <Fact label="Primitive cell area">{fix(r.area, 3)}</Fact>
        <Fact label="Wigner-Seitz sides">{r.wsSides}</Fact>
        <Fact label="Brillouin zone area">{fix(r.bzArea)}</Fact>
        <Fact label="Brillouin zone sides">{r.bzSides}</Fact>
        <Fact label="Cell area × zone area">{fix(r.area * r.bzArea)}</Fact>
      </dl>
      <SettledReadout text={`${name}: cell area ${fix(r.area, 3)}, Wigner-Seitz sides ${r.wsSides}, zone area ${fix(r.bzArea)}.`} />
    </div>
  )
}

function DiffractionBench() {
  const [mat, setMat] = useState('copper')
  const [structure, setStructure] = useState(MATERIALS.copper.structure)
  const [lambda, setLambda] = useState(CU_KALPHA)
  const a = MATERIALS[mat].a
  const choose = (k) => { setMat(k); setStructure(MATERIALS[k].structure) }
  const lines = visibleLines(structure, a, lambda)
  const first = lines[0]
  const missing = powderPattern(structure, a, lambda).filter((x) => !x.allowed && x.s < first.s).map((x) => x.label)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Pills label="Material" options={Object.entries(MATERIALS).map(([k, m]) => [k, m.label])} value={mat} onChange={choose} />
      <Pills label="Structure" options={STRUCTURE_OPTIONS.map((o) => [o.value, o.label])} value={structure} onChange={setStructure} />
      <Pills label="X-rays" options={WAVES} value={lambda} onChange={setLambda} />
      <p style={note}>
        {MATERIALS[mat].label}: a = {a} Å, λ = {lambda} Å. Changing the structure keeps a, to show what each lattice would give.
        Heights use a simplified model (equal point atoms, a generic fall-off with angle), so only the positions and the missing lines are exact.
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table aria-label="Powder lines" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)', textAlign: 'right' }}>
              <th scope="col" style={{ textAlign: 'left', padding: '4px 8px' }}>Planes</th>
              <th scope="col" style={{ padding: '4px 8px' }}>d (Å)</th>
              <th scope="col" style={{ padding: '4px 8px' }}>2θ</th>
              <th scope="col" style={{ padding: '4px 8px' }}>Height</th>
            </tr>
          </thead>
          <tbody>
            {lines.slice(0, 8).map((x) => (
              <tr key={x.label} style={{ borderTop: '1px solid var(--border)', textAlign: 'right' }} className="font-mono">
                <th scope="row" style={{ textAlign: 'left', padding: '4px 8px', fontWeight: 400 }}>{x.label}</th>
                <td style={{ padding: '4px 8px' }}>{fix(x.d, 3)}</td>
                <td style={{ padding: '4px 8px' }}>{fix(x.twoTheta)}°</td>
                <td style={{ padding: '4px 8px' }}>{fix(x.I, 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl style={facts}>
        <Fact label="First line">{first.label}</Fact>
        <Fact label="First line at 2θ">{fix(first.twoTheta)}°</Fact>
        <Fact label="Missing before it">{missing.length ? missing.join(', ') : 'none'}</Fact>
        <Fact label="Lines below 150°">{lines.length}</Fact>
        <Fact label="a from the first line">{fix(aFromPeak(first.twoTheta, lambda, ...first.hkl), 3)} Å</Fact>
      </dl>
      <SettledReadout text={`${MATERIALS[mat].label} as ${STRUCTURE_NAMES[structure]}: first line ${first.label} at ${fix(first.twoTheta)} degrees, ${lines.length} lines.`} />
    </div>
  )
}

function EwaldBench() {
  const [a, setA] = useState(3)
  const [lambda, setLambda] = useState(CU_KALPHA)
  const [phi, setPhi] = useState(100)
  const e = ewald2D(a, lambda, phi, { range: 4, tol: 0.005 })
  const target = laueAngle10(a, lambda)
  const R = Math.max(7.5, 2.2 * e.kmag)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Dial label="Lattice spacing a" value={a} min={2} max={5} step={0.1} onChange={setA} show={(v) => `${fix(v, 1)} Å`} />
      <Pills label="X-rays" options={WAVES} value={lambda} onChange={setLambda} />
      <Dial label="Incidence angle" value={phi} min={90} max={180} step={0.01} onChange={setPhi} show={(v) => `${fix(v, 2)}°`} />
      <CrPlane R={R} rem={16} points={e.points.map((p) => [...p.G, p.hit ? 4.5 : 2.2, p.hit ? 'var(--signal)' : undefined])}
        label={`Ewald circle at ${fix(phi, 2)} degrees: ${e.hits.length} reflections.`}>
        {(sx, sy, k) => (
          <g>
            <circle cx={sx(e.centre[0])} cy={sy(e.centre[1])} r={e.kmag * k} fill="none" stroke={ACC} />
            <line x1={sx(e.centre[0])} y1={sy(e.centre[1])} x2={sx(0)} y2={sy(0)} stroke={ACC} strokeWidth="1.6" />
          </g>
        )}
      </CrPlane>
      <dl style={facts}>
        <Fact label="|k| = 2π/λ">{fix(e.kmag, 3)} Å⁻¹</Fact>
        <Fact label="Point spacing 2π/a">{fix(e.b, 3)} Å⁻¹</Fact>
        <Fact label="Angle that meets (1, 0)">{target === null ? 'never' : `${fix(target, 2)}°`}</Fact>
        <Fact label="Reflections">{e.hits.length ? e.hits.map((h) => `(${h.h}, ${h.l})`).join(', ') : 'none'}</Fact>
      </dl>
      <SettledReadout text={`a ${fix(a, 1)}, angle ${fix(phi, 2)}: ${e.hits.length ? 'reflection' : 'no reflection'}.`} />
    </div>
  )
}

export default function CrystalLab({ lesson }) {
  const [mode, setMode] = useState('lattice')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <Pills label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'lattice' && <LatticeBench />}
      {mode === 'diffraction' && <DiffractionBench />}
      {mode === 'ewald' && <EwaldBench />}
    </div>
  )
}
