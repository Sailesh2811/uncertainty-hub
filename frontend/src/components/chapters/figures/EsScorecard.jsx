import { useState } from 'react'
import {
  METALS, RHO_CU, relaxationTime, classicalSpeed, meanFreePath, fermiVelocity, fermiTemperature,
  heatCapacitySommerfeld, LORENZ_CLASSICAL, LORENZ_SOMMERFELD, hallCoefficient,
} from '../../../lib/solid/electrons.js'
import { Chips } from './snShared.jsx'
import { num, sci } from './nlShared.js'

/**
 * Fig. - The Drude model's scorecard against the free electron gas.
 *
 * For copper at 300 K: heat capacity per electron, mean free path, the
 * Lorenz number, and the sign of the Hall coefficient (copper and
 * aluminium). Classical speeds and classical statistics make three of them
 * wrong; the Hall sign of aluminium is wrong in both free-electron pictures
 * and needs band theory.
 */

const n = METALS.Cu.n
const tau = relaxationTime(RHO_CU, n)

const ROWS = [
  {
    key: 'heat',
    label: 'Heat capacity per electron',
    drude: `${num(1.5, 2)} k`,
    sommerfeld: `${num(heatCapacitySommerfeld(300, fermiTemperature(n)), 4)} k`,
    note: 'Measured: about the Sommerfeld value. Electrons add almost nothing to a metal\'s heat capacity at room temperature.',
  },
  {
    key: 'path',
    label: 'Mean free path in copper',
    drude: `${num(meanFreePath(classicalSpeed(300), tau) * 1e9, 1)} nm`,
    sommerfeld: `${num(meanFreePath(fermiVelocity(n), tau) * 1e9, 0)} nm`,
    note: 'Electrons move at the Fermi velocity, not the thermal one, so they travel about a hundred atoms between collisions.',
  },
  {
    key: 'lorenz',
    label: 'Lorenz number κ/(σT)',
    drude: `${sci(LORENZ_CLASSICAL, 2)} W Ω/K²`,
    sommerfeld: `${sci(LORENZ_SOMMERFELD, 2)} W Ω/K²`,
    note: 'Measured for copper near 0 °C: about 2.2 × 10⁻⁸. The classical value is half of it.',
  },
  {
    key: 'hall',
    label: 'Hall coefficient of aluminium',
    drude: `${sci(hallCoefficient(METALS.Al.n), 2)} m³/C`,
    sommerfeld: 'same: negative',
    note: 'Measured: positive. Neither free-electron picture can give a positive sign; band theory explains it as holes.',
  },
]

export default function EsScorecard() {
  const [row, setRow] = useState('heat')
  const r = ROWS.find((x) => x.key === row)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Quantity" options={ROWS.map((x) => ({ value: x.key, label: x.label }))} value={row} onChange={setRow} />
      </div>
      <table className="fig-bell-table" aria-label="Drude against the free electron gas">
        <thead>
          <tr><th scope="col">Quantity</th><th scope="col">Drude (classical)</th><th scope="col">Free electron gas</th></tr>
        </thead>
        <tbody>
          {ROWS.map((x) => (
            <tr key={x.key} style={x.key === row ? { fontWeight: 700 } : undefined}>
              <th scope="row" style={{ fontWeight: 'inherit' }}>{x.label}</th>
              <td data-cell={`${x.key}-drude`}>{x.drude}</td>
              <td data-cell={`${x.key}-sommerfeld`}>{x.sommerfeld}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fig-dm-readout"><span>{r.note}</span></p>
    </div>
  )
}
