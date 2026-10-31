import { useState } from 'react'
import { chainCounts, authBytes, schemeById } from '../../../lib/pqc/standards.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - what a web server sends to prove who it is. The leaf certificate
 * holds the server's public key, the intermediate signs it, the root (already
 * on the client) signs the intermediate, and the server signs the handshake
 * itself. The leaf also carries two signed certificate timestamps. Counted:
 * two public keys and five signatures, three without the timestamps.
 */

const W = 300
const H = 150
const box = (x, y, w, h, label, sub, key) => (
  <g key={key}>
    <rect x={x} y={y} width={w} height={h} rx="3" fill="var(--surface-soft)" stroke="var(--border-strong)" />
    <text x={x + w / 2} y={y + 13} fontSize="8.5" textAnchor="middle" fill="var(--text-primary)">{label}</text>
    <text x={x + w / 2} y={y + 25} fontSize="7.5" textAnchor="middle" fill="var(--text-secondary)">{sub}</text>
  </g>
)

export default function NsChain() {
  const [sig, setSig] = useState('mldsa44')
  const [scts, setScts] = useState(true)
  const { publicKeys, signatures } = chainCounts({ scts })
  const s = schemeById(sig)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Signature scheme" value={sig} onChange={setSig}
          options={['ecdsa-p256', 'mldsa44', 'fndsa512', 'slh128s'].map((id) => ({ value: id, label: schemeById(id).name }))} />
        <Chips label="Timestamps" value={scts} onChange={setScts}
          options={[{ value: true, label: 'With timestamps' }, { value: false, label: 'Without' }]} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`${publicKeys} public keys and ${signatures} signatures, ${authBytes(sig, { scts })} bytes with ${s.name}.`}>
        {box(8, 14, 80, 34, 'Root', 'on the client', 'root')}
        {box(108, 14, 84, 34, 'Intermediate', 'key + root sig', 'int')}
        {box(212, 14, 80, 34, 'Leaf', 'key + int sig', 'leaf')}
        <line x1={88} y1={31} x2={108} y2={31} stroke="var(--text-secondary)" markerEnd="" />
        <line x1={192} y1={31} x2={212} y2={31} stroke="var(--text-secondary)" />
        {scts && box(212, 62, 80, 34, 'Timestamps', '2 log signatures', 'sct')}
        {box(108, 62, 84, 34, 'Handshake', 'signed by leaf', 'cv')}
        <text x={150} y={118} fontSize="8.5" textAnchor="middle" fill="var(--text-primary)">
          {publicKeys} keys × {s.pk.toLocaleString('en-US')} + {signatures} signatures × {s.sig.toLocaleString('en-US')}
        </text>
        <text x={150} y={134} fontSize="9" textAnchor="middle" fill="var(--ch-accent)">= {authBytes(sig, { scts }).toLocaleString('en-US')} bytes</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Public keys sent: <b>{publicKeys}</b></span>
        <span>Signatures sent: <b>{signatures}</b></span>
      </p>
    </div>
  )
}
