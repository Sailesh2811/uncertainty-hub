import { useMemo, useState } from 'react'
import { kitaevOpenEnergies, kitaevLowest, kitaevTopological } from '../../../lib/materials/topology.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { sci } from './nlShared.js'

/**
 * Fig. - The Kitaev chain's two phases.
 *
 * The quasiparticle energies of an open Kitaev chain of 20 sites, t = Δ = 1,
 * against the chemical potential μ. For |μ| < 2 one energy stays pinned at
 * zero: the pair of Majorana end modes. Past μ = 2 it lifts off and joins the
 * bulk.
 */

const MUS = [0, 1, 1.9, 2.5]
const N = 20
const GRID = Array.from({ length: 31 }, (_, i) => i * 0.1)

export default function TmKitaev() {
  const [mu, setMu] = useState(1)
  const data = useMemo(() => GRID.map((x) => ({ mu: x, E: kitaevOpenEnergies(N, x) })), [])
  const low = useMemo(() => kitaevLowest(N, mu), [mu])
  const s = scales({ W: 260, H: 160, padL: 26, padR: 10, padT: 10, padB: 28, x0: 0, x1: 3, y0: 0, y1: 5.2 })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Chemical potential" options={MUS.map((x) => ({ value: x, label: `μ = ${x}` }))} value={mu} onChange={setMu} />
      </div>
      <svg viewBox="0 0 260 160" style={svgStyle(19)} role="img" aria-label={`Kitaev chain energies against the chemical potential; at ${mu} the lowest is ${sci(low, 2)}.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3]} yTicks={[0, 2, 4]} xLabel="μ" yLabel="E" />
        <line x1={s.sx(2)} y1={s.top} x2={s.sx(2)} y2={s.bottom} stroke="var(--border-strong)" strokeDasharray="4 3" />
        {data.flatMap((d) => d.E.map((e, i) => (
          <circle key={`${d.mu}-${i}`} cx={s.sx(d.mu)} cy={s.sy(e)} r={i === 0 ? 2.4 : 1.2}
            fill={i === 0 ? 'var(--ch-accent, var(--accent))' : 'var(--text-secondary)'} />
        )))}
        <line x1={s.sx(mu)} y1={s.top} x2={s.sx(mu)} y2={s.bottom} stroke="var(--text-secondary)" strokeDasharray="2 3" />
      </svg>
      <p className="fig-dm-readout">
        <span>Lowest energy: <b>{low < 1e-12 ? '0' : sci(low, 2)}</b></span>
        <span>Phase: <b>{kitaevTopological(mu) ? 'topological, Majorana end modes' : 'trivial, no end modes'}</b></span>
      </p>
    </div>
  )
}
