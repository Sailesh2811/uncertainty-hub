import { useState } from 'react'
import { twoOrMore } from './noise.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - correlated errors beat the independence assumption.
 *
 * Three qubits, each failing alone with probability p. A code that corrects
 * one error fails when two or more happen, which for independent errors is
 * 3p^2 - 2p^3. Add a rare correlated event of probability c that hits two
 * qubits at once. Even when c is far below p, it can be larger than 3p^2,
 * and then it decides the failure rate. The bars are on a log scale because
 * the numbers differ by powers of ten.
 */

const C_STEPS = [0, 1e-5, 1e-4, 1e-3, 1e-2]
const LOG_MIN = -7

function bar(v) {
  if (v <= 0) return 0
  return Math.max(0, Math.min(1, (Math.log10(v) - LOG_MIN) / -LOG_MIN))
}

const fmt = (v) => (v === 0 ? '0' : v.toExponential(1))

export default function NoiseCorrelated() {
  const [p, setP] = useState(0.01)
  const [ci, setCi] = useState(3)
  const c = C_STEPS[ci]
  const ind = twoOrMore(p, 0)
  const cor = twoOrMore(p, c)
  const rows = [
    { key: 'single', label: 'One qubit fails (p)', v: p },
    { key: 'ind', label: 'Two or more, independent', v: ind },
    { key: 'cor', label: 'Two or more, with correlated events', v: cor },
  ]

  return (
    <div className="fig-nm-panel">
      <div className="fig-nm-controls">
        <label className="fig-nm-slider">
          <span>Error per qubit p</span>
          <input
            type="range"
            min="0.001"
            max="0.05"
            step="0.001"
            value={p}
            onChange={(e) => setP(Number(e.target.value))}
            aria-label="Error probability per qubit"
            aria-valuetext={`p ${p.toFixed(3)}`}
          />
          <b>{p.toFixed(3)}</b>
        </label>
        <label className="fig-nm-slider">
          <span>Correlated event c</span>
          <input
            type="range"
            min="0"
            max={C_STEPS.length - 1}
            step="1"
            value={ci}
            onChange={(e) => setCi(Number(e.target.value))}
            aria-label="Probability of a correlated two qubit event"
            aria-valuetext={`c ${fmt(c)}`}
          />
          <b>{fmt(c)}</b>
        </label>
      </div>

      <div className="fig-nm-bars">
        <p className="fig-nm-bars-title">Probability per round, log scale from 1e-7 to 1</p>
        {rows.map((r) => (
          <div className="fig-nm-bar fig-nm-bar-wide" key={r.key}>
            <span className="fig-nm-bar-key">{r.label}</span>
            <span className="fig-nm-bar-track">
              <span className="fig-nm-bar-fill" style={{ width: `${bar(r.v) * 100}%` }} />
            </span>
            <span className="fig-nm-bar-val">{fmt(r.v)}</span>
          </div>
        ))}
      </div>

      <p className="fig-nm-readout">
        <span>Correlated over independent: <b>{(cor / ind).toFixed(1)} times</b></span>
      </p>
      <SettledReadout
        text={`p ${p.toFixed(3)}, c ${fmt(c)}: two or more errors ${fmt(ind)} if independent, ${fmt(cor)} with correlated events.`}
      />
    </div>
  )
}
