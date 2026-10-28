import { useState } from 'react'
import {
  PAIRS, densityOf, krausOf, choi, partialTranspose, spectrum, rhoFromBloch, transpose, isState,
} from '../../../lib/quantum/densityMatrix.js'
import DensityGrid from './DensityGrid.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - complete positivity: a map must keep states states even when it acts
 * on one half of an entangled pair.
 *
 * Choose a map and apply it to qubit A of Φ+. The grid is the result (the
 * Choi matrix) and the bars are its four eigenvalues. For every real channel
 * all four are zero or more. The transpose passes the one-qubit test (it is a
 * mirror of the Bloch ball, y → −y, so it keeps every qubit a state), yet on
 * half of Φ+ it gives an eigenvalue of −1/2: no physical process does that.
 */

const MAPS = [
  { id: 'identity', label: 'Do nothing' },
  { id: 'depolarizing', label: 'Depolarizing' },
  { id: 'amp_damping', label: 'Amplitude damping' },
  { id: 'transpose', label: 'Transpose (not a channel)' },
]

const PROBE = { x: 0.3, y: 0.5, z: 0.6 }

export default function QcChoi() {
  const [map, setMap] = useState('transpose')
  const [p, setP] = useState(0.3)
  const bell = densityOf(PAIRS['Φ+'])
  const out = map === 'transpose'
    ? partialTranspose(bell, 'A')
    : map === 'identity' ? bell : choi(krausOf(map, p))
  const ev = spectrum(out)
  const lowest = ev[ev.length - 1]
  const ok = lowest >= -1e-12
  const oneQubitOk = map !== 'transpose' || isState(transpose(rhoFromBloch(PROBE)))
  const label = MAPS.find((m) => m.id === map).label

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Map">
          {MAPS.map((m) => (
            <button key={m.id} type="button" aria-pressed={map === m.id} className={`fig-dm-chip${map === m.id ? ' is-on' : ''}`} onClick={() => setMap(m.id)}>
              {m.label}
            </button>
          ))}
        </div>
        {(map === 'depolarizing' || map === 'amp_damping') && (
          <label className="fig-dm-slider">
            <span>Strength p</span>
            <input type="range" min="0" max="1" step="0.01" value={p} onChange={(e) => setP(Number(e.target.value))}
              aria-label="Channel strength p" aria-valuetext={`p ${p.toFixed(2)}`} />
            <b>{p.toFixed(2)}</b>
          </label>
        )}
      </div>

      <DensityGrid rho={out} title="The map applied to qubit A of Φ+" compact />

      <div className="fig-dm-eigs" role="img" aria-label={`Eigenvalues ${ev.map((v) => v.toFixed(2)).join(', ')}`}>
        {ev.map((v, i) => (
          <div key={i} className="fig-dm-eig">
            <span className="fig-dm-eig-key">λ{'₁₂₃₄'[i]}</span>
            <span className="fig-dm-eig-track">
              <span className={`fig-dm-eig-fill${v < -1e-12 ? ' is-neg' : ''}`} style={{ width: `${Math.min(50, Math.abs(v) * 50)}%`, [v < 0 ? 'right' : 'left']: '50%' }} />
            </span>
            <b>{v < -1e-12 ? '−' : ''}{Math.abs(v).toFixed(2)}</b>
          </div>
        ))}
      </div>

      <p className={`fig-dm-verdict${ok ? '' : ' is-bad'}`}>
        {ok
          ? 'Every eigenvalue is zero or more: the pair is still a state.'
          : `An eigenvalue of ${lowest.toFixed(2)}: the result is not a state, so this map is not a channel.`}
        {map === 'transpose' && oneQubitOk && ' On one qubit alone the transpose still gives a state.'}
      </p>
      <SettledReadout text={`${label}: lowest eigenvalue ${lowest.toFixed(2)}. ${ok ? 'A state.' : 'Not a state.'}`} />
    </div>
  )
}
