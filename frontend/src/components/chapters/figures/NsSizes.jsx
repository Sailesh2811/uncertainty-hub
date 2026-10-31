import { useState } from 'react'
import { SCHEMES } from '../../../lib/pqc/standards.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - every scheme in the table, its category and the bytes it puts on
 * the wire, on a log scale so 32 bytes and 17,088 bytes fit one axis.
 *
 * Key establishment shows the encapsulation key plus the ciphertext;
 * signatures show the public key plus one signature. Classical schemes are
 * grey; standards are in the accent; drafts and selections are hatched by a
 * lighter fill and say so in their label.
 */

const W = 320
const ROW = 17
const L = 128
const R = 40
const LOG0 = 1
const LOG1 = Math.log10(30000)
const sx = (b) => L + ((W - L - R) * (Math.log10(b) - LOG0)) / (LOG1 - LOG0)

const weight = (s) => (s.kind === 'kem' ? s.pk + s.ct : s.pk + s.sig)

export default function NsSizes() {
  const [kind, setKind] = useState('sig')
  const rows = SCHEMES.filter((s) => s.kind === kind)
  const H = 22 + rows.length * ROW + 16
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Scheme kind" value={kind} onChange={setKind}
          options={[{ value: 'kem', label: 'Key establishment' }, { value: 'sig', label: 'Signatures' }]} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(24)} role="img"
        aria-label={rows.map((s) => `${s.name}, category ${s.category ?? 'none'}, ${weight(s)} bytes`).join('; ')}>
        {[10, 100, 1000, 10000].map((b) => (
          <g key={b}>
            <line x1={sx(b)} y1={14} x2={sx(b)} y2={H - 14} stroke="var(--border)" />
            <text x={sx(b)} y={H - 4} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{b.toLocaleString('en-US')}</text>
          </g>
        ))}
        {rows.map((s, i) => {
          const y = 18 + i * ROW
          const fill = s.status === 'classical' ? 'var(--text-secondary)' : 'var(--ch-accent)'
          const opacity = s.status === 'standard' || s.status === 'classical' ? 0.85 : 0.4
          return (
            <g key={s.id}>
              <text x={L - 4} y={y + 10} fontSize="8" textAnchor="end" fill="var(--text-primary)">
                {s.name}{s.category ? ` (${s.category})` : ''}{s.status === 'draft' ? ', draft' : s.status === 'selected' ? ', selected' : ''}
              </text>
              <rect x={L} y={y + 2} width={Math.max(1, sx(weight(s)) - L)} height={ROW - 6} fill={fill} opacity={opacity} />
              <text x={sx(weight(s)) + 3} y={y + 10} fontSize="7.5" fill="var(--text-secondary)">{weight(s).toLocaleString('en-US')}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>{kind === 'kem' ? 'Bar: encapsulation key + ciphertext' : 'Bar: public key + one signature'}</span>
        <span>Bracket: NIST category</span>
      </p>
    </div>
  )
}
