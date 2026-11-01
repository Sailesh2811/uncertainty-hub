import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import PsMap from '../chapters/figures/PsMap.jsx'
import { fmt, LEVELS } from '../chapters/figures/psShared.js'
import {
  STATES, makeState, applyLoss, grid, wigner, husimi, quadratureMoments, meanPhotons, purity, tomography,
} from '../../lib/sensing/phaseSpace.js'

/*
 * The Wigner lab for Phase Space and Tomography (QTM 08).
 *
 * States mode: one of seven states, optionally sent through a beam splitter
 * of transmission η, drawn as its Wigner function beside its Husimi Q
 * function, with W(0, 0), the lowest W, the photon number, both quadrature
 * variances and the purity.
 * Tomography mode: seeded homodyne data at a chosen number of phases and
 * shots per phase, rebuilt by maximum likelihood in 12 levels, and scored by
 * fidelity against the truth. The rebuild runs on Run, not on every change.
 *
 * Every number comes from lib/sensing/phaseSpace.js.
 */

const L = 4
const N_GRID = 31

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const maps = { display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }

function Group({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 90 }}>{label}</span>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} style={pill(value === o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

const STATE_OPTIONS = Object.entries(STATES).map(([value, s]) => ({ value, label: s.label }))

function StatesBench() {
  const [key, setKey] = useState('fock1')
  const [eta, setEta] = useState(1)
  const rho = useMemo(() => applyLoss(makeState(key, LEVELS[key]), eta), [key, eta])
  const gw = useMemo(() => grid((x, p) => wigner(rho, x, p), L, N_GRID), [rho])
  const gq = useMemo(() => grid((x, p) => husimi(rho, x, p), L, N_GRID), [rho])
  const w0 = wigner(rho, 0, 0)
  const minW = Math.min(...gw.values.flat())
  const vx = quadratureMoments(rho, 0).variance
  const vp = quadratureMoments(rho, Math.PI / 2).variance

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Group label="State" options={STATE_OPTIONS} value={key} onChange={setKey} />
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
        <span style={{ minWidth: 130 }}>Transmission η</span>
        <input type="range" min={0.5} max={1} step={0.05} value={eta} onChange={(e) => setEta(Number(e.target.value))}
          aria-label="Transmission eta" aria-valuetext={eta.toFixed(2)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
        <span className="font-mono" style={{ minWidth: 44, textAlign: 'right' }}>{eta.toFixed(2)}</span>
      </label>
      <div style={maps}>
        <PsMap g={gw} rem={13} title="Wigner W" label={`Wigner function of ${STATES[key].label} after transmission ${eta.toFixed(2)}.`} />
        <PsMap g={gq} rem={13} title="Husimi Q" label={`Husimi Q function of ${STATES[key].label} after transmission ${eta.toFixed(2)}.`} />
      </div>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Each map is scaled to its own largest value. Accent is positive, grey is negative. Q is never negative.
      </p>
      <dl style={facts}>
        <Fact label="W(0, 0)">{fmt(w0)}</Fact>
        <Fact label="Lowest W">{fmt(minW)}</Fact>
        <Fact label="Mean photons">{fmt(meanPhotons(rho))}</Fact>
        <Fact label="Var(x)">{fmt(vx)}</Fact>
        <Fact label="Var(p)">{fmt(vp)}</Fact>
        <Fact label="Purity">{fmt(purity(rho))}</Fact>
      </dl>
      <SettledReadout text={`${STATES[key].label}, transmission ${eta.toFixed(2)}: W(0, 0) ${fmt(w0)}, lowest W ${fmt(minW)}, purity ${fmt(purity(rho))}.`} />
    </div>
  )
}

const TOMO_STATES = ['fock1', 'coherent', 'squeezed', 'cat'].map((value) => ({ value, label: STATES[value].label }))
const PHASES = [1, 2, 3, 6, 12].map((value) => ({ value, label: String(value) }))
const SHOTS = [100, 1000, 10000].map((value) => ({ value, label: value.toLocaleString('en-US') }))

function TomographyBench() {
  const [key, setKey] = useState('fock1')
  const [phases, setPhases] = useState(6)
  const [shots, setShots] = useState(1000)
  const [seed, setSeed] = useState(1)
  const [result, setResult] = useState(null)
  const truth = useMemo(() => makeState(key), [key])
  const gTrue = useMemo(() => grid((x, p) => wigner(truth, x, p), L, N_GRID), [truth])

  const settings = `${key}|${phases}|${shots}|${seed}`
  const stale = result && result.settings !== settings

  function run() {
    const r = tomography(truth, { phases, perPhase: shots, seed })
    setResult({
      settings,
      fidelity: r.fidelity,
      w0: wigner(r.rho, 0, 0),
      n: meanPhotons(r.rho),
      g: grid((x, p) => wigner(r.rho, x, p), L, N_GRID),
    })
  }

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Group label="State" options={TOMO_STATES} value={key} onChange={setKey} />
      <Group label="Phases" options={PHASES} value={phases} onChange={setPhases} />
      <Group label="Shots per phase" options={SHOTS} value={shots} onChange={setShots} />
      <div style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>Seed</span>
        <span className="font-mono" aria-live="polite">seed {seed}</span>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New seed</button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
      </div>
      <div style={row}>
        <button type="button" className="btn-primary btn-sm" onClick={run}>Run tomography</button>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          Phases are spaced evenly from 0° up to 180°. The rebuild keeps 12 photon levels.
        </span>
      </div>
      <div style={maps}>
        <PsMap g={gTrue} rem={13} title="True W" label={`True Wigner function of ${STATES[key].label}.`} />
        {result && (
          <PsMap g={result.g} rem={13} title="Rebuilt W" label={`Rebuilt Wigner function, fidelity ${fmt(result.fidelity)}.`} />
        )}
      </div>
      {result ? (
        <>
          {stale && <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>Settings changed since this rebuild. Press Run tomography to update it.</p>}
          <dl style={facts}>
            <Fact label="Fidelity">{fmt(result.fidelity)}</Fact>
            <Fact label="Rebuilt W(0, 0)">{fmt(result.w0)}</Fact>
            <Fact label="Rebuilt mean photons">{fmt(result.n)}</Fact>
            <Fact label="Total shots">{(phases * shots).toLocaleString('en-US')}</Fact>
          </dl>
          <SettledReadout text={`Rebuilt with fidelity ${fmt(result.fidelity)}.`} />
        </>
      ) : (
        <p style={{ margin: 0, fontSize: 13 }}>Choose a state, phases and shots, then press Run tomography.</p>
      )}
    </div>
  )
}

export default function WignerLab({ lesson }) {
  const [mode, setMode] = useState('states')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        <button type="button" aria-pressed={mode === 'states'} onClick={() => setMode('states')} style={pill(mode === 'states')}>States</button>
        <button type="button" aria-pressed={mode === 'tomography'} onClick={() => setMode('tomography')} style={pill(mode === 'tomography')}>Tomography</button>
      </div>

      {mode === 'states' ? <StatesBench /> : <TomographyBench />}
    </div>
  )
}
