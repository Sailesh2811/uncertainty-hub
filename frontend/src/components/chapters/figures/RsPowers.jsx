import { useState } from 'react'
import { orbit, coprimes, multiplicativeOrder, totient, gcd } from '../../../lib/pqc/rsa.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - powers of a mod N come back to 1. The row of tiles is a⁰, a¹, a², ...
 * mod N, with every tile equal to 1 marked. The order r is the first return,
 * and Euler's theorem says φ(N) is always a multiple of it, which is the fact
 * RSA decryption rests on.
 */

const MODULI = [15, 21, 35]

const LIST = {
  listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.35rem',
  fontFamily: 'var(--font-mono)', fontSize: 'var(--text-2xs)', maxWidth: '30rem',
}
const tile = (one) => ({
  display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '2.6rem', padding: '0.3rem 0.4rem',
  borderRadius: 4, border: `1px solid ${one ? 'var(--ch-accent)' : 'var(--border)'}`,
  background: one ? 'color-mix(in srgb, var(--ch-accent) 12%, transparent)' : 'var(--surface-soft)',
  color: 'var(--text-primary)',
})

export default function RsPowers() {
  const [N, setN] = useState(15)
  const bases = coprimes(N)
  const [a, setA] = useState(7)
  const base = bases.includes(a) ? a : bases[0]
  const r = multiplicativeOrder(base, N)
  const phi = totient(N)
  const seq = orbit(base, N, Math.min(2 * r + 1, 25))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Modulus N" options={MODULI.map((m) => ({ value: m, label: `N = ${m}` }))} value={N}
          onChange={(m) => { setN(m); if (gcd(a, m) !== 1) setA(coprimes(m)[0]) }} />
        <Chips label="Base a" options={bases.map((b) => ({ value: b, label: `a = ${b}` }))} value={base} onChange={setA} />
      </div>
      <ol aria-label={`Powers of ${base} mod ${N}`} style={LIST}>
        {seq.map((v, k) => (
          <li key={k} style={tile(v === 1)}>
            <span style={{ color: 'var(--text-muted)' }}>a<sup>{k}</sup></span>
            <b style={{ fontWeight: 500 }}>{v}</b>
          </li>
        ))}
      </ol>
      <p className="fig-dm-readout">
        <span>Order r: <b>{r}</b></span>
        <span>φ(N): <b>{phi}</b></span>
        <span>φ(N) ÷ r: <b>{phi / r}</b></span>
      </p>
      <SettledReadout text={`Powers of ${base} mod ${N} return to 1 after ${r} steps. φ(N) is ${phi}, a multiple of ${r}.`} />
    </div>
  )
}
