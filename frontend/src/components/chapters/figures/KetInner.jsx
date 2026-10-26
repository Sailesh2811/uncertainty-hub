import { useState } from 'react'
import { C, ket, innerTerms, inner, innerNoConj, fmtWhole } from '../../../lib/toolkit/vectorsAndKets.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the inner product, entry by entry.
 *
 * ⟨φ|ψ⟩ = conj(φ₀)ψ₀ + conj(φ₁)ψ₁. Each row of the table is one entry: φ's
 * entry, the bra's entry (its conjugate, marked when conjugating changed it),
 * ψ's entry, and their product. Turn the conjugate off to see the mistake:
 * ⟨ψ|ψ⟩ for ψ = (1, i) drops from 2 to 0, a "length" of zero for a vector
 * that is not zero.
 */

const PAIRS = [
  { id: 'self', label: 'φ = ψ = (1, i)', phi: ket(1, C(0, 1)), psi: ket(1, C(0, 1)) },
  { id: 'orth', label: 'φ = (1, i), ψ = (i, 1)', phi: ket(1, C(0, 1)), psi: ket(C(0, 1), 1) },
  { id: 'mixed', label: 'φ = (1 + i, 2), ψ = (3, i)', phi: ket(C(1, 1), 2), psi: ket(3, C(0, 1)) },
]

const cell = { padding: '0.35rem 0.55rem', borderBottom: '1px solid var(--border)', textAlign: 'center', whiteSpace: 'nowrap' }

export default function KetInner() {
  const [id, setId] = useState('self')
  const [conjOn, setConjOn] = useState(true)
  const pair = PAIRS.find((x) => x.id === id)
  const terms = innerTerms(pair.phi, pair.psi, { conjugate: conjOn })
  const total = conjOn ? inner(pair.phi, pair.psi) : innerNoConj(pair.phi, pair.psi)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Pair of vectors">
        {PAIRS.map((x) => (
          <button key={x.id} type="button" aria-pressed={x.id === id} className={`fig-dm-chip${x.id === id ? ' is-on' : ''}`}
            onClick={() => setId(x.id)}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="fig-dm-row">
        <button type="button" aria-pressed={conjOn} className={`fig-dm-chip${conjOn ? ' is-on' : ''}`} onClick={() => setConjOn((v) => !v)}>
          Conjugate the bra: {conjOn ? 'on' : 'off'}
        </button>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', margin: '0 auto', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-2xs)', fontVariantNumeric: 'tabular-nums' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)' }}>
              <th scope="col" style={cell}>entry</th>
              <th scope="col" style={cell}>φ</th>
              <th scope="col" style={cell}>bra ⟨φ|</th>
              <th scope="col" style={cell}>ψ</th>
              <th scope="col" style={cell}>product</th>
            </tr>
          </thead>
          <tbody>
            {terms.map((t, k) => {
              const changed = conjOn && Math.abs(t.phi.im) > 1e-12
              return (
                <tr key={k}>
                  <th scope="row" style={{ ...cell, fontWeight: 400, color: 'var(--text-muted)' }}>{k === 0 ? '|0⟩' : '|1⟩'}</th>
                  <td style={cell}>{fmtWhole(t.phi)}</td>
                  <td style={{ ...cell, color: changed ? 'var(--ch-accent-text)' : undefined, fontWeight: changed ? 600 : undefined, outline: changed ? '1px solid var(--ch-accent)' : undefined }}>
                    {fmtWhole(t.bra)}
                  </td>
                  <td style={cell}>{fmtWhole(t.psi)}</td>
                  <td style={cell}>{fmtWhole(t.term)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <p className="fig-dm-readout">
        <span>{conjOn ? '⟨φ|ψ⟩' : 'sum without conjugate'} = <b>{fmtWhole(total)}</b></span>
        {!conjOn && id === 'self' && <span>A nonzero vector with a "length squared" of 0: the sum is wrong.</span>}
      </p>
      <SettledReadout text={`${pair.label}, conjugate ${conjOn ? 'on' : 'off'}: the sum is ${fmtWhole(total)}.`} />
    </div>
  )
}
