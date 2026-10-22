import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { bestThreshold, blockadeRadiusUm, chainForRadial, chainScaleUm, gateFloorUs, rydbergShiftMHz, secularMHz, stabilityQ } from '../chapters/figures/trapMath.js'

// Run a trapped ion processor from its three knobs: the trap, the chain, the
// readout window. Everything the figures showed separately is one budget
// here: how long one shot of an N-ion circuit takes and how often the readout
// is wrong. The transmon design lab asked "what qubit do I get"; this one
// asks "how fast can I run it and how well can I read it". A fourth panel
// swaps the ion for a neutral atom pair and tests the Rydberg blockade.

const YB = 171
const fmtT = (us) => (us >= 1000 ? `${(us / 1000).toFixed(2)} ms` : `${us.toFixed(0)} µs`)

// The unit as a screen reader should say it: "µm" is read letter by letter.
const SPOKEN_UNIT = { V: 'volts', MHz: 'megahertz', 'µm': 'micrometres', 'µs': 'microseconds' }
const fmtMHz = (f) => (f >= 100 ? f.toFixed(0) : f >= 1 ? f.toFixed(1) : f.toFixed(2))

function Row({ label, value, set, min, max, step, unit }) {
  return (
    <label style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, color: 'var(--text-primary)' }}><span>{label}</span><span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{value} {unit}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} aria-label={label} aria-valuetext={`${value} ${SPOKEN_UNIT[unit] ?? unit}`.trim()} style={{ width: '100%', accentColor: 'var(--accent)' }} />
    </label>
  )
}

const DEFAULTS = { v0: 200, rf: 25, r0: 150, n: 8, depth: 20, windowUs: 150, sepUm: 5, rabiMHz: 5 }

export default function IonTrapLab({ lesson }) {
  const [v0, setV0] = useState(DEFAULTS.v0)
  const [rf, setRf] = useState(DEFAULTS.rf)
  const [r0, setR0] = useState(DEFAULTS.r0)
  const [n, setN] = useState(DEFAULTS.n)
  const [depth, setDepth] = useState(DEFAULTS.depth)
  const [windowUs, setWindowUs] = useState(DEFAULTS.windowUs)
  const [sepUm, setSepUm] = useState(DEFAULTS.sepUm)
  const [rabiMHz, setRabiMHz] = useState(DEFAULTS.rabiMHz)
  const isDefault = v0 === DEFAULTS.v0 && rf === DEFAULTS.rf && r0 === DEFAULTS.r0 && n === DEFAULTS.n && depth === DEFAULTS.depth && windowUs === DEFAULTS.windowUs && sepUm === DEFAULTS.sepUm && rabiMHz === DEFAULTS.rabiMHz
  const reset = () => {
    setV0(DEFAULTS.v0); setRf(DEFAULTS.rf); setR0(DEFAULTS.r0); setN(DEFAULTS.n); setDepth(DEFAULTS.depth); setWindowUs(DEFAULTS.windowUs); setSepUm(DEFAULTS.sepUm); setRabiMHz(DEFAULTS.rabiMHz)
  }

  const q = stabilityQ(v0, rf, r0, YB)
  const stable = q < 0.908
  const fRad = secularMHz(q, rf)
  // The radial frequency comes from the trap. The axial well is weakened as
  // ions are added so the chain stays a straight line (chainForRadial), which
  // keeps the N transverse modes the gates use in one fixed band below it.
  const radial = stable ? fRad : 1
  const chain = chainForRadial(n, radial)
  const { u, axialMHz, minGapMHz: minGap } = chain
  const spacing = (u[Math.ceil(n / 2)] - u[Math.floor((n - 1) / 2)]) * chainScaleUm(axialMHz)
  const gateUs = gateFloorUs(minGap) // a mode selective gate cannot beat the gap; 20 µs is a fast MS gate
  const { error } = bestThreshold(0.12 * windowUs, 0.004 * windowUs)
  const shotUs = depth * gateUs + windowUs + 500 // cooling and state prep ~0.5 ms per shot
  const shift = rydbergShiftMHz(sepUm)
  const radius = blockadeRadiusUm(rabiMHz)
  const blockaded = shift > rabiMHz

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
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Try: lower the electrode distance to 100 µm until the ions are lost, then raise the RF frequency to trap them again.
            </p>
            <button type="button" className="btn-secondary btn-sm" onClick={reset} disabled={isDefault}>Reset</button>
          </div>
          <p className="section-eyebrow" style={{ margin: 0 }}>1 · The trap</p>
          <Row label="RF amplitude" value={v0} set={setV0} min={50} max={400} step={10} unit="V" />
          <Row label="RF frequency" value={rf} set={setRf} min={10} max={40} step={1} unit="MHz" />
          <Row label="Electrode distance" value={r0} set={setR0} min={80} max={400} step={10} unit="µm" />
          <p className="font-mono" style={{ margin: 0, fontSize: 12, color: stable ? 'var(--accent-strong)' : 'var(--danger)' }}>
            q = {q.toFixed(2)} · {stable ? `trapped, radial ${fRad.toFixed(2)} MHz` : 'unstable: ions are lost'}
          </p>
          <p className="section-eyebrow" style={{ margin: '6px 0 0' }}>2 · The chain and the circuit</p>
          <Row label="Ions" value={n} set={setN} min={2} max={32} step={1} unit="" />
          <Row label="Two qubit gates in the circuit" value={depth} set={setDepth} min={1} max={200} step={1} unit="" />
          <p className="section-eyebrow" style={{ margin: '6px 0 0' }}>3 · Readout</p>
          <Row label="Detection window" value={windowUs} set={setWindowUs} min={20} max={800} step={10} unit="µs" />
          <p className="section-eyebrow" style={{ margin: '6px 0 0' }}>4 · A neutral atom pair</p>
          <Row label="Atom separation" value={sepUm} set={setSepUm} min={2} max={15} step={0.5} unit="µm" />
          <Row label="Rydberg Rabi frequency" value={rabiMHz} set={setRabiMHz} min={0.5} max={20} step={0.5} unit="MHz" />
          <p className="font-mono" style={{ margin: 0, fontSize: 12, color: blockaded ? 'var(--accent-strong)' : 'var(--text-muted)' }}>
            shift {fmtMHz(shift)} MHz vs Ω {rabiMHz} MHz · {blockaded ? 'blockaded: a CZ gate is possible' : 'not blockaded: the atoms ignore each other'}
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SettledReadout
            text={stable
              ? `Trapped, q ${q.toFixed(2)}. Gate time ${fmtT(gateUs)}, readout error ${error < 1e-4 ? 'under 0.01 percent' : `${(error * 100).toFixed(2)} percent`}, one shot ${fmtT(shotUs)}.`
              : `Unstable, q ${q.toFixed(2)}: the ions are lost.`}
          />
          {[
            ['Ion spacing', `${spacing.toFixed(1)} µm`, `Coulomb repulsion against a ${axialMHz.toFixed(2)} MHz axial well, weakened to keep ${n} ions in a line`],
            ['Closest mode gap', `${(minGap * 1000).toFixed(0)} kHz`, `${n} transverse modes share one fixed band below the radial frequency`],
            ['Two qubit gate time', fmtT(gateUs), gateUs > 20 ? 'the mode gap sets the floor' : 'a fast Mølmer Sørensen gate'],
            ['Readout error', error < 1e-4 ? '<0.01%' : `${(error * 100).toFixed(2)}%`, 'photon counting past the best threshold'],
            ['One shot', fmtT(shotUs), `${depth} gates + readout + 0.5 ms cooling and preparation`],
            ['Shots per second', `${Math.floor(1e6 / shotUs)}`, 'a transmon processor manages tens of thousands'],
            ['Blockade radius', `${radius.toFixed(1)} µm`, `rubidium 70S at Ω = ${rabiMHz} MHz; the pair at ${sepUm} µm is ${blockaded ? 'inside' : 'outside'}`],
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
