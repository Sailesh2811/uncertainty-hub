import { useState } from 'react'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - why the vacuum does not click.
 *
 * A detector that absorbs photons responds to ⟨a†a⟩ = n̄, the normally
 * ordered product. The other order, ⟨aa†⟩ = n̄ + 1, is never zero: if a
 * detector responded to it, the vacuum would make it click. Four states, two
 * bars each.
 */

const STATES = [
  { value: 'vacuum', label: 'Vacuum', nbar: 0 },
  { value: 'coherent', label: 'Coherent, n̄ = 1', nbar: 1 },
  { value: 'fock', label: 'One photon', nbar: 1 },
  { value: 'thermal', label: 'Thermal, n̄ = 2', nbar: 2 },
]

const MAX = 3

export default function QdOrdering() {
  const [id, setId] = useState('vacuum')
  const s = STATES.find((x) => x.value === id)
  const rows = [
    { k: '⟨a†a⟩, absorption: what a detector sees', v: s.nbar },
    { k: '⟨aa†⟩, the other order', v: s.nbar + 1 },
  ]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Input state" options={STATES} value={id} onChange={setId} />
      </div>

      <div className="fig-dm-eigs" role="img" aria-label={rows.map((r) => `${r.k}: ${r.v}`).join('. ')}>
        {rows.map(({ k, v }) => (
          <div key={k} className="fig-dm-eig">
            <span className="fig-dm-eig-key">{k}</span>
            <span className="fig-dm-eig-track">
              <span className="fig-dm-eig-fill" style={{ width: `${(50 * v) / MAX}%`, left: '50%' }} />
            </span>
            <b>{v}</b>
          </div>
        ))}
      </div>

      <p className="fig-dm-readout">
        <span>Count rate is proportional to <b>{s.nbar}</b></span>
        <span>{s.nbar === 0 ? 'No clicks: the vacuum has nothing to absorb.' : 'Clicks in proportion to the mean photon number.'}</span>
      </p>
      <SettledReadout text={`${s.label}: normally ordered ${s.nbar}, other order ${s.nbar + 1}.`} />
    </div>
  )
}
