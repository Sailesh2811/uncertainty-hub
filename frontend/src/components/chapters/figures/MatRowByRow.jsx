import { useState } from 'react'
import { X, Z, H, S, KET0, KET1, PLUS, SIX_EIGHT, matVec, rowTimesColumn, fmtC } from '../../../lib/toolkit/matricesAndOperators.js'
import MatGrid, { KetGrid } from './MatGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a matrix acting on a column, one row at a time.
 *
 * Pick a matrix and a column. Step to row 1 or row 2: that row of the
 * matrix is outlined, the matching entry of the answer is outlined, and the
 * sentence below writes out the two products and their sum. Every number is
 * matVec / rowTimesColumn from lib/toolkit/matricesAndOperators.js.
 */

const MATS = { X, Z, H, S }
const VECS = { '|0⟩': KET0, '|1⟩': KET1, '|+⟩': PLUS, '(0.6, 0.8)': SIX_EIGHT }

export default function MatRowByRow() {
  const [m, setM] = useState('X')
  const [v, setV] = useState('|0⟩')
  const [row, setRow] = useState(0)
  const A = MATS[m]
  const vec = VECS[v]
  const out = matVec(A, vec)
  const { terms, sum } = rowTimesColumn(A, vec, row)
  const line = `Row ${row + 1}: (${fmtC(A[row][0])})(${fmtC(vec[0])}) + (${fmtC(A[row][1])})(${fmtC(vec[1])}) = ${fmtC(terms[0])} + ${fmtC(terms[1])} = ${fmtC(sum)}`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Matrix">
          {Object.keys(MATS).map((k) => (
            <button key={k} type="button" className={`fig-dm-chip${m === k ? ' is-on' : ''}`} aria-pressed={m === k} onClick={() => setM(k)}>{k}</button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Column">
          {Object.keys(VECS).map((k) => (
            <button key={k} type="button" className={`fig-dm-chip${v === k ? ' is-on' : ''}`} aria-pressed={v === k} onClick={() => setV(k)}>{k}</button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Row to compute">
          {[0, 1].map((r) => (
            <button key={r} type="button" className={`fig-dm-chip${row === r ? ' is-on' : ''}`} aria-pressed={row === r} onClick={() => setRow(r)}>Row {r + 1}</button>
          ))}
        </div>
      </div>

      <div className="fig-dm-outer">
        {/* Each operator travels with the grid after it, so a narrow
            screen wraps to "S" then "× column = answer", never a lone sign. */}
        <MatGrid matrix={A} title={m} highlightRow={row} compact />
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
          <span aria-hidden="true">×</span>
          <KetGrid ket={vec} title="column" />
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
          <span aria-hidden="true">=</span>
          <KetGrid ket={out} title="answer" highlightRow={row} />
        </span>
      </div>

      <p className="fig-dm-note">{line}</p>
      <SettledReadout text={`${m} times ${v}. ${line}. The answer is (${fmtC(out[0])}, ${fmtC(out[1])}).`} />
    </div>
  )
}
