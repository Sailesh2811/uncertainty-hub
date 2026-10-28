import { useState } from 'react'
import { bellMeasurement, fusionWithLoss, chainSuccess, FUSION_SUCCESS, FUSION_BOOSTED } from '../../../lib/quantum/photonics.js'
import { tenTo } from './fieldAxes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a fusion is a Bell measurement made with splitters and counters.
 *
 * The table is computed: two dual-rail qubits (modes a0, a1, b0, b1), a 50:50
 * splitter on a0 and b0 and another on a1 and b1, then photon counters. For
 * each Bell state it lists which detection patterns it can produce; Ψ+ and Ψ−
 * each have patterns no other state gives, while Φ+ and Φ− put both photons
 * in one counter and cannot be told apart. Below, the per-photon transmission
 * η sets how often both photons even arrive.
 */

const BELL = bellMeasurement()
const NAMES = ['Φ+', 'Φ−', 'Ψ+', 'Ψ−']
const label = (p) => p.join('')
const sci = (v) => {
  const e = Math.floor(Math.log10(v))
  return e >= -2 ? v.toFixed(3) : `${(v / 10 ** e).toFixed(1)} × ${tenTo(e)}`
}

export default function PhotFusion() {
  const [eta, setEta] = useState(0.9)
  const [boosted, setBoosted] = useState(false)
  const pf = boosted ? FUSION_BOOSTED : FUSION_SUCCESS
  const f = fusionWithLoss(eta, pf)
  // One row per detection pattern and one column per Bell state: eight rows
  // by four columns fits a phone, where eight pattern columns had to scroll.
  const rows = BELL.patterns.map((p, j) => ({ p, j })).filter(({ j }) => NAMES.some((nm) => BELL.table[nm][j] > 1e-12))

  return (
    <div className="fig-dm-panel">
      <div className="fig-nm-recap" style={{ maxWidth: '24rem', marginInline: 'auto', width: '100%' }}>
        <table>
          <thead>
            <tr>
              <th scope="col">Counts</th>
              {NAMES.map((nm) => <th key={nm} scope="col">{nm}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ p, j }) => (
              <tr key={label(p)}>
                <th scope="row">{label(p)}</th>
                {NAMES.map((nm) => {
                  const v = BELL.table[nm][j]
                  const unique = BELL.identifies[j] === nm
                  return <td key={nm} style={unique ? { color: 'var(--text-primary)', fontWeight: 600 } : undefined}>{v > 1e-12 ? v.toFixed(2) : '·'}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fig-dm-note">Each row is a pattern of photon counts in a0′, a1′, b0′, b1′, the four outputs. Bold entries identify the state.
 Average success over the four states: <b>{BELL.success.toFixed(2)}</b>.</p>

      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Transmission η</span>
          <input type="range" min="0.5" max="1" step="0.01" value={eta} onChange={(e) => setEta(Number(e.target.value))}
            aria-label="Per photon transmission eta" aria-valuetext={eta.toFixed(2)} />
          <b>{eta.toFixed(2)}</b>
        </label>
        <div className="fig-dm-row" role="group" aria-label="Fusion type">
          <button type="button" className={`fig-dm-chip${!boosted ? ' is-on' : ''}`} aria-pressed={!boosted} onClick={() => setBoosted(false)}>Plain, 1/2</button>
          <button type="button" className={`fig-dm-chip${boosted ? ' is-on' : ''}`} aria-pressed={boosted} onClick={() => setBoosted(true)}>Boosted, 3/4</button>
        </div>
      </div>
      <p className="fig-dm-readout">
        <span>Both photons arrive, η²: <b>{f.bothArrive.toFixed(3)}</b></span>
        <span>Fusion succeeds: <b>{f.success.toFixed(3)}</b></span>
        <span>Ten fusions in a row: <b>{sci(chainSuccess(10, eta, pf))}</b></span>
      </p>
      <SettledReadout text={`Transmission ${eta.toFixed(2)}: a fusion succeeds with probability ${f.success.toFixed(3)}.`} />
    </div>
  )
}
