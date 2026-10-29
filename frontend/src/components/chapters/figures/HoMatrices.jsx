import { useState } from 'react'
import { commutator, lowering, numberOperator } from '../../../lib/qm/harmonicOscillator.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the ladder operators as matrices, cut off after N levels.
 *
 * a has √1, √2, √3 … just above the diagonal; a†a is diag(0, 1, 2, …);
 * aa† − a†a is the identity except in the last slot, where the cut ladder
 * leaves −(N − 1). The true operators act on infinitely many levels.
 */

const SIZES = [3, 4, 5, 6]

const cellText = (x) => {
  if (Math.abs(x) < 1e-12) return '0'
  const r = Math.round(x)
  if (Math.abs(x - r) < 1e-9) return r < 0 ? `−${-r}` : String(r)
  const sq = Math.round(x * x)
  return `√${sq}`
}

function Grid({ title, M, mark }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>{title}</div>
      <table aria-label={title} style={{ borderCollapse: 'collapse', margin: '0 auto', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
        <tbody>
          {M.map((row, i) => (
            <tr key={i}>
              {row.map((x, j) => (
                <td key={j} style={{
                  padding: '3px 6px',
                  minWidth: 26,
                  border: '1px solid var(--border)',
                  color: Math.abs(x) < 1e-12 ? 'var(--text-muted)' : 'var(--text-primary)',
                  outline: mark && mark(i, j, x) ? '2px solid var(--signal)' : 'none',
                  outlineOffset: -2,
                }}>{cellText(x)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function HoMatrices() {
  const [N, setN] = useState(4)
  const a = lowering(N)
  const num = numberOperator(N)
  const c = commutator(N)
  const last = c[N - 1][N - 1]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls" role="group" aria-label="Number of levels kept">
        <span style={{ fontSize: 13 }}>Levels kept N</span>
        {SIZES.map((k) => (
          <button key={k} type="button" className="btn-secondary btn-sm" aria-pressed={N === k} onClick={() => setN(k)}
            style={N === k ? { background: 'var(--accent)', color: 'var(--on-accent)' } : undefined}>{k}</button>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'center' }}>
        <Grid title="a (lowering)" M={a} />
        <Grid title="a†a (number)" M={num} />
        <Grid title="aa† − a†a" M={c} mark={(i, j) => i === N - 1 && j === N - 1} />
      </div>

      <p className="fig-dm-readout">
        <span>Diagonal of a†a: <b>{num.map((r, i) => r[i]).join(', ')}</b></span>
        <span>Last entry of the commutator: <b>{cellText(last)}</b></span>
      </p>
      <SettledReadout text={`N ${N}: the commutator is 1 on the diagonal except the last entry, ${cellText(last)}.`} />
    </div>
  )
}
