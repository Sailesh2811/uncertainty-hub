import { useMemo, useState } from 'react'
import { CHAIN_LENGTHS, TEMPERATURE_STEPS, crossoverLength, protectionCurve } from './topological.js'

/**
 * Fig. - what the protection is actually worth, once the device has a
 * temperature.
 *
 * Two error channels, drawn on the same log axis so they can be compared.
 * The falling line is the splitting the first figure measured: real, and
 * exponentially suppressed by making the wire longer. The flat line is the
 * thermal one: a quasiparticle crossing the gap flips the wire's fermion
 * parity, and the topology has nothing to say about it. Its height is set by
 * the temperature and not at all by the length.
 *
 * The crossing point is the figure's whole argument. To the left of it,
 * longer wire, better qubit. To the right of it, longer wire, same qubit,
 * more material. Nobody reading only the phrase "exponentially protected"
 * would expect the second half of that sentence to exist.
 */

const W = 340
const H = 170
const PAD_L = 42
const PAD_R = 12
const PAD_T = 14
const PAD_B = 26
const FLOOR = 1e-8
const MU = 1.4

const xPix = (sites) => {
  const lo = CHAIN_LENGTHS[0]
  const hi = CHAIN_LENGTHS.at(-1)
  return PAD_L + ((sites - lo) / (hi - lo)) * (W - PAD_L - PAD_R)
}

const yPix = (value) => {
  const l = Math.log10(Math.max(value, FLOOR))
  return PAD_T + ((0.5 - l) / (0.5 - Math.log10(FLOOR))) * (H - PAD_T - PAD_B)
}

export default function TqcProtection() {
  const [tempIndex, setTempIndex] = useState(2)
  const kT = TEMPERATURE_STEPS[tempIndex]

  const curve = useMemo(() => protectionCurve(MU, kT), [kT])
  const crossover = crossoverLength(curve)
  const floor = curve[0].thermal

  const line = (key) => curve.map((p) => `${xPix(p.sites)},${yPix(p[key])}`).join(' ')

  return (
    <div className="fig12-panel fig-tqc-protect">
      <div className="fig12-chips" role="group" aria-label="Temperature, as kT in units of the hopping">
        {TEMPERATURE_STEPS.map((value, i) => (
          <button
            key={value}
            type="button"
            className={`fig12-chip${i === tempIndex ? ' is-active' : ''}`}
            onClick={() => setTempIndex(i)}
          >
            kT = {value}
          </button>
        ))}
      </div>

      <svg
        className="fig-tqc-protect-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Splitting error and thermal error against wire length, on a logarithmic scale"
      >
        {[1, 1e-2, 1e-4, 1e-6, 1e-8].map((tick) => (
          <g key={tick}>
            <line className="fig12-axis is-faint" x1={PAD_L} y1={yPix(tick)} x2={W - PAD_R} y2={yPix(tick)} />
            <text className="fig12-axis-label" x={PAD_L - 6} y={yPix(tick) + 3} textAnchor="end">
              {tick === 1 ? '1' : `1e${Math.round(Math.log10(tick))}`}
            </text>
          </g>
        ))}

        {crossover !== null && (
          <line className="fig-tqc-protect-mark" x1={xPix(crossover)} y1={PAD_T} x2={xPix(crossover)} y2={H - PAD_B} />
        )}

        <polyline className="fig-tqc-protect-line is-thermal" points={line('thermal')} />
        <polyline className="fig-tqc-protect-line is-split" points={line('splitting')} />

        {curve.map((p) => (
          <circle key={p.sites} className="fig-tqc-protect-dot" cx={xPix(p.sites)} cy={yPix(p.splitting)} r={2.4} />
        ))}

        {CHAIN_LENGTHS.map((sites) => (
          <text key={sites} className="fig12-axis-label" x={xPix(sites)} y={H - 8} textAnchor="middle">{sites}</text>
        ))}
        <text className="fig12-axis-label" x={W - PAD_R} y={H - 8} textAnchor="end">sites</text>
      </svg>

      <p className="fig12-label">
        Wire length along the bottom, error up the side, log scale. The
        falling line is the splitting. The flat line is the thermal floor.
        The upright mark is where they cross.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Thermal floor</dt>
          <dd className="is-bad">{floor.toExponential(2)}</dd>
        </div>
        <div>
          <dt>Length where it takes over</dt>
          <dd className="is-key">{crossover === null ? 'past this sweep' : `${crossover} sites`}</dd>
        </div>
        <div>
          <dt>Total error, longest wire</dt>
          <dd>{curve.at(-1).total.toExponential(2)}</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-warn">
        Past the crossing, adding sites changes nothing measurable. The wire
        is no longer limited by how far apart its end modes are; it is
        limited by how often the surrounding material produces a
        quasiparticle, and that number depends on the temperature and the gap
        and on nothing the designer of the wire can lengthen.
      </p>

      <p className="fig12-verdict is-on">
        Colder moves the floor down and the crossing further right, which is
        why every proposal for this hardware quotes a temperature well below
        the gap. Compare the two controls honestly: length buys exponential
        suppression of one channel only, and temperature is what sets the
        other.
      </p>

      <p className="fig12-note">
        Energies are in units of the hopping, and the wire is held at mu ={' '}
        {MU}, inside the topological phase. The thermal term is the ordinary
        Boltzmann factor exp(-gap / kT) for creating one quasiparticle above
        the gap; the splitting is the same exact diagonalization the first
        figure plots. This is a scaling picture of the two channels, not a
        prediction of a particular device{"'"}s error rate.
      </p>
    </div>
  )
}
