import { useState } from 'react'
import { METALS, fermiEnergy, fermiDirac, dosShape, kT } from '../../../lib/solid/electrons.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num, whole } from './nlShared.js'

/**
 * Fig. - Density of states and its occupation.
 *
 * g(E) for a free electron gas in one, two and three dimensions (shape only,
 * E in units of E_F), and the occupied part g(E) f(E) at temperature T for
 * copper's E_F. At room temperature the Fermi-Dirac step is smeared over a
 * few kT, a sliver of the band; only at tens of thousands of kelvin does the
 * smearing become visible.
 */

const DIMS = [{ value: 1, label: '1D' }, { value: 2, label: '2D' }, { value: 3, label: '3D' }]
const TEMPS = [300, 3000, 30000]
const W = 280
const H = 160

export default function EsDos() {
  const [d, setD] = useState(3)
  const [T, setT] = useState(300)
  const EF = fermiEnergy(METALS.Cu.n)
  const top = d === 1 ? 3 : 1.6
  const s = scales({ W, H, padL: 24, padR: 8, padT: 8, padB: 26, x0: 0, x1: 1.6, y0: 0, y1: top })
  const g = (x) => Math.min(dosShape(x, d), top)
  const filled = (x) => g(x) * fermiDirac(x * EF, EF, T)
  let area = `M${s.sx(0)} ${s.sy(0)}`
  for (let i = 1; i <= 240; i += 1) {
    const x = (1.6 * i) / 240
    area += `L${s.sx(x).toFixed(1)} ${s.sy(filled(x)).toFixed(1)}`
  }
  area += `L${s.sx(1.6)} ${s.sy(0)}Z`
  const width = (4 * kT(T)) / EF

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Dimension" options={DIMS} value={d} onChange={setD} />
        <Chips label="Temperature" options={TEMPS.map((t) => ({ value: t, label: `${whole(t)} K` }))} value={T} onChange={setT} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Density of states in ${d} dimensions, filled up to the Fermi energy at ${T} kelvin.`}>
        <Axes s={s} xTicks={[0, 0.5, 1, 1.5]} yTicks={[0]} xLabel="E / EF" yLabel="g(E)" />
        <path d={area} fill="var(--ch-accent)" fillOpacity="0.25" stroke="none" />
        <path d={path(g, 0.002, 1.6, s.sx, s.sy, 240)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.4" />
        <line x1={s.sx(1)} y1={s.top} x2={s.sx(1)} y2={s.bottom} stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <text x={s.sx(1) + 3} y={s.top + 8} fontSize="8" fill="var(--text-secondary)">EF</text>
      </svg>
      <p className="fig-dm-readout">
        <span>kT = <b>{num(kT(T), 3)}</b> eV</span>
        <span>Width of the step, 4kT, as a share of E<sub>F</sub>: <b>{num(width * 100, 1)}%</b></span>
      </p>
    </div>
  )
}
