import { useMemo, useState } from 'react'
import { exactState, trotter1State, pOne } from './hamiltonianSim.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — splitting the same gap into steps closes it.
 *
 * Fixing t and increasing the step count m in
 * (e^{-iXt/m} e^{-iZt/m})^m brings the approximate curve back onto the exact
 * one. m = 1 is the naive product of part 04 at its worst. Dragging m up
 * shows the tightening directly, at the cost the reader can already guess:
 * m times the gates for the same evolution time.
 */

const W = 340
const H = 150
const PAD = 26
const T_MAX = 2 * Math.PI
const xPix = (t) => PAD + (t / T_MAX) * (W - 2 * PAD)
const yPix = (p) => PAD + (1 - p) * (H - 2 * PAD)

export default function HamTrotter() {
  const [m, setM] = useState(4)
  const [t, setT] = useState(3.5)

  const curves = useMemo(() => {
    const exact = []
    for (let i = 0; i <= 160; i += 1) {
      const time = (i / 160) * T_MAX
      exact.push(`${xPix(time).toFixed(1)},${yPix(pOne(exactState(time))).toFixed(1)}`)
    }
    return exact.join(' ')
  }, [])

  const approxCurve = useMemo(() => {
    const pts = []
    for (let i = 0; i <= 160; i += 1) {
      const time = (i / 160) * T_MAX
      pts.push(`${xPix(time).toFixed(1)},${yPix(pOne(trotter1State(time, m))).toFixed(1)}`)
    }
    return pts.join(' ')
  }, [m])

  const exactP = pOne(exactState(t))
  const approxP = pOne(trotter1State(t, m))

  return (
    <div className="fig12-panel">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The exact curve and the m-step Trotter curve" style={{ maxWidth: '26rem', margin: '0 auto' }}>
        <line className="fig12-axis is-faint" x1={PAD} y1={yPix(0)} x2={W - PAD} y2={yPix(0)} />
        <line className="fig12-axis is-faint" x1={PAD} y1={yPix(1)} x2={W - PAD} y2={yPix(1)} />
        <polyline className="fig-vqe-curve is-ghost" points={curves} />
        <polyline className="fig-vqe-curve" points={approxCurve} />
        <line className="fig-vqe-cursor" x1={xPix(t)} y1={PAD - 8} x2={xPix(t)} y2={H - PAD + 8} />
        <text className="fig12-axis-label" x={PAD} y={H - 6}>t = 0</text>
        <text className="fig12-axis-label" x={W - PAD} y={H - 6} textAnchor="end">t = 2 pi</text>
      </svg>

      <label className="fig12-slider">
        <span>Trotter steps m = <b>{m}</b></span>
        <input type="range" min="1" max="40" value={m} onChange={(e) => setM(Number(e.target.value))} aria-valuetext={`m ${m} Trotter ${m === 1 ? 'step' : 'steps'}`} />
      </label>
      <label className="fig12-slider">
        <span>Read the gap at t = <b>{t.toFixed(2)}</b></span>
        <input type="range" min="0" max={T_MAX.toFixed(3)} step="0.01" value={t} onChange={(e) => setT(Number(e.target.value))} aria-valuetext={`t ${t.toFixed(2)}`} />
      </label>

      <dl className="fig12-readout">
        <div>
          <dt>P(1), exact</dt>
          <dd>{exactP.toFixed(4)}</dd>
        </div>
        <div>
          <dt>P(1), {m}-step Trotter</dt>
          <dd className="is-key">{approxP.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Gap</dt>
          <dd className={Math.abs(exactP - approxP) > 0.01 ? 'is-bad' : ''}>{Math.abs(exactP - approxP).toFixed(4)}</dd>
        </div>
        <div>
          <dt>Gates for this evolution</dt>
          <dd>{2 * m}, two per step</dd>
        </div>
      </dl>
      <SettledReadout text={`m ${m}, t ${t.toFixed(2)}: exact P(1) ${exactP.toFixed(4)}, Trotter P(1) ${approxP.toFixed(4)}, gap ${Math.abs(exactP - approxP).toFixed(4)}.`} />

      <p className="fig12-note">
        Raise m and the solid curve pulls onto the dashed one everywhere at
        once, not just near the point being read. That is what part 07 turns
        into a number: how fast the gap closes, and what closing it costs in
        circuit depth.
      </p>
    </div>
  )
}
