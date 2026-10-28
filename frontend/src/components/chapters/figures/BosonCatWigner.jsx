import { useMemo, useState } from 'react'
import { psiCoherent, psiCat, wigner } from '../../../lib/quantum/bosonic.js'
import BosonWignerMap from './BosonWignerMap.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. 3: the Wigner function of a coherent state and of the two cats.
 * A coherent state is one positive blob at x = √2 α. A cat is two blobs plus
 * fringes between them; the value at the origin is +1/π for the even cat and
 * −1/π for the odd one, which is the parity read off the picture.
 */

const STATES = [
  { id: 'coh', label: 'Coherent |α⟩' },
  { id: 'even', label: 'Even cat |C+⟩' },
  { id: 'odd', label: 'Odd cat |C−⟩' },
]

export default function BosonCatWigner() {
  const [state, setState] = useState('even')
  const [nbar, setNbar] = useState(4)
  const grid = useMemo(() => {
    const a = Math.sqrt(nbar)
    const psi = state === 'coh' ? psiCoherent(a) : psiCat(a, state === 'even' ? 1 : -1)
    return wigner(psi, { L: 5, n: 20 })
  }, [state, nbar])
  const w0 = grid.W[20][20]
  const name = STATES.find((s) => s.id === state).label
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="State">
          {STATES.map((s) => (
            <button key={s.id} type="button" className={`fig-dm-chip${state === s.id ? ' is-on' : ''}`} aria-pressed={state === s.id} onClick={() => setState(s.id)}>{s.label}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>|α|²</span>
          <input type="range" min="0.5" max="6" step="0.5" value={nbar} onChange={(e) => setNbar(Number(e.target.value))}
            aria-label="Mean photon number |α|²" aria-valuetext={String(nbar)} />
          <b>{nbar}</b>
        </label>
      </div>
      <BosonWignerMap grid={grid} label={`Wigner function of the ${name} with |α|² ${nbar}. Value at the origin ${w0.toFixed(3)}.`} />
      <p className="fig-dm-readout">
        <span>W(0, 0) = <b>{w0.toFixed(3)}</b></span>
        <span>Most negative W <b>{Math.min(0, grid.min).toFixed(3)}</b></span>
        <span>blobs at x = ±<b>{(Math.SQRT2 * Math.sqrt(nbar)).toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`${name}, |α|² ${nbar}: W at the origin ${w0.toFixed(3)}.`} />
    </div>
  )
}
