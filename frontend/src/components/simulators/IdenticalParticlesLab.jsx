import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import IpHeatMap from '../chapters/figures/IpHeatMap.jsx'
import {
  KINDS, KIND_NAMES, OCC_NAMES, jointDensity, rmsSeparation, sameHalf, exchangeTerm, exists, occupation,
  overlap, coincidence,
} from '../../lib/qm/identicalParticles.js'

/*
 * The identical particles lab: the Identical Particles lesson in one bench.
 *
 * Box mode: two particles in levels a and b of a box of width 1, as
 * distinguishable particles, bosons or fermions. The map is |ψ(x1, x2)|²;
 * the table compares the rms separation and the chance both are in the same
 * half for all three kinds. Occupation mode: the Bose-Einstein, Fermi-Dirac
 * and Maxwell-Boltzmann laws at one u = (E − μ)/kT. Hong-Ou-Mandel mode:
 * one particle in each input of a 50:50 beam splitter, with a delay and a
 * polarisation angle, and the coincidence probability.
 *
 * Every number comes from lib/qm/identicalParticles.js.
 */

const LEVELS = [1, 2, 3, 4]
const HOM_KINDS = [
  { k: 'boson', name: 'Photons' },
  { k: 'fermion', name: 'Fermions' },
  { k: 'dist', name: 'Distinguishable' },
]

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const cell = { padding: '4px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }
const clean = (v) => (Math.abs(v) < 5e-10 ? 0 : v)
const f3 = (v) => (v == null ? '·' : clean(v).toFixed(3))

function Chips({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 90 }}>{label}</span>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} style={pill(value === o.value)}>{o.name}</button>
      ))}
    </div>
  )
}

function Dial({ label, value, min, max, step, onChange, aria, unit = '', digits = 1 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value.toFixed(digits)}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 44, textAlign: 'right' }}>{value.toFixed(digits)}{unit}</span>
    </label>
  )
}

function BoxBench() {
  const [a, setA] = useState(1)
  const [b, setB] = useState(2)
  const [kind, setKind] = useState('boson')
  const ok = exists(a, b, kind)
  const levelOpts = LEVELS.map((n) => ({ value: n, name: String(n) }))

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Chips label="Level a" options={levelOpts} value={a} onChange={setA} />
        <Chips label="Level b" options={levelOpts} value={b} onChange={setB} />
        <Chips label="Particle type" options={KINDS.map((k) => ({ value: k, name: KIND_NAMES[k] }))} value={kind} onChange={setKind} />
      </div>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <IpHeatMap density={(x1, x2) => jointDensity(a, b, kind, x1, x2)} n={40} rem={18}
          label={`${KIND_NAMES[kind]} in levels ${a} and ${b}.${ok ? '' : ' This state does not exist.'}`} />
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          |ψ(x1, x2)|² for one particle in level {a} and one in level {b}. Darker means more likely; the dashed line is x1 = x2.
          {ok ? '' : ' Two fermions cannot share a level, so there is no state to draw.'}
        </p>
        <dl style={facts}>
          <Fact label="rms separation">{f3(rmsSeparation(a, b, kind))}</Fact>
          <Fact label="Exchange term">{exchangeTerm(a, b).toFixed(4)}</Fact>
          <Fact label="Both in the same half">{f3(sameHalf(a, b, kind))}</Fact>
          <Fact label="|ψ|² at (0.25, 0.75)">{ok ? clean(jointDensity(a, b, kind, 0.25, 0.75)).toFixed(2) : '·'}</Fact>
        </dl>
        <div style={{ overflowX: 'auto' }}>
          <table aria-label="Comparison of the three kinds" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
            <thead>
              <tr style={{ color: 'var(--text-muted)' }}>
                <th scope="col" style={{ ...cell, textAlign: 'left' }}>Kind</th>
                <th scope="col" style={cell}>Separation (rms)</th>
                <th scope="col" style={cell}>Same half</th>
              </tr>
            </thead>
            <tbody>
              {KINDS.map((k) => (
                <tr key={k} data-kind={k} style={{ borderTop: '1px solid var(--border)' }}>
                  <th scope="row" style={{ ...cell, textAlign: 'left' }}>{KIND_NAMES[k]}</th>
                  <td style={cell}>{f3(rmsSeparation(a, b, k))}</td>
                  <td style={cell}>{f3(sameHalf(a, b, k))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SettledReadout text={`${KIND_NAMES[kind]} in levels ${a} and ${b}: ${ok ? `rms separation ${f3(rmsSeparation(a, b, kind))}` : 'no such state'}.`} />
      </div>
    </>
  )
}

function OccupationBench() {
  const [u, setU] = useState(1)
  const laws = ['be', 'fd', 'mb']
  return (
    <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Dial label="u = (E − μ)/kT" value={u} min={0.1} max={4} step={0.1} onChange={(x) => setU(Math.round(x * 10) / 10)} aria="u, the energy above mu in units of kT" />
      <dl style={facts}>
        {laws.map((l) => <Fact key={l} label={OCC_NAMES[l]}>{occupation(u, l).toFixed(3)}</Fact>)}
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Mean number of particles in one state. Bose-Einstein 1/(eᵘ − 1), Fermi-Dirac 1/(eᵘ + 1), Maxwell-Boltzmann e⁻ᵘ.
      </p>
      <SettledReadout text={`u ${u.toFixed(1)}: ${laws.map((l) => `${OCC_NAMES[l]} ${occupation(u, l).toFixed(3)}`).join(', ')}.`} />
    </div>
  )
}

function HomBench() {
  const [kind, setKind] = useState('boson')
  const [tau, setTau] = useState(0)
  const [theta, setTheta] = useState(0)
  const M = overlap({ tau, thetaDeg: theta })
  const pc = coincidence({ M, kind })
  return (
    <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Chips label="Particles" options={HOM_KINDS.map(({ k, name }) => ({ value: k, name }))} value={kind} onChange={setKind} />
      <Dial label="Delay τ/τc" value={tau} min={-3} max={3} step={0.1} onChange={(x) => setTau(Math.round(x * 10) / 10)} aria="Delay tau in units of tau c" />
      <Dial label="Polarisation angle θ" value={theta} min={0} max={90} step={5} unit="°" digits={0} onChange={setTheta} aria="Angle theta between the polarisations" />
      <dl style={facts}>
        <Fact label="Overlap M">{M.toFixed(3)}</Fact>
        <Fact label="Coincidence probability">{f3(pc)}</Fact>
        <Fact label="Both at one output">{f3(1 - pc)}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        One particle enters each input of a 50:50 beam splitter. Coincidence means one at each output. The overlap is exp(−(τ/τc)²)cos²θ.
      </p>
      <SettledReadout text={`${HOM_KINDS.find((h) => h.k === kind).name}, delay ${tau.toFixed(1)}, angle ${theta} degrees: coincidence probability ${f3(pc)}.`} />
    </div>
  )
}

export default function IdenticalParticlesLab({ lesson }) {
  const [mode, setMode] = useState('box')
  const MODES = [['box', 'Box'], ['occ', 'Occupation'], ['hom', 'Hong-Ou-Mandel']]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        {MODES.map(([k, name]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} style={pill(mode === k)}>{name}</button>
        ))}
      </div>

      {mode === 'box' && <BoxBench />}
      {mode === 'occ' && <OccupationBench />}
      {mode === 'hom' && <HomBench />}
    </div>
  )
}
