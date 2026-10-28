import { useState } from 'react'
import { expectationWithError } from '../../../lib/quantum/readoutMitigation.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - an expectation value from counts.
 *
 * Choose how many of the shots read 1. ⟨Z⟩ = (N0 − N1)/N is drawn on the line
 * from −1 to +1 with its ±1 standard error √((1 − ⟨Z⟩²)/N). The error bar
 * shrinks to nothing at the ends, where every shot agrees.
 */

const W = 300
const H = 90
const PAD = 24
const sx = (z) => PAD + ((z + 1) / 2) * (W - 2 * PAD)
const SHOTS = [100, 1000, 10000]

export default function RunEstimator() {
  const [N, setN] = useState(1000)
  const [frac1, setFrac1] = useState(0.12)
  const N1 = Math.round(frac1 * N)
  const N0 = N - N1
  const { value, error } = expectationWithError({ 0: N0, 1: N1 })
  const fmt = (v) => `${v < -5e-5 ? '−' : ''}${Math.abs(v).toFixed(3)}`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Shots N">
          {SHOTS.map((n) => (
            <button key={n} type="button" className={`fig-dm-chip${N === n ? ' is-on' : ''}`} aria-pressed={N === n} onClick={() => setN(n)}>
              N = {n.toLocaleString('en-US')}
            </button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Share read 1</span>
          <input type="range" min="0" max="1" step="0.01" value={frac1} onChange={(e) => setFrac1(Number(e.target.value))}
            aria-label="Share of shots read 1" aria-valuetext={frac1.toFixed(2)} />
          <b>{frac1.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ display: 'block', margin: '0 auto', maxWidth: '22rem' }}
        aria-label={`Expectation of Z is ${fmt(value)} plus or minus ${error.toFixed(3)}.`}>
        <line x1={sx(-1)} x2={sx(1)} y1={45} y2={45} stroke="var(--border-strong)" />
        {[-1, -0.5, 0, 0.5, 1].map((z) => (
          <g key={z}>
            <line x1={sx(z)} x2={sx(z)} y1={41} y2={49} stroke="var(--border-strong)" />
            <text x={sx(z)} y={64} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{z < 0 ? `−${-z}` : z}</text>
          </g>
        ))}
        <rect x={sx(Math.max(-1, value - error))} width={Math.max(1, sx(Math.min(1, value + error)) - sx(Math.max(-1, value - error)))}
          y={38} height={14} fill="var(--signal-soft)" stroke="var(--signal)" />
        <circle cx={sx(value)} cy={45} r="5" fill="var(--signal)" />
        <text x={sx(-1)} y={22} fontSize="9" fill="var(--text-muted)">all 1</text>
        <text x={sx(1)} y={22} fontSize="9" textAnchor="end" fill="var(--text-muted)">all 0</text>
        <text x={W / 2} y={H - 6} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">⟨Z⟩ = (N0 − N1)/N</text>
      </svg>

      <p className="fig-dm-readout">
        <span>N0 = <b>{N0}</b>, N1 = <b>{N1}</b></span>
        <span>⟨Z⟩ = <b>{fmt(value)} ± {error.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`${N0} zeros and ${N1} ones: expectation of Z ${fmt(value)} plus or minus ${error.toFixed(3)}.`} />
    </div>
  )
}
