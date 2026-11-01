import { useMemo } from 'react'
import { compareOn, geometricDifference } from '../../../lib/ml/quantumKernels.js'
import { svgStyle } from './deShared.js'
import { DATASET_OPTIONS, f2 } from './kqShared.js'

/**
 * Fig. - Huang et al.'s geometric difference g between a quantum kernel and
 * the RBF kernel, on the training points of each dataset.
 *
 * Three kernels per dataset: the ZZ map at bandwidth 1, the ZZ map at 0.2,
 * and the angle map. The dashed line is g = 1, where the two kernels see the
 * data alike and the classical one can match the quantum one on any labels.
 */

const W = 300
const H = 150
const PAD = 26
const TOP = 6
const KINDS = [
  { key: 'zz1', label: 'ZZ, c = 1', opts: { map: 'zz', c: 1 }, fill: 'var(--ch-accent)', op: 1 },
  { key: 'zz02', label: 'ZZ, c = 0.2', opts: { map: 'zz', c: 0.2 }, fill: 'var(--ch-accent)', op: 0.45 },
  { key: 'angle', label: 'Angle map', opts: { map: 'angle' }, fill: 'var(--text-secondary)', op: 0.6 },
]

export default function KqGeometric() {
  const rows = useMemo(() => DATASET_OPTIONS.map((d) => ({
    ...d,
    g: KINDS.map((k) => { const r = compareOn(d.value, k.opts); return geometricDifference(r.Kq, r.Kc) }),
  })), [])
  const sy = (v) => H - PAD - ((H - PAD - 12) * v) / TOP
  const groupW = (W - 2 * PAD) / rows.length

  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Geometric difference from the RBF kernel. ${rows.map((r) => `${r.label}: ${r.g.map(f2).join(', ')}`).join('. ')}.`}>
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border-strong)" />
        {[2, 4, 6].map((t) => (
          <text key={t} x={PAD - 4} y={sy(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{t}</text>
        ))}
        <line x1={PAD} y1={sy(1)} x2={W - PAD} y2={sy(1)} stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <text x={W - PAD} y={sy(1) - 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">g = 1</text>
        {rows.map((row, i) => {
          const x0 = PAD + i * groupW + (groupW - 3 * 18) / 2
          return (
            <g key={row.value}>
              {row.g.map((g, k) => (
                <g key={KINDS[k].key}>
                  <rect x={x0 + k * 18} y={sy(g)} width="15" height={sy(0) - sy(g)} fill={KINDS[k].fill} fillOpacity={KINDS[k].op} />
                  <text x={x0 + k * 18 + 7.5} y={sy(g) - 3} fontSize="7" textAnchor="middle" fill="var(--text-secondary)">{f2(g)}</text>
                </g>
              ))}
              <text x={PAD + i * groupW + groupW / 2} y={H - PAD + 12} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{row.label}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        {KINDS.map((k) => <span key={k.key}>{k.label}</span>)}
        <span>left to right in each group</span>
      </p>
    </div>
  )
}
