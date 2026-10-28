import { useState } from 'react'
import { SAMPLE, S, T, Y, H, transpose, adjoint, isHermitian } from '../../../lib/toolkit/matricesAndOperators.js'
import MatGrid from './MatGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the adjoint as a flip and a conjugate.
 *
 * Pick a matrix and a stage. "Transpose" swaps rows and columns (a flip
 * across the main diagonal); "A†" then conjugates every entry. The verdict
 * compares A† with A: equal means Hermitian.
 */

const MATS = { M: SAMPLE, S, T, Y, H }
const STAGES = [
  { id: 'A', label: 'A', of: (A) => A },
  { id: 'T', label: 'Transpose', of: transpose },
  { id: 'D', label: 'A† (then conjugate)', of: adjoint },
]

export default function MatAdjoint() {
  const [m, setM] = useState('M')
  const [stage, setStage] = useState('D')
  const A = MATS[m]
  const st = STAGES.find((s) => s.id === stage)
  const herm = isHermitian(A)
  const verdict = herm ? `${m}† = ${m}: ${m} is Hermitian.` : `${m}† differs from ${m}: ${m} is not Hermitian.`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Matrix">
          {Object.keys(MATS).map((k) => (
            <button key={k} type="button" className={`fig-dm-chip${m === k ? ' is-on' : ''}`} aria-pressed={m === k} onClick={() => setM(k)}>{k}</button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Stage">
          {STAGES.map((s) => (
            <button key={s.id} type="button" className={`fig-dm-chip${stage === s.id ? ' is-on' : ''}`} aria-pressed={stage === s.id} onClick={() => setStage(s.id)}>{s.label}</button>
          ))}
        </div>
      </div>
      <div className="fig-dm-outer">
        <MatGrid matrix={A} title={m} compact />
        {/* The arrow travels with the result, so a narrow screen wraps to
            "→ T†" on the second line rather than leaving the arrow alone. */}
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
          <span aria-hidden="true">→</span>
          <MatGrid matrix={st.of(A)} title={st.id === 'A' ? m : st.id === 'T' ? `${m} transposed` : `${m}†`} compact />
        </span>
      </div>
      <p className="fig-dm-note">{verdict}</p>
      <SettledReadout text={`${st.label} of ${m}. ${verdict}`} />
    </div>
  )
}
