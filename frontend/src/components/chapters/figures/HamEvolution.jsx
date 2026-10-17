import { useMemo, useState } from 'react'
import { OMEGA, exactState, pOne } from './hamiltonianSim.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the target: what U(t) = e^{-iHt} actually does to |0>.
 *
 * Before any circuit is built, the reader needs to see the thing the circuit
 * is for. P(1) oscillates with time, at a rate set by omega = sqrt(2), the
 * distance between the two eigenvalues of H = X + Z. This is exact: the
 * closed form used here is the same one HamiltonianLab.jsx runs, so nothing
 * in this figure is an approximation yet. Trotterization, the approximation,
 * does not appear until part 06.
 */

const W = 340
const H = 150
const PAD = 26
const T_MAX = 2 * Math.PI
const xPix = (t) => PAD + (t / T_MAX) * (W - 2 * PAD)
const yPix = (p) => PAD + (1 - p) * (H - 2 * PAD)

export default function HamEvolution() {
  const [t, setT] = useState(1.0)

  const curve = useMemo(() => Array.from({ length: 161 }, (_, i) => {
    const time = (i / 160) * T_MAX
    return `${xPix(time).toFixed(1)},${yPix(pOne(exactState(time))).toFixed(1)}`
  }).join(' '), [])

  const state = exactState(t)
  const p1 = pOne(state)

  return (
    <div className="fig12-panel">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="P(1) of the exact evolution against time" style={{ maxWidth: '26rem', margin: '0 auto' }}>
        <line className="fig12-axis is-faint" x1={PAD} y1={yPix(0)} x2={W - PAD} y2={yPix(0)} />
        <line className="fig12-axis is-faint" x1={PAD} y1={yPix(1)} x2={W - PAD} y2={yPix(1)} />
        <polyline className="fig-vqe-curve" points={curve} />
        <line className="fig-vqe-cursor" x1={xPix(t)} y1={PAD - 8} x2={xPix(t)} y2={H - PAD + 8} />
        <circle className="fig-vqe-energy-dot" cx={xPix(t)} cy={yPix(p1)} r="5" />
        <text className="fig12-axis-label" x={PAD} y={H - 6}>t = 0</text>
        <text className="fig12-axis-label" x={W - PAD} y={H - 6} textAnchor="end">t = 2 pi</text>
      </svg>

      <label className="fig12-slider">
        <span>t = <b>{t.toFixed(2)}</b></span>
        <input type="range" min="0" max={T_MAX.toFixed(3)} step="0.01" value={t} onChange={(e) => setT(Number(e.target.value))} aria-valuetext={`t ${t.toFixed(2)}`} />
      </label>

      <dl className="fig12-readout">
        <div>
          <dt>alpha(t), amplitude of |0&gt;</dt>
          <dd>{state[0].re.toFixed(3)} {state[0].im >= 0 ? '+' : '-'} {Math.abs(state[0].im).toFixed(3)}i</dd>
        </div>
        <div>
          <dt>beta(t), amplitude of |1&gt;</dt>
          <dd>{state[1].re.toFixed(3)} {state[1].im >= 0 ? '+' : '-'} {Math.abs(state[1].im).toFixed(3)}i</dd>
        </div>
        <div>
          <dt>P(1) = |beta(t)|^2</dt>
          <dd className="is-key">{p1.toFixed(4)}</dd>
        </div>
        <div>
          <dt>Angular rate omega</dt>
          <dd>sqrt(2) = {OMEGA.toFixed(4)}</dd>
        </div>
      </dl>
      <SettledReadout text={`t ${t.toFixed(2)}: P(1) ${p1.toFixed(4)}.`} />

      <p className="fig12-note">
        omega is not a free parameter. H = X + Z squares to 2I, so its two
        eigenvalues sit at plus and minus sqrt(2), and every oscillation this
        chapter draws for this Hamiltonian runs at their difference. This whole
        curve is exact. The question the rest of the chapter answers is how to
        get a circuit to reproduce it.
      </p>
    </div>
  )
}
