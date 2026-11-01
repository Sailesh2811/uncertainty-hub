import { svgStyle } from './deShared.js'

/**
 * An eye diagram: a stream folded into two-bit windows and overlaid. Shared
 * by the eye figure and the ReceiverLab. `stream` comes from eyeStream() in
 * lib/comm/receivers.js; the decision point is the end of the first bit in
 * each window.
 */
export default function RxEyePlot({ stream, rem = 20, label }) {
  const W = 260
  const H = 150
  const pad = 14
  const { noisy, spb, bits } = stream
  const sx = (t) => pad + ((W - 2 * pad) * t) / (2 * spb)
  const sy = (v) => H - pad - ((H - 2 * pad) * (v + 0.35)) / 1.7
  const traces = []
  for (let i = 1; i + 1 < bits.length; i += 1) {
    let d = ''
    for (let j = 0; j <= 2 * spb; j += 1) {
      const k = (i - 1) * spb + spb - 1 + j
      if (k >= noisy.length) break
      d += `${j ? 'L' : 'M'}${sx(j).toFixed(1)} ${sy(noisy[k]).toFixed(1)}`
    }
    traces.push(d)
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(rem)} role="img" aria-label={label}>
      <rect x={pad} y={pad} width={W - 2 * pad} height={H - 2 * pad} fill="none" stroke="var(--border)" />
      {traces.map((d, i) => <path key={i} d={d} fill="none" stroke="var(--ch-accent)" strokeOpacity="0.35" strokeWidth="0.8" />)}
      <line x1={pad} y1={sy(0.5)} x2={W - pad} y2={sy(0.5)} stroke="var(--text-primary)" strokeDasharray="3 3" />
      <line x1={sx(spb)} y1={pad} x2={sx(spb)} y2={H - pad} stroke="var(--signal)" strokeDasharray="2 3" />
      <text x={sx(spb) + 3} y={pad + 9} fontSize="7.5" fill="var(--signal)">decision</text>
      <text x={W - pad - 2} y={sy(0.5) - 3} fontSize="7.5" textAnchor="end" fill="var(--text-primary)">threshold</text>
    </svg>
  )
}
