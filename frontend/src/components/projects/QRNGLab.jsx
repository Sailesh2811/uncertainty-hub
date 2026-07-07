import { useMemo, useState } from 'react'
import {
  Dices, Zap, RotateCcw, Plus, Minus, Award, Target,
  Gauge, Activity, BarChart3, ShieldCheck, AlertTriangle, CheckCircle2,
} from 'lucide-react'

// Interactive "instrument" for the Quantum Random Number Generator project.
//
// Students act as hardware engineers commissioning a real QRNG. They wire up a
// qubit register (a Hadamard on a qubit makes it a 50/50 source; a bare qubit
// stays |0> and contributes no randomness), dial in a *hardware bias* fault
// that skews the detector, pick a shot budget, then measure. The lab then runs
// the same certification a real QRNG must pass — per-bit balance, min-entropy,
// a chi-square uniformity test, and outcome coverage — and grades the result
// FAIL / BRONZE / SILVER / GOLD. Nothing is fixed: the grade is computed from
// the student's own choices and measured data, so a lazy or biased build fails.

const MIN_QUBITS = 1
const MAX_QUBITS = 5
const MAX_BIAS = 0.4 // strongest detector skew the student can dial in

// One physical sample. A superposed qubit reads 1 with probability (0.5 - bias)
// — a perfect detector (bias 0) is a fair coin; a biased one drifts toward 0.
// A bare qubit always reads 0.
function sampleOnce(hadamards, bias) {
  const p1 = 0.5 - bias
  return hadamards.map((h) => (h ? (Math.random() < p1 ? 1 : 0) : 0))
}

// We read qubit 0 as the most-significant bit.
function bitsToValue(bits) {
  return bits.reduce((acc, bit) => acc * 2 + bit, 0)
}

// A grade badge's visual + copy, keyed by tier.
const GRADES = {
  gold: { label: 'GOLD', tone: 'gold', blurb: 'Certified. This generator is production-grade.' },
  silver: { label: 'SILVER', tone: 'silver', blurb: 'Solid randomness — tighten it up for gold.' },
  bronze: { label: 'BRONZE', tone: 'bronze', blurb: 'Works, but a real audit would flag it.' },
  fail: { label: 'NOT CERTIFIED', tone: 'fail', blurb: 'This would be rejected as a randomness source.' },
}

export default function QRNGLab() {
  const [hadamards, setHadamards] = useState([true, true, true])
  const [bias, setBias] = useState(0)
  const [shots, setShots] = useState(512)
  const [counts, setCounts] = useState(null) // { [value]: n }
  const [stream, setStream] = useState([])
  const [lastShot, setLastShot] = useState(null) // bits array of most recent single measurement
  const [measuring, setMeasuring] = useState(false)

  const n = hadamards.length
  const outcomes = 1 << n // 2^n
  const activeCount = hadamards.filter(Boolean).length
  const p1 = 0.5 - bias

  // Full certification report, computed from the *measured* data — so sampling
  // noise from too few shots shows up honestly, exactly like real hardware.
  const report = useMemo(() => {
    if (!counts) return null
    const total = Object.values(counts).reduce((a, b) => a + b, 0)
    if (!total) return null

    // Which outcomes are physically reachable: inactive qubits are pinned to 0.
    const reachable = 1 << activeCount
    const isReachable = (v) => {
      for (let i = 0; i < n; i++) {
        if (!hadamards[i] && ((v >> (n - 1 - i)) & 1)) return false
      }
      return true
    }

    // Per-qubit P(1) straight from the shot tally.
    const ones = Array(n).fill(0)
    for (const [v, c] of Object.entries(counts)) {
      const val = Number(v)
      for (let i = 0; i < n; i++) if ((val >> (n - 1 - i)) & 1) ones[i] += c
    }
    const perBit = ones.map((o) => o / total)

    // Min-entropy per qubit: H_inf = -log2(max(p0, p1)). A perfect fair qubit
    // gives 1 bit; a pinned or biased one gives less. This is the metric real
    // QRNG certifications (NIST SP 800-90B) actually report.
    let minEntropy = 0
    let worstBalance = 0
    hadamards.forEach((h, i) => {
      if (!h) return
      const p = perBit[i]
      const pmax = Math.max(p, 1 - p, 1e-9)
      minEntropy += -Math.log2(pmax)
      worstBalance = Math.max(worstBalance, Math.abs(p - 0.5))
    })
    const entropyPerQubit = activeCount ? minEntropy / activeCount : 0

    // Chi-square uniformity over the reachable outcomes.
    const expected = total / reachable
    let chi = 0
    for (let v = 0; v < outcomes; v++) {
      if (!isReachable(v)) continue
      const obs = counts[v] || 0
      chi += ((obs - expected) ** 2) / expected
    }
    const df = reachable - 1
    const reducedChi = df > 0 ? chi / df : 0
    // A meaningful test needs a reasonable shot budget per bin.
    const enoughShots = total >= 10 * reachable
    const uniform = df === 0 ? true : enoughShots && reducedChi < 1.6

    const coverage = n ? activeCount / n : 0
    const distinctSeen = Object.values(counts).filter((c) => c > 0).length

    // Grade — depends entirely on the student's build + data.
    let tier
    if (activeCount === 0) tier = 'fail'
    else if (coverage === 1 && entropyPerQubit >= 0.97 && uniform && total >= 20 * reachable) tier = 'gold'
    else if (coverage === 1 && entropyPerQubit >= 0.9) tier = 'silver'
    else if (coverage >= 0.5 && entropyPerQubit >= 0.7) tier = 'bronze'
    else tier = 'fail'

    // Actionable checklist toward the next tier.
    const checks = [
      {
        ok: coverage === 1,
        label: coverage === 1
          ? `Full coverage — all ${n} qubits generating`
          : `Turn on every Hadamard (${activeCount}/${n} active) for full coverage`,
      },
      {
        ok: entropyPerQubit >= 0.97,
        label: entropyPerQubit >= 0.97
          ? `High entropy — ${entropyPerQubit.toFixed(3)} bits per qubit`
          : `Lower the hardware bias to raise entropy (now ${entropyPerQubit.toFixed(2)} bits/qubit)`,
      },
      {
        ok: uniform,
        label: uniform
          ? `Passes uniformity — reduced χ² = ${reducedChi.toFixed(2)}`
          : !enoughShots
            ? `Take more shots for a valid uniformity test (need ≥ ${10 * reachable})`
            : `Distribution not flat yet — reduced χ² = ${reducedChi.toFixed(2)} (want < 1.6)`,
      },
    ]

    return {
      total, reachable, perBit, minEntropy, entropyPerQubit, worstBalance,
      reducedChi, uniform, enoughShots, coverage, distinctSeen, tier, checks, expected,
    }
  }, [counts, hadamards, n, outcomes, activeCount])

  function toggleHadamard(i) {
    setHadamards((prev) => prev.map((h, idx) => (idx === i ? !h : h)))
    clearResults()
  }

  function setQubitCount(delta) {
    setHadamards((prev) => {
      const next = [...prev]
      if (delta > 0 && next.length < MAX_QUBITS) next.push(true)
      if (delta < 0 && next.length > MIN_QUBITS) next.pop()
      return next
    })
    clearResults()
  }

  function clearResults() {
    setCounts(null)
    setStream([])
    setLastShot(null)
  }

  function measureOnce() {
    const bits = sampleOnce(hadamards, bias)
    const value = bitsToValue(bits)
    setLastShot(bits)
    setCounts((prev) => ({ ...(prev || {}), [value]: ((prev && prev[value]) || 0) + 1 }))
    setStream((prev) => [value, ...prev].slice(0, 28))
  }

  function measureMany() {
    setMeasuring(true)
    // Defer so the button can show its pressed state before the (fast) loop.
    requestAnimationFrame(() => {
      const tally = {}
      const recent = []
      for (let s = 0; s < shots; s++) {
        const v = bitsToValue(sampleOnce(hadamards, bias))
        tally[v] = (tally[v] || 0) + 1
        if (recent.length < 28) recent.push(v)
      }
      setCounts(tally)
      setStream(recent)
      setLastShot(null)
      setMeasuring(false)
    })
  }

  const maxCount = counts ? Math.max(1, ...Object.values(counts)) : 1
  const grade = report ? GRADES[report.tier] : null

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        You are commissioning a real <strong>Quantum Random Number Generator</strong>. Wire up the
        register, dial the <strong>hardware bias</strong>, choose a shot budget, then measure — the
        lab runs the same <strong>certification</strong> a real QRNG must pass. Your grade depends on
        the build you ship.
      </p>

      {/* Mission */}
      <div className="qrng-mission">
        <span className="qrng-mission-icon"><Target size={16} /></span>
        <div className="qrng-mission-body">
          <span className="qrng-mission-label">Mission</span>
          <span className="qrng-mission-text">
            Ship a generator that earns <strong>GOLD</strong> certification: full coverage,
            ≥ 0.97 bits of entropy per qubit, and a passing uniformity test.
          </span>
        </div>
        {grade && (
          <span className={`qrng-grade-pill is-${grade.tone}`}>
            <Award size={14} /> {grade.label}
          </span>
        )}
      </div>

      {/* Qubit register */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Qubit register</span>
          <div className="qrng-qubit-stepper">
            <button type="button" onClick={() => setQubitCount(-1)} disabled={n <= MIN_QUBITS} aria-label="Remove a qubit">
              <Minus size={14} />
            </button>
            <span>{n} qubit{n > 1 ? 's' : ''}</span>
            <button type="button" onClick={() => setQubitCount(1)} disabled={n >= MAX_QUBITS} aria-label="Add a qubit">
              <Plus size={14} />
            </button>
          </div>
        </div>

        {hadamards.map((h, i) => (
          <div key={i} className={`qrng-lane${h ? ' is-super' : ''}`}>
            <span className="qrng-lane-label">q{i}</span>
            <span className="qrng-wire" aria-hidden="true" />
            <button
              type="button"
              className={`qrng-gate${h ? ' is-on' : ''}`}
              onClick={() => toggleHadamard(i)}
              aria-pressed={h}
              title={h ? 'Hadamard on, superposition' : 'No gate, stays |0>'}
            >
              {h ? 'H' : '·'}
            </button>
            <span className="qrng-wire" aria-hidden="true" />
            <span className="qrng-lane-state">
              {h
                ? bias > 0 ? `P(1) = ${p1.toFixed(2)}` : '(|0⟩+|1⟩)/√2'
                : '|0⟩'}
            </span>
            {lastShot && (
              <span className={`qrng-lane-readout${lastShot[i] ? ' is-one' : ''}`}>
                {lastShot[i]}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="qrng-controls">
        <label className="qrng-shots">
          <span>Shots: <strong>{shots}</strong></span>
          <input
            type="range"
            min="32"
            max="2048"
            step="32"
            value={shots}
            onChange={(e) => setShots(Number(e.target.value))}
          />
        </label>
        <label className="qrng-shots">
          <span className={bias > 0 ? 'qrng-bias-hot' : undefined}>
            Hardware bias: <strong>{(bias * 100).toFixed(0)}%</strong>
            {bias > 0 && <> · detector drifts to 0</>}
          </span>
          <input
            type="range"
            min="0"
            max={MAX_BIAS}
            step="0.02"
            value={bias}
            onChange={(e) => { setBias(Number(e.target.value)); clearResults() }}
          />
        </label>
        <div className="qrng-control-btns">
          <button type="button" className="qrng-btn-ghost" onClick={measureOnce} disabled={measuring}>
            <Zap size={15} /> Measure once
          </button>
          <button type="button" className="qrng-btn-primary" onClick={measureMany} disabled={measuring}>
            <Dices size={16} /> Measure {shots}×
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={clearResults} disabled={!counts} aria-label="Reset results">
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Number stream */}
      {stream.length > 0 && (
        <div className="qrng-stream">
          <span className="qrng-stream-label">Harvested numbers</span>
          <div className="qrng-stream-values">
            {stream.map((v, idx) => (
              <span key={idx} className="qrng-chip">{v}</span>
            ))}
            {stream.length >= 28 && <span className="qrng-chip is-more">…</span>}
          </div>
        </div>
      )}

      {/* Certification report */}
      {report && grade && (
        <div className={`qrng-report is-${grade.tone}`}>
          <div className="qrng-report-head">
            <div className={`qrng-grade-badge is-${grade.tone}`}>
              {grade.tone === 'fail' ? <AlertTriangle size={18} /> : <ShieldCheck size={18} />}
              <div>
                <span className="qrng-grade-title">{grade.label}</span>
                <span className="qrng-grade-blurb">{grade.blurb}</span>
              </div>
            </div>
          </div>

          <div className="qrng-metrics">
            <div className="qrng-metric">
              <span className="qrng-metric-icon"><Activity size={15} /></span>
              <span className="qrng-metric-value">{report.entropyPerQubit.toFixed(3)}</span>
              <span className="qrng-metric-label">bits entropy / qubit</span>
              <span className="qrng-metric-sub">min-entropy H∞ (ideal 1.000)</span>
            </div>
            <div className="qrng-metric">
              <span className="qrng-metric-icon"><Gauge size={15} /></span>
              <span className="qrng-metric-value">{(report.worstBalance * 100).toFixed(1)}%</span>
              <span className="qrng-metric-label">worst bias</span>
              <span className="qrng-metric-sub">|P(1) − 0.5| across qubits</span>
            </div>
            <div className="qrng-metric">
              <span className="qrng-metric-icon"><BarChart3 size={15} /></span>
              <span className="qrng-metric-value">{report.reducedChi.toFixed(2)}</span>
              <span className="qrng-metric-label">reduced χ²</span>
              <span className="qrng-metric-sub">{report.uniform ? 'uniform (want < 1.6)' : 'not flat yet'}</span>
            </div>
            <div className="qrng-metric">
              <span className="qrng-metric-icon"><Target size={15} /></span>
              <span className="qrng-metric-value">{report.distinctSeen}/{report.reachable}</span>
              <span className="qrng-metric-label">values covered</span>
              <span className="qrng-metric-sub">{report.total} total shots</span>
            </div>
          </div>

          <ul className="qrng-checklist">
            {report.checks.map((c, i) => (
              <li key={i} className={`qrng-check${c.ok ? ' is-ok' : ''}`}>
                {c.ok ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                <span>{c.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Histogram */}
      {counts && (
        <div className="qrng-histogram">
          <div className="qrng-hist-head">
            <span className="qrng-stream-label">Distribution over {outcomes} outcomes</span>
          </div>
          <div className="qrng-bars" style={{ '--_bars': outcomes }}>
            {Array.from({ length: outcomes }, (_, v) => {
              const c = counts[v] || 0
              const pct = (c / maxCount) * 100
              return (
                <div key={v} className={`qrng-bar-col${c === 0 ? ' is-empty' : ''}`} title={`${v}: ${c} shots`}>
                  <div className="qrng-bar-track">
                    <div className="qrng-bar-fill" style={{ height: `${pct}%` }} />
                  </div>
                  <span className="qrng-bar-label">{v}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {!counts && (
        <p className="qrng-empty">Press <strong>Measure</strong> to run the experiment and put your generator through certification.</p>
      )}
    </div>
  )
}
