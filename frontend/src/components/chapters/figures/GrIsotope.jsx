import { useMemo, useState } from 'react'
import { DOT_BOX, SI29_NATURAL, spinsInBox, dephasingGain } from '../../../lib/materials/growth.js'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'
import { num, whole } from './nlShared.js'
import { rng } from './grShared.js'

/**
 * Fig. - The spin bath under a silicon qubit.
 *
 * A top view of the 20 × 20 × 5 nm box an electron in a silicon quantum dot
 * spreads over, about 99,880 silicon atoms. Each dot stands for ten ²⁹Si
 * nuclei, the only stable silicon isotope with a nuclear spin. Natural
 * silicon has 4.685% of them, about 4,680 in the box; purified silicon at
 * 800 ppm has 80, and at 50 ppm 5. Fewer spins means a quieter magnetic
 * environment, and T2* grows as one over the square root of the
 * concentration.
 */

const GRADES = [
  { value: SI29_NATURAL, label: 'Natural, 4.685%' },
  { value: 800e-6, label: '800 ppm' },
  { value: 50e-6, label: '50 ppm' },
]
const W = 220
const H = 220

export default function GrIsotope() {
  const [c, setC] = useState(SI29_NATURAL)
  const n = spinsInBox(DOT_BOX, c)
  const dots = useMemo(() => {
    const r = rng(29)
    return Array.from({ length: Math.round(n / 10) }, () => [16 + r() * (W - 32), 16 + r() * (H - 32)])
  }, [n])
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Silicon" options={GRADES} value={c} onChange={setC} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(15)} role="img" aria-label={`About ${whole(n)} silicon 29 nuclei in the dot.`}>
        <rect x={12} y={12} width={W - 24} height={H - 24} fill="none" stroke="var(--border-strong)" />
        <ellipse cx={W / 2} cy={H / 2} rx={W / 3.2} ry={H / 3.2} fill="var(--ch-accent, var(--accent))" fillOpacity="0.12" />
        {dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill="var(--text-secondary)" />)}
      </svg>
      <p className="fig-dm-readout">
        <span>²⁹Si nuclei in the dot: <b>{whole(n)}</b></span>
        <span>T2* gain over natural: <b>{num(dephasingGain(c), 2)}×</b></span>
      </p>
    </div>
  )
}
