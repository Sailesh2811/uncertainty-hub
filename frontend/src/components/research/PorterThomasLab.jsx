import { useMemo, useState } from 'react'
import { BarChart3, Cpu } from 'lucide-react'
import {
  QUBIT_OPTIONS, idealDistribution, porterThomasHistogram, distributionMetrics,
} from '../../lib/research/rcsXeb.js'

// Porter–Thomas laboratory: the statistical signature of a genuinely random
// quantum circuit. For a deep Haar-random circuit the output probabilities obey
// P(p) = N e^{-Np}, i.e. the rescaled y = N·p follows a unit-mean exponential.
// Here you watch a shallow circuit (peaked, structured) converge to that law as
// depth grows, and read off the collision probability and variance that
// quantify anti-concentration.

const DEPTHS = [1, 2, 3, 4, 6, 8, 12, 16]

export default function PorterThomasLab() {
  const [n, setN] = useState(10)
  const [depth, setDepth] = useState(12)
  const [seed, setSeed] = useState(1)

  const { hist, metrics } = useMemo(() => {
    const dist = idealDistribution(n, depth, seed)
    return {
      hist: porterThomasHistogram(dist.probs, 40, 6),
      metrics: distributionMetrics(dist.probs),
    }
  }, [n, depth, seed])

  // How close to Porter–Thomas? Ratio of measured collision to the PT ideal;
  // 1.0 means fully anti-concentrated, large means still peaked/structured.
  const collisionRatio = metrics.collision / metrics.collisionPT

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Why is a random circuit hard to fake? Because its output probabilities are themselves random —
        distributed as <strong>Porter–Thomas</strong>: <em>P(p) = N·e<sup>−Np</sup></em>, so the
        rescaled height <em>y = 2ⁿp</em> follows a unit exponential <em>e<sup>−y</sup></em>. Shallow
        circuits are peaked and easy to sample; only once the circuit is deep enough to{' '}
        <strong>anti-concentrate</strong> does the histogram collapse onto the exponential — and that is
        exactly the regime where classical spoofing becomes intractable.
      </p>

      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Cpu size={13} style={{ verticalAlign: '-2px' }} /> Circuit</span>
          <span className="vqe-bond-readout">exact 2ⁿ = {(1 << n).toLocaleString()} probabilities</span>
        </div>
        <div className="rw-control-grid">
          <div className="rw-control">
            <span className="rw-control-label">Qubits n</span>
            <div className="bell-gate-row">
              {QUBIT_OPTIONS.map((q) => (
                <button key={q} type="button" className={`qaoa-pill${n === q ? ' is-on' : ''}`} onClick={() => setN(q)}>{q}</button>
              ))}
            </div>
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Depth = {depth} cycles</span>
            <div className="bell-gate-row">
              {DEPTHS.map((d) => (
                <button key={d} type="button" className={`qaoa-pill${depth === d ? ' is-on' : ''}`} onClick={() => setDepth(d)}>{d}</button>
              ))}
            </div>
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Circuit instance</span>
            <div className="qrng-control-btns">
              <button type="button" className="qrng-btn-ghost" onClick={() => setSeed((s) => s + 1)}>New random circuit (#{seed})</button>
            </div>
          </div>
        </div>
      </div>

      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><BarChart3 size={13} style={{ verticalAlign: '-2px' }} /> Rescaled-probability histogram vs Porter–Thomas</span>
          <span className="vqe-bond-readout">y = 2ⁿ·p</span>
        </div>
        <PTHistogram hist={hist} />
        <div className="qgan-legend" style={{ marginTop: 6 }}>
          <span className="qgan-legend-item"><span className="qgan-swatch" style={{ background: 'var(--track-research)' }} /> observed density</span>
          <span className="qgan-legend-item"><span className="rcs-legend-dash" /> theory e<sup>−y</sup></span>
        </div>
      </div>

      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Anti-concentration metrics</span>
          <span className="vqe-bond-readout">ideal Porter–Thomas targets shown</span>
        </div>
        <div className="qaoa-scoreboard">
          <div className={`qaoa-stat${collisionRatio < 1.15 ? ' is-good' : ''}`}>
            <span className="qaoa-stat-label">Collision Σp²</span>
            <span className="qaoa-stat-value">{metrics.collision.toExponential(2)}</span>
            <span className="qaoa-stat-sub">PT ideal {metrics.collisionPT.toExponential(2)}</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Collision ratio</span>
            <span className="qaoa-stat-value">{collisionRatio.toFixed(2)}×</span>
            <span className="qaoa-stat-sub">→ 1.0 when anti-concentrated</span>
          </div>
          <div className={`qaoa-stat${Math.abs(metrics.varRescaled - 1) < 0.15 ? ' is-good' : ''}`}>
            <span className="qaoa-stat-label">Variance of y</span>
            <span className="qaoa-stat-value">{metrics.varRescaled.toFixed(2)}</span>
            <span className="qaoa-stat-sub">exp. dist → 1.0</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Uniform floor</span>
            <span className="qaoa-stat-value">{metrics.collisionUniform.toExponential(2)}</span>
            <span className="qaoa-stat-sub">1/2ⁿ (fully mixed)</span>
          </div>
        </div>
        <p className="qrng-empty" style={{ marginTop: 8 }}>
          At low depth the histogram is spiked near y = 0 (most strings nearly forbidden, a few likely)
          and the collision ratio is well above 1. Increase depth: the curve relaxes onto{' '}
          <em>e<sup>−y</sup></em>, the variance approaches 1, and Σp² approaches the Porter–Thomas value
          2/(2ⁿ+1) — the circuit is now maximally scrambled.
        </p>
      </div>
    </div>
  )
}

function PTHistogram({ hist }) {
  const W = 620, H = 280, padL = 48, padR = 16, padT = 16, padB = 40
  const { centers, observed, theory } = hist
  const yMaxData = Math.max(1, ...observed, ...theory)
  const xMax = centers[centers.length - 1] + (centers[1] - centers[0]) / 2
  const xOf = (y) => padL + (y / xMax) * (W - padL - padR)
  const yOf = (d) => padT + (1 - d / yMaxData) * (H - padT - padB)
  const barW = (W - padL - padR) / centers.length - 2

  let theoryPath = ''
  for (let b = 0; b < centers.length; b++) {
    theoryPath += `${b === 0 ? 'M' : ' L'}${xOf(centers[b]).toFixed(1)},${yOf(theory[b]).toFixed(1)}`
  }

  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Porter-Thomas histogram">
        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <line key={g} x1={padL} y1={yOf(g * yMaxData)} x2={W - padR} y2={yOf(g * yMaxData)} className="qpe-axis-line" opacity="0.25" />
        ))}
        {/* observed bars */}
        {centers.map((c, b) => {
          const h = (H - padT - padB) * (observed[b] / yMaxData)
          return <rect key={b} x={xOf(c) - barW / 2} y={H - padB - h} width={barW} height={Math.max(0, h)} className="rcs-pt-bar" />
        })}
        {/* theory curve */}
        <path d={theoryPath} fill="none" stroke="var(--_level-color)" strokeWidth="2.4" strokeDasharray="6 4" />
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        {[0, 1, 2, 3, 4, 5, 6].map((y) => (
          <text key={y} x={xOf(y)} y={H - 22} textAnchor="middle" className="vqe-axis">{y}</text>
        ))}
        <text x={(W + padL) / 2} y={H - 6} textAnchor="middle" className="vqe-axis">rescaled probability y = 2ⁿp</text>
        <text x={16} y={H / 2} textAnchor="middle" className="vqe-axis" transform={`rotate(-90 16 ${H / 2})`}>probability density</text>
      </svg>
    </div>
  )
}
