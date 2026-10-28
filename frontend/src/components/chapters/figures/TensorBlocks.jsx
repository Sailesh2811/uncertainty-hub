import { useState } from 'react'
import { GATES, GATE_ORDER, kronMat, LABELS_2, entryText } from '../../../lib/toolkit/tensorProducts.js'
import { MatrixTable, Chips } from './tensorShared.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - A ⊗ B as a block matrix.
 *
 * Pick A and B from I, X, Y, Z, H and S. The 4 × 4 result is cut into four
 * 2 × 2 blocks; the block in row i and column j is A[i][j] times all of B.
 * The shaded blocks are the off-diagonal ones, so X ⊗ I shows I in the two
 * shaded corners and zeros elsewhere, while I ⊗ X shows X twice on the
 * diagonal.
 */

export default function TensorBlocks() {
  const [a, setA] = useState('X')
  const [b, setB] = useState('I')
  const M = kronMat(GATES[a], GATES[b])

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="A (first)" options={GATE_ORDER} value={a} onChange={setA} />
        <Chips label="B (second)" options={GATE_ORDER} value={b} onChange={setB} />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center', alignItems: 'flex-start' }}>
        <MatrixTable M={GATES[a]} title={`A = ${a}`} />
        <MatrixTable M={GATES[b]} title={`B = ${b}`} />
      </div>
      <MatrixTable M={M} title={`${a} ⊗ ${b}`} rowLabels={LABELS_2.map((l) => `⟨${l}|`)} colLabels={LABELS_2.map((l) => `|${l}⟩`)} blocks />

      <p className="fig-dm-note">
        Block (row i, column j) = A[i][j] · B. Column |xy⟩ is where the matrix sends |xy⟩.
      </p>
      <SettledReadout text={`${a} tensor ${b}: rows ${M.map((r) => r.map(entryText).join(' ')).join('; ')}.`} />
    </div>
  )
}
