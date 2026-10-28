import { useState } from 'react'
import { poisson } from '../../../lib/quantum/bosonic.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. 1: the photon-number distribution of a Fock state and of a coherent
 * state. A Fock state |n⟩ is one bar. A coherent state |α⟩ is a Poisson
 * spread with mean |α|² and standard deviation |α|, read straight off
 * lib/quantum/bosonic.js.
 */

const W = 300
const H = 140
const L = 30
const B = 26
const T = 10
const NMAX = 16
const bw = (W - L - 8) / (NMAX + 1)

export default function BosonFock() {
  const [kind, setKind] = useState('coherent')
  const [nbar, setNbar] = useState(4)
  const [n, setN] = useState(4)
  const probs = Array.from({ length: NMAX + 1 }, (_, k) => (kind === 'fock' ? (k === n ? 1 : 0) : poisson(nbar, k)))
  const top = Math.max(0.25, ...probs)
  const sy = (p) => H - B - (H - B - T) * (p / top)
  const mean = kind === 'fock' ? n : nbar
  const sd = kind === 'fock' ? 0 : Math.sqrt(nbar)
  const peak = probs.indexOf(Math.max(...probs))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="State">
          {[['coherent', 'Coherent |α⟩'], ['fock', 'Fock |n⟩']].map(([id, lbl]) => (
            <button key={id} type="button" className={`fig-dm-chip${kind === id ? ' is-on' : ''}`} aria-pressed={kind === id} onClick={() => setKind(id)}>{lbl}</button>
          ))}
        </div>
        {kind === 'coherent' ? (
          <label className="fig-dm-slider">
            <span>|α|²</span>
            <input type="range" min="0" max="9" step="0.5" value={nbar} onChange={(e) => setNbar(Number(e.target.value))}
              aria-label="Mean photon number |α|²" aria-valuetext={String(nbar)} />
            <b>{nbar}</b>
          </label>
        ) : (
          <label className="fig-dm-slider">
            <span>n</span>
            <input type="range" min="0" max="12" step="1" value={n} onChange={(e) => setN(Number(e.target.value))}
              aria-label="Photon number n" aria-valuetext={String(n)} />
            <b>{n}</b>
          </label>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`Photon number distribution, mean ${mean}, standard deviation ${sd.toFixed(2)}.`}>
        <line x1={L} y1={H - B} x2={W - 8} y2={H - B} stroke="var(--border)" />
        {probs.map((p, k) => (
          <rect key={k} x={L + k * bw + 1} y={sy(p)} width={bw - 2} height={H - B - sy(p)} fill="var(--ch-accent)" />
        ))}
        {[0, 4, 8, 12, 16].map((k) => (
          <text key={k} x={L + k * bw + bw / 2} y={H - B + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{k}</text>
        ))}
        <text x={L - 4} y={sy(top) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{top.toFixed(2)}</text>
        <text x={L - 4} y={H - B + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">0</text>
        <text x={(L + W) / 2} y={H - 3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">photon number n</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Mean <b>{mean}</b></span>
        <span>Spread <b>{sd.toFixed(2)}</b></span>
        <span>Most likely n <b>{peak}</b> (P = <b>{probs[peak].toFixed(3)}</b>)</span>
      </p>
      <SettledReadout text={`${kind === 'fock' ? `Fock state ${n}` : `Coherent state, mean ${nbar}`}: spread ${sd.toFixed(2)}, most likely ${peak} photons.`} />
    </div>
  )
}
