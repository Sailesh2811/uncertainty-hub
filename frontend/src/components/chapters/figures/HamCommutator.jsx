import { useMemo, useState } from 'react'
import { COMMUTATOR_NORM, exactState, trotter1State, pOne } from './hamiltonianSim.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — why the naive product is not the true evolution.
 *
 * e^{-i(A+B)t} equals e^{-iAt} e^{-iBt} only when A and B commute. Here
 * A = X and B = Z, and [X, Z] = -2iY, which is not zero. The naive product
 * (m = 1 in the Trotter formula, no splitting at all) is drawn against the
 * exact curve, and the two agree only at t = 0 and drift apart at a rate set
 * by the commutator. This is the gap Trotterization exists to control, before
 * any talk of step counts.
 */

const W = 340
const H = 150
const PAD = 26
const T_MAX = 2 * Math.PI
const xPix = (t) => PAD + (t / T_MAX) * (W - 2 * PAD)
const yPix = (p) => PAD + (1 - p) * (H - 2 * PAD)

export default function HamCommutator() {
  const [t, setT] = useState(1.6)

  const curves = useMemo(() => {
    const exact = []
    const naive = []
    for (let i = 0; i <= 160; i += 1) {
      const time = (i / 160) * T_MAX
      exact.push(`${xPix(time).toFixed(1)},${yPix(pOne(exactState(time))).toFixed(1)}`)
      naive.push(`${xPix(time).toFixed(1)},${yPix(pOne(trotter1State(time, 1))).toFixed(1)}`)
    }
    return { exact: exact.join(' '), naive: naive.join(' ') }
  }, [])

  const exactP = pOne(exactState(t))
  const naiveP = pOne(trotter1State(t, 1))
  const gap = Math.abs(exactP - naiveP)

  return (
    <div className="fig12-panel">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="P(1) of the exact evolution against the naive product e^-iXt e^-iZt" style={{ maxWidth: '26rem', margin: '0 auto' }}>
        <line className="fig12-axis is-faint" x1={PAD} y1={yPix(0)} x2={W - PAD} y2={yPix(0)} />
        <line className="fig12-axis is-faint" x1={PAD} y1={yPix(1)} x2={W - PAD} y2={yPix(1)} />
        <polyline className="fig-vqe-curve" points={curves.exact} />
        <polyline className="fig-vqe-curve is-ghost" points={curves.naive} />
        <line className="fig-vqe-cursor" x1={xPix(t)} y1={PAD - 8} x2={xPix(t)} y2={H - PAD + 8} />
        <circle className="fig-vqe-energy-dot" cx={xPix(t)} cy={yPix(exactP)} r="4.5" />
        <circle className="fig-vqe-trail" cx={xPix(t)} cy={yPix(naiveP)} r="4.5" />
        <text className="fig12-axis-label" x={PAD} y={H - 6}>t = 0</text>
        <text className="fig12-axis-label" x={W - PAD} y={H - 6} textAnchor="end">t = 2 pi</text>
      </svg>

      <label className="fig12-slider">
        <span>t = <b>{t.toFixed(2)}</b></span>
        <input type="range" min="0" max={T_MAX.toFixed(3)} step="0.01" value={t} onChange={(e) => setT(Number(e.target.value))} aria-valuetext={`t ${t.toFixed(2)}`} />
      </label>

      <dl className="fig12-readout">
        <div>
          <dt>P(1), exact e^(-iHt)</dt>
          <dd className="is-key">{exactP.toFixed(4)}</dd>
        </div>
        <div>
          <dt>P(1), naive e^(-iXt) e^(-iZt)</dt>
          <dd>{naiveP.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Gap between them</dt>
          <dd className={gap > 0.02 ? 'is-bad' : ''}>{gap.toFixed(4)}</dd>
        </div>
        <div>
          <dt>norm of [X, Z]</dt>
          <dd>{COMMUTATOR_NORM} (it is -2iY, not zero)</dd>
        </div>
      </dl>
      <SettledReadout text={`t ${t.toFixed(2)}: exact P(1) ${exactP.toFixed(4)}, naive P(1) ${naiveP.toFixed(4)}, gap ${gap.toFixed(4)}.`} />

      <p className="fig12-verdict is-warn">
        The two curves touch only at t = 0. Past that, the solid line is the
        true evolution and the faint one is what you get from exponentiating
        each term once and multiplying, with no splitting into smaller steps
        at all. The gap grows with t exactly because X and Z do not commute.
      </p>
    </div>
  )
}
