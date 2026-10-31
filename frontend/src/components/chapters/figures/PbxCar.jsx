import { useState } from 'react'
import { heraldingRates } from '../../../lib/lab/photons.js'
import { svgStyle, logScale } from './snScales.js'
import { Chips, Pow10 } from './snShared.jsx'
import { PUMPS, num, sci, whole } from './pbxShared.js'

/**
 * Fig. - True coincidences and accidentals against pump power.
 *
 * Both on a log scale per second. True coincidences grow in proportion to
 * the pump (one pair per pump photon converted); accidentals grow as the
 * product of the two singles, so as the pump squared. Their ratio, the
 * coincidence-to-accidental ratio CAR, therefore falls as 1/pump: about 500
 * at 10 mW and 50 at 100 mW for this source.
 */

const W = 300
const H = 190
const left = 34
const right = W - 12
const top = 10
const bottom = H - 28
const P0 = 0.5
const P1 = 200
const Y0 = 1e-1
const Y1 = 1e7
const sx = logScale(P0, P1, left, right)
const sy = logScale(Y0, Y1, bottom, top)

const pumps = Array.from({ length: 41 }, (_, i) => P0 * (P1 / P0) ** (i / 40))
const curve = (f) => pumps.map((p, i) => `${i ? 'L' : 'M'}${sx(p).toFixed(1)} ${sy(f(heraldingRates(p))).toFixed(1)}`).join('')

export default function PbxCar() {
  const [pump, setPump] = useState(10)
  const r = heraldingRates(pump)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Pump power" options={PUMPS.map((v) => ({ value: v, label: `${v} mW` }))} value={pump} onChange={setPump} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`At ${pump} mW: ${whole(r.trueC)} true coincidences and ${num(r.acc, 1)} accidentals per second, CAR ${whole(r.car)}.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[-1, 1, 3, 5, 7].map((e) => <Pow10 key={e} x={left - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
        {[1, 10, 100].map((v) => <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>)}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">pump power (mW)</text>
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">counts per second</text>
        <path d={curve((x) => x.trueC)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <path d={curve((x) => x.acc)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.2" strokeDasharray="4 2" />
        <text x={sx(2)} y={sy(heraldingRates(2).trueC) - 5} fontSize="7" fill="var(--ch-accent, var(--accent))">true coincidences</text>
        <text x={sx(20)} y={sy(heraldingRates(20).acc) + 12} fontSize="7" fill="var(--text-secondary)">accidentals</text>
        <line x1={sx(pump)} y1={sy(r.trueC)} x2={sx(pump)} y2={sy(r.acc)} stroke="var(--border-strong)" />
        <circle cx={sx(pump)} cy={sy(r.trueC)} r="2.5" fill="var(--ch-accent, var(--accent))" />
        <circle cx={sx(pump)} cy={sy(r.acc)} r="2.5" fill="var(--text-secondary)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Pairs: <b>{sci(r.R, 2)}</b> per second</span>
        <span>True coincidences: <b>{whole(r.trueC)}</b></span>
        <span>Accidentals: <b>{num(r.acc, 1)}</b></span>
        <span>CAR: <b>{whole(r.car)}</b></span>
      </p>
    </div>
  )
}
