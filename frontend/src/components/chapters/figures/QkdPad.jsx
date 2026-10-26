import { useState } from 'react'
import { xorBits, bitsOf, stringOf } from '../../../lib/quantum/qkdAttacks.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the one-time pad, and what a reused key gives away.
 *
 * Toggle the bits of the message m and the key k. The ciphertext is
 * c = m ⊕ k, bit by bit. Switch on the second message and it is sent with the
 * same key: c1 ⊕ c2 then equals m1 ⊕ m2, because the key cancels, and an
 * eavesdropper holding both ciphertexts reads where the messages differ
 * without knowing k.
 */

const M2 = bitsOf('01101100')

const box = (on, accent) => ({
  width: 28,
  height: 30,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: 4,
  border: `1px solid ${accent ? 'var(--ch-accent)' : 'var(--border)'}`,
  background: on ? 'var(--surface-soft)' : 'transparent',
  fontFamily: 'var(--font-mono)',
  fontSize: 13,
})

function BitRow({ name, bits, onFlip, accent }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
      <span style={{ minWidth: 92, fontSize: 13, color: 'var(--text-secondary)' }}>{name}</span>
      {bits.map((b, i) => (onFlip ? (
        <button key={i} type="button" aria-label={`${name} bit ${i + 1}: ${b}`} onClick={() => onFlip(i)}
          style={{ ...box(true, accent), cursor: 'pointer', color: 'var(--text-primary)' }}>{b}</button>
      ) : (
        <span key={i} style={box(false, accent)}>{b}</span>
      )))}
    </div>
  )
}

export default function QkdPad() {
  const [m, setM] = useState(bitsOf('10110010'))
  const [k, setK] = useState(bitsOf('01100111'))
  const [reuse, setReuse] = useState(false)
  const flip = (set) => (i) => set((prev) => prev.map((b, j) => (j === i ? b ^ 1 : b)))

  const c = xorBits(m, k)
  const c2 = xorBits(M2, k)
  const leak = xorBits(c, c2)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Key use">
        <button type="button" aria-pressed={!reuse} className={`fig-dm-chip${!reuse ? ' is-on' : ''}`} onClick={() => setReuse(false)}>Key used once</button>
        <button type="button" aria-pressed={reuse} className={`fig-dm-chip${reuse ? ' is-on' : ''}`} onClick={() => setReuse(true)}>Key used twice</button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <BitRow name="message m1" bits={m} onFlip={flip(setM)} />
        <BitRow name="key k" bits={k} onFlip={flip(setK)} />
        <BitRow name="c1 = m1 ⊕ k" bits={c} accent />
        {reuse && (
          <>
            <BitRow name="message m2" bits={M2} />
            <BitRow name="c2 = m2 ⊕ k" bits={c2} accent />
            <BitRow name="c1 ⊕ c2" bits={leak} accent />
          </>
        )}
      </div>

      <p className="fig-dm-readout">
        {reuse ? (
          <span>c1 ⊕ c2 = <b>{stringOf(leak)}</b> = m1 ⊕ m2, with no key needed.</span>
        ) : (
          <span>Ciphertext <b>{stringOf(c)}</b>. Without k, every message of 8 bits is equally likely.</span>
        )}
      </p>
      <SettledReadout text={reuse
        ? `Key reused: c1 xor c2 is ${stringOf(leak)}, which equals m1 xor m2.`
        : `Message ${stringOf(m)}, key ${stringOf(k)}, ciphertext ${stringOf(c)}.`} />
    </div>
  )
}
