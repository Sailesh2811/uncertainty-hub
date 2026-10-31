import { useState } from 'react'
import { lamportKeygen, lamportSign, lamportVerify, short, sha256Hex, str } from '../../../lib/pqc/codeHash.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - a Lamport signature on an 8-bit toy digest.
 *
 * Eight rows, two secrets each (columns 0 and 1), seed 1. Signing reveals,
 * for each digest bit, the secret in that bit's column; the verifier hashes
 * each revealed secret and compares it with the public key.
 */

const W = 300
const H = 196
const MSGS = ['Pay Bob 10', 'Pay Bob 20']

export default function ChLamport() {
  const [msg, setMsg] = useState(MSGS[0])
  const key = lamportKeygen(1)
  const { digest, sig } = lamportSign(key, msg)
  const ok = lamportVerify(key.pk, msg, sig)
  const col = (j) => 70 + j * 110

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Message signed" options={MSGS.map((m) => ({ value: m, label: m }))} value={msg} onChange={setMsg} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Digest bits ${str(digest)}. Each row reveals the secret in the column its bit names. The signature verifies: ${ok ? 'yes' : 'no'}.`}>
        <text x={col(0) + 45} y="10" fontSize="8" textAnchor="middle" fill="var(--text-secondary)">secret for a 0</text>
        <text x={col(1) + 45} y="10" fontSize="8" textAnchor="middle" fill="var(--text-secondary)">secret for a 1</text>
        {key.sk.map((pair, i) => {
          const y = 18 + i * 22
          return (
            <g key={i}>
              <text x="8" y={y + 12} fontSize="8" fill="var(--text-muted)">bit {i + 1}</text>
              <text x="44" y={y + 12} fontSize="9" fontFamily="var(--font-mono)" fill="var(--text-primary)">{digest[i]}</text>
              {pair.map((s, j) => {
                const on = digest[i] === j
                return (
                  <g key={j}>
                    <rect x={col(j)} y={y} width="90" height="17" rx="2" fill={on ? 'var(--ch-accent)' : 'var(--surface-soft)'}
                      fillOpacity={on ? 0.18 : 1} stroke={on ? 'var(--signal)' : 'var(--border-strong)'} strokeWidth={on ? 1.5 : 0.6} />
                    <text x={col(j) + 45} y={y + 12} fontSize="8" textAnchor="middle" fontFamily="var(--font-mono)" fill={on ? 'var(--text-primary)' : 'var(--text-muted)'}>
                      {on ? s : `hash ${short(sha256Hex(s))}`}
                    </text>
                  </g>
                )
              })}
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Digest: <b>{str(digest)}</b></span>
        <span>Secrets revealed: <b>8 of 16</b></span>
        <span>Verifies: <b>{ok ? 'yes' : 'no'}</b></span>
      </p>
    </div>
  )
}
