import { useState } from 'react'
import { roundTime, linkSuccess, linkWait, pairWait } from '../../../lib/qcomm/memories.js'
import { svgStyle, logScale, lin } from './snScales.js'
import { Chips, Pow10 } from './snShared.jsx'
import { time, num } from './qmShared.js'

/**
 * Fig. - How long a repeater memory must wait.
 *
 * Expected time until two neighbouring elementary links have both
 * heralded, against the link length L0 from 20 to 200 km, on a log axis.
 * Solid: one mode at a time; dashed: 100 modes tried at once. η0 = 0.5,
 * fibre loss 0.2 dB/km, one photon over half the link. At 100 km a round
 * takes 0.5 ms, an attempt succeeds with p = 0.05, and the pair needs
 * 14.9 ms on average; 100 modes bring it to 0.506 ms.
 */

const W = 280
const H = 180
const LENGTHS = [50, 100, 150, 200]
const ETA0 = 0.5

export default function QmWait() {
  const [L, setL] = useState(100)
  const left = 30
  const right = W - 40
  const top = 8
  const bottom = H - 26
  const sx = lin(20, 200, left, right)
  const sy = logScale(1e-4, 1, bottom, top)
  const curve = (M) => {
    let d = ''
    for (let v = 20; v <= 200; v += 2) d += `${v === 20 ? 'M' : 'L'}${sx(v).toFixed(1)} ${sy(Math.min(1, pairWait(v, ETA0, M))).toFixed(1)}`
    return d
  }
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Link length" options={LENGTHS.map((v) => ({ value: v, label: `${v} km` }))} value={L} onChange={setL} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At ${L} km the pair of links needs ${time(pairWait(L, ETA0))} with one mode and ${time(pairWait(L, ETA0, 100))} with 100 modes.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[-4, -3, -2, -1, 0].map((e) => <Pow10 key={e} x={left - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">wait (s)</text>
        {[20, 50, 100, 150, 200].map((v) => (
          <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">link length L0 (km)</text>
        <path d={curve(1)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <path d={curve(100)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x={right + 3} y={sy(Math.min(1, pairWait(200, ETA0))) + 3} fontSize="7" fill="var(--ch-accent, var(--accent))">1 mode</text>
        <text x={right + 3} y={sy(pairWait(200, ETA0, 100)) + 3} fontSize="7" fill="var(--text-secondary)">100 modes</text>
        <line x1={sx(L)} y1={top} x2={sx(L)} y2={bottom} stroke="var(--border-strong)" />
        <circle cx={sx(L)} cy={sy(Math.min(1, pairWait(L, ETA0)))} r="2.5" fill="var(--ch-accent, var(--accent))" />
      </svg>
      <p className="fig-dm-readout">
        <span>One round L0/c: <b>{time(roundTime(L))}</b></span>
        <span>Success per round p: <b>{num(linkSuccess(L, ETA0), 4)}</b></span>
        <span>One link: <b>{time(linkWait(L, ETA0))}</b></span>
        <span>Both links: <b>{time(pairWait(L, ETA0))}</b></span>
        <span>Both, 100 modes: <b>{time(pairWait(L, ETA0, 100))}</b></span>
      </p>
    </div>
  )
}
