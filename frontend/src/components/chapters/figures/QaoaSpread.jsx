import { useState } from 'react'
import { RING6, RING6_SPREAD_CURVE, maxCut } from './qaoa.js'

/**
 * Fig. — twelve honest attempts, at each depth.
 *
 * Part 6's curve warm-starts every depth from the one before, which is a fair
 * way to show what QAOA can reach and a misleading way to show how easy it is
 * to find. This figure removes the warm start. Each dot is one restart at
 * depth p: random angles, the same coordinate-ascent search, no help from a
 * neighbouring depth. The scatter between the best and worst of twelve is
 * what a bounded classical search actually delivers.
 */

const W = 260
const H = 150
const PAD_X = 34
const PAD_Y = 18
const best = maxCut(RING6)

const xPix = (p) => PAD_X + ((p - 1) / 3) * (W - 2 * PAD_X)
const yPix = (v) => PAD_Y + (1 - v / best) * (H - 2 * PAD_Y)

export default function QaoaSpread() {
  const [hover, setHover] = useState(null)
  const shown = hover ?? RING6_SPREAD_CURVE[RING6_SPREAD_CURVE.length - 1]

  return (
    <div className="fig12-panel fig-qaoa-spread">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Twelve independent optimisation attempts at each QAOA depth, on the 6-node ring">
        <line className="fig12-axis is-faint" x1={PAD_X} y1={yPix(best)} x2={W - 8} y2={yPix(best)} />
        <text className="fig12-axis-label" x={W - 8} y={yPix(best) - 4} textAnchor="end">max cut</text>

        {RING6_SPREAD_CURVE.map((row) => (
          <g key={row.p} onMouseEnter={() => setHover(row)} onMouseLeave={() => setHover(null)}>
            <line className="fig-qaoa-spread-bar" x1={xPix(row.p)} y1={yPix(row.min)} x2={xPix(row.p)} y2={yPix(row.max)} />
            {row.values.map((v, i) => (
              <circle key={i} className="fig-qaoa-spread-dot" cx={xPix(row.p)} cy={yPix(v)} r="2.4" />
            ))}
            <text className="fig12-axis-label" x={xPix(row.p)} y={H - 4} textAnchor="middle">p = {row.p}</text>
          </g>
        ))}
      </svg>

      <p className="fig12-label">Hover a depth for its numbers.</p>

      <dl className="fig12-readout">
        <div><dt>Depth</dt><dd>p = {shown.p}</dd></div>
        <div><dt>Best of twelve restarts</dt><dd className="is-key">{shown.max.toFixed(2)}</dd></div>
        <div><dt>Worst of twelve restarts</dt><dd>{shown.min.toFixed(2)}</dd></div>
        <div><dt>Spread</dt><dd className={shown.spread > 0.5 ? 'is-bad' : ''}>{shown.spread.toFixed(2)}</dd></div>
      </dl>

      <p className="fig12-verdict is-warn">
        At p = 1 the twelve restarts land within 0.03 of each other: one basin,
        found every time. By p = 3 the spread passes 1.2, more than a fifth of
        the whole graph's max cut, purely from where the search happened to
        start. Nothing about the best reachable answer got worse. Finding it
        did.
      </p>
    </div>
  )
}
