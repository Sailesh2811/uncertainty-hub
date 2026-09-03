import { useState } from 'react'
import { GATES, KET0, KET1, apply, probs, ket, name } from './gateMath.js'

/**
 * Fig. — H, applied over and over, going nowhere.
 *
 * Two things about the Hadamard gate have to land together or neither is
 * useful. It is the gate that makes superposition, and it is its own inverse.
 * Readers accept the first happily and quietly disbelieve the second, because
 * "makes a random-looking state" and "can be undone exactly" sound like
 * opposites.
 *
 * Pressing H repeatedly settles it. The state walks |0⟩, |+⟩, |0⟩, |+⟩ and the
 * counter keeps climbing, so the reader can see there is no bookkeeping, no
 * saved copy, no hidden record being consulted. The state itself is enough to
 * get back, which is what reversibility means and is the concrete form of the
 * claim part 09 states in general.
 */

const STARTS = [
  { id: '0', label: 'Start at |0⟩', psi: KET0 },
  { id: '1', label: 'Start at |1⟩', psi: KET1 },
]

export default function HadamardBuild() {
  const [startId, setStartId] = useState('0')
  const [n, setN] = useState(0)

  const start = STARTS.find((s) => s.id === startId)
  let psi = start.psi
  for (let i = 0; i < n; i += 1) psi = apply(GATES.H, psi)

  const [p0, p1] = probs(psi)
  const alias = name(psi)
  const backHome = n > 0 && n % 2 === 0

  return (
    <div className="fig-hb">
      <div className="fig-hb-controls">
        <div className="fig-hb-starts">
          {STARTS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`fig-hb-start${s.id === startId ? ' is-active' : ''}`}
              onClick={() => { setStartId(s.id); setN(0) }}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="fig-hb-actions">
          <button type="button" className="fig-hb-apply" onClick={() => setN((v) => v + 1)}>
            Apply H
          </button>
          <button type="button" className="fig-hb-reset" onClick={() => setN(0)} disabled={n === 0}>
            Back to the start
          </button>
        </div>
      </div>

      <ol className="fig-hb-chain">
        <li className="fig-hb-node is-start">{start.label.replace('Start at ', '')}</li>
        {Array.from({ length: Math.min(n, 8) }, (_, i) => (
          <li key={i} className="fig-hb-node">H</li>
        ))}
        {n > 8 && <li className="fig-hb-node is-more">+{n - 8}</li>}
      </ol>

      <div className="fig-hb-state">
        <p className="fig-hb-count">
          H applied <b>{n}</b> {n === 1 ? 'time' : 'times'}
        </p>
        <p className="fig-hb-ket">
          {ket(psi)}
          {alias && <span className="fig-hb-alias">{alias}</span>}
        </p>
        <div className="fig-hb-bars">
          {[p0, p1].map((p, i) => (
            <div className="fig-hb-bar-row" key={i}>
              <span className="fig-hb-bar-key">{i}</span>
              <span className="fig-hb-bar-track">
                <span className="fig-hb-bar-fill" style={{ width: `${p * 100}%` }} />
              </span>
              <span className="fig-hb-bar-val">{p.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      <p className={`fig-hb-verdict${backHome ? ' is-home' : ''}`}>
        {n === 0
          ? 'A basis state. One certain answer, no superposition anywhere.'
          : backHome
            ? `Exactly where you started, after ${n} gates. Nothing was stored and nothing was looked up. H undid itself, because H is its own inverse.`
            : 'An even split. This is not the qubit being undecided. It is one specific state, and the next press of H proves it by returning to an exact starting point.'}
      </p>
    </div>
  )
}
