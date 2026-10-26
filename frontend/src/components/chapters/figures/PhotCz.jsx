import { useState } from 'react'
import { postselectedCz, KLM_CZ_SUCCESS, boostedCzSuccess, abs2 } from '../../../lib/quantum/photonics.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the post-selected linear-optics CZ, and what the alternatives cost.
 *
 * The table is computed from the six-mode interferometer of Ralph et al. and
 * Hofmann and Takeuchi (2002): for each two-qubit input, the amplitude of each
 * output given one photon in the control rails and one in the target rails.
 * The bars compare success probabilities: the basic KLM CZ (1/16), the
 * post-selected CZ (1/9), and a CZ from two teleportations with n ancilla
 * stages each, (n/(n + 1))².
 */

const CZ = postselectedCz()
const fmt = (v) => (Math.abs(v) < 5e-4 ? '0' : `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(3)}`)

export default function PhotCz() {
  const [input, setInput] = useState(3)
  const [n, setN] = useState(4)
  const col = CZ.matrix.map((row) => row[input])
  const bars = [
    { label: 'KLM basic CZ', p: KLM_CZ_SUCCESS },
    { label: 'Post-selected CZ', p: CZ.success[input] },
    { label: `Teleported, n = ${n}`, p: boostedCzSuccess(n) },
  ]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Two-qubit input">
          {CZ.labels.map((l, i) => (
            <button key={l} type="button" className={`fig-dm-chip${input === i ? ' is-on' : ''}`} aria-pressed={input === i}
              onClick={() => setInput(i)}>{l}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Ancilla stages n</span>
          <input type="range" min="1" max="20" step="1" value={n} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Teleportation ancilla stages n" aria-valuetext={String(n)} />
          <b>{n}</b>
        </label>
      </div>

      <div className="fig-nm-recap" style={{ maxWidth: '22rem', marginInline: 'auto', width: '100%' }}>
      <table>
        <thead>
          <tr><th scope="col">Output</th><th scope="col">Amplitude</th><th scope="col">Probability</th></tr>
        </thead>
        <tbody>
          {CZ.labels.map((l, j) => (
            <tr key={l}>
              <th scope="row">{l}</th>
              <td>{fmt(col[j][0])}</td>
              <td>{fmt(abs2(col[j]))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <svg viewBox="0 0 300 80" style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Success probabilities: KLM basic 0.0625, post-selected 0.111, teleported with ${n} stages ${boostedCzSuccess(n).toFixed(3)}.`}>
        {bars.map((b, i) => (
          <g key={b.label}>
            <text x="0" y={16 + i * 24} fontSize="9" fill="var(--text-secondary)">{b.label}</text>
            <rect x="110" y={7 + i * 24} width={170 * b.p} height="12" fill="var(--ch-accent)" opacity={i === 1 ? 1 : 0.55} />
            <text x={114 + 170 * b.p} y={16 + i * 24} fontSize="9" fill="var(--text-muted)">{b.p.toFixed(3)}</text>
          </g>
        ))}
      </svg>
      <SettledReadout text={`Input ${CZ.labels[input]}: amplitude ${fmt(col[input][0])} on the same output, success 1 in 9.`} />
    </div>
  )
}
