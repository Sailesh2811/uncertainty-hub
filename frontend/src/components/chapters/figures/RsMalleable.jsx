import { useState } from 'react'
import { keygen, encrypt, decrypt, malleate, TEXTBOOK } from '../../../lib/pqc/rsa.js'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - textbook RSA is malleable. Someone who sees only the ciphertext c
 * multiplies it by k^e and passes it on; the receiver decrypts k·m mod N.
 * The key is the textbook one (p = 61, q = 53, e = 17), message 65.
 */

const KEY = keygen(TEXTBOOK.p, TEXTBOOK.q, TEXTBOOK.e)

export default function RsMalleable() {
  const [k, setK] = useState(2)
  const c = encrypt(TEXTBOOK.m, KEY)
  const c2 = malleate(c, k, KEY)
  const m2 = decrypt(c2, KEY)

  return (
    <div className="fig-dm-panel">
      <label className="fig-dm-slider">
        <span>Multiplier k</span>
        <input type="range" min="1" max="10" step="1" value={k} onChange={(e) => setK(Number(e.target.value))}
          aria-label="Multiplier k" aria-valuetext={String(k)} />
        <b>{k}</b>
      </label>
      <p className="fig-dm-readout">
        <span>Sent: c = <b>{String(c)}</b> (m = 65)</span>
        <span>Tampered: c · k<sup>e</sup> mod N = <b>{String(c2)}</b></span>
      </p>
      <p className="fig-dm-readout">
        <span>Receiver decrypts: <b>{String(m2)}</b></span>
        <span>k · m mod N: <b>{(k * TEXTBOOK.m) % 3233}</b></span>
      </p>
      <SettledReadout text={`With k = ${k}, the tampered ciphertext ${c2} decrypts to ${m2}.`} />
    </div>
  )
}
