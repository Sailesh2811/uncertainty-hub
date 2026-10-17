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
      {/* A list of toggle buttons rather than a listbox: a listbox's options
          must be its direct children and take arrow keys, not Tab, which a
          list of plain buttons already does correctly. */}
      <ul className="fig-nm-claims-list" aria-label="Claims about noise">
        {CLAIMS.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              aria-pressed={c.id === pick}
              className={`fig-nm-claim${c.id === pick ? ' is-on' : ''}${
                c.holds ? ' is-holds' : ' is-fails'
              }`}
              onClick={() => setPick(c.id)}
            >
              <span className="fig-nm-claim-mark" aria-hidden="true">{c.holds ? '✓' : '✕'}</span>
              <span className="sr-only">{c.holds ? 'Holds: ' : 'Fails: '}</span>
              <span className="fig-nm-claim-text">{c.text}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="fig-nm-claim-why" aria-live="polite">
        <b>{row.holds ? 'It holds.' : 'It does not.'}</b> {row.why}
      </p>
    </div>
  )
}
