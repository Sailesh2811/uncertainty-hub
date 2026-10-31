import { useMemo, useState } from 'react'
import { ovKeygen } from '../../../lib/pqc/isogenyMultivariate.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the trapdoor of oil and vinegar, drawn as coefficient matrices for
 * the toy key over GF(31) with 4 vinegar and 2 oil variables. Left: a
 * secret form F, upper triangular, with an empty oil-times-oil block. Right:
 * the public form P = Tᵀ F T after the secret change of variables T. The
 * empty block is gone: nothing in P shows which directions are oil.
 */

const N = 6
const V = 4
const CELL = 17
const LABELS = ['v1', 'v2', 'v3', 'v4', 'o1', 'o2']

function Grid({ M, x0, title, showBlock }) {
  return (
    <g>
      <text x={x0 + (N * CELL) / 2} y={10} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{title}</text>
      {LABELS.map((l, i) => (
        <g key={l}>
          <text x={x0 + i * CELL + CELL / 2} y={24} fontSize="7" textAnchor="middle" fill="var(--text-muted)">{l}</text>
          <text x={x0 - 3} y={30 + i * CELL + CELL / 2 + 2} fontSize="7" textAnchor="end" fill="var(--text-muted)">{l}</text>
        </g>
      ))}
      {M.map((row, i) => row.map((m, j) => (
        <rect key={`${i}-${j}`} x={x0 + j * CELL} y={30 + i * CELL} width={CELL - 1} height={CELL - 1}
          fill={m ? 'var(--ch-accent)' : 'none'} fillOpacity={m ? 0.15 + (0.75 * m) / 30 : 0}
          stroke="var(--border)" strokeWidth="0.6" />
      )))}
      {showBlock && (
        <rect x={x0 + V * CELL - 0.5} y={30 + V * CELL - 0.5} width={2 * CELL} height={2 * CELL}
          fill="none" stroke="var(--signal)" strokeWidth="1.6" />
      )}
    </g>
  )
}

export default function IsForms() {
  const key = useMemo(() => ovKeygen({ q: 31, v: 4, o: 2, seed: 1 }), [])
  const [k, setK] = useState(0)
  const F = key.secret.F[k]
  const P = key.public[k]
  const zeros = (M) => [4, 5].reduce((s, i) => s + [4, 5].filter((j) => M[i][j] === 0).length, 0)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Equation" value={k} onChange={setK}
          options={[{ value: 0, label: 'Equation 1' }, { value: 1, label: 'Equation 2' }]} />
      </div>
      <svg viewBox="0 0 300 140" style={svgStyle(21)} role="img"
        aria-label={`Equation ${k + 1}: the secret form has ${zeros(F)} of 4 oil times oil coefficients equal to zero, the public form ${zeros(P)}.`}>
        <Grid M={F} x0={26} title="Secret form F" showBlock />
        <Grid M={P} x0={180} title="Public form P = Tᵀ F T" />
      </svg>
      <p className="fig-dm-readout">
        <span>Oil times oil zeros, secret <b>{zeros(F)} of 4</b></span>
        <span>Public <b>{zeros(P)} of 4</b></span>
      </p>
      <SettledReadout text={`Equation ${k + 1}: the secret form has an empty oil block, the public form does not.`} />
    </div>
  )
}
