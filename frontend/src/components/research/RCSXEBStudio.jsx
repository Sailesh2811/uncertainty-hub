import { useMemo, useRef, useState } from 'react'
import { Play, Dice5, Cpu, Activity, Gauge, RefreshCw } from 'lucide-react'
import {
  QUBIT_OPTIONS, entanglingPairs, idealDistribution, runExperiment,
} from '../../lib/research/rcsXeb.js'

// Interactive Random-Circuit-Sampling + linear-XEB instrument.
//   * pick n qubits, circuit depth, per-gate error rates and shot count;
//   * see the brickwork circuit structure and its "speckled" ideal output
//     distribution (anti-concentration);
//   * measure the linear-XEB fidelity from noisy samples and watch it track the
//     predicted circuit fidelity;
//   * run an XEB-vs-depth scan to see fidelity decay exponentially with volume.

const DEPTHS = [2, 4, 6, 8, 10, 12, 14, 16, 20]

export default function RCSXEBStudio() {
  const [n, setN] = useState(8)
  const [depth, setDepth] = useState(10)
  const [e1, setE1] = useState(0.002)   // 1-qubit gate error
  const [e2, setE2] = useState(0.01)    // 2-qubit gate error
  const [shots, setShots] = useState(20000)
  const [seed, setSeed] = useState(1)

  const exp = useMemo(
    () => runExperiment({ n, depth, e1, e2, shots, seed }),
    [n, depth, e1, e2, shots, seed],
  )

  // Top output strings, for the "speckle" bar view.
  const top = useMemo(() => {
    const dist = idealDistribution(n, depth, seed)
    const idx = Array.from(dist.probs.keys())
    idx.sort((a, b) => dist.probs[b] - dist.probs[a])
    const dim = dist.probs.length
    return idx.slice(0, 32).map((i) => ({
      i, p: dist.probs[i], bits: i.toString(2).padStart(n, '0'),
      rescaled: dim * dist.probs[i],
    }))
  }, [n, depth, seed])

  const [scan, setScan] = useState(null)
  const [scanning, setScanning] = useState(false)
  const scanRef = useRef({ active: false })

  function runScan() {
    if (scanning) return
    setScanning(true)
    scanRef.current.active = true
    const results = []
    let di = 0
    const step = () => {
      if (!scanRef.current.active) { setScanning(false); return }
      if (di >= DEPTHS.length) { setScanning(false); return }
      const d = DEPTHS[di]
      const r = runExperiment({ n, depth: d, e1, e2, shots: Math.min(shots, 20000), seed })
      results.push({ depth: d, xeb: r.xeb, predicted: r.fidelity })
      setScan([...results])
      di++
      setTimeout(step, 0)
    }
    step()
  }
  function stopScan() { scanRef.current.active = false; setScanning(false) }

  const stateSpace = Math.pow(2, n)
  const xebPct = (exp.xeb * 100)
  const predPct = (exp.fidelity * 100)
  const agreement = exp.fidelity > 0 ? exp.xeb / exp.fidelity : 0
  const fmtAmps = (v) => v < 1000 ? `${v}` : v < 1e6 ? `${(v / 1000).toFixed(1)}K` : `${(v / 1e6).toFixed(1)}M`

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Random Circuit Sampling runs a <strong>random</strong> quantum circuit, collects measurement
        samples, and scores them with <strong>linear cross-entropy benchmarking</strong> —{' '}
        <em>F<sub>XEB</sub> = 2ⁿ · ⟨p<sub>ideal</sub>(x)⟩ − 1</em>. A perfect device gives F ≈ 1; a
        classical/uniform sampler gives F ≈ 0. Because a classical computer must evaluate those ideal
        probabilities to even score the device, reproducing the distribution at scale is the crux of a{' '}
        <strong>quantum-advantage</strong> claim.
      </p>

      {/* controls */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Cpu size={13} style={{ verticalAlign: '-2px' }} /> Experiment controls</span>
          <span className="vqe-bond-readout">2ⁿ = {stateSpace.toLocaleString()} amplitudes</span>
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
            <span className="rw-control-label">Circuit depth (cycles) = {depth}</span>
            <input type="range" min="1" max="24" step="1" value={depth} onChange={(e) => setDepth(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">1-qubit gate error e₁ = {(e1 * 100).toFixed(2)}%</span>
            <input type="range" min="0" max="0.02" step="0.0005" value={e1} onChange={(e) => setE1(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">2-qubit gate error e₂ = {(e2 * 100).toFixed(2)}%</span>
            <input type="range" min="0" max="0.05" step="0.001" value={e2} onChange={(e) => setE2(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Shots = {shots.toLocaleString()}</span>
            <input type="range" min="2000" max="100000" step="2000" value={shots} onChange={(e) => setShots(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Circuit instance (seed)</span>
            <div className="qrng-control-btns">
              <button type="button" className="qrng-btn-ghost" onClick={() => setSeed((s) => s + 1)}>
                <Dice5 size={14} /> New random circuit (#{seed})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* circuit structure */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Brickwork circuit — Haar-random 1-qubit gates + CZ</span>
          <span className="vqe-bond-readout">{exp.oneQ} single · {exp.twoQ} CZ · {exp.gates} gates</span>
        </div>
        <CircuitDiagram n={n} depth={Math.min(depth, 8)} truncated={depth > 8} />
      </div>

      {/* XEB scoreboard */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Gauge size={13} style={{ verticalAlign: '-2px' }} /> Cross-entropy benchmarking</span>
          <span className="vqe-bond-readout">linear XEB from {shots.toLocaleString()} samples</span>
        </div>
        <div className="qaoa-scoreboard">
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Predicted fidelity</span>
            <span className="qaoa-stat-value">{predPct.toFixed(1)}%</span>
            <span className="qaoa-stat-sub">∏(1−e) over gates</span>
          </div>
          <div className="qaoa-stat is-good">
            <span className="qaoa-stat-label">Measured F<sub>XEB</sub></span>
            <span className="qaoa-stat-value">{xebPct.toFixed(1)}%</span>
            <span className="qaoa-stat-sub">normalized linear XEB</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">XEB / predicted</span>
            <span className="qaoa-stat-value">{agreement.toFixed(2)}</span>
            <span className="qaoa-stat-sub">≈1 ⇒ XEB tracks fidelity</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Classical cost</span>
            <span className="qaoa-stat-value">{fmtAmps(stateSpace)}</span>
            <span className="qaoa-stat-sub">amplitudes to store</span>
          </div>
        </div>
        <XEBGauge xeb={exp.xeb} predicted={exp.fidelity} />
      </div>

      {/* speckle / anti-concentration */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Activity size={13} style={{ verticalAlign: '-2px' }} /> Ideal output distribution (speckle)</span>
          <span className="vqe-bond-readout">top 32 of 2ⁿ bitstrings</span>
        </div>
        <SpeckleBars top={top} />
        <p className="rw-note">
          A deep random circuit <strong>anti-concentrates</strong>: no single bitstring dominates, and
          the rescaled heights <em>y = 2ⁿp</em> scatter around 1 following Porter–Thomas. That spread —
          not any peak — is the fingerprint XEB detects. Explore it fully in the Porter–Thomas lab tab.
        </p>
      </div>

      {/* XEB vs depth scan */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Fidelity decay: XEB vs circuit depth</span>
          <span className="vqe-bond-readout">e₁={(e1 * 100).toFixed(2)}% · e₂={(e2 * 100).toFixed(2)}%</span>
        </div>
        <DepthChart scan={scan} />
        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          {scanning
            ? <button type="button" className="qrng-btn-primary" onClick={stopScan}><RefreshCw size={15} className="animate-spin" /> Scanning…</button>
            : <button type="button" className="qrng-btn-primary" onClick={runScan}><Play size={16} /> Run depth scan</button>}
        </div>
      </div>
    </div>
  )
}

// --- circuit diagram ---------------------------------------------------------

function CircuitDiagram({ n, depth, truncated }) {
  const u = 34, pad = 46, right = 20
  const W = pad + depth * u + right
  const H = n * 30 + 20
  const y = (q) => 16 + q * 30
  const x = (layer) => pad + layer * u

  return (
    <div className="vqe-chart" style={{ width: '100%', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Random circuit" style={{ maxWidth: '100%' }}>
        {/* qubit wires + labels */}
        {Array.from({ length: n }, (_, q) => (
          <g key={`w${q}`}>
            <text x={10} y={y(q) + 4} className="vqe-axis">q{q}</text>
            <line x1={pad - 8} y1={y(q)} x2={W - 6} y2={y(q)} className="rcs-wire" />
          </g>
        ))}
        {Array.from({ length: depth }, (_, layer) => (
          <g key={`l${layer}`}>
            {/* single-qubit Haar boxes */}
            {Array.from({ length: n }, (_, q) => (
              <g key={`u${layer}-${q}`}>
                <rect x={x(layer) - 9} y={y(q) - 9} width={18} height={18} rx={4} className="rcs-gate" />
                <text x={x(layer)} y={y(q) + 3} textAnchor="middle" className="rcs-gate-label">U</text>
              </g>
            ))}
            {/* CZ entanglers (drawn just right of the single-qubit column) */}
            {entanglingPairs(n, layer).map(([a, b], k) => (
              <g key={`cz${layer}-${k}`}>
                <line x1={x(layer) + 13} y1={y(a)} x2={x(layer) + 13} y2={y(b)} className="rcs-cz-line" />
                <circle cx={x(layer) + 13} cy={y(a)} r={3.2} className="rcs-cz-dot" />
                <circle cx={x(layer) + 13} cy={y(b)} r={3.2} className="rcs-cz-dot" />
              </g>
            ))}
          </g>
        ))}
        {truncated && <text x={W - 4} y={H - 4} textAnchor="end" className="vqe-axis">…more cycles</text>}
      </svg>
    </div>
  )
}

// --- XEB gauge ---------------------------------------------------------------

function XEBGauge({ xeb, predicted }) {
  const W = 620, H = 56, padL = 10, padR = 10
  const track = W - padL - padR
  const clamp = (v) => Math.max(0, Math.min(1, v))
  const xw = clamp(xeb) * track
  const pw = clamp(predicted) * track
  const labelX = Math.max(padL + 40, Math.min(W - padR - 40, padL + pw))
  return (
    <div className="vqe-chart" style={{ width: '100%', marginTop: 10 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="XEB versus predicted fidelity">
        <rect x={padL} y={20} width={track} height={16} rx={8} className="rcs-gauge-track" />
        <rect x={padL} y={20} width={xw} height={16} rx={8} className="rcs-gauge-fill" />
        <line x1={padL + pw} y1={14} x2={padL + pw} y2={42} className="rcs-gauge-marker" />
        <text x={labelX} y={11} textAnchor="middle" className="vqe-axis">predicted fidelity {(predicted * 100).toFixed(0)}%</text>
        <text x={padL} y={52} className="vqe-axis">F = 0 (uniform)</text>
        <text x={W - padR} y={52} textAnchor="end" className="vqe-axis">F = 1 (ideal)</text>
      </svg>
    </div>
  )
}

// --- speckle bars ------------------------------------------------------------

function SpeckleBars({ top }) {
  const max = Math.max(...top.map((t) => t.rescaled), 1)
  return (
    <div className="rcs-speckle">
      {top.map((t) => (
        <div key={t.i} className="rcs-speckle-col" title={`|${t.bits}⟩  p=${t.p.toExponential(2)}  y=${t.rescaled.toFixed(2)}`}>
          <div className="rcs-speckle-bar" style={{ height: `${(t.rescaled / max) * 100}%` }} />
        </div>
      ))}
    </div>
  )
}

// --- depth-scan chart --------------------------------------------------------

function DepthChart({ scan }) {
  const W = 620, H = 260, padL = 48, padR = 16, padT = 16, padB = 40
  const dMax = 24
  const xOf = (d) => padL + (d / dMax) * (W - padL - padR)
  const yOf = (v) => padT + (1 - Math.max(0, Math.min(1, v))) * (H - padT - padB)

  if (!scan || scan.length === 0) {
    return (
      <div className="vqe-chart" style={{ width: '100%' }}>
        <p className="qrng-empty">Run the scan to plot measured XEB (points) against the predicted fidelity curve (line). Both fall roughly exponentially with depth — the deeper the circuit, the harder to hold fidelity, and the stronger the advantage claim.</p>
      </div>
    )
  }

  const predPath = 'M' + scan.map((s) => `${xOf(s.depth).toFixed(1)},${yOf(s.predicted).toFixed(1)}`).join(' L')
  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="XEB versus depth">
        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <g key={g}>
            <line x1={padL} y1={yOf(g)} x2={W - padR} y2={yOf(g)} className="qpe-axis-line" opacity="0.3" />
            <text x={padL - 8} y={yOf(g) + 4} textAnchor="end" className="vqe-axis">{g.toFixed(2)}</text>
          </g>
        ))}
        {[4, 8, 12, 16, 20, 24].map((d) => (
          <text key={d} x={xOf(d)} y={H - 22} textAnchor="middle" className="vqe-axis">{d}</text>
        ))}
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        <text x={(W + padL) / 2} y={H - 6} textAnchor="middle" className="vqe-axis">circuit depth (cycles)</text>
        <path d={predPath} fill="none" stroke="var(--_level-color)" strokeWidth="2" opacity="0.6" strokeDasharray="5 4" />
        {scan.map((s) => <circle key={s.depth} cx={xOf(s.depth)} cy={yOf(s.xeb)} r={4} fill="var(--_level-color)" />)}
      </svg>
      <div className="qgan-legend">
        <span className="qgan-legend-item"><span className="qgan-swatch" style={{ background: 'var(--track-research)' }} /> measured XEB</span>
        <span className="qgan-legend-item"><span className="rcs-legend-dash" /> predicted fidelity ∏(1−e)</span>
      </div>
    </div>
  )
}
