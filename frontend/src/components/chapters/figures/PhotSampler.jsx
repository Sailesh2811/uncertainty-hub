import { useMemo, useState } from 'react'
import {
  haarUnitary, bosonDistribution, samplePatterns, totalVariation, collisionFreeProbability, patternCount,
} from '../../../lib/quantum/photonics.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a small boson sampler.
 *
 * n photons enter the first n modes of a seeded random m-mode interferometer.
 * Every output pattern's probability is computed exactly from a permanent.
 * The bars show the twelve likeliest patterns for identical photons, the
 * hollow marks the same patterns for distinguishable photons, and the ticks
 * the frequencies in 1,000 seeded samples.
 */

const SHOTS = 1000

export default function PhotSampler() {
  const [m, setM] = useState(6)
  const [n, setN] = useState(3)
  const [seed, setSeed] = useState(1)
  const nn = Math.min(n, m)
  const { dist, counts } = useMemo(() => {
    const d = bosonDistribution(haarUnitary(m, seed), nn)
    return { dist: d, counts: samplePatterns(d, SHOTS, seed) }
  }, [m, nn, seed])
  const { order, top, tvd, cf, cfd } = useMemo(() => {
    const o = dist.map((d, i) => ({ ...d, freq: counts[i] / SHOTS })).sort((a, b) => b.p - a.p).slice(0, 12)
    return {
      order: o,
      top: Math.max(...o.map((d) => Math.max(d.p, d.pDist, d.freq)), 0.01),
      tvd: totalVariation(dist.map((d) => d.p), dist.map((d) => d.pDist)),
      cf: collisionFreeProbability(dist),
      cfd: collisionFreeProbability(dist, 'pDist'),
    }
  }, [dist, counts])

  const W = 320
  const H = 150
  const bw = (W - 20) / 12
  const sy = (p) => H - 34 - (p / top) * (H - 50)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Modes">
          {[4, 5, 6, 7, 8].map((k) => (
            <button key={k} type="button" className={`fig-dm-chip${m === k ? ' is-on' : ''}`} aria-pressed={m === k} onClick={() => setM(k)}>m = {k}</button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Photons">
          {[2, 3, 4].map((k) => (
            <button key={k} type="button" className={`fig-dm-chip${n === k ? ' is-on' : ''}`} aria-pressed={n === k} onClick={() => setN(k)}>n = {k}</button>
          ))}
          <button type="button" className="fig-dm-chip" onClick={() => setSeed((s) => s + 1)}>New interferometer</button>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '26rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`${nn} photons in ${m} modes. Distance between identical and distinguishable predictions ${tvd.toFixed(3)}.`}>
        <line x1="10" y1={H - 34} x2={W - 10} y2={H - 34} stroke="var(--border)" />
        {order.map((d, i) => {
          const x = 10 + i * bw
          return (
            <g key={d.pattern.join('')}>
              <rect x={x + 2} y={sy(d.p)} width={bw - 4} height={H - 34 - sy(d.p)} fill="var(--ch-accent)" opacity="0.8" />
              <rect x={x + bw / 2 - 3} y={sy(d.pDist) - 3} width="6" height="6" fill="none" stroke="var(--text-primary)" />
              <line x1={x + 1} x2={x + bw - 1} y1={sy(d.freq)} y2={sy(d.freq)} stroke="var(--signal)" strokeWidth="2" />
              <text x={x + bw / 2} y={H - 22} fontSize="6.5" textAnchor="middle" fill="var(--text-muted)"
                transform={`rotate(-40 ${x + bw / 2} ${H - 22})`}>{d.pattern.join('')}</text>
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>Patterns C(m + n − 1, n): <b>{patternCount(nn, m)}</b></span>
        <span>No two photons together: <b>{cf.toFixed(3)}</b> identical, <b>{cfd.toFixed(3)}</b> distinguishable</span>
        <span>Distance between the two predictions: <b>{tvd.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`${nn} photons in ${m} modes: ${patternCount(nn, m)} patterns; collision free ${cf.toFixed(3)} for identical photons and ${cfd.toFixed(3)} for distinguishable.`} />
    </div>
  )
}
