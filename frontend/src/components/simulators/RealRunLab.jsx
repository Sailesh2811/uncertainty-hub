import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import RunBars, { RunLegend } from '../chapters/figures/RunBars.jsx'
import { SNAPSHOT_DEVICES } from '../../lib/quantum/deviceSnapshot.js'
import {
  CIRCUITS, simulateRun, labels, expectedShotTvd, calibrationDate,
} from '../../lib/quantum/readoutMitigation.js'
import { seededRng } from '../../lib/quantum/densityMatrix.js'

/*
 * The real-run lab: what a hardware run returns, and what readout mitigation
 * does to it, on the calibration snapshot.
 *
 * Choose a circuit (Bell pair, three-qubit GHZ, a one-qubit RY(π/3)), a
 * snapshot device and a shot count. The lab places the circuit on the chain
 * bestChain picks, runs it on the app's own noisy simulator with the device's
 * gate and readout errors (seeded, so run 1 is always the same run), and shows
 * the ideal distribution, the raw counts and the mitigated estimate with
 * ±1 standard error bars, the per-qubit confusion matrices, and the total
 * variation distance to ideal before and after mitigation next to the level
 * shot noise alone would give. A real chip is reached from the Sandbox's
 * hardware run panel, not from here.
 *
 * Every number comes from lib/quantum/readoutMitigation.js.
 */

const SHOTS = [256, 1024, 4096, 8192]
const SERIES = [
  { name: 'ideal', color: 'var(--text-muted)', outline: true },
  { name: 'raw counts', color: 'var(--signal)' },
  { name: 'mitigated', color: 'var(--accent)' },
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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: '12px 0 0', fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const fmt = (v) => `${v < -5e-5 ? '−' : ''}${Math.abs(v).toFixed(4)}`
const pct = (x) => `${(x * 100).toFixed(2)}%`

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 80 }}>{label}</span>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} style={pill(value === o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export default function RealRunLab({ lesson }) {
  const [cid, setCid] = useState('bell')
  const [name, setName] = useState('ibm_torino')
  const [shots, setShots] = useState(1024)
  const [seed, setSeed] = useState(1)

  const circuit = CIRCUITS[cid]
  const device = SNAPSHOT_DEVICES.find((d) => d.name === name)
  const n = circuit.numQubits
  const run = useMemo(() => simulateRun(circuit, device, shots, seededRng(seed)), [circuit, device, shots, seed])
  const floor = expectedShotTvd(run.ideal, run.shots)
  const ls = labels(n)
  // Any change to the set-up starts again from run 1, so a guided step's
  // numbers are the ones on screen.
  const choose = (setter) => (v) => { setter(v); setSeed(1) }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the distance to ideal before you run, then read it." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Choice label="Circuit" value={cid} onChange={choose(setCid)}
          options={Object.values(CIRCUITS).map((c) => ({ id: c.id, label: c.label }))} />
        <Choice label="Device" value={name} onChange={choose(setName)}
          options={SNAPSHOT_DEVICES.map((d) => ({ id: d.name, label: d.name }))} />
        <Choice label="Shots" value={shots} onChange={choose(setShots)}
          options={SHOTS.map((s) => ({ id: s, label: s.toLocaleString('en-US') }))} />
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
          Calibration snapshot of {device.name}, {calibrationDate(device)}: saved numbers in realistic ranges, not a live reading.
          The run is the app's noisy simulator with that calibration. To send a circuit to a real chip, use the hardware run panel in the Sandbox.
        </p>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ margin: '0 0 8px' }}>
          Run {seed} on qubits {run.layout.map((q) => `q${q}`).join(', ')}
        </p>
        <RunBars labels={ls}
          series={[
            { ...SERIES[0], values: run.ideal },
            { ...SERIES[1], values: run.raw, errors: run.rawError },
            { ...SERIES[2], values: run.mitigated, errors: run.mitigatedError },
          ]}
          max={n === 1 ? 1 : 0.6}
          title={`${circuit.label} on ${device.name}, ${run.shots} shots: distance to ideal ${run.tvdRaw.toFixed(4)} raw, ${run.tvdMitigated.toFixed(4)} mitigated.`} />
        <RunLegend series={SERIES} />
        <button type="button" className="btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={() => setSeed((s) => s + 1)}>
          Run again
        </button>

        <div style={{ overflowX: 'auto', marginTop: 12 }}>
          <table className="font-mono" style={{ fontSize: 12, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['outcome', 'counts', 'raw', 'mitigated', 'ideal'].map((h) => (
                  <th key={h} scope="col" style={{ textAlign: 'right', padding: '2px 10px', color: 'var(--text-muted)', fontWeight: 400 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ls.map((l, i) => (
                <tr key={l}>
                  <th scope="row" style={{ textAlign: 'right', padding: '2px 10px' }}>{l}</th>
                  <td style={{ textAlign: 'right', padding: '2px 10px' }}>{run.counts[l] || 0}</td>
                  <td style={{ textAlign: 'right', padding: '2px 10px' }}>{fmt(run.raw[i])} ± {run.rawError[i].toFixed(4)}</td>
                  <td style={{ textAlign: 'right', padding: '2px 10px' }}>{fmt(run.mitigated[i])} ± {run.mitigatedError[i].toFixed(4)}</td>
                  <td style={{ textAlign: 'right', padding: '2px 10px' }}>{run.ideal[i].toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ margin: '0 0 8px' }}>Confusion matrix, one per qubit (the full one is their tensor product, {2 ** n} × {2 ** n})</p>
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
          {run.layout.map((phys, q) => {
            const r = run.noise.perQubit[q].readout
            return (
              <table key={phys} className="font-mono" aria-label={`Qubit ${q} on q${phys}`} style={{ fontSize: 12, borderCollapse: 'collapse' }}>
                <caption style={{ textAlign: 'left', color: 'var(--text-muted)', paddingBottom: 4 }}>qubit {q} on q{phys}, readout {pct(r)}</caption>
                <thead>
                  <tr><th /><th scope="col" style={{ padding: '2px 8px', fontWeight: 400 }}>|0⟩</th><th scope="col" style={{ padding: '2px 8px', fontWeight: 400 }}>|1⟩</th></tr>
                </thead>
                <tbody>
                  <tr><th scope="row" style={{ padding: '2px 8px', fontWeight: 400 }}>0</th><td style={{ padding: '2px 8px' }}>{(1 - r).toFixed(4)}</td><td style={{ padding: '2px 8px' }}>{r.toFixed(4)}</td></tr>
                  <tr><th scope="row" style={{ padding: '2px 8px', fontWeight: 400 }}>1</th><td style={{ padding: '2px 8px' }}>{r.toFixed(4)}</td><td style={{ padding: '2px 8px' }}>{(1 - r).toFixed(4)}</td></tr>
                </tbody>
              </table>
            )
          })}
        </div>

        <dl style={facts}>
          <Fact label="TVD to ideal, raw">{run.tvdRaw.toFixed(4)}</Fact>
          <Fact label="TVD to ideal, mitigated">{run.tvdMitigated.toFixed(4)}</Fact>
          <Fact label="Shot noise alone">{floor.toFixed(4)}</Fact>
          <Fact label={`Error bar on ${ls[0]}`}>±{run.rawError[0].toFixed(4)}</Fact>
        </dl>
        <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
          The mitigated distance uses the nearest probability vector, so negative entries are clipped before it is measured.
        </p>
        <SettledReadout text={`${circuit.label} on ${device.name}, run ${seed} of ${run.shots} shots: distance to ideal ${run.tvdRaw.toFixed(4)} raw, ${run.tvdMitigated.toFixed(4)} mitigated, shot noise alone ${floor.toFixed(4)}.`} />
      </div>
    </div>
  )
}
