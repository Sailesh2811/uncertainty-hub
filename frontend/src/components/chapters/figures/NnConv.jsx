import { useState } from 'react'
import { IMAGE, KERNELS, conv2d, maxPool } from '../../../lib/ml/neuralNets.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle, signed } from './deShared.js'

/**
 * Fig. - a 3 × 3 kernel slid over a 6 × 6 picture gives a 4 × 4 feature
 * map, and 2 × 2 max pooling shrinks it to 2 × 2. Positive values are
 * shaded in the chapter accent, negative ones in grey; each cell prints its
 * number.
 */

const CELL = 18
const fmt = (v) => (Number.isInteger(Math.round(v * 100) / 100) ? signed(v) : signed(v, 2))

export function Grid({ data, x, y, scale = 1, title }) {
  return (
    <g>
      <text x={x} y={y - 5} fontSize="8" fill="var(--text-secondary)">{title}</text>
      {data.map((row, r) => row.map((v, c) => (
        <g key={`${r}-${c}`}>
          <rect x={x + c * CELL} y={y + r * CELL} width={CELL} height={CELL} stroke="var(--border)" strokeWidth="0.5"
            fill={v >= 0 ? 'var(--ch-accent)' : 'var(--text-secondary)'} fillOpacity={Math.min(1, Math.abs(v) / scale) * 0.75 + 0.03} />
          <text x={x + c * CELL + CELL / 2} y={y + r * CELL + CELL / 2 + 3} fontSize="7" textAnchor="middle" fill="var(--text-primary)">{fmt(v)}</text>
        </g>
      )))}
    </g>
  )
}

export default function NnConv() {
  const [k, setK] = useState('vertical')
  const map = conv2d(IMAGE, KERNELS[k].k)
  const pooled = maxPool(map)
  const scale = Math.max(1e-9, ...map.flat().map(Math.abs))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Kernel" value={k} onChange={setK}
          options={Object.entries(KERNELS).map(([value, v]) => ({ value, label: v.label }))} />
      </div>
      <svg viewBox="0 0 330 140" style={svgStyle(26)} role="img"
        aria-label={`${KERNELS[k].label} kernel. Feature map rows: ${map.map((r) => r.map(fmt).join(' ')).join('; ')}. Pooled: ${pooled.map((r) => r.map(fmt).join(' ')).join('; ')}.`}>
        <Grid data={IMAGE} x={6} y={20} title="Picture, 6 × 6" />
        <Grid data={KERNELS[k].k} x={124} y={20} scale={Math.max(...KERNELS[k].k.flat().map(Math.abs))} title="Kernel" />
        <Grid data={map} x={190} y={20} scale={scale} title="Feature map" />
        <Grid data={pooled} x={124} y={92} scale={scale} title="Pooled" />
      </svg>
      <p className="fig-dm-readout">
        <span>Largest response: <b>{fmt(Math.max(...map.flat()))}</b></span>
        <span>Pooled: <b>{pooled.map((r) => r.map(fmt).join(', ')).join(' / ')}</b></span>
      </p>
      <SettledReadout text={`${KERNELS[k].label}: largest response ${fmt(Math.max(...map.flat()))}.`} />
    </div>
  )
}
