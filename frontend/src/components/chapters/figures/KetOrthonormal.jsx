import { useState } from 'react'
import { ket, KET0, KET1, PLUS, MINUS, PLUS_I, MINUS_I, gram, isOrthonormal, coordinates, scaleKet, addKet, fmtC } from '../../../lib/toolkit/vectorsAndKets.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - which pairs are an orthonormal basis.
 *
 * A pair (b0, b1) is orthonormal when ⟨b0|b0⟩ = ⟨b1|b1⟩ = 1 and ⟨b0|b1⟩ = 0.
 * For such a pair the coordinates of ψ = (0.6, 0.8) are ⟨b0|ψ⟩ and ⟨b1|ψ⟩,
 * and c0·b0 + c1·b1 rebuilds ψ exactly. For the two failing pairs the same
 * recipe rebuilds something else.
 */

const R = Math.SQRT1_2
const PAIRS = [
  { id: 'z', label: '|0⟩, |1⟩', v: [KET0, KET1] },
  { id: 'x', label: '|+⟩, |−⟩', v: [PLUS, MINUS] },
  { id: 'y', label: '(1, i)/√2, (1, −i)/√2', v: [PLUS_I, MINUS_I] },
  { id: 'long', label: '(1, 1), (1, −1)', v: [ket(1, 1), ket(1, -1)] },
  { id: 'lean', label: '|0⟩, |+⟩', v: [KET0, ket(R, R)] },
]
const PSI = ket(0.6, 0.8)
const col = (k) => `(${fmtC(k[0])}, ${fmtC(k[1])})`

export default function KetOrthonormal() {
  const [id, setId] = useState('x')
  const pair = PAIRS.find((x) => x.id === id)
  const g = gram(pair.v)
  const ok = isOrthonormal(pair.v)
  const [c0, c1] = coordinates(PSI, pair.v)
  const rebuilt = addKet(scaleKet(c0, pair.v[0]), scaleKet(c1, pair.v[1]))
  const why = ok ? 'Orthonormal: a basis you can read coordinates from.'
    : Math.abs(g.aa.re - 1) > 1e-9 ? 'Not normalised: the vectors are longer than 1.'
      : 'Not orthogonal: ⟨b0|b1⟩ is not 0.'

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

      <div className="fig-dm-two">
        <div className="fig-dm-card">
          <p className="fig-dm-card-title">The three checks</p>
          <p className="fig-dm-note">⟨b0|b0⟩ = <b>{fmtC(g.aa)}</b></p>
          <p className="fig-dm-note">⟨b1|b1⟩ = <b>{fmtC(g.bb)}</b></p>
          <p className="fig-dm-note">⟨b0|b1⟩ = <b>{fmtC(g.ab)}</b></p>
          <p className="fig-dm-note" style={{ color: ok ? 'var(--ch-accent-text)' : 'var(--text-secondary)' }}>{why}</p>
        </div>
        <div className="fig-dm-card">
          <p className="fig-dm-card-title">Coordinates of ψ = (0.6, 0.8)</p>
          <p className="fig-dm-note">c0 = ⟨b0|ψ⟩ = <b>{fmtC(c0)}</b></p>
          <p className="fig-dm-note">c1 = ⟨b1|ψ⟩ = <b>{fmtC(c1)}</b></p>
          <p className="fig-dm-note">c0 b0 + c1 b1 = <b>{col(rebuilt)}</b></p>
          <p className="fig-dm-note">{ok ? 'This is ψ again.' : 'This is not ψ.'}</p>
        </div>
      </div>
      <SettledReadout text={`${pair.label}. ${why} Rebuilt from its coordinates, ψ becomes ${col(rebuilt)}.`} />
    </div>
  )
}

