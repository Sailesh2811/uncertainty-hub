import { useState } from 'react'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'
import { svgStyle, scales, path } from './deShared.js'
import { poisson, inversion, collapseEnvelope, revivalTime, fmt } from '../../../lib/optics/lightMatter.js'

/**
 * Fig. collapse and revival. An atom starts excited in a coherent field of
 * mean photon number n̄, on resonance. The inversion W(t) = Σ p_n
 * cos(2g√(n + 1) t), time in units of 1/g, to 1.4 times the revival time
 * 2π√n̄/g. The dashed curve is the Gaussian envelope of the collapse; the
 * cyan line marks 2π√n̄/g.
 */

const W = 300
const H = 160
const NBARS = [4, 16, 36]

export default function LmRevival() {
  const [nbar, setNbar] = useState(16)
  const tr = revivalTime(1, nbar)
  const tEnd = 1.4 * tr
  const weights = poisson(nbar)
  const s = scales({ W, H, x0: 0, x1: tEnd, y0: -1, y1: 1 })
  return (
    <div className="fig-dm-panel">
      <Chips label="Mean photon number" options={NBARS.map((v) => ({ value: v, label: `n̄ = ${v}` }))} value={nbar} onChange={setNbar} />
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Atomic inversion against time for a coherent field with mean photon number ${nbar}. It collapses within a few units of 1 over g and revives near ${fmt(tr, 1)} over g.`}>
        <Axes s={s} xTicks={[0, Math.round(tr / 2), Math.round(tr)]} yTicks={[-1, 0, 1]} fmtY={(t) => (t < 0 ? `−${-t}` : String(t))} xLabel="g t" yLabel="W" y0Line={0} />
        <path d={path((t) => collapseEnvelope(t, 1, nbar), 0, Math.min(tEnd, 6), s.sx, s.sy, 100)} fill="none" stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <path d={path((t) => inversion(t, 1, weights), 0, tEnd, s.sx, s.sy, 900)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.2" />
        <line x1={s.sx(tr)} y1={s.top} x2={s.sx(tr)} y2={s.bottom} stroke="var(--signal)" strokeWidth="0.8" />
      </svg>
      <p className="fig-dm-readout">
        <span>Revival 2π√n̄/g: <b>{fmt(tr, 2)} / g</b></span>
      </p>
      <SettledReadout text={`Mean photon number ${nbar}: revival near ${fmt(tr, 2)} over g.`} />
    </div>
  )
}
