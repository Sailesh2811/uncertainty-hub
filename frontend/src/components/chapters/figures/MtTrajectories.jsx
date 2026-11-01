import { useMemo, useState } from 'react'
import { deg, trajectories, ensembleCoherence, TRAJ } from '../../../lib/sensing/measurementTheory.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { svgStyle, scales, path } from './deShared.js'

/**
 * Fig. - a qubit watched continuously.
 *
 * 200 seeded trajectories under continuous σz monitoring that dephases at
 * Γ = 1 per µs, in steps of 0.01 µs. Top: ⟨σz⟩ for the first twelve. Each
 * wanders and ends near +1 or −1. Bottom: the coherence averaged over all
 * 200 (cyan) against the ensemble prediction ½ sin θ0 exp(−Γt) (dashed).
 */

const W = 300
const H = 130
const H2 = 90
const SHOW = 12
const STARTS = { plus: { label: '|+⟩', theta: 90 }, sixty: { label: 'θ0 = 60°', theta: 60 } }

export default function MtTrajectories() {
  const [start, setStart] = useState('plus')
  const theta0 = deg(STARTS[start].theta)
  const run = useMemo(() => trajectories({ theta0, seed: 1 }), [theta0])
  const s = scales({ W, H, padL: 26, x0: 0, x1: 3, y0: -1, y1: 1 })
  const s2 = scales({ W, H: H2, padL: 26, x0: 0, x1: 3, y0: 0, y1: 0.5 })
  const line = (k) => run.times.map((t, i) => `${i ? 'L' : 'M'}${s.sx(t).toFixed(1)} ${s.sy(run.z[i][k]).toFixed(1)}`).join('')
  const coh = run.times.map((t, i) => `${i ? 'L' : 'M'}${s2.sx(t).toFixed(1)} ${s2.sy(run.coherence[i]).toFixed(1)}`).join('')
  const i1 = run.times.findIndex((t) => Math.abs(t - 1) < 1e-9)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls" role="group" aria-label="Starting state">
        {Object.entries(STARTS).map(([k, v]) => (
          <button key={k} type="button" className="btn-secondary btn-sm" aria-pressed={start === k} onClick={() => setStart(k)}>Start {v.label}</button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Twelve trajectories of the expectation of sigma z over 3 microseconds, each ending near plus or minus one. Of all 200, ${(run.fractionUp * 100).toFixed(1)} percent end above zero.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3]} yTicks={[-1, 0, 1]} xLabel="t (µs)" yLabel="⟨σz⟩" fmtY={(v) => (v < 0 ? `−${-v}` : String(v))} y0Line={0} />
        {Array.from({ length: SHOW }, (_, k) => <path key={k} d={line(k)} fill="none" stroke={run.z[run.z.length - 1][k] > 0 ? 'var(--ch-accent)' : 'var(--signal)'} strokeWidth="1" opacity="0.8" />)}
      </svg>
      <svg viewBox={`0 0 ${W} ${H2}`} style={svgStyle(22)} role="img"
        aria-label={`Average coherence against time. At 1 microsecond it is ${run.coherence[i1].toFixed(3)}; the prediction is ${ensembleCoherence(theta0, TRAJ.gamma, 1).toFixed(3)}.`}>
        <Axes s={s2} xTicks={[0, 1, 2, 3]} yTicks={[0, 0.5]} xLabel="t (µs)" yLabel="coherence" />
        <path d={path((t) => ensembleCoherence(theta0, TRAJ.gamma, t), 0, 3, s2.sx, s2.sy)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" strokeWidth="1.5" />
        <path d={coh} fill="none" stroke="var(--signal)" strokeWidth="2" />
      </svg>
      <p className="fig-dm-readout">
        <span>End above 0: <b>{run.fractionUp.toFixed(3)}</b></span>
        <span>Born P(0): <b>{run.bornUp.toFixed(3)}</b></span>
        <span>Coherence at 1 µs: <b>{run.coherence[i1].toFixed(3)}</b></span>
        <span>Predicted: <b>{ensembleCoherence(theta0, TRAJ.gamma, 1).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Start ${STARTS[start].label}: ${run.fractionUp.toFixed(3)} of trajectories end above zero, against a Born probability of ${run.bornUp.toFixed(3)}.`} />
    </div>
  )
}
