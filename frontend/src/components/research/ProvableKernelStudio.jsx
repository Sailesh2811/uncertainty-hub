import { useMemo, useState } from 'react'
import { SlidersHorizontal, Grid3x3, Shuffle, Binary } from 'lucide-react'
import { PRIMES, runExperiment } from '../../lib/research/provableQML.js'

// Provable-quantum-kernel studio. Build the discrete-log dataset, then fit a
// least-squares kernel machine with (a) the quantum feature-map kernel and (b) a
// classical RBF kernel on the raw integers. The quantum Gram matrix carries a
// clean two-block structure aligned with the labels — so it classifies — while
// the classical one is scrambled, so it can only guess. Finite-shot noise blurs
// the quantum kernel but the separation survives: the "robust" speed-up.

export default function ProvableKernelStudio() {
  const [p, setP] = useState(257)
  const [d, setD] = useState(64)
  const [s, setS] = useState(40)
  const [nTrain, setNTrain] = useState(40)
  const [shots, setShots] = useState(0)
  const [seed, setSeed] = useState(7)

  const R = useMemo(
    () => runExperiment({ p, d, s, nTrain, nTest: 80, shots, seed }),
    [p, d, s, nTrain, shots, seed],
  )

  const shotLabel = shots === 0 ? 'exact (∞)' : shots.toLocaleString()

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Data are elements of the group ℤ_p<sup>×</sup>. The concept is a hidden <strong>half-interval
        in the discrete-log domain</strong> — y(x) = +1 iff (log_g x − s) mod (p−1) &lt; (p−1)/2 — which
        a classical learner would have to compute discrete logs to see. The quantum feature map |φ(x)⟩
        superposes the coset of x·gⁱ for i = 0…d−1, so its kernel is a <em>tent</em> in the log distance and
        its Gram matrix splits cleanly along the labels. Watch the quantum machine learn while the
        classical RBF kernel on the raw integers stays at chance.
      </p>

      {/* controls */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><SlidersHorizontal size={13} style={{ verticalAlign: '-2px' }} /> Problem instance</span>
          <span className="vqe-bond-readout">p = {p} · g = {R.group.g} · order {R.group.order} · shots {shotLabel}</span>
        </div>
        <div className="rw-control-grid">
          <div className="rw-control">
            <span className="rw-control-label">Prime p (Hilbert dim)</span>
            <div className="bell-gate-row">
              {PRIMES.map((pr) => (
                <button key={pr.p} type="button" className={`qaoa-pill${p === pr.p ? ' is-on' : ''}`}
                  title={pr.note} onClick={() => { setP(pr.p); setS(Math.floor((pr.p - 1) / 6)); setD(Math.max(8, Math.round((pr.p - 1) / 4))) }}>
                  {pr.p}
                </button>
              ))}
            </div>
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Feature interval d = {d}</span>
            <input type="range" min="8" max={Math.floor((p - 1) / 2)} step="4" value={Math.min(d, Math.floor((p - 1) / 2))} onChange={(e) => setD(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Concept shift s = {s}</span>
            <input type="range" min="0" max={p - 2} step="1" value={s} onChange={(e) => setS(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Training points = {nTrain}</span>
            <input type="range" min="8" max="120" step="4" value={nTrain} onChange={(e) => setNTrain(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Shots / kernel entry</span>
            <div className="bell-gate-row">
              {[0, 4096, 1024, 256, 64].map((sh) => (
                <button key={sh} type="button" className={`qaoa-pill${shots === sh ? ' is-on' : ''}`} onClick={() => setShots(sh)}>
                  {sh === 0 ? '∞' : sh}
                </button>
              ))}
            </div>
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Resample data / concept</span>
            <div className="qrng-control-btns">
              <button type="button" className="qrng-btn-ghost" onClick={() => setSeed((v) => v + 1)}>
                <Shuffle size={14} /> New sample (#{seed})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* gram matrices */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Grid3x3 size={13} style={{ verticalAlign: '-2px' }} /> Kernel Gram matrices</span>
          <span className="vqe-bond-readout">rows ordered by class — look for block structure</span>
        </div>
        <div className="pqk-gram-row">
          <GramMatrix K={R.gramQ} labels={R.gramLabels} title="Quantum feature-map kernel" tone="q" />
          <GramMatrix K={R.gramC} labels={R.gramLabels} title="Classical RBF kernel (raw x)" tone="c" />
        </div>
        <p className="qrng-empty" style={{ marginTop: 8 }}>
          The quantum Gram matrix shows two bright diagonal blocks — points sharing a label are close in
          the log domain, so the kernel is large within a class and small across it. The classical kernel
          on the same points is structureless: the discrete log has scrambled any relation between x and
          the label, exactly the barrier a classical learner cannot cross.
        </p>
      </div>

      {/* scoreboard */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Binary size={13} style={{ verticalAlign: '-2px' }} /> Classification result</span>
          <span className="vqe-bond-readout">LS-SVM · {nTrain} train / 80 test</span>
        </div>
        <div className="qaoa-scoreboard">
          <div className="qaoa-stat is-good">
            <span className="qaoa-stat-label">Quantum test acc.</span>
            <span className="qaoa-stat-value">{(R.quantum.test * 100).toFixed(1)}%</span>
            <span className="qaoa-stat-sub">train {(R.quantum.train * 100).toFixed(0)}%</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Classical test acc.</span>
            <span className="qaoa-stat-value">{(R.classical.test * 100).toFixed(1)}%</span>
            <span className="qaoa-stat-sub">≈ 50% chance</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Quantum advantage</span>
            <span className="qaoa-stat-value">+{((R.quantum.test - R.classical.test) * 100).toFixed(0)}</span>
            <span className="qaoa-stat-sub">points over classical</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Kernel estimation</span>
            <span className="qaoa-stat-value">{shotLabel}</span>
            <span className="qaoa-stat-sub">shots per entry</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// --- Gram-matrix heatmap -----------------------------------------------------

function GramMatrix({ K, labels, title, tone }) {
  const n = K.length
  const S = 260
  const cell = S / n
  // split index between the two label blocks (labels sorted: −1 then +1)
  let split = labels.findIndex((l) => l > 0)
  if (split < 0) split = n

  return (
    <div className="pqk-gram">
      <div className="pqk-gram-title">{title}</div>
      <div className="vqe-chart" style={{ width: '100%' }}>
        <svg viewBox={`0 0 ${S + 2} ${S + 2}`} role="img" aria-label={title} style={{ width: '100%', maxWidth: 300 }}>
          {K.map((row, i) => row.map((v, j) => (
            <rect
              key={`${i}-${j}`}
              x={1 + j * cell} y={1 + i * cell}
              width={Math.ceil(cell)} height={Math.ceil(cell)}
              fill={tone === 'q' ? 'var(--track-research)' : '#EC4899'}
              opacity={Math.max(0, Math.min(1, v)) * 0.92 + 0.02}
            />
          )))}
          {/* class-block guides */}
          <line x1={1 + split * cell} y1={1} x2={1 + split * cell} y2={1 + S} className="pqk-block-line" />
          <line x1={1} y1={1 + split * cell} x2={1 + S} y2={1 + split * cell} className="pqk-block-line" />
          <rect x={1} y={1} width={S} height={S} className="pqk-gram-frame" />
        </svg>
      </div>
      <div className="qgan-legend" style={{ justifyContent: 'center' }}>
        <span className="qgan-legend-item"><span className="pqk-swatch is-lo" /> K ≈ 0</span>
        <span className="qgan-legend-item"><span className={`pqk-swatch ${tone === 'q' ? 'is-q' : 'is-c'}`} /> K ≈ 1</span>
      </div>
    </div>
  )
}
