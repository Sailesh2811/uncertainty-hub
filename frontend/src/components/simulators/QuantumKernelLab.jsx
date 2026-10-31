import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  compareOn, geometricDifference, concentrationTable, haarVariance, TRAIN_BANDWIDTHS, BANDWIDTHS,
} from '../../lib/ml/quantumKernels.js'

/*
 * The quantum kernel lab: the Quantum Kernels and the QSVM lesson on two
 * benches.
 *
 * Train: pick a dataset (ad hoc, rings, blobs), a quantum feature map (the
 * ZZ map at a bandwidth c, or the angle map) and how the training matrix is
 * measured (exactly, or estimated from 100 or 1,000 shots per entry, seed 1).
 * The QSVM and an RBF SVM (γ = 0.5) are trained by the same SMO solver with
 * C = 10 on the same split. The bench shows the quantum training matrix
 * sorted by class, test and training accuracy for both, support vectors,
 * alignment, the smallest eigenvalue and the geometric difference g.
 *
 * Concentration: the spread of the ZZ kernel between random input pairs,
 * 2 to 8 qubits, at a chosen bandwidth, with the random-state spread and the
 * shots per entry needed to resolve it.
 *
 * Every number comes from lib/ml/quantumKernels.js.
 */

const MODES = [['train', 'Train'], ['conc', 'Concentration']]
const DATASETS = [['adhoc', 'Ad hoc'], ['rings', 'Rings'], ['blobs', 'Blobs']]
const MAPS = [['zz', 'ZZ map'], ['angle', 'Angle map']]
const SHOTS = [[0, 'Exact'], [100, '100 shots'], [1000, '1,000 shots']]

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 13,
    cursor: 'pointer',
  }
}

const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const cell = { padding: '4px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }
const pct = (v) => (v == null ? '·' : `${Math.round(v * 100)}%`)
const num = (v, d = 3) => (v == null || !Number.isFinite(v) ? '·' : `${v < -0.5 * 10 ** -d ? '−' : ''}${Math.abs(v).toFixed(d)}`)

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 96 }}>{label}</span>
      {options.map(([k, l]) => (
        <button key={String(k)} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={pill(value === k)}>{l}</button>
      ))}
    </div>
  )
}

/* The training matrix, rows and columns sorted so class +1 comes first. */
function Matrix({ K, y }) {
  const order = y.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((p) => p[1])
  const split = y.filter((v) => v > 0).length
  const n = K.length
  const S = 150
  const c = S / n
  return (
    <svg viewBox={`0 0 ${S + 2} ${S + 2}`} style={{ maxWidth: '12rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`The ${n} by ${n} training kernel matrix, sorted by class.`}>
      <rect x="1" y="1" width={S} height={S} fill="var(--surface-soft)" stroke="var(--border-strong)" />
      {order.map((i, a) => order.map((j, b) => (
        <rect key={`${a}-${b}`} x={1 + b * c} y={1 + a * c} width={c + 0.2} height={c + 0.2}
          fill="var(--accent)" fillOpacity={Math.max(0, Math.min(1, K[i][j])).toFixed(3)} />
      )))}
      <line x1={1 + split * c} y1="1" x2={1 + split * c} y2={S + 1} stroke="var(--text-primary)" strokeWidth="1" />
      <line x1="1" y1={1 + split * c} x2={S + 1} y2={1 + split * c} stroke="var(--text-primary)" strokeWidth="1" />
    </svg>
  )
}

function TrainBench() {
  const [data, setData] = useState('adhoc')
  const [map, setMap] = useState('zz')
  const [c, setC] = useState(1)
  const [shots, setShots] = useState(0)
  const bw = map === 'zz' ? c : 1
  const r = useMemo(() => compareOn(data, { map, c: bw, shots, seed: 1 }), [data, map, bw, shots])
  const exact = useMemo(() => (shots ? compareOn(data, { map, c: bw }) : r), [data, map, bw, shots, r])
  const g = useMemo(() => geometricDifference(exact.Kq, exact.Kc), [exact])
  const verdict = r.quantum.testAcc > r.classical.testAcc ? 'Quantum wins' : r.quantum.testAcc < r.classical.testAcc ? 'RBF wins' : 'Tie'

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Dataset" options={DATASETS} value={data} onChange={setData} />
      <Choice label="Feature map" options={MAPS} value={map} onChange={setMap} />
      {map === 'zz' && <Choice label="Bandwidth c" options={TRAIN_BANDWIDTHS.map((b) => [b, `c = ${b}`])} value={c} onChange={setC} />}
      <Choice label="Kernel entries" options={SHOTS} value={shots} onChange={setShots} />

      <Matrix K={r.Kq} y={r.ytr} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        The quantum training matrix, sorted so class +1 comes first: dark is k near 1. A kernel that sees the classes draws two dark blocks on the diagonal.
      </p>

      <div style={{ overflowX: 'auto' }}>
        <table aria-label="QSVM against RBF SVM" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)' }}>
              <th scope="col" style={{ ...cell, textAlign: 'left' }}>Kernel</th>
              <th scope="col" style={cell}>Test</th>
              <th scope="col" style={cell}>Train</th>
              <th scope="col" style={cell}>Support vectors</th>
              <th scope="col" style={cell}>Alignment</th>
            </tr>
          </thead>
          <tbody>
            <tr data-kernel="quantum" style={{ borderTop: '1px solid var(--border)' }}>
              <th scope="row" style={{ ...cell, textAlign: 'left' }}>Quantum</th>
              <td style={cell}>{pct(r.quantum.testAcc)}</td>
              <td style={cell}>{pct(r.quantum.trainAcc)}</td>
              <td style={cell}>{r.quantum.support} of {r.nTrain}</td>
              <td style={cell}>{num(r.quantum.alignment)}</td>
            </tr>
            <tr data-kernel="rbf" style={{ borderTop: '1px solid var(--border)' }}>
              <th scope="row" style={{ ...cell, textAlign: 'left' }}>RBF, γ = 0.5</th>
              <td style={cell}>{pct(r.classical.testAcc)}</td>
              <td style={cell}>{pct(r.classical.trainAcc)}</td>
              <td style={cell}>{r.classical.support} of {r.nTrain}</td>
              <td style={cell}>{num(r.classical.alignment)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }}>
        <div><dt style={{ color: 'var(--text-muted)' }}>Verdict on {r.nTest} test points</dt><dd className="font-mono" style={{ margin: 0 }} data-fact="verdict">{verdict}</dd></div>
        <div><dt style={{ color: 'var(--text-muted)' }}>Smallest eigenvalue</dt><dd className="font-mono" style={{ margin: 0 }} data-fact="mineig">{num(r.quantum.minEig)}</dd></div>
        <div><dt style={{ color: 'var(--text-muted)' }}>Geometric difference g</dt><dd className="font-mono" style={{ margin: 0 }} data-fact="g">{num(g, 2)}</dd></div>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Both machines use the same split, the same SMO solver and C = 10. Shot-estimated entries use seed 1; a negative smallest eigenvalue means the estimated matrix is no longer a valid kernel. g compares the exact quantum matrix with the RBF one, λ = 0.01.
      </p>
      <SettledReadout text={`${data}, ${map === 'zz' ? `ZZ map at c = ${c}` : 'angle map'}: quantum ${pct(r.quantum.testAcc)}, RBF ${pct(r.classical.testAcc)}, g ${num(g, 2)}.`} />
    </div>
  )
}

function ConcentrationBench() {
  const [c, setC] = useState(1)
  const rows = concentrationTable(c)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Bandwidth c" options={BANDWIDTHS.map((b) => [b, `c = ${b}`])} value={c} onChange={setC} />
      <div style={{ overflowX: 'auto' }}>
        <table aria-label="Concentration of the ZZ kernel" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)' }}>
              <th scope="col" style={{ ...cell, textAlign: 'left' }}>Qubits</th>
              <th scope="col" style={cell}>Mean k</th>
              <th scope="col" style={cell}>Spread</th>
              <th scope="col" style={cell}>Random states</th>
              <th scope="col" style={cell}>Shots per entry</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.n} data-qubits={x.n} style={{ borderTop: '1px solid var(--border)' }}>
                <th scope="row" style={{ ...cell, textAlign: 'left' }}>{x.n}</th>
                <td style={cell}>{num(x.mean, 4)}</td>
                <td style={cell}>{num(x.sd, 4)}</td>
                <td style={cell}>{num(Math.sqrt(haarVariance(x.n)), 4)}</td>
                <td style={cell}>{x.shotsToResolve.toLocaleString('en-US')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Spread is the standard deviation of k over 80 seeded pairs of random inputs. Shots per entry is what compute-uncompute needs for an error a tenth of that spread.
      </p>
      <SettledReadout text={`Bandwidth ${c}: spread ${num(rows[0].sd, 4)} at 2 qubits, ${num(rows[rows.length - 1].sd, 4)} at 8.`} />
    </div>
  )
}

export default function QuantumKernelLab({ lesson }) {
  const [mode, setMode] = useState('train')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <div role="group" aria-label="Bench" style={row}>
        {MODES.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} style={pill(mode === k)}>{l}</button>
        ))}
      </div>
      {mode === 'train' ? <TrainBench /> : <ConcentrationBench />}
    </div>
  )
}
