import { useState } from 'react'
import { confusion, matVec, calibrationDate } from '../../../lib/quantum/readoutMitigation.js'
import { SNAPSHOT_DEVICES } from '../../../lib/quantum/deviceSnapshot.js'
import RunBars, { RunLegend } from './RunBars.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the confusion matrix.
 *
 * Set the two assignment errors P(1|0) and P(0|1) and the true P(1). The
 * matrix M (columns: prepared, rows: read) maps the true distribution to the
 * measured one. The device chips load the readout error of each snapshot
 * device's best single qubit, which IBM reports as one number per qubit, so
 * both entries take it.
 */

const SERIES = [
  { name: 'true', color: 'var(--text-muted)', outline: true },
  { name: 'measured', color: 'var(--signal)' },
]

export default function RunConfusion() {
  const [p10, setP10] = useState(0.02)
  const [p01, setP01] = useState(0.05)
  const [t1, setT1] = useState(0.5)
  const [source, setSource] = useState(null)
  const M = confusion(p10, p01)
  const measured = matVec(M, [1 - t1, t1])
  const pick = (d) => {
    const r = d.qubit_props[d.chains[1][0]].readout_error
    setP10(r)
    setP01(r)
    setSource(d)
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>P(1|0)</span>
          <input type="range" min="0" max="0.2" step="0.005" value={p10} onChange={(e) => { setP10(Number(e.target.value)); setSource(null) }}
            aria-label="P(1|0)" aria-valuetext={p10.toFixed(3)} />
          <b>{p10.toFixed(3)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>P(0|1)</span>
          <input type="range" min="0" max="0.2" step="0.005" value={p01} onChange={(e) => { setP01(Number(e.target.value)); setSource(null) }}
            aria-label="P(0|1)" aria-valuetext={p01.toFixed(3)} />
          <b>{p01.toFixed(3)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>true P(1)</span>
          <input type="range" min="0" max="1" step="0.05" value={t1} onChange={(e) => setT1(Number(e.target.value))}
            aria-label="True P(1)" aria-valuetext={t1.toFixed(2)} />
          <b>{t1.toFixed(2)}</b>
        </label>
        <div className="fig-dm-row" role="group" aria-label="Load a snapshot qubit">
          {SNAPSHOT_DEVICES.map((d) => (
            <button key={d.name} type="button" className={`fig-dm-chip${source === d ? ' is-on' : ''}`} aria-pressed={source === d} onClick={() => pick(d)}>
              {d.name} q{d.chains[1][0]}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'center' }}>
        <div className="fig-dm-grid">
          <p className="fig-dm-grid-title">M (read ← prepared)</p>
          <table>
            <thead><tr><th /><th scope="col">|0⟩</th><th scope="col">|1⟩</th></tr></thead>
            <tbody>
              <tr><th scope="row">0</th><td>{M[0][0].toFixed(3)}</td><td>{M[0][1].toFixed(3)}</td></tr>
              <tr><th scope="row">1</th><td>{M[1][0].toFixed(3)}</td><td>{M[1][1].toFixed(3)}</td></tr>
            </tbody>
          </table>
        </div>
        <div style={{ flex: '1 1 200px', minWidth: 0 }}>
          <RunBars labels={['0', '1']} series={[{ ...SERIES[0], values: [1 - t1, t1] }, { ...SERIES[1], values: measured }]} max={1}
            title={`True P(1) ${t1.toFixed(2)} is read as ${measured[1].toFixed(3)}.`} height={130} />
          <RunLegend series={SERIES} />
        </div>
      </div>

      <p className="fig-dm-readout">
        <span>measured P(1): <b>{measured[1].toFixed(3)}</b></span>
        {source && <span>snapshot {source.name}, calibrated {calibrationDate(source)}</span>}
      </p>
      <SettledReadout text={`P of 1 given 0 is ${p10.toFixed(3)}, P of 0 given 1 is ${p01.toFixed(3)}. True P(1) ${t1.toFixed(2)} is read as ${measured[1].toFixed(3)}.`} />
    </div>
  )
}
