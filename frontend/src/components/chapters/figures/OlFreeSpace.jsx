import { useState } from 'react'
import { freeSpaceLink, fibreLoss, crossover, GROUND } from '../../../lib/comm/links.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { num, db, metres } from './olShared.js'

/**
 * Fig. - free space against fibre.
 *
 * The ground link: 1550 nm, a beam with a 5 cm waist, a receiving telescope
 * of 5 cm radius, and no air loss, against fibre at 0.2 dB/km. Distance runs
 * on a logarithmic axis from 1 to 1000 km. The free-space loss is all
 * geometry: the beam grows wider than the receiver, and in the far field the
 * captured fraction falls as 1/L², 20 dB per tenfold distance. Fibre loss
 * grows in proportion to L instead, so the two curves cross, near 124 km.
 */

const W = 300
const H = 160
const lx = (km) => Math.log10(km)

export default function OlFreeSpace() {
  const [logL, setLogL] = useState(1)
  const L = 10 ** logL
  const fs = freeSpaceLink({ ...GROUND, atmDbPerKm: 0, rangeKm: L })
  const fib = fibreLoss(L)
  const x = crossover(GROUND)
  const s = scales({ W, H, padL: 30, x0: 0, x1: 3, y0: 0, y1: 80 })
  const curveOf = (f) => {
    let d = ''
    for (let i = 0; i <= 120; i += 1) {
      const e = (3 * i) / 120
      d += `${i ? 'L' : 'M'}${s.sx(e).toFixed(1)} ${s.sy(Math.min(80, f(10 ** e))).toFixed(1)}`
    }
    return d
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Range" value={logL} min={0} max={3} step={0.05} onChange={setLogL} aria="Range, log scale" show={(v) => `${num(10 ** v, 10 ** v < 10 ? 1 : 0)} km`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`At ${num(L, 0)} kilometres the free-space link loses ${db(fs.totalDb)} and fibre ${db(fib)}.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3]} yTicks={[0, 20, 40, 60, 80]} xLabel="range (km)" yLabel="loss (dB)" fmtX={(v) => num(10 ** v, 0)} fmtY={(v) => String(v)} />
        <path d={curveOf((km) => fibreLoss(km))} fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />
        <path d={curveOf((km) => freeSpaceLink({ ...GROUND, atmDbPerKm: 0, rangeKm: km }).totalDb)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <line x1={s.sx(lx(x))} y1={s.top} x2={s.sx(lx(x))} y2={s.bottom} stroke="var(--border-strong)" strokeDasharray="3 3" />
        <text x={s.sx(lx(x)) + 3} y={s.top + 8} fontSize="7" fill="var(--text-muted)">cross at {num(x, 0)} km</text>
        <text x={s.sx(2.6)} y={s.sy(Math.min(80, fibreLoss(400))) - 4} fontSize="7" textAnchor="end" fill="var(--text-secondary)">fibre</text>
        <text x={s.sx(2.95)} y={s.sy(freeSpaceLink({ ...GROUND, atmDbPerKm: 0, rangeKm: 900 }).totalDb) + 10} fontSize="7" textAnchor="end" fill="var(--text-secondary)">free space</text>
        <line x1={s.sx(logL)} y1={s.top} x2={s.sx(logL)} y2={s.bottom} stroke="var(--signal)" strokeWidth="1" />
      </svg>
      <p className="fig-dm-readout">
        <span>Beam radius there: <b>{metres(fs.w)}</b></span>
        <span>Free space: <b>{db(fs.totalDb)}</b></span>
        <span>Fibre: <b>{db(fib)}</b></span>
      </p>
    </div>
  )
}
