import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import { axialModes, bestThreshold, chainScaleUm, equilibrium, secularMHz, stabilityQ } from '../chapters/figures/trapMath.js'

// Run a trapped ion processor from its three knobs: the trap, the chain, the
// readout window. Everything the figures showed separately is one budget
// here: how long one shot of an N-ion circuit takes and how often the readout
// is wrong. The transmon design lab asked "what qubit do I get"; this one
// asks "how fast can I run it and how well can I read it".

const YB = 171
const fmtT = (us) => (us >= 1000 ? `${(us / 1000).toFixed(2)} ms` : `${us.toFixed(0)} µs`)

function Row({ label, value, set, min, max, step, unit }) {
  return (
    <label style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, color: 'var(--text-primary)' }}><span>{label}</span><span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{value} {unit}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} aria-label={label} style={{ width: '100%', accentColor: 'var(--accent)' }} />
    </label>
  )
}

export default function IonTrapLab({ lesson }) {
  const [v0, setV0] = useState(200)
  const [rf, setRf] = useState(25)
  const [r0, setR0] = useState(150)
  const [n, setN] = useState(8)
  const [depth, setDepth] = useState(20)
  const [windowUs, setWindowUs] = useState(150)

  const q = stabilityQ(v0, rf, r0, YB)
  const stable = q < 0.908
  const fRad = secularMHz(q, rf)
  // The axial well is set weaker than the radial one so the chain lines up; a
  // fixed 1 MHz axial frequency keeps this lab about the chain, not the DC electrodes.
  const fz = 1
  const u = useMemo(() => equilibrium(n), [n])
  const modes = useMemo(() => axialModes(u), [u])
  const spacing = (u[Math.ceil(n / 2)] - u[Math.floor((n - 1) / 2)]) * chainScaleUm(fz)
  const minGap = Math.min(...modes.slice(1).map((m, i) => m - modes[i])) * fz
  const gateUs = Math.max(20, 1 / minGap) // mode selective gate cannot beat the gap; 20 µs is a fast MS gate
  const { error } = bestThreshold(0.12 * windowUs, 0.004 * windowUs)
  const shotUs = depth * gateUs + windowUs + 500 // cooling and state prep ~0.5 ms per shot
  const linear = fRad > 2 * fz

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="section-heading">
        <p className="section-eyebrow">Ion Trap Lab</p>
        <h3 className="section-title">Trap it, line it up, read it</h3>
        <p className="section-subtitle">Three knobs, one budget: how long a shot takes on an ion processor and how often it reads wrong.</p>
      </div>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Change one knob at a time and read the shot budget on the right." />

      <div className="lab-grid">
        <div className="soft-panel p-4" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p className="section-eyebrow" style={{ margin: 0 }}>1 · The trap</p>
          <Row label="RF amplitude" value={v0} set={setV0} min={50} max={400} step={10} unit="V" />
          <Row label="RF frequency" value={rf} set={setRf} min={10} max={40} step={1} unit="MHz" />
          <Row label="Electrode distance" value={r0} set={setR0} min={80} max={400} step={10} unit="µm" />
          <p className="font-mono" style={{ margin: 0, fontSize: 12, color: stable ? 'var(--accent-strong)' : 'var(--danger)' }}>
            q = {q.toFixed(2)} · {stable ? `trapped, radial ${fRad.toFixed(2)} MHz` : 'unstable: ions are lost'}{stable && !linear ? ' · too soft: the chain will zigzag' : ''}
          </p>
          <p className="section-eyebrow" style={{ margin: '6px 0 0' }}>2 · The chain and the circuit</p>
          <Row label="Ions" value={n} set={setN} min={2} max={32} step={1} unit="" />
          <Row label="Two qubit gates in the circuit" value={depth} set={setDepth} min={1} max={200} step={1} unit="" />
          <p className="section-eyebrow" style={{ margin: '6px 0 0' }}>3 · Readout</p>
          <Row label="Detection window" value={windowUs} set={setWindowUs} min={20} max={800} step={10} unit="µs" />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[
            ['Ion spacing', `${spacing.toFixed(1)} µm`, 'set by the Coulomb repulsion against a 1 MHz axial well'],
            ['Closest mode gap', `${(minGap * 1000).toFixed(0)} kHz`, `${n} ions give ${n} axial modes under a fixed ceiling`],
            ['Two qubit gate time', fmtT(gateUs), gateUs > 20 ? 'the mode gap sets the floor' : 'a fast Mølmer Sørensen gate'],
            ['Readout error', error < 1e-4 ? '<0.01%' : `${(error * 100).toFixed(2)}%`, 'photon counting past the best threshold'],
            ['One shot', fmtT(shotUs), `${depth} gates + readout + 0.5 ms cooling and preparation`],
            ['Shots per second', `${Math.floor(1e6 / shotUs)}`, 'a transmon processor manages tens of thousands'],
          ].map(([k, v, note]) => (
            <div key={k} className="value-card">
              <span className="value-label">{k}</span>
              <p className="font-mono" style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>{v}</p>
              <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>{note}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
