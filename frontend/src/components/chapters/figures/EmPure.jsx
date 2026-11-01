import { useState } from 'react'
import { partialPair, entanglementEntropy, concurrence, negativity, entanglementOfFormation, deg } from '../../../lib/info/entanglementMeasures.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - four measures of one pure pair.
 *
 * cos(θ/2)|00⟩ + sin(θ/2)|11⟩. The bars are the entanglement entropy E, the
 * concurrence C = sin θ, the negativity N = ½ sin θ and the entanglement of
 * formation, which for a pure pair equals E. All four are 0 at θ = 0 and
 * reach their largest value at θ = 90°, Φ+. They rise at different rates,
 * but they always put two pure states in the same order.
 */

const f3 = (v) => v.toFixed(3)

export default function EmPure() {
  const [t, setT] = useState(60)
  const rho = partialPair(deg(t))
  const p0 = Math.cos(deg(t) / 2) ** 2
  const rows = [
    { k: 'Entanglement entropy E', v: entanglementEntropy(rho) },
    { k: 'Concurrence C', v: concurrence(rho) },
    { k: 'Negativity N', v: negativity(rho) },
    { k: 'Entanglement of formation', v: entanglementOfFormation(rho) },
  ]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>θ</span>
          <input type="range" min="0" max="90" step="5" value={t} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Entangling angle theta" aria-valuetext={`${t} degrees`} />
          <b>{t}°</b>
        </label>
      </div>

      <div className="fig-dm-eigs" role="img" aria-label={rows.map((r) => `${r.k} ${f3(r.v)}`).join(', ')}>
        {rows.map(({ k, v }) => (
          <div key={k} className="fig-dm-eig">
            <span className="fig-dm-eig-key">{k}</span>
            <span className="fig-dm-eig-track">
              <span className="fig-dm-eig-fill" style={{ width: `${Math.min(50, v * 50)}%`, left: '50%' }} />
            </span>
            <b>{f3(v)}</b>
          </div>
        ))}
      </div>

      <p className="fig-dm-readout">
        <span>Schmidt probabilities: <b>{f3(p0)}, {f3(1 - p0)}</b></span>
        <span>Bars run from 0 to 1.</span>
      </p>
      <SettledReadout text={`θ ${t} degrees: entanglement entropy ${f3(rows[0].v)}, concurrence ${f3(rows[1].v)}, negativity ${f3(rows[2].v)}.`} />
    </div>
  )
}
