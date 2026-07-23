import { useMemo, useRef, useState } from 'react'
import { Layers, Play, Square, Scale } from 'lucide-react'
import {
  BB_CODES, buildBBCode, surfaceCodePhysical, overheadComparison,
  sampleZErrors, syndromeOf, bpDecode, decode, isLogicalError,
} from '../../lib/research/qldpc.js'

// The low-overhead argument, made concrete.
//   * a qubit-budget comparison: to protect k logical qubits at a matched code
//     distance, how many physical qubits does a bivariate-bicycle code need
//     versus k independent surface-code patches?
//   * a "how many logical qubits from a fixed budget" view;
//   * a decoder study showing why BP alone is not enough — BP+OSD recovers the
//     shots where plain belief propagation fails on degenerate errors.

const CODE_KEYS = ['d6', 'gross']

export default function OverheadLab() {
  const [codeKey, setCodeKey] = useState('gross')
  const code = useMemo(() => buildBBCode(BB_CODES[codeKey]), [codeKey])
  const ov = useMemo(() => overheadComparison(code, code.d), [code])

  // budget calculator
  const [budget, setBudget] = useState(1000)
  const bbLogical = Math.floor(budget / (code.n / code.k))
  const surfaceLogical = Math.floor(budget / surfaceCodePhysical(code.d))

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        The surface code is beautiful but <strong>expensive</strong>: every logical qubit needs its own
        patch of ~2d² physical qubits. A <strong>bivariate-bicycle qLDPC code</strong> shares one block
        of physical qubits across <em>many</em> logical qubits at the <em>same</em> distance — the
        low-overhead breakthrough behind Bravyi et al. (2024). Here you can weigh the qubit budgets
        directly and see why BP needs its OSD partner to cash in that saving.
      </p>

      {/* code selector */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Layers size={13} style={{ verticalAlign: '-2px' }} /> Compare code</span>
          <span className="vqe-bond-readout">matched distance d = {code.d}</span>
        </div>
        <div className="bell-gate-row">
          {CODE_KEYS.map((k) => (
            <button key={k} type="button" className={`bell-toggle${codeKey === k ? ' is-on' : ''}`} onClick={() => setCodeKey(k)}>
              <span className="bell-toggle-label">{BB_CODES[k].label}</span>
              <span className="bell-toggle-sub">d = {BB_CODES[k].d}</span>
            </button>
          ))}
        </div>
      </div>

      {/* head-to-head overhead */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Scale size={13} style={{ verticalAlign: '-2px' }} /> Physical qubits per logical qubit</span>
          <span className="vqe-bond-readout">{ov.saving.toFixed(1)}× fewer with qLDPC</span>
        </div>
        <OverheadBars ov={ov} d={code.d} />
        <div className="qaoa-scoreboard" style={{ marginTop: 12 }}>
          <div className="qaoa-stat is-good">
            <span className="qaoa-stat-label">qLDPC ({code.label.split(' ')[0]})</span>
            <span className="qaoa-stat-value">{ov.bbPerLogical.toFixed(1)}</span>
            <span className="qaoa-stat-sub">{code.n} qubits ÷ {code.k} logical</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Surface code (d={code.d})</span>
            <span className="qaoa-stat-value">{ov.surfacePerLogical}</span>
            <span className="qaoa-stat-sub">2d² − 1 per logical</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Overhead saving</span>
            <span className="qaoa-stat-value">{ov.saving.toFixed(1)}×</span>
            <span className="qaoa-stat-sub">at equal distance</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Encoding rate k/n</span>
            <span className="qaoa-stat-value">{(code.k / code.n).toFixed(2)}</span>
            <span className="qaoa-stat-sub">surface ≈ {(1 / ov.surfacePerLogical).toFixed(3)}</span>
          </div>
        </div>
      </div>

      {/* budget calculator */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Logical qubits from a fixed hardware budget</span>
          <span className="vqe-bond-readout">{budget.toLocaleString()} physical qubits</span>
        </div>
        <input type="range" min="200" max="10000" step="100" value={budget}
          onChange={(e) => setBudget(Number(e.target.value))} style={{ width: '100%' }} />
        <div className="qaoa-scoreboard" style={{ marginTop: 10 }}>
          <div className="qaoa-stat is-good">
            <span className="qaoa-stat-label">qLDPC logical qubits</span>
            <span className="qaoa-stat-value">{bbLogical}</span>
            <span className="qaoa-stat-sub">× blocks of {code.n}</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Surface-code logical qubits</span>
            <span className="qaoa-stat-value">{surfaceLogical}</span>
            <span className="qaoa-stat-sub">d = {code.d} patches</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Extra logical qubits</span>
            <span className="qaoa-stat-value">+{bbLogical - surfaceLogical}</span>
            <span className="qaoa-stat-sub">same hardware</span>
          </div>
        </div>
      </div>

      {/* decoder study */}
      <DecoderStudy code={code} />
    </div>
  )
}

function OverheadBars({ ov, d }) {
  const W = 620, H = 120, padL = 130, padR = 16
  const max = Math.max(ov.surfacePerLogical, ov.bbPerLogical)
  const barOf = (v) => (v / max) * (W - padL - padR)
  const rows = [
    { label: 'qLDPC (BB)', v: ov.bbPerLogical, cls: 'qldpc-bar-good' },
    { label: `Surface d=${d}`, v: ov.surfacePerLogical, cls: 'qldpc-bar-base' },
  ]
  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Overhead comparison">
        {rows.map((r, i) => {
          const y = 24 + i * 48
          const end = padL + barOf(r.v)
          const val = `${r.v.toFixed(1)} qubits/logical`
          // Keep the value label on-canvas: sit it outside the bar when there's
          // room, otherwise tuck it inside the right end of the bar.
          const inside = end > W - 130
          return (
            <g key={r.label}>
              <text x={padL - 10} y={y + 16} textAnchor="end" className="vqe-axis">{r.label}</text>
              <rect x={padL} y={y} width={Math.max(2, barOf(r.v))} height={26} rx={5} className={r.cls} />
              <text x={inside ? end - 10 : end + 8} y={y + 18}
                textAnchor={inside ? 'end' : 'start'}
                className="vqe-axis" fill={inside ? 'var(--text-primary)' : undefined}>
                {val}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// --- BP vs BP+OSD decoder study ---------------------------------------------

function DecoderStudy({ code }) {
  const [p, setP] = useState(0.03)
  const [running, setRunning] = useState(false)
  const [res, setRes] = useState(null) // { shots, bpOK, osdOK }
  const runRef = useRef({ active: false })

  function stop() { runRef.current.active = false; setRunning(false) }
  function run() {
    if (running) return
    setRes({ shots: 0, bpOK: 0, osdOK: 0 }); setRunning(true); runRef.current.active = true
    const total = 1200, batch = 60
    let done = 0
    const step = () => {
      if (!runRef.current.active) return
      if (done >= total) { setRunning(false); return }
      let bpOK = 0, osdOK = 0
      for (let s = 0; s < batch; s++) {
        const e = sampleZErrors(code.n, p)
        const synd = syndromeOf(code, e)
        // BP alone: success = converged AND no logical error
        const bp = bpDecode(code, synd, p, 40)
        if (bp.converged && !isLogicalError(code, e, bp.ehat)) bpOK++
        // BP + OSD
        const full = decode(code, synd, p, 40)
        if (!isLogicalError(code, e, full.ehat)) osdOK++
      }
      done += batch
      setRes((prev) => ({ shots: prev.shots + batch, bpOK: prev.bpOK + bpOK, osdOK: prev.osdOK + osdOK }))
      setTimeout(step, 0)
    }
    step()
  }

  const bpRate = res && res.shots ? res.bpOK / res.shots : 0
  const osdRate = res && res.shots ? res.osdOK / res.shots : 0

  return (
    <div className="qrng-register">
      <div className="qrng-register-head">
        <span className="qrng-register-title">Why BP needs OSD</span>
        <span className="vqe-bond-readout">success rate at p = {(p * 100).toFixed(1)}%</span>
      </div>
      <p className="rw-note" style={{ marginTop: 0, marginBottom: 12 }}>
        Quantum codes are highly <strong>degenerate</strong> — many distinct errors share a syndrome —
        so plain belief propagation often fails to converge. Ordered-statistics post-processing (OSD)
        solves those stuck cases exactly on a reliable sub-set of qubits. Run both and compare.
      </p>
      <div className="rw-control" style={{ marginBottom: 10 }}>
        <span className="rw-control-label">Physical error rate p = {(p * 100).toFixed(1)}%</span>
        <input type="range" min="0.005" max="0.06" step="0.005" value={p} onChange={(e) => setP(Number(e.target.value))} style={{ width: '100%' }} disabled={running} />
      </div>
      {res && res.shots > 0 && (
        <div className="qaoa-scoreboard">
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">BP alone</span>
            <span className="qaoa-stat-value">{(bpRate * 100).toFixed(1)}%</span>
            <span className="qaoa-stat-sub">converged & correct</span>
          </div>
          <div className="qaoa-stat is-good">
            <span className="qaoa-stat-label">BP + OSD</span>
            <span className="qaoa-stat-value">{(osdRate * 100).toFixed(1)}%</span>
            <span className="qaoa-stat-sub">with OSD fallback</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Recovered by OSD</span>
            <span className="qaoa-stat-value">+{((osdRate - bpRate) * 100).toFixed(1)}%</span>
            <span className="qaoa-stat-sub">{res.shots} shots</span>
          </div>
        </div>
      )}
      <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
        {running
          ? <button type="button" className="qrng-btn-primary" onClick={stop}><Square size={15} /> Stop</button>
          : <button type="button" className="qrng-btn-primary" onClick={run}><Play size={16} /> Compare decoders</button>}
      </div>
    </div>
  )
}
