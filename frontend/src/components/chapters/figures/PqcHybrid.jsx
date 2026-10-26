import { useState } from 'react'
import { handshakeBytes } from '../../../lib/crypto/lwe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a hybrid key exchange as a combiner.
 *
 * Two shared secrets, one from X25519 and one from ML-KEM-768, both go into a
 * key derivation function. The attacker learns the session key only by
 * learning both inputs, so the toggles make the point by enumeration: of the
 * four cases, only "both broken" exposes the key.
 */

const W = 300
const H = 130

function Box({ x, y, w, h, label, sub, broken }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="4" fill="var(--surface-soft)"
        stroke={broken ? 'var(--warning)' : 'var(--border-strong)'} strokeWidth={broken ? 2 : 1}
        strokeDasharray={broken ? '4 3' : undefined} />
      <text x={x + w / 2} y={y + h / 2 - 2} fontSize="9" textAnchor="middle" fill="var(--text-primary)">{label}</text>
      <text x={x + w / 2} y={y + h / 2 + 10} fontSize="7.5" textAnchor="middle" fill="var(--text-muted)">{sub}</text>
    </g>
  )
}

export default function PqcHybrid() {
  const [brokeEc, setBrokeEc] = useState(true)
  const [brokeKem, setBrokeKem] = useState(false)
  const exposed = brokeEc && brokeKem
  const verdict = exposed
    ? 'The attacker has both inputs, so it can compute the session key.'
    : 'The attacker is missing at least one input, so the session key stays secret.'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="What the attacker can break">
        <button type="button" className={`fig-dm-chip${brokeEc ? ' is-on' : ''}`} aria-pressed={brokeEc} onClick={() => setBrokeEc((v) => !v)}>
          Attacker breaks X25519
        </button>
        <button type="button" className={`fig-dm-chip${brokeKem ? ' is-on' : ''}`} aria-pressed={brokeKem} onClick={() => setBrokeKem((v) => !v)}>
          Attacker breaks ML-KEM-768
        </button>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`X25519 ${brokeEc ? 'broken' : 'intact'}, ML-KEM-768 ${brokeKem ? 'broken' : 'intact'}. ${verdict}`}>
        <Box x={8} y={10} w={98} h={38} label="X25519 secret" sub={brokeEc ? 'known to attacker' : 'secret'} broken={brokeEc} />
        <Box x={8} y={78} w={98} h={38} label="ML-KEM secret" sub={brokeKem ? 'known to attacker' : 'secret'} broken={brokeKem} />
        <line x1="106" y1="29" x2="140" y2="58" stroke="var(--border-strong)" />
        <line x1="106" y1="97" x2="140" y2="70" stroke="var(--border-strong)" />
        <Box x={140} y={46} w={50} h={36} label="KDF" sub="" broken={false} />
        <line x1="190" y1="64" x2="210" y2="64" stroke="var(--border-strong)" />
        <rect x="210" y="44" width="82" height="40" rx="4" fill={exposed ? 'var(--surface-soft)' : 'var(--ch-accent)'}
          stroke={exposed ? 'var(--warning)' : 'var(--ch-accent)'} strokeWidth="2" />
        <text x="251" y="62" fontSize="9" textAnchor="middle" fill={exposed ? 'var(--text-primary)' : 'var(--on-accent)'}>session key</text>
        <text x="251" y="75" fontSize="7.5" textAnchor="middle" fill={exposed ? 'var(--text-primary)' : 'var(--on-accent)'}>{exposed ? 'exposed' : 'secret'}</text>
      </svg>

      <p className="fig-dm-readout">
        <span>{verdict}</span>
        <span>Bytes per exchange: X25519 <b>{handshakeBytes('x25519')}</b>, hybrid <b>{handshakeBytes('hybrid').toLocaleString('en-GB')}</b></span>
      </p>
      <SettledReadout text={verdict} />
    </div>
  )
}
