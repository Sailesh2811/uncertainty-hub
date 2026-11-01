import { useMemo, useState } from 'react'
import { fitOn, decisionAt, accuracyOf, TAU } from '../../../lib/ml/quantumKernels.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import { DATASET_OPTIONS, KERNEL_OPTIONS, gridPoints, pct } from './kqShared.js'

/**
 * Fig. - the trained SVM: which side of the boundary each input falls on,
 * and which training points hold the boundary up.
 *
 * The square is the input space [0, 2π]². Shading is the sign of the
 * decision function f(x) = Σ α_i y_i k(x_i, x) + b: accent where f > 0
 * (class +1), plain where f < 0. Circles are training points, squares are
 * test points; filled is class +1, hollow is class −1. A ring marks a
 * support vector, a point with α_i > 0. The others could be deleted and the
 * boundary would not move.
 */

const G = 26
const SIDE = 200
const P = 12

export default function KqMargin() {
  const [data, setData] = useState('adhoc')
  const [kernel, setKernel] = useState('quantum')
  const fit = useMemo(() => fitOn(data, { kernel }), [data, kernel])
  const field = useMemo(() => gridPoints(G).map((p) => ({ ...p, v: decisionAt(fit, p.x) })), [fit])
  const testAcc = accuracyOf(fit.Xte.map((x) => decisionAt(fit, x)), fit.yte)
  const sx = (v) => P + (v / TAU) * SIDE
  const sy = (v) => P + SIDE - (v / TAU) * SIDE
  const cell = SIDE / G
  const sv = new Set(fit.model.support)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Dataset" options={DATASET_OPTIONS} value={data} onChange={setData} />
        <Chips label="Kernel" options={KERNEL_OPTIONS} value={kernel} onChange={setKernel} />
      </div>
      <svg viewBox={`0 0 ${SIDE + 2 * P} ${SIDE + 2 * P}`} style={svgStyle(18)} role="img"
        aria-label={`${kernel === 'rbf' ? 'RBF' : 'Quantum'} SVM on the ${data} data: ${fit.model.support.length} support vectors of ${fit.Xtr.length} training points, test accuracy ${pct(testAcc)}.`}>
        <rect x={P} y={P} width={SIDE} height={SIDE} fill="var(--surface-soft)" stroke="var(--border-strong)" />
        {field.map((c) => (c.v > 0 ? (
          <rect key={`${c.i}-${c.j}`} x={P + c.j * cell} y={P + c.i * cell} width={cell + 0.3} height={cell + 0.3} fill="var(--ch-accent)" fillOpacity="0.18" />
        ) : null))}
        {fit.Xtr.map((x, i) => (
          <g key={`tr${i}`}>
            {sv.has(i) && <circle cx={sx(x[0])} cy={sy(x[1])} r="7" fill="none" stroke="var(--text-primary)" strokeWidth="1.2" />}
            <circle cx={sx(x[0])} cy={sy(x[1])} r="4" fill={fit.ytr[i] > 0 ? 'var(--ch-accent)' : 'var(--surface-soft)'} stroke="var(--ch-accent)" strokeWidth="1.5" />
          </g>
        ))}
        {fit.Xte.map((x, i) => (
          <rect key={`te${i}`} x={sx(x[0]) - 4} y={sy(x[1]) - 4} width="8" height="8"
            fill={fit.yte[i] > 0 ? 'var(--text-secondary)' : 'var(--surface-soft)'} stroke="var(--text-secondary)" strokeWidth="1.5" />
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Support vectors: <b>{fit.model.support.length}</b> of {fit.Xtr.length}</span>
        <span>Test accuracy: <b>{pct(testAcc)}</b> ({Math.round(testAcc * fit.yte.length)} of {fit.yte.length})</span>
      </p>
    </div>
  )
}
