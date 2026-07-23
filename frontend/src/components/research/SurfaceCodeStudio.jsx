import { useEffect, useMemo, useRef, useState } from 'react'
import { Play, Square, Dice5, Eraser, Download, Activity, Cpu } from 'lucide-react'
import {
  DISTANCES, singleShot, emptyErrors, monteCarloBatch,
} from '../../lib/research/surfaceCode.js'

// Interactive surface-code (toric code) research instrument.
//   * a live single-shot lattice: inject or sample X errors, see the syndrome,
//     the MWPM/greedy matching, the correction, and whether a LOGICAL error slips
//     through;
//   * a Monte-Carlo threshold study that sweeps the physical error rate for every
//     selected code distance and plots the logical error rate live, exposing the
//     ~10% code-capacity threshold and sub-threshold error suppression.

const NOISE_MODELS = [
  { id: 'bitflip', label: 'Bit-flip (X)', sub: 'X errors · plaquette syndrome' },
  { id: 'phaseflip', label: 'Phase-flip (Z)', sub: 'dual sector, same statistics' },
  { id: 'depolarizing', label: 'Depolarizing', sub: 'X and Z sectors combined' },
]
const DECODERS = [
  { id: 'mwpm', label: 'MWPM', sub: 'exact blossom matching' },
  { id: 'greedy', label: 'Greedy', sub: 'nearest-defect (weaker)' },
]
const SWEEP_PS = [0.02, 0.04, 0.06, 0.08, 0.10, 0.12, 0.14, 0.16]
const TARGET_SHOTS = 1600
const BATCH = 120

export default function SurfaceCodeStudio() {
  const [L, setL] = useState(5)
  const [p, setP] = useState(0.06)
  const [noise, setNoise] = useState('bitflip')
  const [decoder, setDecoder] = useState('mwpm')

  // --- single-shot lattice ---------------------------------------------------
  const [errors, setErrors] = useState(() => emptyErrors(5))

  useEffect(() => { setErrors(emptyErrors(L)) }, [L])

  const shot = useMemo(() => {
    // `errors` may still hold the previous distance's arrays for one render
    // (the reset runs in an effect), so guard against a size mismatch.
    const sized = errors.eH.length === L && errors.eH[0]?.length === L
    return singleShot(L, p, decoder, sized ? cloneErrors(errors, L) : emptyErrors(L))
  }, [L, p, decoder, errors])

  function sample() {
    const eH = Array.from({ length: L }, () => new Uint8Array(L))
    const eV = Array.from({ length: L }, () => new Uint8Array(L))
    for (let r = 0; r < L; r++) for (let c = 0; c < L; c++) {
      if (Math.random() < p) eH[r][c] = 1
      if (Math.random() < p) eV[r][c] = 1
    }
    setErrors({ eH, eV })
  }
  function clear() { setErrors(emptyErrors(L)) }
  function toggleEdge(kind, r, c) {
    setErrors((prev) => {
      const eH = prev.eH.map((row) => Uint8Array.from(row))
      const eV = prev.eV.map((row) => Uint8Array.from(row))
      if (kind === 'H') eH[r][c] ^= 1
      else eV[r][c] ^= 1
      return { eH, eV }
    })
  }

  // --- Monte-Carlo threshold study ------------------------------------------
  const [studyDs, setStudyDs] = useState([3, 5, 7])
  const [running, setRunning] = useState(false)
  const [data, setData] = useState({}) // key `${d}|${p}` -> {fails, shots}
  const runRef = useRef({ active: false })

  function toggleStudyD(d) {
    setStudyDs((prev) => prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort((a, b) => a - b))
  }

  function stopStudy() { runRef.current.active = false; setRunning(false) }

  function runStudy() {
    if (running) return
    setData({})
    setRunning(true)
    runRef.current.active = true
    const jobs = []
    for (const d of studyDs) for (const pp of SWEEP_PS) jobs.push([d, pp])
    let ji = 0
    const step = () => {
      if (!runRef.current.active) return
      if (ji >= jobs.length) { setRunning(false); return }
      const [d, pp] = jobs[ji]
      const key = `${d}|${pp}`
      const fails = monteCarloBatch(d, pp, decoder, BATCH, noise)
      setData((prev) => {
        const cur = prev[key] || { fails: 0, shots: 0 }
        const next = { fails: cur.fails + fails, shots: cur.shots + BATCH }
        const merged = { ...prev, [key]: next }
        if (next.shots >= TARGET_SHOTS) ji++
        return merged
      })
      setTimeout(step, 0)
    }
    step()
  }

  useEffect(() => () => { runRef.current.active = false }, [])

  function exportCSV() {
    const rows = [['distance', 'physical_error_rate', 'logical_error_rate', 'shots']]
    for (const d of studyDs) for (const pp of SWEEP_PS) {
      const e = data[`${d}|${pp}`]
      if (e && e.shots) rows.push([d, pp, (e.fails / e.shots).toFixed(5), e.shots])
    }
    const csv = rows.map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `surface_code_${decoder}_${noise}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  const nErr = countErrors(shot.eH, shot.eV, L)

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        A surface code protects one <strong>logical</strong> qubit inside a lattice of physical
        qubits. Here the qubits sit on the edges of an <em>L×L</em> torus (code distance <em>d = L</em>);
        stabilizer measurements flag <strong>defects</strong> wherever errors occur, a{' '}
        <strong>decoder</strong> pairs them up, and a residual loop that wraps the torus is an
        uncorrectable <strong>logical error</strong>. Inject errors by hand, or run the Monte-Carlo
        study to watch the logical error rate cross the <strong>threshold</strong>.
      </p>

      {/* Experiment controls */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Cpu size={13} style={{ verticalAlign: '-2px' }} /> Experiment controls</span>
          <span className="vqe-bond-readout">every change re-runs the experiment</span>
        </div>

        <div className="rw-control-grid">
          <div className="rw-control">
            <span className="rw-control-label">Code distance d</span>
            <div className="bell-gate-row">
              {DISTANCES.map((d) => (
                <button key={d} type="button" className={`qaoa-pill${L === d ? ' is-on' : ''}`} onClick={() => setL(d)}>
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Physical error rate p = {(p * 100).toFixed(1)}%</span>
            <input type="range" min="0.005" max="0.2" step="0.005" value={p}
              onChange={(e) => setP(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Noise model</span>
            <div className="bell-gate-row">
              {NOISE_MODELS.map((m) => (
                <button key={m.id} type="button" className={`bell-toggle${noise === m.id ? ' is-on' : ''}`} onClick={() => setNoise(m.id)}>
                  <span className="bell-toggle-label">{m.label}</span>
                  <span className="bell-toggle-sub">{m.sub}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Decoder</span>
            <div className="bell-gate-row">
              {DECODERS.map((m) => (
                <button key={m.id} type="button" className={`bell-toggle${decoder === m.id ? ' is-on' : ''}`} onClick={() => setDecoder(m.id)}>
                  <span className="bell-toggle-label">{m.label}</span>
                  <span className="bell-toggle-sub">{m.sub}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Single-shot lattice */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Interactive lattice — inject errors, run a cycle, decode</span>
          <span className="vqe-bond-readout">click an edge qubit to flip an error</span>
        </div>

        <LatticeView L={L} shot={shot} onToggle={toggleEdge} />

        <div className="qgan-legend" style={{ marginTop: 8 }}>
          <span className="qgan-legend-item"><span className="rw-swatch rw-swatch-err" /> X error</span>
          <span className="qgan-legend-item"><span className="rw-swatch rw-swatch-corr" /> correction</span>
          <span className="qgan-legend-item"><span className="rw-swatch rw-swatch-defect" /> syndrome defect</span>
          <span className="qgan-legend-item"><span className="rw-swatch rw-swatch-match" /> matching</span>
        </div>

        <div className="qaoa-scoreboard" style={{ marginTop: 12 }}>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Physical errors</span>
            <span className="qaoa-stat-value">{nErr}</span>
            <span className="qaoa-stat-sub">on {2 * L * L} edge qubits</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Syndrome defects</span>
            <span className="qaoa-stat-value">{shot.defects.length}</span>
            <span className="qaoa-stat-sub">flagged plaquettes</span>
          </div>
          <div className={`qaoa-stat${shot.fail ? '' : ' is-good'}`}>
            <span className="qaoa-stat-label">Logical outcome</span>
            <span className="qaoa-stat-value">{shot.fail ? 'ERROR' : 'Protected'}</span>
            <span className="qaoa-stat-sub">{shot.fail ? `winds (${shot.a},${shot.b})` : 'trivial residual'}</span>
          </div>
        </div>

        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button type="button" className="qrng-btn-primary" onClick={sample}><Dice5 size={16} /> Sample errors at p</button>
          <button type="button" className="qrng-btn-ghost" onClick={clear}><Eraser size={14} /> Clear</button>
        </div>
      </div>

      {/* Monte-Carlo threshold study */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Activity size={13} style={{ verticalAlign: '-2px' }} /> Threshold study (Monte Carlo)</span>
          <span className="vqe-bond-readout">{decoder.toUpperCase()} · {noise}</span>
        </div>

        <div className="rw-control" style={{ marginBottom: 8 }}>
          <span className="rw-control-label">Distances to compare</span>
          <div className="bell-gate-row">
            {DISTANCES.map((d) => (
              <button key={d} type="button" className={`qaoa-pill${studyDs.includes(d) ? ' is-on' : ''}`} onClick={() => toggleStudyD(d)} disabled={running}>
                d = {d}
              </button>
            ))}
          </div>
        </div>

        <ThresholdChart data={data} studyDs={studyDs} />

        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          {running ? (
            <button type="button" className="qrng-btn-primary" onClick={stopStudy}><Square size={15} /> Stop</button>
          ) : (
            <button type="button" className="qrng-btn-primary" onClick={runStudy} disabled={studyDs.length === 0}>
              <Play size={16} /> Run Monte Carlo
            </button>
          )}
          <button type="button" className="qrng-btn-ghost" onClick={exportCSV} disabled={Object.keys(data).length === 0}>
            <Download size={14} /> Export CSV
          </button>
        </div>

        <AnalysisTable data={data} studyDs={studyDs} />
      </div>
    </div>
  )
}

// --- lattice visualization ---------------------------------------------------

function LatticeView({ L, shot, onToggle }) {
  const u = Math.min(56, Math.floor(360 / L))
  const pad = 22
  const size = L * u + pad * 2
  const cx = (c) => pad + c * u
  const cy = (r) => pad + r * u

  const corrH = shot.cH, corrV = shot.cV
  const isDefect = new Set(shot.defects.map(([r, c]) => `${r}|${c}`))

  return (
    <div className="vqe-chart" style={{ width: '100%', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label="Surface code lattice" style={{ maxWidth: '100%' }}>
        {/* face cells + defects */}
        {Array.from({ length: L }, (_, r) => Array.from({ length: L }, (_, c) => {
          const def = isDefect.has(`${r}|${c}`)
          return (
            <g key={`f${r}-${c}`}>
              <rect x={cx(c)} y={cy(r)} width={u} height={u} className="rw-face" />
              {def && <circle cx={cx(c) + u / 2} cy={cy(r) + u / 2} r={Math.max(4, u * 0.16)} className="rw-defect" />}
            </g>
          )
        }))}

        {/* matching lines between paired defect faces */}
        {shot.pairs.map(([i, j], k) => {
          const [r1, c1] = shot.defects[i]
          const [r2, c2] = shot.defects[j]
          return (
            <line key={`m${k}`} x1={cx(c1) + u / 2} y1={cy(r1) + u / 2} x2={cx(c2) + u / 2} y2={cy(r2) + u / 2}
              className="rw-match" />
          )
        })}

        {/* horizontal edge qubits (top edge of each face row) */}
        {Array.from({ length: L }, (_, r) => Array.from({ length: L }, (_, c) => {
          const err = shot.eH[r][c], corr = corrH[r][c]
          return (
            <line key={`H${r}-${c}`} x1={cx(c)} y1={cy(r)} x2={cx(c + 1)} y2={cy(r)}
              className={`rw-edge${err ? ' is-err' : ''}${corr ? ' is-corr' : ''}`}
              onClick={() => onToggle('H', r, c)} />
          )
        }))}
        {/* vertical edge qubits (left edge of each face col) */}
        {Array.from({ length: L }, (_, r) => Array.from({ length: L }, (_, c) => {
          const err = shot.eV[r][c], corr = corrV[r][c]
          return (
            <line key={`V${r}-${c}`} x1={cx(c)} y1={cy(r)} x2={cx(c)} y2={cy(r + 1)}
              className={`rw-edge${err ? ' is-err' : ''}${corr ? ' is-corr' : ''}`}
              onClick={() => onToggle('V', r, c)} />
          )
        }))}
      </svg>
    </div>
  )
}

// --- threshold chart ---------------------------------------------------------

function ThresholdChart({ data, studyDs }) {
  const W = 620, H = 300, padL = 52, padR = 16, padT = 18, padB = 42
  const xOf = (p) => padL + (p - 0.01) / (0.19 - 0.01) * (W - padL - padR)
  const yOf = (pl) => padT + (1 - pl) * (H - padT - padB) // linear 0..1
  // Distance is ordered, so a sequential ramp encodes it: bigger d -> brighter,
  // matching "more distance = better protected". Four distinct, on-theme cyans.
  const colors = { 3: '#0E7490', 5: '#06B6D4', 7: '#22D3EE', 9: '#A5F3FC' }

  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Logical error rate versus physical error rate">
        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <g key={g}>
            <line x1={padL} y1={yOf(g)} x2={W - padR} y2={yOf(g)} className="qpe-axis-line" opacity="0.3" />
            <text x={padL - 8} y={yOf(g) + 4} textAnchor="end" className="vqe-axis">{g.toFixed(2)}</text>
          </g>
        ))}
        {SWEEP_PS.map((pp) => (
          <text key={pp} x={xOf(pp)} y={H - 24} textAnchor="middle" className="vqe-axis">{(pp * 100).toFixed(0)}</text>
        ))}
        {/* threshold guide: below ~10% larger d helps, above it larger d hurts */}
        <line x1={xOf(0.10)} y1={padT} x2={xOf(0.10)} y2={H - padB}
          stroke="#F472B6" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.55" />
        <text x={xOf(0.10)} y={padT + 10} textAnchor="middle" className="vqe-axis" fill="#F472B6">≈ threshold</text>

        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        <text x={(W + padL) / 2} y={H - 6} textAnchor="middle" className="vqe-axis">physical error rate p (%)</text>
        <text x={16} y={H / 2} textAnchor="middle" className="vqe-axis" transform={`rotate(-90 16 ${H / 2})`}>logical error rate</text>

        {studyDs.map((d) => {
          const pts = SWEEP_PS
            .map((pp) => ({ pp, e: data[`${d}|${pp}`] }))
            .filter((x) => x.e && x.e.shots)
            .map((x) => ({ x: xOf(x.pp), y: yOf(x.e.fails / x.e.shots) }))
          if (pts.length === 0) return null
          const path = 'M' + pts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' L')
          return (
            <g key={d}>
              <path d={path} fill="none" stroke={colors[d]} strokeWidth="2" />
              {pts.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={3} fill={colors[d]} />)}
            </g>
          )
        })}
      </svg>
      <div className="qgan-legend">
        {studyDs.map((d) => (
          <span key={d} className="qgan-legend-item">
            <span className="qgan-swatch" style={{ background: colors[d] }} /> d = {d}
          </span>
        ))}
      </div>
    </div>
  )
}

function AnalysisTable({ data, studyDs }) {
  const has = Object.keys(data).length > 0
  if (!has) {
    return <p className="qrng-empty" style={{ marginTop: 10 }}>Run the study to populate logical-error-rate data. Below ~10% larger d should suppress errors; above it, larger d makes them worse — that crossing is the threshold.</p>
  }
  return (
    <div className="vqe-chart" style={{ width: '100%', marginTop: 10, overflowX: 'auto' }}>
      <table className="rw-table">
        <thead>
          <tr><th>p</th>{studyDs.map((d) => <th key={d}>d={d}</th>)}</tr>
        </thead>
        <tbody>
          {SWEEP_PS.map((pp) => (
            <tr key={pp}>
              <td>{(pp * 100).toFixed(0)}%</td>
              {studyDs.map((d) => {
                const e = data[`${d}|${pp}`]
                return <td key={d}>{e && e.shots ? (e.fails / e.shots).toFixed(3) : '—'}</td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// --- helpers ----------------------------------------------------------------

function cloneErrors(errors, L) {
  return {
    eH: errors.eH.map((row) => Uint8Array.from(row)),
    eV: errors.eV.map((row) => Uint8Array.from(row)),
  }
}
function countErrors(eH, eV, L) {
  let n = 0
  for (let r = 0; r < L; r++) for (let c = 0; c < L; c++) n += eH[r][c] + eV[r][c]
  return n
}
