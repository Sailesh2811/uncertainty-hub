import { useState } from 'react'
import RichMathText from '../RichMathText.jsx'
import GuidedExperiments from './GuidedExperiments.jsx'

// Discrete-time quantum walk on a line with a Hadamard coin.
// State: complex amplitudes over (position, coin ∈ {0,1}).
// Each step: Hadamard on the coin, then shift (coin 0 → left, coin 1 → right).
const cx = (re, im = 0) => ({ re, im })
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im)
const cscale = (a, s) => cx(a.re * s, a.im * s)
const cabs2 = (a) => a.re * a.re + a.im * a.im

const MAX = 40 // half-width of the line

function simulate(steps) {
  // amp[coin][pos], pos index 0..2*MAX, center = MAX
  const size = 2 * MAX + 1
  let amp = [new Array(size).fill(null).map(() => cx(0)), new Array(size).fill(null).map(() => cx(0))]
  // symmetric start: (|0⟩ + i|1⟩)/√2 at the origin
  amp[0][MAX] = cx(1 / Math.SQRT2, 0)
  amp[1][MAX] = cx(0, 1 / Math.SQRT2)

  for (let s = 0; s < steps; s += 1) {
    const next = [new Array(size).fill(null).map(() => cx(0)), new Array(size).fill(null).map(() => cx(0))]
    for (let p = 0; p < size; p += 1) {
      const a0 = amp[0][p], a1 = amp[1][p]
      if (cabs2(a0) < 1e-18 && cabs2(a1) < 1e-18) continue
      // Hadamard coin
      const c0 = cscale(cadd(a0, a1), 1 / Math.SQRT2)
      const c1 = cscale(cadd(a0, cscale(a1, -1)), 1 / Math.SQRT2)
      // shift
      if (p - 1 >= 0) next[0][p - 1] = cadd(next[0][p - 1], c0)
      if (p + 1 < size) next[1][p + 1] = cadd(next[1][p + 1], c1)
    }
    amp = next
  }

  const dist = new Array(size).fill(0)
  for (let p = 0; p < size; p += 1) dist[p] = cabs2(amp[0][p]) + cabs2(amp[1][p])
  return dist
}

// Classical binomial random walk distribution after N steps.
function classical(steps) {
  const size = 2 * MAX + 1
  const dist = new Array(size).fill(0)
  // P(position = 2k - steps) = C(steps,k) / 2^steps
  let logC = 0 // log of binomial coeff, computed incrementally
  for (let k = 0; k <= steps; k += 1) {
    if (k > 0) logC += Math.log((steps - k + 1) / k)
    const prob = Math.exp(logC - steps * Math.log(2))
    const pos = MAX + (2 * k - steps)
    if (pos >= 0 && pos < size) dist[pos] += prob
  }
  return dist
}

export default function QuantumWalkLab({ lesson }) {
  const [steps, setSteps] = useState(25)

  const q = simulate(steps)
  const c = classical(steps)
  // restrict view to populated range
  const lo = MAX - steps - 1, hi = MAX + steps + 1
  const view = []
  for (let p = Math.max(0, lo); p <= Math.min(2 * MAX, hi); p += 1) {
    view.push({ pos: p - MAX, q: q[p], c: c[p] })
  }
  const maxP = Math.max(...view.map(v => Math.max(v.q, v.c)), 1e-9)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Move the step slider slowly and compare the two sets of bars at each stop." />
      <div className="soft-panel p-4 md:p-5">
        <RichMathText as="p" style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
          A Hadamard-coin walker explores positions in superposition. Interference pushes probability toward
          two ballistic peaks at the edges: spreading proportional to N, instead of the slow √N bell-curve of a classical
          random walk. Slide the number of steps to compare.
        </RichMathText>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span className="section-eyebrow">Steps</span>
          <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{steps}</span>
        </div>
        <input type="range" min={1} max={MAX} step={1} value={steps}
          onChange={e => setSteps(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent)' }} />
      </div>

      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', gap: 16, marginBottom: 12, flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
            <span style={{ width: 12, height: 12, borderRadius: 3, background: 'var(--accent)' }} /> Quantum walk
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
            <span style={{ width: 12, height: 12, borderRadius: 3, background: 'rgba(148,163,184,0.6)' }} /> Classical walk
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 200 }}>
          {view.map(v => (
            <div key={v.pos} style={{ flex: 1, position: 'relative', height: '100%', display: 'flex', alignItems: 'flex-end', minWidth: 0 }}>
              {/* classical (behind) */}
              <div style={{
                position: 'absolute', bottom: 0, left: '15%', right: '15%',
                height: `${(v.c / maxP) * 100}%`, background: 'rgba(148,163,184,0.45)', borderRadius: '2px 2px 0 0',
              }} />
              {/* quantum (front) */}
              <div style={{
                position: 'relative', width: '70%', marginLeft: '15%',
                height: `${(v.q / maxP) * 100}%`, minHeight: v.q > 1e-4 ? 1 : 0,
                background: 'var(--accent)', borderRadius: '2px 2px 0 0', opacity: 0.85,
              }} />
            </div>
          ))}
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
          position relative to start (−{steps} … +{steps})
        </p>
      </div>
    </div>
  )
}
