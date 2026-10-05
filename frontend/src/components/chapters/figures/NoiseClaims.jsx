import { useState } from 'react'
import { CLAIMS } from './noise.js'

/**
 * Fig. - a table of the sentences a short account of noise tends to leave
 * standing, next to whether each one holds.
 *
 * Pick a row for the reason it holds or fails. The whole chapter distilled
 * into the shortest object it fits into.
 */

export default function NoiseClaims() {
  const [pick, setPick] = useState(CLAIMS[0].id)
  const row = CLAIMS.find((c) => c.id === pick) ?? CLAIMS[0]

  return (
    <div className="fig-nm-claims">
      <ul className="fig-nm-claims-list" role="listbox" aria-label="Claim">
        {CLAIMS.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              role="option"
              aria-selected={c.id === pick}
              className={`fig-nm-claim${c.id === pick ? ' is-on' : ''}${
                c.holds ? ' is-holds' : ' is-fails'
              }`}
              onClick={() => setPick(c.id)}
            >
              <span className="fig-nm-claim-mark">{c.holds ? '✓' : '✕'}</span>
              <span className="fig-nm-claim-text">{c.text}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="fig-nm-claim-why">
        <b>{row.holds ? 'It holds.' : 'It does not.'}</b> {row.why}
      </p>
    </div>
  )
}
