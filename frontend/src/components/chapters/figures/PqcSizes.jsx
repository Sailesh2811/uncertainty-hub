import { useState } from 'react'
import { SIZES } from '../../../lib/crypto/lwe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - bytes on the wire, classical against post-quantum.
 *
 * A linear scale on purpose: a log scale would make 1,088 bytes look like a
 * modest step up from 32, and the size is the cost a deployment actually
 * pays, in handshake packets and in certificate chains.
 */

const W = 320
const L = 150
const R = 44
const ROW = 22

export default function PqcSizes() {
  const [kind, setKind] = useState('kem')
  const rows = SIZES[kind]
  const max = kind === 'kem' ? 1200 : 8000
  const H = rows.length * ROW + 30
  const sx = (b) => L + (W - L - R) * (b / max)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Kind of scheme">
        {[['kem', 'Key exchange'], ['sig', 'Signatures']].map(([k, label]) => (
          <button key={k} type="button" className={`fig-dm-chip${k === kind ? ' is-on' : ''}`} aria-pressed={k === kind} onClick={() => setKind(k)}>
            {label}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '26rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={rows.map((r) => `${r.label} ${r.what} ${r.bytes} bytes`).join('; ')}>
        {rows.map((r, i) => (
          <g key={r.id}>
            <text x={L - 6} y={14 + i * ROW} fontSize="8.5" textAnchor="end" fill="var(--text-secondary)">{r.label} {r.what}</text>
            <rect x={L} y={4 + i * ROW} width={Math.max(1.5, sx(r.bytes) - L)} height="13"
              fill={r.pq ? 'var(--ch-accent)' : 'var(--border-strong)'} />
            <text x={sx(r.bytes) + 4} y={14 + i * ROW} fontSize="8.5" fill="var(--text-primary)">{r.bytes.toLocaleString('en-GB')}</text>
          </g>
        ))}
        <line x1={L} y1={H - 22} x2={W - R} y2={H - 22} stroke="var(--border)" />
        <text x={(L + W - R) / 2} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">bytes, linear scale</text>
      </svg>
      <SettledReadout text={rows.map((r) => `${r.label} ${r.what}: ${r.bytes} bytes`).join('. ')} />
    </div>
  )
}
