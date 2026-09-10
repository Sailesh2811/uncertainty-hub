import { useMemo, useState } from 'react'
import { Search, RotateCcw, Play, Dices } from 'lucide-react'

// Interactive Grover-search explorer for the "tiny unstructured database" project.
//
// Students pick a target item from an 8-row sample database, then step through
// Grover iterations one at a time and watch two things move: the amplitude bars
// (the target turns negative after the oracle, then towers after the diffuser)
// and the success probability. The lesson lands when they see the target peak
// at ~2 iterations and then FALL again if they keep going (over-rotation).

// Sample database: 8 items indexed by 3 qubits (2**3 = 8).
const DATABASE = [
  'apple', 'banana', 'cherry', 'date',
  'elderberry', 'fig', 'grape', 'honeydew',
]
const N = DATABASE.length
const OPTIMAL = Math.round((Math.PI / 4) * Math.sqrt(N)) // = 2 for N = 8

// Pure-JS Grover on real amplitudes: phase-flip the target (oracle), then
// reflect every amplitude about their mean (diffuser). Real numbers suffice.
function runGrover(target, iterations) {
  let amp = new Array(N).fill(1 / Math.sqrt(N))
  for (let k = 0; k < iterations; k++) {
    amp[target] = -amp[target] // oracle
    const mean = amp.reduce((s, a) => s + a, 0) / N
    amp = amp.map((a) => 2 * mean - a) // diffuser
  }
  return amp
}

function toBits(i) {
  return i.toString(2).padStart(3, '0')
}

export default function GroverLab() {
  const [target, setTarget] = useState(5) // "fig"
  const [iterations, setIterations] = useState(0)

  const amps = useMemo(() => runGrover(target, iterations), [target, iterations])
  const probs = amps.map((a) => a * a)
  const success = probs[target]
  const peaked = iterations >= OPTIMAL

  function pickTarget(i) {
    setTarget(i)
    setIterations(0)
  }

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Pick the item you want to find in this 8-row database, then press{' '}
        <strong>Run iteration</strong> to apply one round of Grover (oracle +
        diffuser). Watch the target bar grow while the rest shrink. The sweet
        spot is <strong>{OPTIMAL} iterations</strong>, keep going past it and the
        target actually drops back down.
      </p>

      {/* Database / target picker */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Choose the target item</span>
        </div>
        <div className="bell-gate-row" style={{ flexWrap: 'wrap' }}>
          {DATABASE.map((item, i) => (
            <button
              key={item}
              type="button"
              className={`bell-toggle${target === i ? ' is-on' : ''}`}
              onClick={() => pickTarget(i)}
              aria-pressed={target === i}
            >
              <span className="bell-toggle-label">{item}</span>
              <span className="bell-toggle-sub">|{toBits(i)}⟩ · #{i}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Amplitude bars */}
      <div className="qrng-histogram">
        <div className="qrng-hist-head">
          <span className="qrng-stream-label">
            Amplitudes after {iterations} iteration{iterations === 1 ? '' : 's'}
          </span>
          <span className={`qrng-uniformity${success > 0.5 ? ' is-good' : ' is-biased'}`}>
            <Search size={12} style={{ verticalAlign: '-1px' }} /> Find “{DATABASE[target]}”: {(success * 100).toFixed(1)}%
          </span>
        </div>
        <div className="bell-amps">
          {amps.map((amp, i) => {
            const pct = Math.abs(amp) * 100
            const isTarget = i === target
            return (
              <div key={i} className="bell-amp-row">
                <span className="bell-amp-ket" style={isTarget ? { color: 'var(--accent-strong)' } : undefined}>
                  |{toBits(i)}⟩
                </span>
                <span className="bell-amp-track">
                  <span
                    className={`bell-amp-fill${amp < 0 ? ' is-neg' : ''}`}
                    style={{ width: `${pct}%`, ...(isTarget && amp >= 0 ? { background: 'var(--accent-strong)' } : {}) }}
                  />
                </span>
                <span className="bell-amp-val">{amp >= 0 ? '+' : '−'}{Math.abs(amp).toFixed(3)}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Controls */}
      <div className="qrng-controls">
        <span className="qrng-shots" style={{ pointerEvents: 'none' }}>
          <span>
            Iterations: <strong>{iterations}</strong> · optimal is <strong>{OPTIMAL}</strong>
            {peaked && iterations === OPTIMAL ? ' ✓' : ''}
          </span>
        </span>
        <div className="qrng-control-btns">
          <button type="button" className="qrng-btn-primary" onClick={() => setIterations((n) => n + 1)}>
            <Play size={16} /> Run iteration
          </button>
          <button
            type="button"
            className="qrng-btn-ghost"
            onClick={() => setIterations(0)}
            disabled={iterations === 0}
            title="Reset to the even superposition"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {iterations === 0 && (
        <p className="qrng-empty">
          <Dices size={13} style={{ verticalAlign: '-1px' }} /> Every item starts equally likely
          (12.5%). Press <strong>Run iteration</strong> to begin the search.
        </p>
      )}
      {iterations > OPTIMAL && (
        <p className="qrng-empty">
          You went past the sweet spot, notice the target probability dropped. Grover over-rotates if
          you run too many iterations. Reset and stop at {OPTIMAL}.
        </p>
      )}
    </div>
  )
}
