import { useMemo, useState } from 'react'
import { compareOn } from '../../../lib/ml/quantumKernels.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { DATASET_OPTIONS, pct } from './kqShared.js'

/**
 * Fig. - the QSVM against the RBF SVM on three datasets, same split, same C.
 *
 * Pairs of bars give test accuracy: accent for the quantum kernel, grey for
 * the RBF kernel. The map chips switch the quantum kernel between the ZZ map
 * and the angle map; the bandwidth chips scale the ZZ map's inputs.
 */

const W = 300
const H = 150
const PAD = 26
const MAPS = [
  { value: 'zz1', label: 'ZZ, c = 1', opts: { map: 'zz', c: 1 } },
  { value: 'zz02', label: 'ZZ, c = 0.2', opts: { map: 'zz', c: 0.2 } },
  { value: 'angle', label: 'Angle map', opts: { map: 'angle' } },
]

export default function KqCompare() {
  const [mapKey, setMapKey] = useState('zz1')
  const opts = MAPS.find((m) => m.value === mapKey).opts
  const rows = useMemo(() => DATASET_OPTIONS.map((d) => ({ ...d, r: compareOn(d.value, opts) })), [opts])
  const sy = (v) => H - PAD - (H - PAD - 14) * v
  const groupW = (W - 2 * PAD) / rows.length

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Quantum kernel" options={MAPS} value={mapKey} onChange={setMapKey} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Test accuracy, quantum against RBF. ${rows.map((x) => `${x.label}: ${pct(x.r.quantum.testAcc)} against ${pct(x.r.classical.testAcc)}`).join('. ')}.`}>
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border-strong)" />
        {[0.5, 1].map((t) => (
          <g key={t}>
            <line x1={PAD} y1={sy(t)} x2={W - PAD} y2={sy(t)} stroke="var(--border)" strokeDasharray="2 3" />
            <text x={PAD - 4} y={sy(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{pct(t)}</text>
          </g>
        ))}
        {rows.map((row, i) => {
          const x = PAD + i * groupW + groupW / 2
          const q = row.r.quantum.testAcc
          const c = row.r.classical.testAcc
          return (
            <g key={row.value}>
              <rect x={x - 22} y={sy(q)} width="20" height={sy(0) - sy(q)} fill="var(--ch-accent)" />
              <rect x={x + 2} y={sy(c)} width="20" height={sy(0) - sy(c)} fill="var(--text-secondary)" fillOpacity="0.6" />
              <text x={x - 12} y={sy(q) - 3} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{pct(q)}</text>
              <text x={x + 12} y={sy(c) - 3} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{pct(c)}</text>
              <text x={x} y={H - PAD + 12} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{row.label}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Accent: quantum kernel. Grey: RBF, γ = 0.5.</span>
        <span>{rows.filter((x) => x.r.quantum.testAcc > x.r.classical.testAcc).length} win, {rows.filter((x) => x.r.quantum.testAcc === x.r.classical.testAcc).length} tie, {rows.filter((x) => x.r.quantum.testAcc < x.r.classical.testAcc).length} lose</span>
      </p>
    </div>
  )
}
