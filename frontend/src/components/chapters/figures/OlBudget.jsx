import { useState } from 'react'
import { powerBudget, splicesFor, LINK_80 } from '../../../lib/comm/links.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { num, dbm, db } from './olShared.js'

/**
 * Fig. - the power budget of a fibre span, drawn along the fibre.
 *
 * The worked link: 0 dBm in, a 0.5 dB connector at each end, 0.2 dB/km of
 * fibre, a 0.1 dB splice every 5 km where reels are joined, and a receiver
 * that needs −24 dBm with a 3 dB margin on top. The line is the power at each
 * point. At 80 km it arrives at −18.5 dBm, 5.5 dB above the sensitivity; the
 * longest span that keeps 3 dB of margin is 91 km.
 */

const W = 300
const H = 160

/** The power along the span, as [km, dBm] corners. */
function trace(link) {
  const pts = [[0, link.txDbm], [0, link.txDbm - link.connectorDb]]
  let p = link.txDbm - link.connectorDb
  const splices = splicesFor(link.lengthKm, link.reelKm)
  for (let i = 1; i <= splices; i += 1) {
    const x = i * link.reelKm
    p -= link.reelKm * link.alpha
    pts.push([x, p])
    p -= link.spliceDb
    pts.push([x, p])
  }
  const last = splices * link.reelKm
  p -= (link.lengthKm - last) * link.alpha
  pts.push([link.lengthKm, p])
  p -= link.connectorDb
  pts.push([link.lengthKm, p])
  return pts
}

export default function OlBudget() {
  const [len, setLen] = useState(80)
  const link = { ...LINK_80, lengthKm: len }
  const b = powerBudget(link)
  const s = scales({ W, H, padL: 34, x0: 0, x1: 120, y0: -32, y1: 2 })
  const pts = trace(link)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Span" value={len} min={10} max={120} step={5} onChange={setLen} aria="Span length in kilometres" show={(v) => `${v} km`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`A ${len} kilometre span delivers ${dbm(b.rxDbm)}, a margin of ${db(b.margin)} over the receiver sensitivity.`}>
        <Axes s={s} xTicks={[0, 40, 80, 120]} yTicks={[0, -10, -20, -30]} xLabel="distance (km)" yLabel="dBm" fmtX={(v) => String(v)} fmtY={(v) => num(v, 0)} />
        <line x1={s.left} y1={s.sy(link.sensitivityDbm)} x2={s.right} y2={s.sy(link.sensitivityDbm)} stroke="var(--text-primary)" strokeWidth="1" />
        <line x1={s.left} y1={s.sy(link.sensitivityDbm + link.requiredMarginDb)} x2={s.right} y2={s.sy(link.sensitivityDbm + link.requiredMarginDb)} stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <text x={s.right} y={s.sy(link.sensitivityDbm) + 9} fontSize="7" textAnchor="end" fill="var(--text-secondary)">sensitivity −24 dBm</text>
        <text x={s.right} y={s.sy(link.sensitivityDbm + link.requiredMarginDb) - 3} fontSize="7" textAnchor="end" fill="var(--text-secondary)">with 3 dB margin</text>
        <path d={pts.map(([x, y], i) => `${i ? 'L' : 'M'}${s.sx(x).toFixed(1)} ${s.sy(y).toFixed(1)}`).join('')} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(len)} cy={s.sy(b.rxDbm)} r="3.5" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Total loss: <b>{db(b.totalLoss)}</b></span>
        <span>Received: <b>{dbm(b.rxDbm)}</b></span>
        <span>Margin: <b>{db(b.margin)}</b></span>
        <span>Verdict: <b>{b.closes ? 'closes' : 'too long'}</b></span>
      </p>
    </div>
  )
}
