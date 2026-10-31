import { useState } from 'react'
import { CLASSIC_MCELIECE, mcelieceSizes } from '../../../lib/pqc/codeHash.js'
import { SIZES } from '../../../lib/crypto/lwe.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - the price of McEliece: public keys, and the small ciphertext.
 *
 * Bars on a log scale of bytes, for X25519 and ML-KEM-768 (from the Post-
 * Quantum Cryptography lesson's table in lib/crypto/lwe.js) and the four
 * Classic McEliece parameter sets (from k(n − k)/8 and (n − k)/8).
 */

const W = 300
const H = 160
const LOG_MAX = 7

const bytesOf = (id, what) => SIZES.kem.find((x) => x.id === id && (!what || x.what === what)).bytes

function rowsFor(kind) {
  const mc = CLASSIC_MCELIECE.map((p) => ({ label: p.name, bytes: kind === 'pk' ? mcelieceSizes(p).pkBytes : mcelieceSizes(p).ctBytes }))
  return [
    { label: 'X25519', bytes: bytesOf('x25519') },
    { label: 'ML-KEM-768', bytes: kind === 'pk' ? bytesOf('mlkem768-ek') : bytesOf('mlkem768-ct') },
    ...mc,
  ]
}

export default function ChKeySizes() {
  const [kind, setKind] = useState('pk')
  const rows = rowsFor(kind)
  const left = 88
  const sx = (b) => left + ((W - left - 52) * Math.log10(b)) / LOG_MAX

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="What is sent" options={[{ value: 'pk', label: 'Public key' }, { value: 'ct', label: 'Ciphertext' }]} value={kind} onChange={setKind} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`${kind === 'pk' ? 'Public key' : 'Ciphertext'} sizes: ${rows.map((r) => `${r.label} ${r.bytes} bytes`).join(', ')}.`}>
        {[1, 2, 3, 4, 5, 6].map((e) => (
          <g key={e}>
            <line x1={sx(10 ** e)} y1={8} x2={sx(10 ** e)} y2={H - 18} stroke="var(--border)" />
            <text x={sx(10 ** e)} y={H - 6} fontSize="8" textAnchor="middle" fill="var(--text-muted)">10<tspan dy="-3" fontSize="6">{e}</tspan></text>
          </g>
        ))}
        {rows.map((r, i) => {
          const y = 12 + i * 22
          return (
            <g key={r.label}>
              <text x={left - 4} y={y + 10} fontSize="8" textAnchor="end" fill="var(--text-secondary)">{r.label}</text>
              <rect x={left} y={y} width={Math.max(1, sx(r.bytes) - left)} height="14" fill={i < 2 ? 'var(--text-secondary)' : 'var(--ch-accent)'} opacity="0.85" />
              <text x={sx(r.bytes) + 3} y={y + 10} fontSize="8" fill="var(--text-primary)">{r.bytes.toLocaleString('en-US')}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Smallest McEliece {kind === 'pk' ? 'public key' : 'ciphertext'}: <b>{rows[2].bytes.toLocaleString('en-US')} bytes</b></span>
        <span>ML-KEM-768: <b>{rows[1].bytes.toLocaleString('en-US')} bytes</b></span>
      </p>
    </div>
  )
}
