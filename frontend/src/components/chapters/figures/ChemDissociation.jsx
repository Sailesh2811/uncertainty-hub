import { useMemo, useState } from 'react'
import {
  BOND_LENGTHS,
  CHEMICAL_ACCURACY,
  EQUILIBRIUM_BOHR,
  dissociationCurve,
} from './quantumChemistry.js'

/**
 * Fig. - the whole problem, in one curve.
 *
 * Both lines are computed here, from the basis functions up: the upper one is
 * what a mean-field method gives, the lower one is the exact answer in the
 * same basis. The gap between them is the correlation energy, and it is the
 * quantity every method in this chapter exists to recover.
 *
 * The reason to draw the whole curve rather than one number is that the gap
 * is not constant. At the equilibrium bond length it is about twenty
 * millihartree, which is already more than ten times chemical accuracy. As
 * the bond stretches it grows to nearly three hundred, and the mean-field
 * curve stops even having the right shape. That is the honest picture of
 * where classical chemistry is strong and where it is not.
 */

const W = 350
const H = 190
const PAD_L = 46
const PAD_R = 12
const PAD_T = 14
const PAD_B = 28

const E_TOP = -0.6
const E_BOTTOM = -1.2

const xPix = (r) => {
  const lo = BOND_LENGTHS[0]
  const hi = BOND_LENGTHS.at(-1)
  return PAD_L + ((r - lo) / (hi - lo)) * (W - PAD_L - PAD_R)
}
const yPix = (e) => PAD_T + ((E_TOP - e) / (E_TOP - E_BOTTOM)) * (H - PAD_T - PAD_B)

export default function ChemDissociation() {
  const curve = useMemo(() => dissociationCurve(), [])
  const [pick, setPick] = useState(BOND_LENGTHS.indexOf(EQUILIBRIUM_BOHR))
  const point = curve[pick]

  const line = (key) => curve.map((p) => `${xPix(p.r)},${yPix(p[key])}`).join(' ')
  const band = `${curve.map((p) => `${xPix(p.r)},${yPix(p.hartreeFock)}`).join(' ')} ${[...curve]
    .reverse()
    .map((p) => `${xPix(p.r)},${yPix(p.exact)}`)
    .join(' ')}`

  const multiple = Math.abs(point.correlation) / CHEMICAL_ACCURACY

  return (
    <div className="fig12-panel fig-chem-dissoc">
      <div className="fig12-chips" role="group" aria-label="Bond length, in bohr">
        {[1.0, 1.4, 2.0, 2.8, 4.4, 6.0].map((r) => (
          <button
            key={r}
            type="button"
            className={`fig12-chip${BOND_LENGTHS[pick] === r ? ' is-active' : ''}`}
            onClick={() => setPick(BOND_LENGTHS.indexOf(r))}
          >
            R = {r.toFixed(1)}
          </button>
        ))}
      </div>

      <svg
        className="fig-chem-dissoc-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Hartree-Fock and exact energy of H2 against bond length, with the correlation energy as the gap between them"
      >
        {[-0.7, -0.8, -0.9, -1.0, -1.1].map((e) => (
          <g key={e}>
            <line className="fig12-axis is-faint" x1={PAD_L} y1={yPix(e)} x2={W - PAD_R} y2={yPix(e)} />
            <text className="fig12-axis-label" x={PAD_L - 6} y={yPix(e) + 3} textAnchor="end">{e.toFixed(1)}</text>
          </g>
        ))}

        <polygon className="fig-chem-dissoc-band" points={band} />
        <polyline className="fig-chem-dissoc-line is-hf" points={line('hartreeFock')} />
        <polyline className="fig-chem-dissoc-line is-exact" points={line('exact')} />

        <line
          className="fig-chem-dissoc-mark"
          x1={xPix(point.r)} y1={yPix(point.hartreeFock)}
          x2={xPix(point.r)} y2={yPix(point.exact)}
        />
        <circle className="fig-chem-dissoc-dot" cx={xPix(point.r)} cy={yPix(point.exact)} r={3.2} />

        {[1, 2, 3, 4, 5, 6].map((r) => (
          <text key={r} className="fig12-axis-label" x={xPix(r)} y={H - 10} textAnchor="middle">{r}</text>
        ))}
        <text className="fig12-axis-label" x={W - PAD_R} y={H - 10} textAnchor="end">bohr</text>
        <text className="fig12-axis-label" x={PAD_L - 6} y={PAD_T + 4} textAnchor="end">Ha</text>
      </svg>

      <p className="fig12-label">
        Bond length along the bottom, total energy up the side. The upper line
        is <b>Hartree-Fock</b>, the lower one is <b>exact</b>, and the shaded
        gap between them is the correlation energy.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Hartree-Fock</dt>
          <dd>{point.hartreeFock.toFixed(5)} Ha</dd>
        </div>
        <div>
          <dt>Exact, same basis</dt>
          <dd className="is-key">{point.exact.toFixed(5)} Ha</dd>
        </div>
        <div>
          <dt>Missing energy</dt>
          <dd className="is-bad">{Math.abs(point.correlation).toFixed(5)} Ha</dd>
        </div>
        <div>
          <dt>In units of chemical accuracy</dt>
          <dd className="is-bad">{multiple.toFixed(0)}x too large</dd>
        </div>
        <div>
          <dt>Weight of the second configuration</dt>
          <dd>{(point.doubleWeight * 100).toFixed(1)}%</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-warn">
        Even at the equilibrium bond length, where the mean-field picture is at
        its best, it misses the energy by more than ten times the accuracy
        chemistry needs. Stretch the bond and it gets far worse, because the
        true state stops being one arrangement of electrons and becomes a
        mixture of two. The weight of that second arrangement is in the readout
        above, and watching it climb is watching mean-field theory stop being
        applicable.
      </p>

      <p className="fig12-note">
        Both curves come from the same integrals, computed here from the STO-3G
        basis functions. Neither is fitted and neither is looked up. The exact
        curve flattens near -0.933 Hartree, which is two separated hydrogen
        atoms in this basis, and the mean-field curve does not flatten at all:
        it keeps rising, because forcing both electrons into one shared orbital
        keeps them on top of each other however far apart the nuclei go.
      </p>
    </div>
  )
}
