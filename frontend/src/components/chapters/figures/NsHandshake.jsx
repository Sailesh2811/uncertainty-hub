import { useState } from 'react'
import { handshake, KEX, schemeById, INITIAL_WINDOW } from '../../../lib/pqc/standards.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - the server's first flight in a TLS 1.3 handshake, in bytes of
 * cryptographic material: its key share, then the public keys and
 * signatures that authenticate it. The dashed line is ten TCP segments,
 * what a new connection may send before the first acknowledgement; a bar
 * past it costs one more round trip.
 */

const COMBOS = [
  { kex: 'x25519', sig: 'ecdsa-p256' },
  { kex: 'hybrid768', sig: 'ecdsa-p256' },
  { kex: 'hybrid768', sig: 'fndsa512' },
  { kex: 'hybrid768', sig: 'mldsa44' },
  { kex: 'hybrid768', sig: 'mldsa65' },
  { kex: 'hybrid768', sig: 'slh128s' },
]

const W = 320
const ROW = 20
const L = 136
const R = 10
const MAX = 42000

export default function NsHandshake() {
  const [scts, setScts] = useState(true)
  const rows = COMBOS.map((c) => ({ ...c, h: handshake({ ...c, scts }) }))
  const H = 20 + rows.length * ROW + 18
  const sx = (b) => L + ((W - L - R) * b) / MAX
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Certificate Transparency" value={scts} onChange={setScts}
          options={[{ value: true, label: 'Two timestamps' }, { value: false, label: 'No timestamps' }]} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(24)} role="img"
        aria-label={rows.map((r) => `${KEX.find((k) => k.id === r.kex).name} with ${schemeById(r.sig).name}: ${r.h.server} bytes from the server${r.h.extraRoundTrip ? ', one extra round trip' : ''}`).join('; ')}>
        <line x1={sx(INITIAL_WINDOW)} y1={10} x2={sx(INITIAL_WINDOW)} y2={H - 16} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={sx(INITIAL_WINDOW) + 3} y={18} fontSize="7.5" fill="var(--text-secondary)">ten segments</text>
        {[0, 10000, 20000, 30000, 40000].map((b) => (
          <text key={b} x={sx(b)} y={H - 4} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{b === 0 ? '0' : `${b / 1000}k`}</text>
        ))}
        {rows.map((r, i) => {
          const y = 22 + i * ROW
          const k = KEX.find((x) => x.id === r.kex)
          const share = r.h.server - r.h.auth
          return (
            <g key={`${r.kex}-${r.sig}`}>
              <text x={L - 4} y={y + 11} fontSize="7.5" textAnchor="end" fill="var(--text-primary)">{k.id === 'x25519' ? 'X25519' : 'Hybrid'} + {schemeById(r.sig).name}</text>
              <rect x={L} y={y + 3} width={sx(share) - L} height={ROW - 8} fill="var(--text-secondary)" opacity="0.6" />
              <rect x={sx(share)} y={y + 3} width={sx(r.h.server) - sx(share)} height={ROW - 8} fill="var(--ch-accent)" opacity="0.85" />
              <text x={Math.min(sx(r.h.server) + 3, W - 40)} y={y + 11} fontSize="7.5" fill="var(--text-secondary)">{r.h.server.toLocaleString('en-US')}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Grey: key share</span>
        <span>Accent: public keys and signatures</span>
        <span>Ten segments: <b>{INITIAL_WINDOW.toLocaleString('en-US')}</b> bytes</span>
      </p>
    </div>
  )
}
