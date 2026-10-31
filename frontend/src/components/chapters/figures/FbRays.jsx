import { useState } from 'react'
import { rayAtLaunch, criticalAngle, acceptanceAngle } from '../../../lib/comm/fibres.js'
import { svgStyle } from './deShared.js'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Total internal reflection in a fibre.
 *
 * A side view of a core (n1 = 1.48) between claddings (n2 = 1.46). A ray
 * enters from air at the launch angle, bends by Snell's law, and meets the
 * wall at 90° − θ1 from the normal. Above the critical angle it reflects
 * totally and zigzags down the core; below it, part of it leaks out at every
 * bounce.
 */

const N1 = 1.48
const N2 = 1.46
const W = 300
const H = 130
const TOP = 40
const BOT = 90
const X0 = 40

export default function FbRays() {
  const [launch, setLaunch] = useState(10)
  const r = rayAtLaunch(N1, N2, launch)
  const crit = criticalAngle(N1, N2)
  const acc = acceptanceAngle(N1, N2)
  const slope = Math.tan(r.theta1 / (180 / Math.PI))
  // Zigzag inside the core from the axis at X0.
  const pts = [[X0, (TOP + BOT) / 2]]
  let x = X0
  let y = (TOP + BOT) / 2
  let dir = -1
  while (x < W - 10 && pts.length < 40) {
    const target = dir < 0 ? TOP : BOT
    const dx = slope > 1e-6 ? Math.abs(target - y) / slope : W
    const nx = Math.min(W - 10, x + dx)
    y = nx === x + dx ? target : y + dir * (nx - x) * slope
    x = nx
    pts.push([x, y])
    dir = -dir
  }
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')
  const entry = [X0 - 30, (TOP + BOT) / 2 + 30 * Math.tan(launch / (180 / Math.PI))]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Launch angle" value={launch} min={0} max={30} step={1} onChange={setLaunch}
          aria="Launch angle in air, in degrees" show={(v) => `${v}°`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`A ray launched at ${launch} degrees meets the wall at ${num(r.atWall, 1)} degrees from the normal. The critical angle is ${num(crit, 1)} degrees, so the ray is ${r.guided ? 'guided' : 'not guided'}.`}>
        <rect x={X0} y={10} width={W - X0 - 10} height={TOP - 10} fill="var(--surface-soft)" />
        <rect x={X0} y={BOT} width={W - X0 - 10} height={H - BOT - 10} fill="var(--surface-soft)" />
        <line x1={X0} y1={TOP} x2={W - 10} y2={TOP} stroke="var(--border-strong)" />
        <line x1={X0} y1={BOT} x2={W - 10} y2={BOT} stroke="var(--border-strong)" />
        <line x1={X0} y1={10} x2={X0} y2={H - 10} stroke="var(--border)" />
        <text x={W - 14} y={24} fontSize="8" textAnchor="end" fill="var(--text-muted)">cladding n2 = 1.46</text>
        <text x={W - 14} y={(TOP + BOT) / 2 - 12} fontSize="8" textAnchor="end" fill="var(--text-muted)">core n1 = 1.48</text>
        <text x={6} y={18} fontSize="8" fill="var(--text-muted)">air</text>
        <line x1={entry[0]} y1={entry[1]} x2={X0} y2={(TOP + BOT) / 2} stroke="var(--ch-accent)" strokeWidth="1.5" />
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" strokeDasharray={r.guided ? undefined : '4 3'} />
      </svg>
      <p className="fig-dm-readout">
        <span>Angle in the core: <b>{num(r.theta1, 1)}°</b></span>
        <span>At the wall, from the normal: <b>{num(r.atWall, 1)}°</b></span>
        <span>Critical angle: <b>{num(crit, 1)}°</b></span>
        <span>Acceptance angle: <b>{num(acc, 1)}°</b></span>
        <span><b>{r.guided ? 'Guided' : 'Leaks at each bounce'}</b></span>
      </p>
    </div>
  )
}
