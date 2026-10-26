import { useState } from 'react'
import {
  LWE_TOY, keygen, encrypt, decrypt, accumulatedNoise, seededRng,
} from '../../../lib/crypto/lwe.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one bit through a toy Regev encryption, with every vector on show.
 *
 * n = 4, m = 8, q = 97. The table is the public key (A, b) with the secret
 * errors e beside it; the highlighted rows are the subset the encryption
 * summed. The dial is the residues mod 97 laid round a circle: the half
 * nearer 0 reads as 0, the half nearer 48 reads as 1, and the dot is
 * d = v − ⟨u, s⟩. The dot sits N steps from where the bit put it, where N is
 * the sum of the chosen rows' errors.
 */

const { n, m, q } = LWE_TOY
const R = 46
const CX = 60
const CY = 60

const angle = (x) => (2 * Math.PI * x) / q - Math.PI / 2
const pt = (x, r = R) => [CX + r * Math.cos(angle(x)), CY + r * Math.sin(angle(x))]

function arc(from, to, r) {
  const [x1, y1] = pt(from, r)
  const [x2, y2] = pt(to, r)
  const large = (to - from) > q / 2 ? 1 : 0
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`
}

export default function PqcLweToy() {
  const [w, setW] = useState(2)
  const [bit, setBit] = useState(1)
  const [seed, setSeed] = useState(1)

  const rng = seededRng(seed)
  const key = keygen({ n, m, q, w }, rng)
  const ct = encrypt(key, bit, rng)
  const dec = decrypt(key.s, ct, q)
  const N = accumulatedNoise(key.e, ct.rows)
  const ok = dec.bit === bit
  const [dx, dy] = pt(dec.d)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Bit to encrypt">
          {[0, 1].map((v) => (
            <button key={v} type="button" className={`fig-dm-chip${v === bit ? ' is-on' : ''}`} aria-pressed={v === bit} onClick={() => setBit(v)}>
              Encrypt {v}
            </button>
          ))}
          <button type="button" className="fig-dm-chip" onClick={() => setSeed((s) => s + 1)}>New key and encryption</button>
        </div>
        <label className="fig-dm-slider">
          <span>Noise width w</span>
          <input type="range" min="0" max="24" step="1" value={w} onChange={(e) => setW(Number(e.target.value))}
            aria-label="Noise width w" aria-valuetext={String(w)} />
          <b>{w}</b>
        </label>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center', alignItems: 'center' }}>
        <table className="fig5-table" style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-2xs)', width: 'auto' }}>
          <thead>
            <tr><th scope="col">row</th><th scope="col">a (row of A)</th><th scope="col">b</th><th scope="col">e</th></tr>
          </thead>
          <tbody>
            {key.A.map((row, i) => {
              const on = ct.rows.includes(i)
              return (
                <tr key={i} style={on ? { background: 'var(--surface-muted)' } : undefined}>
                  <th scope="row">{i + 1}{on ? ' ✓' : ''}</th>
                  <td>{row.join(' ')}</td>
                  <td>{key.b[i]}</td>
                  <td>{key.e[i] < 0 ? `−${-key.e[i]}` : key.e[i]}</td>
                </tr>
              )
            })}
          </tbody>
        </table>

        <svg viewBox="0 0 120 120" role="img" style={{ maxWidth: '9.5rem', width: '100%', display: 'block' }}
          aria-label={`d is ${dec.d} out of 97, read as ${dec.bit}. The bit sent was ${bit}.`}>
          <path d={arc(-24.25, 24.25, R)} fill="none" stroke="var(--border-strong)" strokeWidth="8" />
          <path d={arc(24.25, 72.75, R)} fill="none" stroke="var(--ch-accent)" strokeOpacity="0.5" strokeWidth="8" />
          <text x={CX} y={CY - R + 18} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">reads 0</text>
          <text x={CX} y={CY + R - 12} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">reads 1</text>
          <text x={CX} y={8} fontSize="7" textAnchor="middle" fill="var(--text-muted)">0</text>
          <text x={CX} y={118} fontSize="7" textAnchor="middle" fill="var(--text-muted)">48</text>
          <circle cx={dx} cy={dy} r="5" fill="var(--signal)" stroke="var(--surface-soft)" strokeWidth="1.5" />
        </svg>
      </div>

      <p className="fig-dm-readout">
        <span>s = <b>({key.s.join(', ')})</b></span>
        <span>u = <b>({ct.u.join(', ')})</b></span>
        <span>v = <b>{ct.v}</b></span>
        <span>d = v − ⟨u, s⟩ = <b>{dec.d}</b></span>
        <span>noise N = <b>{N < 0 ? `−${-N}` : N}</b></span>
        <span>read as <b>{dec.bit}</b>: {ok ? 'correct' : 'decryption failed'}</span>
      </p>
      <SettledReadout text={`Noise width ${w}, bit ${bit}: d is ${dec.d}, noise ${N}, read as ${dec.bit}, ${ok ? 'correct' : 'decryption failed'}.`} />
    </div>
  )
}
