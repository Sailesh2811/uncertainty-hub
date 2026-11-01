import { useState } from 'react'
import { keygen, encrypt, decrypt } from '../../../lib/pqc/rsa.js'
import { grouped, SMALL_PRIMES } from './rsShared.js'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - one RSA key, built and used. Pick two primes and a public exponent;
 * the figure computes N, φ(N) and d, then encrypts and decrypts a message
 * m. A toy key: anyone can factor N here.
 */

const EXPONENTS = [3, 5, 7, 17, 257]

function Select({ label, value, options, onChange }) {
  return (
    <label className="fig-dm-slider" style={{ gridTemplateColumns: 'minmax(5.5rem, auto) 1fr' }}>
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label}>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  )
}

export default function RsKeygen() {
  const [p, setP] = useState(61)
  const [q, setQ] = useState(53)
  const [e, setE] = useState(17)
  const [m, setM] = useState(65)
  const key = keygen(p, q, e)
  const msg = key.ok ? Math.min(m, Number(key.N) - 1) : m
  const c = key.ok ? encrypt(msg, key) : null
  const back = key.ok ? decrypt(c, key) : null

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Select label="Prime p" value={p} options={SMALL_PRIMES} onChange={setP} />
        <Select label="Prime q" value={q} options={SMALL_PRIMES} onChange={setQ} />
        <Select label="Exponent e" value={e} options={EXPONENTS} onChange={setE} />
        <label className="fig-dm-slider">
          <span>Message m</span>
          <input type="range" min="0" max={key.ok ? Number(key.N) - 1 : 100} step="1" value={msg}
            onChange={(ev) => setM(Number(ev.target.value))} aria-label="Message m" aria-valuetext={String(msg)} />
          <b>{msg}</b>
        </label>
      </div>
      {key.ok ? (
        <>
          <p className="fig-dm-readout">
            <span>N = pq: <b>{grouped(key.N)}</b></span>
            <span>φ(N): <b>{grouped(key.phi)}</b></span>
            <span>d: <b>{grouped(key.d)}</b></span>
          </p>
          <p className="fig-dm-readout">
            <span>c = m<sup>e</sup> mod N: <b>{grouped(c)}</b></span>
            <span>c<sup>d</sup> mod N: <b>{grouped(back)}</b></span>
          </p>
        </>
      ) : (
        <p className="fig-dm-readout"><span>No key: <b>{key.reason}</b></span></p>
      )}
      <p className="fig-dm-note">A toy key. A real modulus has about 617 digits.</p>
      <SettledReadout text={key.ok ? `N ${key.N}, d ${key.d}. Message ${msg} encrypts to ${c} and decrypts to ${back}.` : key.reason} />
    </div>
  )
}
