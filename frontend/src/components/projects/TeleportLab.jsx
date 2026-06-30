import { useMemo, useState } from 'react'
import { Radio, Send, RotateCcw } from 'lucide-react'

// Interactive teleportation explorer for the Quantum Teleportation project.
//
// Students dial an "unknown" state on Alice's qubit with an angle slider, then
// press Teleport. The lab draws two random classical bits (the Bell-measurement
// outcome), shows which correction Bob must apply, and confirms Bob's qubit ends
// up with the SAME measurement probabilities as Alice's original, while Alice's
// qubit is destroyed. The state probabilities are computed directly:
//   P(0) = cos(theta/2)^2,  P(1) = sin(theta/2)^2.

const CORRECTIONS = {
  '00': 'I (do nothing)',
  '01': 'Z',
  '10': 'X',
  '11': 'Z then X',
}

export default function TeleportLab() {
  const [theta, setTheta] = useState(70) // degrees
  const [bits, setBits] = useState(null) // [c0(q0), c1(q1)] random Bell outcome
  const [sent, setSent] = useState(false)

  const rad = (theta * Math.PI) / 180
  const p0 = Math.cos(rad / 2) ** 2
  const p1 = Math.sin(rad / 2) ** 2

  const correction = useMemo(() => {
    if (!bits) return null
    return CORRECTIONS[`${bits[1]}${bits[0]}`]
  }, [bits])

  function teleport() {
    setBits([Math.round(Math.random()), Math.round(Math.random())])
    setSent(true)
  }

  function reset() {
    setBits(null)
    setSent(false)
  }

  function StateBars({ label, p0, p1, accent }) {
    return (
      <div className="qrng-histogram" style={{ marginTop: 0 }}>
        <div className="qrng-hist-head">
          <span className="qrng-stream-label">{label}</span>
        </div>
        <div className="bell-amps">
          {[['|0⟩', p0], ['|1⟩', p1]].map(([ket, p]) => (
            <div key={ket} className="bell-amp-row">
              <span className="bell-amp-ket">{ket}</span>
              <span className="bell-amp-track">
                <span
                  className="bell-amp-fill"
                  style={{ width: `${p * 100}%`, ...(accent ? { background: 'var(--accent-strong)' } : {}) }}
                />
              </span>
              <span className="bell-amp-val">{(p * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Dial an unknown state on <strong>Alice's qubit</strong>, then press <strong>Teleport</strong>.
        Alice's Bell measurement spits out two random classical bits; Bob uses them to pick a correction,
        and his qubit ends up with the <strong>same</strong> probabilities. Alice's original is gone, no
        copy was ever made.
      </p>

      {/* State dial */}
      <div className="qrng-controls">
        <label className="qrng-shots">
          <span>State angle θ: <strong>{theta}°</strong></span>
          <input
            type="range" min="0" max="180" step="5" value={theta}
            onChange={(e) => { setTheta(Number(e.target.value)); reset() }}
          />
        </label>
        <div className="qrng-control-btns">
          <button type="button" className="qrng-btn-primary" onClick={teleport}>
            <Send size={16} /> Teleport
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={reset} disabled={!sent}>
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Source state */}
      <StateBars label="Alice's qubit q0 (the state to send)" p0={p0} p1={p1} />

      {/* Channel + correction */}
      {sent && (
        <div className="qrng-register">
          <div className="qrng-register-head">
            <span className="qrng-register-title">
              <Radio size={13} style={{ verticalAlign: '-2px' }} /> Classical channel
            </span>
            <span className="qrng-uniformity is-good">Bob applies: {correction}</span>
          </div>
          <div className="bell-gate-row">
            <div className="bell-toggle is-on" style={{ cursor: 'default' }}>
              <span className="bell-toggle-label">{bits[1]}</span>
              <span className="bell-toggle-sub">bit from q1 → X?</span>
            </div>
            <div className="bell-toggle is-on" style={{ cursor: 'default' }}>
              <span className="bell-toggle-label">{bits[0]}</span>
              <span className="bell-toggle-sub">bit from q0 → Z?</span>
            </div>
          </div>
        </div>
      )}

      {/* Received state */}
      {sent ? (
        <StateBars label="Bob's qubit q2 after correction (teleported state)" p0={p0} p1={p1} accent />
      ) : (
        <p className="qrng-empty">
          Press <strong>Teleport</strong> to run the Bell measurement and reconstruct the state on Bob's side.
        </p>
      )}

      {sent && (
        <p className="qrng-empty" style={{ marginTop: '0.5rem' }}>
          The two bits looked random and told Bob nothing about the state, yet his correction lands q2 on
          exactly Alice's probabilities. That is teleportation: entanglement + two classical bits, no cloning.
        </p>
      )}
    </div>
  )
}
