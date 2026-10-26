import { useMemo, useState } from 'react'
import { rabiSweep, fitRabi, ramseyData, fitRamsey, ramseyP1 } from '../../../lib/quantum/pulses.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - two calibration experiments, simulated with shot noise and fitted.
 *
 * Rabi: a 20 ns Gaussian pulse at increasing peak amplitude, 400 shots per
 * point, three-level propagation (α = −250 MHz). The fit
 * P1 = sin²(πa/2a_π) gives the π amplitude.
 * Ramsey: two π/2 pulses separated by τ with the drive detuned by a chosen
 * amount; the fringes oscillate at the detuning, and the fit reads it back.
 */

const W = 300
const H = 150
const PAD = 28

export default function PulseCalibration() {
  const [mode, setMode] = useState('rabi')
  const [seed, setSeed] = useState(1)
  const [det, setDet] = useState(0.5)
  const sy = (p) => H - PAD - (H - 2 * PAD) * p

  const rabi = useMemo(() => { const d = rabiSweep({ seed }); return { d, fit: fitRabi(d) } }, [seed])
  const ramsey = useMemo(() => { const d = ramseyData({ detMHz: det, seed }); return { d, fit: fitRamsey(d) } }, [det, seed])

  const isRabi = mode === 'rabi'
  const xmax = isRabi ? 60 : 4000
  const sx = (x) => PAD + ((W - 2 * PAD) * x) / xmax
  const data = isRabi ? rabi.d : ramsey.d
  const xOf = (p) => (isRabi ? p.a : p.tau)
  const model = (x) => (isRabi ? Math.sin((Math.PI * x) / (2 * rabi.fit)) ** 2 : ramseyP1(ramsey.fit, x, 20000))
  const fitLine = Array.from({ length: 161 }, (_, i) => { const x = (xmax * i) / 160; return `${sx(x).toFixed(1)},${sy(model(x)).toFixed(1)}` }).join(' ')
  const result = isRabi ? `π amplitude ${rabi.fit.toFixed(2)} MHz` : `detuning ${ramsey.fit.toFixed(3)} MHz`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Experiment">
          {[['rabi', 'Rabi amplitude sweep'], ['ramsey', 'Ramsey fringes']].map(([id, label]) => (
            <button key={id} type="button" className={`fig-dm-chip${mode === id ? ' is-on' : ''}`} aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>
          ))}
          <button type="button" className="fig-dm-chip" onClick={() => setSeed((s) => s + 1)}>New shots</button>
        </div>
        {!isRabi && (
          <label className="fig-dm-slider">
            <span>Detuning</span>
            <input type="range" min="0.25" max="1.5" step="0.05" value={det} onChange={(e) => setDet(Number(e.target.value))}
              aria-label="Ramsey detuning in megahertz" aria-valuetext={`${det.toFixed(2)} MHz`} />
            <b>{det.toFixed(2)}</b>
          </label>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 380, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`${isRabi ? 'Rabi sweep' : 'Ramsey fringes'} with 400 shots per point. Fitted ${result}.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <text x={PAD - 4} y={sy(1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
        <text x={PAD - 4} y={sy(0) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">0</text>
        {(isRabi ? [0, 20, 40, 60] : [0, 1000, 2000, 3000, 4000]).map((x) => (
          <text key={x} x={sx(x)} y={H - PAD + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{isRabi ? x : x / 1000}</text>
        ))}
        <text x={W / 2} y={H - 3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{isRabi ? 'peak amplitude (MHz)' : 'delay τ (µs)'}</text>
        <text x={PAD + 2} y={PAD - 10} fontSize="9" fill="var(--text-secondary)">measured P1, 400 shots a point</text>
        <polyline points={fitLine} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
        {data.map((p) => <circle key={xOf(p)} cx={sx(xOf(p))} cy={sy(p.measured)} r="2.4" fill="var(--signal)" />)}
        {isRabi && <line x1={sx(rabi.fit)} y1={PAD} x2={sx(rabi.fit)} y2={H - PAD} stroke="var(--border-strong)" strokeDasharray="3 3" />}
      </svg>
      <p className="fig-dm-readout">
        <span>fit: <b>{result}</b></span>
        {!isRabi && <span>fringe period: <b>{(1 / ramsey.fit).toFixed(2)} µs</b></span>}
      </p>
      <SettledReadout text={`${isRabi ? 'Rabi sweep' : 'Ramsey fringes'}: fitted ${result}.`} />
    </div>
  )
}
