import { useState } from 'react'
import { SNAPSHOT_DEVICES } from '../../../lib/quantum/deviceSnapshot.js'
import { calibrationDate } from '../../../lib/quantum/readoutMitigation.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - reading a calibration.
 *
 * One snapshot device at a time: its medians over every qubit and coupler,
 * then the chain bestChain picks for one, two or three qubits, with each
 * chosen qubit's T1, T2, one-qubit gate error and readout error, and the
 * two-qubit error of each coupler in the chain. A readout error above one and a half times
 * the device median is marked, because the chain is chosen on gate error and
 * can include a poor reader.
 */

const pct = (x) => `${(x * 100).toFixed(2)}%`

export default function RunCalibration() {
  const [name, setName] = useState('ibm_fez')
  const [n, setN] = useState(3)
  const d = SNAPSHOT_DEVICES.find((x) => x.name === name)
  const chain = d.chains[n]
  const s = d.summary
  const links = chain.slice(1).map((q, i) => d.couplers.find((c) => c.pair.includes(q) && c.pair.includes(chain[i])))
  const weak = chain.filter((q) => d.qubit_props[q].readout_error > 1.5 * s.readout)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Device">
          {SNAPSHOT_DEVICES.map((x) => (
            <button key={x.name} type="button" className={`fig-dm-chip${name === x.name ? ' is-on' : ''}`} aria-pressed={name === x.name} onClick={() => setName(x.name)}>
              {x.name}
            </button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Qubits in the chain">
          {[1, 2, 3].map((k) => (
            <button key={k} type="button" className={`fig-dm-chip${n === k ? ' is-on' : ''}`} aria-pressed={n === k} onClick={() => setN(k)}>
              {k} {k === 1 ? 'qubit' : 'qubits'}
            </button>
          ))}
        </div>
      </div>

      <p className="fig-dm-note">
        {d.name}, {d.family} {d.revision}, {d.qubits} qubits. Snapshot calibrated {calibrationDate(d)}. Medians: T1 <b>{s.t1} µs</b>,
        T2 <b>{s.t2} µs</b>, one-qubit error <b>{pct(s.sx)}</b>, two-qubit error <b>{pct(s.twoQubit)}</b>, readout <b>{pct(s.readout)}</b>
        {' '}(worst qubit {pct(s.worstReadout)}).
      </p>

      <div className="fig-dm-grid" style={{ overflowX: 'auto' }}>
        <p className="fig-dm-grid-title">Chain chosen by bestChain: {chain.map((q) => `q${q}`).join(', ')}</p>
        <table>
          <thead>
            <tr><th scope="col">qubit</th><th scope="col">T1 µs</th><th scope="col">T2 µs</th><th scope="col">1q error</th><th scope="col">readout</th></tr>
          </thead>
          <tbody>
            {chain.map((q) => {
              const p = d.qubit_props[q]
              const bad = weak.includes(q)
              return (
                <tr key={q}>
                  <th scope="row">q{q}</th>
                  <td>{p.t1_us}</td>
                  <td>{p.t2_us}</td>
                  <td>{pct(p.sx_error)}</td>
                  <td style={bad ? { color: 'var(--warning)', fontWeight: 600 } : undefined}>{pct(p.readout_error)}{bad ? ' (weak)' : ''}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <p className="fig-dm-readout">
        {links.length
          ? links.map((c) => <span key={c.pair.join('-')}>{c.gate.toUpperCase()} q{c.pair[0]} to q{c.pair[1]}: <b>{pct(c.error)}</b></span>)
          : <span>One qubit: chosen on readout plus one-qubit error.</span>}
      </p>
      <SettledReadout text={`${d.name}, ${n} qubits: chain ${chain.join(', ')}.${weak.length ? ` Qubit ${weak.join(', ')} reads poorly.` : ''}`} />
    </div>
  )
}
