import { useState } from 'react'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { svgStyle } from './deShared.js'
import { transmitted } from '../../../lib/lab/optics.js'

/**
 * Fig. - three polarisers.
 *
 * Unpolarised light, a polariser at 0°, an optional middle polariser at θ,
 * and a polariser at 90°. Each bar is the power after that element, as a
 * fraction of the lamp. Crossed polarisers pass nothing; a middle one at 45°
 * brings back one eighth.
 */

export default function ObPolarisers() {
  const [middle, setMiddle] = useState(true)
  const [theta, setTheta] = useState(45)
  const rail = [{ type: 'polariser', angle: 0 }, ...(middle ? [{ type: 'polariser', angle: theta }] : []), { type: 'polariser', angle: 90 }]
  const stages = [{ label: 'Lamp', p: 1 }, ...rail.map((el, i) => ({ label: `${el.angle}°`, p: transmitted('unpolarised', rail.slice(0, i + 1)) }))]
  const out = stages[stages.length - 1].p
  const W = 280
  const H = 150
  const bw = 36
  const gap = (W - 40 - stages.length * bw) / Math.max(1, stages.length - 1)
  const sy = (p) => H - 30 - (H - 50) * p

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Middle polariser</span>
          <input type="checkbox" checked={middle} onChange={(e) => setMiddle(e.target.checked)} aria-label="Middle polariser in place" />
          <b>{middle ? 'in' : 'out'}</b>
        </label>
        {middle && <OsSlider label="Its angle θ" value={theta} min={0} max={90} step={5} onChange={setTheta} aria="Middle polariser angle in degrees" show={(v) => `${v}°`} />}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Power after each element: ${stages.map((s) => `${s.label} ${s.p.toFixed(3)}`).join(', ')}.`}>
        <line x1={14} y1={sy(0)} x2={W - 14} y2={sy(0)} stroke="var(--border-strong)" />
        {stages.map((st, i) => {
          const x = 20 + i * (bw + gap)
          return (
            <g key={`${st.label}-${i}`}>
              <rect x={x} y={sy(st.p)} width={bw} height={Math.max(0, sy(0) - sy(st.p))} fill={i === stages.length - 1 ? 'var(--signal)' : 'var(--ch-accent)'} opacity="0.85" />
              <text x={x + bw / 2} y={sy(st.p) - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{st.p.toFixed(3)}</text>
              <text x={x + bw / 2} y={H - 14} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{st.label}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Power out: <b>{out.toFixed(3)}</b> of the lamp</span>
      </p>
      <SettledReadout text={`${middle ? `Middle polariser at ${theta} degrees` : 'No middle polariser'}: ${out.toFixed(3)} of the lamp comes out.`} />
    </div>
  )
}
