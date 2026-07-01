import { useMemo, useState } from 'react'
import { Dices, Zap, RotateCcw, Plus, Minus } from 'lucide-react'

// Interactive "instrument" for the Quantum Random Number Generator project.
//
// Students perform the experiment by hand: toggle a Hadamard on each qubit,
// pick how many shots to take, then measure. With a Hadamard the qubit is a
// 50/50 superposition; without one it stays |0> and biases the outcomes, which
// is exactly what the histogram reveals.

const MIN_QUBITS = 1
const MAX_QUBITS = 5

// One physical sample: every qubit with a Hadamard collapses to a random bit,
// every bare qubit reads 0. We read qubit 0 as the most-significant bit.
function sampleOnce(hadamards) {
  return hadamards.map((h) => (h ? (Math.random() < 0.5 ? 0 : 1) : 0))
}

function bitsToValue(bits) {
  return bits.reduce((acc, bit) => acc * 2 + bit, 0)
}

export default function QRNGLab() {
  const [hadamards, setHadamards] = useState([true, true, true])
  const [shots, setShots] = useState(512)
  const [counts, setCounts] = useState(null) // { [value]: n }
  const [stream, setStream] = useState([])
  const [lastShot, setLastShot] = useState(null) // bits array of most recent single measurement
  const [measuring, setMeasuring] = useState(false)

  const n = hadamards.length
  const outcomes = 1 << n // 2^n
  const activeCount = hadamards.filter(Boolean).length

  const stats = useMemo(() => {
    if (!counts) return null
    const total = Object.values(counts).reduce((a, b) => a + b, 0)
    if (!total) return null
    const expected = total / outcomes
    let maxDev = 0
    for (let v = 0; v < outcomes; v++) {
      const dev = Math.abs((counts[v] || 0) - expected)
      if (dev > maxDev) maxDev = dev
    }
    // Reachable outcomes: only qubits in superposition vary, so the number of
    // distinct values you can ever see is 2^(active qubits).
    const reachable = 1 << activeCount
    const maxDevPct = expected ? (maxDev / expected) * 100 : 0
    return { total, expected, maxDevPct, reachable }
  }, [counts, outcomes, activeCount])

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
    const bits = sampleOnce(hadamards)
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
        const v = bitsToValue(sampleOnce(hadamards))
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

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Build your generator: switch a <strong>Hadamard (H)</strong> on to put that qubit into a
        50/50 superposition, or leave it as <code>|0&gt;</code>. Then measure to harvest random
        numbers. Turn a Hadamard <em>off</em> and watch the distribution lose its randomness.
      </p>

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
              {h ? '(|0⟩+|1⟩)/√2' : '|0⟩'}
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

      {/* Histogram */}
      {counts && (
        <div className="qrng-histogram">
          <div className="qrng-hist-head">
            <span className="qrng-stream-label">Distribution over {outcomes} outcomes</span>
            {stats && (
              <span className={`qrng-uniformity${stats.maxDevPct < 18 ? ' is-good' : ' is-biased'}`}>
                {activeCount === 0
                  ? 'No randomness, always 0'
                  : stats.reachable < outcomes
                    ? `Biased · only ${stats.reachable} of ${outcomes} values reachable`
                    : stats.maxDevPct < 18
                      ? `Looks uniform · max deviation ${stats.maxDevPct.toFixed(0)}%`
                      : `Add shots to smooth out · max deviation ${stats.maxDevPct.toFixed(0)}%`}
              </span>
            )}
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
        <p className="qrng-empty">Press <strong>Measure</strong> to run the experiment and harvest your first quantum random numbers.</p>
      )}
    </div>
  )
}
