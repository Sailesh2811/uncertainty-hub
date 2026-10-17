import { useMemo, useState } from 'react'
import { PATH_SIZE, pathEvolver, ctqwProbabilities } from './quantumWalks.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — a walk with no coin at all.
 *
 * The register is nine nodes on a path, the walker starts in the middle, and
 * the whole evolution is U(t) = e^{-iHt} with H the path's own adjacency
 * matrix: one entry off the diagonal for every edge, nothing else. There is
 * no coin qubit anywhere in this construction, and no discrete step to point
 * to. t is an ordinary real number, and the probabilities below are read off
 * the same closed-form evolution the Hamiltonian simulation chapter's
 * circuit was built to reproduce, evaluated here directly rather than
 * through gates.
 */

const W = 300
const H = 140
const PAD = 24

export default function QwContinuous() {
  const [t, setT] = useState(1.5)
  const probs = useMemo(() => ctqwProbabilities(pathEvolver, t), [t])
  const maxProb = Math.max(...probs, 0.05)
  const barW = (W - 2 * PAD) / PATH_SIZE

  const xPix = (i) => PAD + i * barW
  const yPix = (p) => PAD + (1 - p / maxProb) * (H - 2 * PAD)
  const mid = Math.floor(PATH_SIZE / 2)

  return (
    <div className="fig12-panel fig-qw-panel">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Node-by-node probability on a 9-node path, at time t">
        <line className="fig12-axis is-faint" x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} />
        {probs.map((p, i) => (
          <rect
            key={i}
            className={`fig-qw-bar is-quantum${i === mid ? ' is-start' : ''}`}
            x={xPix(i) + barW * 0.15}
            y={yPix(p)}
            width={barW * 0.7}
            height={H - PAD - yPix(p)}
          />
        ))}
        {probs.map((_, i) => (
          <text key={i} className="fig12-axis-label" x={xPix(i) + barW / 2} y={H - 8} textAnchor="middle">{i}</text>
        ))}
      </svg>

      <label className="fig12-slider">
        <span>t = <b>{t.toFixed(2)}</b></span>
        <input type="range" min="0" max="8" step="0.05" value={t} onChange={(e) => setT(Number(e.target.value))} aria-valuetext={`t ${t.toFixed(2)}`} />
      </label>

      <dl className="fig12-readout">
        <div><dt>Probability still at node {mid}</dt><dd className="is-key">{probs[mid].toFixed(3)}</dd></div>
        <div><dt>Total probability</dt><dd>{probs.reduce((s, p) => s + p, 0).toFixed(3)}</dd></div>
      </dl>
      <SettledReadout text={`t ${t.toFixed(2)}: probability still at node ${mid} is ${probs[mid].toFixed(3)}.`} />

      <p className="fig12-note">
        At t = 0 the walker sits entirely on node {mid}. Drag t up and watch
        probability spread outward to both neighbours at once, then further,
        with no coin, no shift and no discrete step anywhere in the
        construction: only H and a single real-valued time.
      </p>
    </div>
  )
}
