import { useState } from 'react'
import { interceptTree, interceptError } from '../../../lib/quantum/qkdAttacks.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - intercept and resend as a probability tree.
 *
 * Follow one sifted qubit (Alice and Bob used the same basis). Eve touches it
 * with probability f. If she does, her basis matches Alice's with
 * probability 1/2 and she resends the right state; otherwise she resends a
 * state of the other basis, and Bob's result is a fair coin. Each leaf
 * carries the product of the branch probabilities on its path; only the last
 * one is an error, so the error rate is f · 1/2 · 1/2 = f/4.
 */

const W = 320
const H = 210

export default function QkdTree() {
  const [f, setF] = useState(1)
  const leaves = interceptTree(f)
  const e = interceptError(f)

  const nodes = {
    root: [20, 105],
    left: [110, 40],
    eve: [110, 150],
    right: [200, 110],
    wrong: [200, 190],
  }
  const leafPos = [[300, 40], [300, 110], [300, 160], [300, 200]]
  const edge = (a, b, label, key) => (
    <g key={key}>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="var(--border-strong)" strokeWidth="1.5" />
      <text x={(a[0] + b[0]) / 2} y={(a[1] + b[1]) / 2 - 5} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">{label}</text>
    </g>
  )

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Eve intercepts f</span>
          <input type="range" min="0" max="1" step="0.05" value={f} onChange={(ev) => setF(Number(ev.target.value))}
            aria-label="Eve intercepts f" aria-valuetext={f.toFixed(2)} />
          <b>{f.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W + 60} ${H + 10}`} className="fig-qc-curve" style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Probability tree for intercept and resend at f ${f.toFixed(2)}. Error leaf probability ${e.toFixed(3)}.`}>
        {edge(nodes.root, nodes.left, `1 − f`, 'a')}
        {edge(nodes.root, nodes.eve, 'f', 'b')}
        {edge(nodes.left, leafPos[0], '', 'c')}
        {edge(nodes.eve, leafPos[1], 'right basis ½', 'd')}
        {edge(nodes.eve, nodes.wrong, 'wrong ½', 'e')}
        {edge(nodes.wrong, leafPos[2], 'Bob right ½', 'f')}
        {edge(nodes.wrong, leafPos[3], '', 'g')}
        <text x={250} y={212} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">Bob wrong ½</text>
        {Object.values(nodes).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill="var(--text-muted)" />)}
        {leaves.map((l, i) => {
          const [x, y] = leafPos[i]
          return (
            <g key={l.path}>
              <circle cx={x} cy={y} r="6" fill={l.error ? 'var(--signal)' : 'var(--ch-accent)'} />
              <text x={x + 10} y={y + 4} fontSize="10" fill={l.error ? 'var(--signal)' : 'var(--text-secondary)'} fontWeight={l.error ? 700 : 400}>
                {l.p.toFixed(3)}{l.error ? ' wrong' : ''}
              </text>
            </g>
          )
        })}
        <text x={nodes.left[0]} y={nodes.left[1] - 10} fontSize="10" textAnchor="middle" fill="var(--text-muted)">untouched</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Error rate f/4 = <b>{e.toFixed(3)}</b></span>
        <span>Leaves add to <b>{leaves.reduce((s, l) => s + l.p, 0).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Eve intercepts ${f.toFixed(2)}: the sifted error rate is ${e.toFixed(3)}.`} />
    </div>
  )
}
