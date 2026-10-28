import { useMemo, useState } from 'react'
import {
  heraldedLink, expectedAttempts, bothReady, meanIdle, idleDecayFactor, simulateTwoLinks,
} from '../../../lib/quantum/repeaterMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - two heralded links, and the one that waits.
 *
 * Set the segment length. The success probability per attempt is the fibre
 * transmission p = 10^(−0.02 L), and each attempt takes a round trip 2L/c.
 * The bars are the mean attempts for one link (1/p), for both of two links
 * ((3 − 2p)/(p(2 − p))), and the mean idle time of the link that finished
 * first. A seeded simulation of 20,000 pairs of links sits beside the
 * formula. With memory time T, the stored pair keeps the fraction E[xᵂ] of
 * its Werner parameter, x = e^(−τ/T).
 */

const MEMORY = [1, 10, 100, 1000]

export default function RepWaiting() {
  const [km, setKm] = useState(50)
  const [T, setT] = useState(10)
  const { p, attemptSeconds: tau } = heraldedLink(km)
  const x = Math.exp(-tau / (T / 1000))
  const sim = useMemo(() => simulateTwoLinks(p, { trials: 20000, seed: 7, x }), [p, x])
  const bars = [
    { k: 'One link, 1/p', v: expectedAttempts(p) },
    { k: 'Both links', v: bothReady(p) },
    { k: 'Idle, first link', v: meanIdle(p) },
  ]
  const max = Math.max(...bars.map((b) => b.v))
  const g = idleDecayFactor(p, x)
  const ms = (n) => `${(n * tau * 1000).toFixed(2)} ms`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Segment L</span>
          <input type="range" min="10" max="100" step="5" value={km} onChange={(e) => setKm(Number(e.target.value))}
            aria-label="Segment length in km" aria-valuetext={`${km} km`} />
          <b>{km} km</b>
        </label>
      </div>
      <div className="fig-dm-row" role="group" aria-label="Memory time T">
        <span className="fig-dm-readout" style={{ minWidth: '4.5rem' }}>Memory T</span>
        {MEMORY.map((m) => (
          <button key={m} type="button" aria-pressed={T === m} className={`fig-dm-chip${T === m ? ' is-on' : ''}`} onClick={() => setT(m)}>{m} ms</button>
        ))}
      </div>

      <svg viewBox="0 0 300 110" role="img" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }}
        aria-label={`At ${km} km, p is ${p.toFixed(3)}. One link takes ${expectedAttempts(p).toFixed(2)} attempts on average, both take ${bothReady(p).toFixed(2)}.`}>
        {bars.map((b, i) => (
          <g key={b.k}>
            <text x={4} y={24 + i * 32} fontSize="10" fill="var(--text-secondary)">{b.k}</text>
            <rect x={100} y={14 + i * 32} width={150} height={14} rx="2" fill="var(--meter-track)" />
            <rect x={100} y={14 + i * 32} width={150 * (b.v / max)} height={14} rx="2" fill={i === 1 ? 'var(--ch-accent)' : 'var(--text-secondary)'} />
            <text x={296} y={25 + i * 32} fontSize="10" textAnchor="end" fill="var(--text-primary)">{b.v.toFixed(2)}</text>
          </g>
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>p = <b>{p.toFixed(3)}</b></span>
        <span>Round trip τ = <b>{(tau * 1000).toFixed(2)} ms</b></span>
        <span>Both ready: <b>{ms(bothReady(p))}</b></span>
        <span>Simulated: <b>{sim.meanMax.toFixed(2)}</b> attempts</span>
        <span>Stored pair keeps <b>{g.toFixed(3)}</b> of its Werner parameter</span>
      </p>
      <SettledReadout text={`Segment ${km} km, memory ${T} ms: p ${p.toFixed(3)}, both links ready after ${bothReady(p).toFixed(2)} attempts, the stored pair keeps ${g.toFixed(3)} of its Werner parameter.`} />
    </div>
  )
}
