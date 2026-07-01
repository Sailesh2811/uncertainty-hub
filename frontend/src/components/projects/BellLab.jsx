import { useMemo, useState } from 'react'
import { Dices, Link2, RotateCcw } from 'lucide-react'

// Interactive entanglement explorer for the Bell State / CHSH project.
//
// Students build a two-qubit state by toggling gates (Hadamard, phase, CNOT,
// flip) and watch two things update live: the measurement histogram and an
// entanglement readout. The lesson lands when they add the CNOT: the two qubits
// stop being independent and become perfectly correlated.

// --- tiny 2-qubit statevector simulator (real amplitudes are enough here) ---
const INV_SQRT2 = 1 / Math.SQRT2

function applySingle(state, qubit, m) {
  // qubit 0 is the high bit (value = q0*2 + q1).
  const mask = qubit === 0 ? 2 : 1
  const out = state.slice()
  for (let i = 0; i < 4; i++) {
    if ((i & mask) === 0) {
      const i0 = i
      const i1 = i | mask
      const a0 = state[i0]
      const a1 = state[i1]
      out[i0] = m[0] * a0 + m[1] * a1
      out[i1] = m[2] * a0 + m[3] * a1
    }
  }
  return out
}

function applyCNOT(state) {
  // control q0 (high bit), target q1 (low bit): swap |10> and |11>.
  const out = state.slice()
  out[3] = state[2]
  out[2] = state[3]
  return out
}

const H = [INV_SQRT2, INV_SQRT2, INV_SQRT2, -INV_SQRT2]
const Z = [1, 0, 0, -1]
const X = [0, 1, 1, 0]

const BASIS = ['00', '01', '10', '11']

function buildState({ h, phase, cnot, flip }) {
  let s = [1, 0, 0, 0] // |00>
  if (h) s = applySingle(s, 0, H)
  if (phase) s = applySingle(s, 0, Z)
  if (cnot) s = applyCNOT(s)
  if (flip) s = applySingle(s, 1, X)
  return s
}

function matchBellName([a, b, c, d]) {
  const eq = (x, y) => Math.abs(x - y) < 1e-6
  const p = INV_SQRT2
  if (eq(a, p) && eq(d, p) && eq(b, 0) && eq(c, 0)) return 'Bell state Φ+'
  if (eq(a, p) && eq(d, -p) && eq(b, 0) && eq(c, 0)) return 'Bell state Φ-'
  if (eq(b, p) && eq(c, p) && eq(a, 0) && eq(d, 0)) return 'Bell state Ψ+'
  if (eq(b, p) && eq(c, -p) && eq(a, 0) && eq(d, 0)) return 'Bell state Ψ-'
  return null
}

export default function BellLab() {
  const [gates, setGates] = useState({ h: true, phase: false, cnot: true, flip: false })
  const [shots, setShots] = useState(1024)
  const [counts, setCounts] = useState(null)

  const state = useMemo(() => buildState(gates), [gates])

  const info = useMemo(() => {
    const [a, b, c, d] = state
    const probs = state.map((amp) => amp * amp)
    const concurrence = 2 * Math.abs(a * d - b * c) // 1 = max entangled, 0 = separable
    const agree = probs[0] + probs[3] // P(00) + P(11)
    return { probs, concurrence, agree, bell: matchBellName(state) }
  }, [state])

  function toggle(key) {
    setGates((prev) => ({ ...prev, [key]: !prev[key] }))
    setCounts(null)
  }

  function measure() {
    const tally = [0, 0, 0, 0]
    const { probs } = info
    const cum = [probs[0], probs[0] + probs[1], probs[0] + probs[1] + probs[2], 1]
    for (let s = 0; s < shots; s++) {
      const r = Math.random()
      const outcome = r < cum[0] ? 0 : r < cum[1] ? 1 : r < cum[2] ? 2 : 3
      tally[outcome]++
    }
    setCounts(tally)
  }

  const maxCount = counts ? Math.max(1, ...counts) : 1
  const entangled = info.concurrence > 0.01

  const GATES = [
    { key: 'h', label: 'H', sub: 'Hadamard on q0' },
    { key: 'phase', label: 'Z', sub: 'Phase flip on q0' },
    { key: 'cnot', label: 'CNOT', sub: 'Entangle q0 to q1' },
    { key: 'flip', label: 'X', sub: 'Flip q1' },
  ]

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Build a two-qubit state and watch it react. Start with <strong>H</strong> on q0, then add the{' '}
        <strong>CNOT</strong> to link the qubits. With both on, the two qubits stop acting on their own
        and become <strong>entangled</strong>: you only ever see <code>00</code> or <code>11</code>.
        Turn the CNOT off to break the link.
      </p>

      {/* Gate toggles */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Build the state</span>
        </div>
        <div className="bell-gate-row">
          {GATES.map((g) => (
            <button
              key={g.key}
              type="button"
              className={`bell-toggle${gates[g.key] ? ' is-on' : ''}`}
              onClick={() => toggle(g.key)}
              aria-pressed={gates[g.key]}
            >
              <span className="bell-toggle-label">{g.label}</span>
              <span className="bell-toggle-sub">{g.sub}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Statevector amplitudes */}
      <div className="qrng-histogram">
        <div className="qrng-hist-head">
          <span className="qrng-stream-label">State amplitudes</span>
          <span className={`qrng-uniformity${entangled ? ' is-good' : ' is-biased'}`}>
            {entangled
              ? `${info.bell ? info.bell + ' · ' : ''}Entangled (link strength ${info.concurrence.toFixed(2)})`
              : 'Separable · the qubits are independent'}
          </span>
        </div>
        <div className="bell-amps">
          {BASIS.map((label, i) => {
            const amp = state[i]
            const pct = Math.abs(amp) * 100
            return (
              <div key={label} className="bell-amp-row">
                <span className="bell-amp-ket">|{label}⟩</span>
                <span className="bell-amp-track">
                  <span
                    className={`bell-amp-fill${amp < 0 ? ' is-neg' : ''}`}
                    style={{ width: `${pct}%` }}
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
        <label className="qrng-shots">
          <span>Shots: <strong>{shots}</strong></span>
          <input type="range" min="64" max="4096" step="64" value={shots}
            onChange={(e) => setShots(Number(e.target.value))} />
        </label>
        <div className="qrng-control-btns">
          <button type="button" className="qrng-btn-primary" onClick={measure}>
            <Dices size={16} /> Measure {shots}×
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={() => setCounts(null)} disabled={!counts}>
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Measurement histogram */}
      {counts && (
        <div className="qrng-histogram">
          <div className="qrng-hist-head">
            <span className="qrng-stream-label">Measurement results</span>
            <span className="qrng-uniformity is-good">
              <Link2 size={12} style={{ verticalAlign: '-1px' }} /> Agreement (00 or 11): {(info.agree * 100).toFixed(0)}%
            </span>
          </div>
          <div className="qrng-bars" style={{ '--_bars': 4 }}>
            {BASIS.map((label, i) => {
              const c = counts[i]
              const pct = (c / maxCount) * 100
              return (
                <div key={label} className={`qrng-bar-col${c === 0 ? ' is-empty' : ''}`} title={`${label}: ${c} shots`}>
                  <div className="qrng-bar-track">
                    <div className="qrng-bar-fill" style={{ height: `${pct}%` }} />
                  </div>
                  <span className="qrng-bar-label">{label}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {!counts && (
        <p className="qrng-empty">Press <strong>Measure</strong> to sample the state and see the correlation.</p>
      )}
    </div>
  )
}
