import { useMemo, useRef, useState } from 'react'
import { Play, Square, Dice5, Eraser, ShieldCheck, Skull, Cpu, Activity, Network } from 'lucide-react'
import {
  BB_CODES, buildBBCode, emptyErr, sampleZErrors, syndromeOf, decode, isLogicalError, monteCarlo,
} from '../../lib/research/qldpc.js'

// Interactive bivariate-bicycle qLDPC laboratory.
//   * pick a code family (toy → [[72,12,6]] → [[144,12,12]] gross);
//   * paint Z errors on the two qubit sub-lattices, watch the weight-6 X-checks
//     light up, then run BP + OSD-0 and see whether the logical qubits survived;
//   * run a Monte-Carlo sweep of the logical error rate versus physical error.

const CODE_KEYS = ['toy', 'd6', 'gross']
const SWEEP_PS = [0.005, 0.01, 0.02, 0.03, 0.05, 0.08]
const TARGET_SHOTS = 1500
const BATCH = 100

export default function QLDPCStudio() {
  const [codeKey, setCodeKey] = useState('d6')
  const code = useMemo(() => buildBBCode(BB_CODES[codeKey]), [codeKey])

  const [errors, setErrors] = useState(() => emptyErr(code.n))
  const [decoded, setDecoded] = useState(null)

  // reset error vector when the code changes
  const sized = errors.length === code.n
  const errVec = sized ? errors : emptyErr(code.n)

  const syndrome = useMemo(() => syndromeOf(code, errVec), [code, errVec])
  const litCount = syndrome.reduce((a, v) => a + v, 0)
  const errCount = errVec.reduce((a, v) => a + v, 0)

  function changeCode(k) { setCodeKey(k); setErrors(emptyErr(buildBBCode(BB_CODES[k]).n)); setDecoded(null) }
  function toggleQubit(q) {
    const next = Uint8Array.from(errVec); next[q] ^= 1
    setErrors(next); setDecoded(null)
  }
  function clearAll() { setErrors(emptyErr(code.n)); setDecoded(null) }
  function randomErrors() {
    setErrors(sampleZErrors(code.n, 0.03)); setDecoded(null)
  }
  function runDecode() {
    const res = decode(code, syndrome, 0.03, 60)
    const fail = isLogicalError(code, errVec, res.ehat)
    setDecoded({ ...res, fail })
  }

  // --- Monte-Carlo sweep -----------------------------------------------------
  const [running, setRunning] = useState(false)
  const [data, setData] = useState({}) // p -> {fails, shots}
  const runRef = useRef({ active: false })

  function stopSweep() { runRef.current.active = false; setRunning(false) }
  function runSweep() {
    if (running) return
    setData({}); setRunning(true); runRef.current.active = true
    const jobs = SWEEP_PS.map((p) => p)
    let ji = 0
    const step = () => {
      if (!runRef.current.active) return
      if (ji >= jobs.length) { setRunning(false); return }
      const p = jobs[ji]
      const fails = monteCarlo(code, p, BATCH, 30)
      setData((prev) => {
        const cur = prev[p] || { fails: 0, shots: 0 }
        const next = { fails: cur.fails + fails, shots: cur.shots + BATCH }
        const merged = { ...prev, [p]: next }
        if (next.shots >= TARGET_SHOTS) ji++
        return merged
      })
      setTimeout(step, 0)
    }
    step()
  }

  const correction = decoded ? decoded.ehat : null
  const rate = (code.k / code.n)

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        A <strong>quantum LDPC</strong> code protects <em>many</em> logical qubits at once with only
        sparse, weight-6 checks — unlike the surface code’s one-logical-per-patch. This is a{' '}
        <strong>bivariate-bicycle</strong> code (Bravyi 2024): qubits split into two blocks on an
        l×m torus, and each X-check couples six of them. Paint <strong>Z errors</strong>, watch the
        checks fire, then run <strong>BP + OSD</strong> — belief propagation on the Tanner graph, with
        an ordered-statistics fallback when BP alone gets stuck on the code’s many degenerate errors.
      </p>

      {/* code picker */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Cpu size={13} style={{ verticalAlign: '-2px' }} /> Code family</span>
          <span className="vqe-bond-readout">n={code.n} · k={code.k} · rate {(rate).toFixed(2)} · d_check 6</span>
        </div>
        <div className="bell-gate-row">
          {CODE_KEYS.map((k) => {
            const c = BB_CODES[k]
            return (
              <button key={k} type="button" className={`bell-toggle${codeKey === k ? ' is-on' : ''}`} onClick={() => changeCode(k)}>
                <span className="bell-toggle-label">{c.label}</span>
                <span className="bell-toggle-sub">l={c.l} · m={c.m}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* lattice + syndrome */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Network size={13} style={{ verticalAlign: '-2px' }} /> Qubit lattice & X-check syndrome</span>
          <span className={`qrng-uniformity${litCount ? ' is-biased' : ' is-good'}`}>{litCount} check{litCount === 1 ? '' : 's'} lit</span>
        </div>

        <LatticeView code={code} err={errVec} syndrome={syndrome} correction={correction} onToggle={toggleQubit} />

        <div className="qgan-legend" style={{ marginTop: 8 }}>
          <span className="qgan-legend-item"><span className="rw-swatch rw-swatch-err" /> Z error</span>
          <span className="qgan-legend-item"><span className="rw-swatch rw-swatch-corr" /> correction</span>
          <span className="qgan-legend-item"><span className="qldpc-swatch-check" /> lit X-check</span>
        </div>

        <div className="qaoa-scoreboard" style={{ marginTop: 12 }}>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Z errors</span>
            <span className="qaoa-stat-value">{errCount}</span>
            <span className="qaoa-stat-sub">of {code.n} data qubits</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Syndrome</span>
            <span className="qaoa-stat-value">{litCount}</span>
            <span className="qaoa-stat-sub">of {code.lm} X-checks</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Decoder</span>
            <span className="qaoa-stat-value" style={{ fontSize: '1rem' }}>{decoded ? decoded.method : '—'}</span>
            <span className="qaoa-stat-sub">{decoded?.iters ? `BP conv. ${decoded.iters} it` : 'BP → OSD fallback'}</span>
          </div>
          <div className={`qaoa-stat${decoded ? (decoded.fail ? '' : ' is-good') : ''}`}>
            <span className="qaoa-stat-label">Logical qubits</span>
            <span className="qaoa-stat-value" style={{ fontSize: '1rem' }}>{decoded ? (decoded.fail ? 'ERROR' : 'Protected') : '—'}</span>
            <span className="qaoa-stat-sub">{code.k} encoded</span>
          </div>
        </div>

        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button type="button" className="qrng-btn-primary" onClick={runDecode} disabled={errCount === 0}>
            <ShieldCheck size={16} /> Decode (BP + OSD)
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={randomErrors}><Dice5 size={14} /> Random (p=3%)</button>
          <button type="button" className="qrng-btn-ghost" onClick={clearAll} disabled={errCount === 0}><Eraser size={14} /></button>
        </div>

        {decoded && (
          <div className={`sc-verdict${decoded.fail ? ' is-fail' : ' is-pass'}`} style={{ marginTop: 10 }}>
            {decoded.fail
              ? <><Skull size={16} /> Logical error. The residual error+correction is undetectable but not a stabilizer — it corrupts an encoded logical qubit. Fewer errors or a higher-distance code would survive.</>
              : <><ShieldCheck size={16} /> Corrected by {decoded.method}. The correction returns the state to the code space with no logical fault across all {code.k} logical qubits.</>}
          </div>
        )}
      </div>

      {/* Monte-Carlo sweep */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Activity size={13} style={{ verticalAlign: '-2px' }} /> Logical error rate (Monte Carlo)</span>
          <span className="vqe-bond-readout">{code.label} · BP+OSD</span>
        </div>
        <SweepChart data={data} />
        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          {running
            ? <button type="button" className="qrng-btn-primary" onClick={stopSweep}><Square size={15} /> Stop</button>
            : <button type="button" className="qrng-btn-primary" onClick={runSweep}><Play size={16} /> Run sweep</button>}
        </div>
        <SweepTable data={data} />
      </div>
    </div>
  )
}

// --- lattice visualization ---------------------------------------------------
// Qubits sit in two l×m blocks (left "A" qubits, right "B" qubits). X-checks are
// laid out on their own l×m grid between them and light up with the syndrome.

function LatticeView({ code, err, syndrome, correction, onToggle }) {
  const { l, m, lm } = code
  const cell = Math.max(16, Math.min(30, Math.floor(300 / Math.max(l, m))))
  const gap = 26
  const gridW = m * cell
  const W = gridW * 3 + gap * 2 + 8
  const H = l * cell + 26

  const block = (offset, sector) => (
    Array.from({ length: l }, (_, i) => Array.from({ length: m }, (_, j) => {
      const q = sector * lm + i * m + j
      const cx = offset + j * cell + cell / 2
      const cy = 20 + i * cell + cell / 2
      const isErr = err[q] === 1
      const inCorr = correction && correction[q] === 1
      return (
        <g key={`q${q}`} className="sc-qubit-g" onClick={() => onToggle(q)}>
          <circle cx={cx} cy={cy} r={cell * 0.42} className="qldpc-hit" />
          {inCorr && <circle cx={cx} cy={cy} r={cell * 0.44} className="sc-correction-ring" />}
          <circle cx={cx} cy={cy} r={cell * 0.3} className={`qldpc-qubit${isErr ? ' is-error' : ''}`} />
        </g>
      )
    }))
  )

  return (
    <div className="vqe-chart" style={{ width: '100%', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="qLDPC lattice" style={{ maxWidth: '100%' }}>
        <text x={gridW / 2} y={12} textAnchor="middle" className="vqe-axis">A-block qubits</text>
        <text x={gridW + gap + gridW / 2} y={12} textAnchor="middle" className="vqe-axis">X-checks</text>
        <text x={2 * (gridW + gap) + gridW / 2} y={12} textAnchor="middle" className="vqe-axis">B-block qubits</text>

        {block(0, 0)}

        {/* X-check grid (middle) */}
        {Array.from({ length: l }, (_, i) => Array.from({ length: m }, (_, j) => {
          const c = i * m + j
          const cx = gridW + gap + j * cell + cell / 2
          const cy = 20 + i * cell + cell / 2
          const lit = syndrome[c] === 1
          return (
            <rect key={`c${c}`} x={cx - cell * 0.28} y={cy - cell * 0.28} width={cell * 0.56} height={cell * 0.56}
              rx={3} transform={`rotate(45 ${cx} ${cy})`} className={`qldpc-check${lit ? ' is-lit' : ''}`} />
          )
        }))}

        {block(2 * (gridW + gap), 1)}
      </svg>
    </div>
  )
}

// --- Monte-Carlo chart -------------------------------------------------------

function SweepChart({ data }) {
  const W = 620, H = 250, padL = 54, padR = 16, padT = 16, padB = 40
  const xMin = 0.005, xMax = 0.08
  const xOf = (p) => padL + (p - xMin) / (xMax - xMin) * (W - padL - padR)
  const pts = SWEEP_PS.map((p) => ({ p, e: data[p] })).filter((x) => x.e && x.e.shots)
    .map((x) => ({ p: x.p, pl: x.e.fails / x.e.shots }))
  const yMax = Math.max(0.05, ...pts.map((q) => q.pl))
  const yOf = (v) => padT + (1 - v / yMax) * (H - padT - padB)

  if (pts.length === 0) {
    return <div className="vqe-chart" style={{ width: '100%' }}><p className="qrng-empty">Run the sweep to plot the logical error rate p_L against the physical error rate p. A good code and decoder push p_L below p and steepen as the code distance grows.</p></div>
  }
  const path = 'M' + pts.map((q) => `${xOf(q.p).toFixed(1)},${yOf(q.pl).toFixed(1)}`).join(' L')
  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Logical error rate">
        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <g key={g}>
            <line x1={padL} y1={yOf(g * yMax)} x2={W - padR} y2={yOf(g * yMax)} className="qpe-axis-line" opacity="0.3" />
            <text x={padL - 8} y={yOf(g * yMax) + 4} textAnchor="end" className="vqe-axis">{(g * yMax).toFixed(2)}</text>
          </g>
        ))}
        {SWEEP_PS.map((p) => <text key={p} x={xOf(p)} y={H - 22} textAnchor="middle" className="vqe-axis">{(p * 100).toFixed(1)}</text>)}
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        <text x={(W + padL) / 2} y={H - 6} textAnchor="middle" className="vqe-axis">physical error rate p (%)</text>
        <text x={16} y={H / 2} textAnchor="middle" className="vqe-axis" transform={`rotate(-90 16 ${H / 2})`}>logical error rate p_L</text>
        <path d={path} fill="none" stroke="var(--_level-color)" strokeWidth="2" />
        {pts.map((q, i) => <circle key={i} cx={xOf(q.p)} cy={yOf(q.pl)} r={4} fill="var(--_level-color)" />)}
      </svg>
    </div>
  )
}

function SweepTable({ data }) {
  const has = Object.keys(data).length > 0
  if (!has) return null
  return (
    <div className="vqe-chart" style={{ width: '100%', marginTop: 10, overflowX: 'auto' }}>
      <table className="rw-table">
        <thead><tr><th>p</th><th>logical error rate p_L</th><th>shots</th></tr></thead>
        <tbody>
          {SWEEP_PS.map((p) => {
            const e = data[p]
            return <tr key={p}><td>{(p * 100).toFixed(1)}%</td><td>{e && e.shots ? (e.fails / e.shots).toFixed(4) : '—'}</td><td>{e ? e.shots : 0}</td></tr>
          })}
        </tbody>
      </table>
    </div>
  )
}
