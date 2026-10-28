import { useState } from 'react'
import { siftedError, CLASSICAL_SOURCE, chsh, CHSH_ANGLES, noisyBell } from '../../../lib/quantum/e91.js'
import { densityOf, PAIRS } from '../../../lib/quantum/densityMatrix.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - an untrusted source and the two error rates.
 *
 * Pick what the source really sends. For each, the bars are the sifted
 * error in Z and in X (e91.js siftedError) and the readout adds S at the
 * CHSH angles. Φ+ gives 0 and 0. The classical source that sends |00⟩ or
 * |11⟩ at random gives 0 in Z and 0.5 in X: checking only Z would miss it.
 */

const SOURCES = [
  { id: 'bell', label: 'Φ+', rho: densityOf(PAIRS['Φ+']) },
  { id: 'classical', label: '|00⟩ or |11⟩', rho: CLASSICAL_SOURCE },
  { id: 'noisy', label: 'Φ+ at v = 0.9', rho: noisyBell(0.9) },
]

export default function E91Source() {
  const [id, setId] = useState('classical')
  const { rho, label } = SOURCES.find((s) => s.id === id)
  const qz = siftedError(rho, 0)
  const qx = siftedError(rho, 90)
  const S = chsh(rho, CHSH_ANGLES)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="What the source sends">
        {SOURCES.map((s) => (
          <button key={s.id} type="button" className={`fig-dm-chip${id === s.id ? ' is-on' : ''}`} aria-pressed={id === s.id} onClick={() => setId(s.id)}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="fig-dm-eigs">
        {[['Error in Z', qz], ['Error in X', qx]].map(([k, q]) => (
          <div key={k} className="fig-dm-eig">
            <span className="fig-dm-eig-key">{k}</span>
            <span className="fig-dm-bar"><span style={{ width: `${q * 200}%` }} /></span>
            <b>{q.toFixed(3)}</b>
          </div>
        ))}
      </div>

      <p className="fig-dm-readout">
        <span>S at the CHSH angles: <b>{S.toFixed(3)}</b></span>
        <span>{qz < 0.01 && qx < 0.01 ? 'Both bases clean.' : qz < 0.01 ? 'Z alone looks perfect; X gives it away.' : 'Errors in both bases.'}</span>
      </p>
      <SettledReadout text={`Source ${label}: error ${qz.toFixed(3)} in Z, ${qx.toFixed(3)} in X, S ${S.toFixed(3)}.`} />
    </div>
  )
}
