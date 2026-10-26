import { useMemo, useState } from 'react'
import { SNAPSHOT_DEVICES } from '../../../lib/quantum/deviceSnapshot.js'
import { CIRCUITS, predictRun, labels, tvd } from '../../../lib/quantum/readoutMitigation.js'
import RunBars, { RunLegend } from './RunBars.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - predicting a run.
 *
 * The ideal distribution of a Bell pair or a three-qubit GHZ state, the
 * prediction for the chosen snapshot device on the chain bestChain picks
 * (depolarizing gate error from the calibration, then readout error), and that
 * prediction with readout mitigated. The prediction is exact: every error
 * branch is enumerated, so no sampling noise enters the figure.
 */

const SERIES = [
  { name: 'ideal', color: 'var(--text-muted)', outline: true },
  { name: 'predicted', color: 'var(--signal)' },
  { name: 'predicted, readout mitigated', color: 'var(--ch-accent)' },
]

export default function RunPrediction() {
  const [name, setName] = useState('ibm_torino')
  const [cid, setCid] = useState('bell')
  const d = SNAPSHOT_DEVICES.find((x) => x.name === name)
  const circuit = CIRCUITS[cid]
  const r = useMemo(() => predictRun(circuit, d), [circuit, d])
  const tPred = tvd(r.predicted, r.ideal)
  const tMit = tvd(r.mitigated, r.ideal)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Circuit">
          {['bell', 'ghz3'].map((k) => (
            <button key={k} type="button" className={`fig-dm-chip${cid === k ? ' is-on' : ''}`} aria-pressed={cid === k} onClick={() => setCid(k)}>
              {CIRCUITS[k].label}
            </button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Device">
          {SNAPSHOT_DEVICES.map((x) => (
            <button key={x.name} type="button" className={`fig-dm-chip${name === x.name ? ' is-on' : ''}`} aria-pressed={name === x.name} onClick={() => setName(x.name)}>
              {x.name}
            </button>
          ))}
        </div>
      </div>

      <RunBars labels={labels(circuit.numQubits)}
        series={[
          { ...SERIES[0], values: r.ideal },
          { ...SERIES[1], values: r.predicted },
          { ...SERIES[2], values: r.mitigated },
        ]}
        max={0.6}
        title={`${circuit.label} on ${d.name} qubits ${r.layout.join(', ')}: predicted P(${labels(circuit.numQubits)[0]}) ${r.predicted[0].toFixed(4)}.`} />
      <RunLegend series={SERIES} />

      <p className="fig-dm-readout">
        <span>qubits <b>{r.layout.join(', ')}</b></span>
        <span>predicted P({labels(circuit.numQubits)[0]}) <b>{r.predicted[0].toFixed(4)}</b>, P({labels(circuit.numQubits)[1]}) <b>{r.predicted[1].toFixed(4)}</b></span>
        <span>TVD to ideal: <b>{tPred.toFixed(4)}</b> predicted, <b>{tMit.toFixed(4)}</b> mitigated</span>
      </p>
      <SettledReadout text={`${circuit.label} on ${d.name}: total variation distance to ideal ${tPred.toFixed(4)} predicted, ${tMit.toFixed(4)} after readout mitigation.`} />
    </div>
  )
}
