import { useState } from 'react'
import { meanPhotons } from '../../../lib/solid/phonons.js'
import { Chips } from './snShared.jsx'
import { sci } from './phShared.js'

/** Occupations too small for a double underflow to 0; say so rather than print 0. */
const show = (v) => (v === 0 ? 'below 10⁻³⁰⁰' : sci(v))

/**
 * Fig. - how many thermal phonons a mode holds.
 *
 * The Bose-Einstein occupation n̄ = 1/(e^(hf/kT) − 1) for two kinds of
 * phonon: a 5 GHz mode (the frequency of a superconducting qubit) and a
 * 5 THz mode near the top of a real crystal's band, at four temperatures.
 */

const TEMPS = [
  { value: 0.02, label: '20 mK' },
  { value: 4, label: '4 K' },
  { value: 77, label: '77 K' },
  { value: 300, label: '300 K' },
]
const MODES = [
  { f: 5e9, label: '5 GHz, a qubit-frequency phonon' },
  { f: 5e12, label: '5 THz, near the top of the band' },
]

export default function PhOccupation() {
  const [T, setT] = useState(0.02)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Temperature" options={TEMPS} value={T} onChange={setT} />
      </div>
      <table className="fig-bell-table" aria-label="Mean number of thermal phonons per mode">
        <thead>
          <tr><th scope="col">Mode</th>{TEMPS.map((t) => <th scope="col" key={t.value}>{t.label}</th>)}</tr>
        </thead>
        <tbody>
          {MODES.map((m) => (
            <tr key={m.f}>
              <th scope="row">{m.label}</th>
              {TEMPS.map((t) => (
                <td key={t.value} style={{ fontWeight: t.value === T ? 700 : 400 }}>{show(meanPhotons(m.f, t.value))}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fig-dm-readout">
        {MODES.map((m) => <span key={m.f}>{m.label.split(',')[0]} at the chosen T: <b>{show(meanPhotons(m.f, T))}</b></span>)}
      </p>
    </div>
  )
}
