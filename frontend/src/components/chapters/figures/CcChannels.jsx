import { useState } from 'react'
import { becCapacity, bscCapacity } from '../../../lib/info/coding.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { svgStyle } from './deShared.js'

/**
 * Fig. - the binary symmetric channel and the binary erasure channel.
 *
 * Left: BSC. Each input bit arrives unchanged with probability 1 − p and
 * flipped with probability p. Right: BEC. Each bit arrives unchanged with
 * probability 1 − ε or is replaced by the erasure mark "?" with probability
 * ε. Line widths follow the probabilities. One slider sets both p and ε.
 */

const W = 300
const H = 130

function Arrow({ x1, y1, x2, y2, w, label, lx, ly, cyan }) {
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={cyan ? 'var(--signal)' : 'var(--ch-accent)'} strokeWidth={0.5 + 3 * w} />
      <text x={lx} y={ly} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{label}</text>
    </g>
  )
}

const Dot = ({ x, y, t }) => (
  <g>
    <circle cx={x} cy={y} r="9" fill="var(--surface-soft)" stroke="var(--border-strong)" />
    <text x={x} y={y + 3} fontSize="9" textAnchor="middle" fontFamily="var(--font-mono)" fill="var(--text-primary)">{t}</text>
  </g>
)

export default function CcChannels() {
  const [p, setP] = useState(0.1)
  const show = (v) => v.toFixed(2)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="p and ε" value={p} min={0} max={0.5} step={0.01} onChange={setP} aria="Flip and erasure probability" show={show} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(24)} role="img"
        aria-label={`Binary symmetric channel with flip probability ${show(p)}, capacity ${bscCapacity(p).toFixed(3)} bits. Binary erasure channel with erasure probability ${show(p)}, capacity ${becCapacity(p).toFixed(3)} bits.`}>
        <text x="70" y="12" fontSize="9" textAnchor="middle" fill="var(--text-secondary)">BSC</text>
        <Arrow x1={30} y1={35} x2={110} y2={35} w={1 - p} label={show(1 - p)} lx={70} ly={30} />
        <Arrow x1={30} y1={105} x2={110} y2={105} w={1 - p} label={show(1 - p)} lx={70} ly={120} />
        <Arrow x1={30} y1={35} x2={110} y2={105} w={p} label={show(p)} lx={52} ly={62} cyan />
        <Arrow x1={30} y1={105} x2={110} y2={35} w={p} label={show(p)} lx={52} ly={86} cyan />
        <Dot x={30} y={35} t="0" /><Dot x={30} y={105} t="1" /><Dot x={110} y={35} t="0" /><Dot x={110} y={105} t="1" />

        <text x="230" y="12" fontSize="9" textAnchor="middle" fill="var(--text-secondary)">BEC</text>
        <Arrow x1={190} y1={35} x2={270} y2={35} w={1 - p} label={show(1 - p)} lx={230} ly={30} />
        <Arrow x1={190} y1={105} x2={270} y2={105} w={1 - p} label={show(1 - p)} lx={230} ly={120} />
        <Arrow x1={190} y1={35} x2={270} y2={70} w={p} label={show(p)} lx={215} ly={56} cyan />
        <Arrow x1={190} y1={105} x2={270} y2={70} w={p} label={show(p)} lx={215} ly={95} cyan />
        <Dot x={190} y={35} t="0" /><Dot x={190} y={105} t="1" /><Dot x={270} y={35} t="0" /><Dot x={270} y={70} t="?" /><Dot x={270} y={105} t="1" />
      </svg>

      <p className="fig-dm-readout">
        <span>BSC capacity 1 − h(p): <b>{bscCapacity(p).toFixed(3)} bits</b></span>
        <span>BEC capacity 1 − ε: <b>{becCapacity(p).toFixed(3)} bits</b></span>
      </p>
      <SettledReadout text={`p and epsilon ${show(p)}: BSC capacity ${bscCapacity(p).toFixed(3)}, BEC capacity ${becCapacity(p).toFixed(3)} bits.`} />
    </div>
  )
}
