import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  keygen, encrypt, decrypt, accumulatedNoise, worstCaseNoise, failureRate, seededRng,
  mosca, SIZES, handshakeBytes,
} from '../../lib/crypto/lwe.js'

/*
 * The post-quantum cryptography lab, three modes:
 *
 *  - Toy LWE (labelled insecure in the UI): choose n, m, q and the noise width w, encrypt one bit and read
 *    every vector and the decryption decision, then run 1,000 seeded trials
 *    (fresh key, random bit, fresh encryption each) for a failure count.
 *  - Mosca: x + y against z.
 *  - Sizes: bytes on the wire for the classical and post-quantum schemes.
 *
 * Every number comes from lib/crypto/lwe.js. The trials always use the same
 * seed, so a setting gives the same count every time and the guided
 * experiments can quote it.
 */

const MODES = [
  { id: 'lwe', label: 'Toy LWE' },
  { id: 'mosca', label: 'Mosca' },
  { id: 'sizes', label: 'Sizes' },
]

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 13,
    cursor: 'pointer',
  }
}

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere' }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const signed = (x) => (x < 0 ? `−${-x}` : String(x))
const vec = (v) => `(${v.join(', ')})`

function Dial({ label, value, min, max, onChange, aria, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value}${unit}`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 28, textAlign: 'right' }}>{value}</span>
    </label>
  )
}

function LweMode() {
  const [n, setN] = useState(4)
  const [m, setM] = useState(8)
  const [q, setQ] = useState(97)
  const [w, setW] = useState(2)
  const [bit, setBit] = useState(1)
  const [seed, setSeed] = useState(1)
  const [trials, setTrials] = useState(null)

  const params = { n, m, q, w }
  const rng = seededRng(seed)
  const key = keygen(params, rng)
  const ct = encrypt(key, bit, rng)
  const dec = decrypt(key.s, ct, q)
  const N = accumulatedNoise(key.e, ct.rows)
  const settingKey = JSON.stringify(params)
  const run = trials && trials.key === settingKey ? trials : null

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
          <strong>Toy parameters, insecure on purpose.</strong> At these sizes the
          secret can be found by trying every candidate or by a standard lattice
          attack in moments. ML-KEM-768 works in dimension 768 with q = 3329.
        </p>
        <Dial label="Dimension n" value={n} min={2} max={8} onChange={setN} aria="Dimension n" />
        <Dial label="Rows m" value={m} min={4} max={16} onChange={setM} aria="Rows m" />
        <Dial label="Noise width w" value={w} min={0} max={24} onChange={setW} aria="Noise width w" />
        <div role="group" aria-label="Modulus q" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Modulus</span>
          {[97, 193].map((v) => (
            <button key={v} type="button" aria-pressed={q === v} onClick={() => setQ(v)} style={pill(q === v)}>q = {v}</button>
          ))}
        </div>
        <div role="group" aria-label="Bit" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Bit</span>
          {[0, 1].map((v) => (
            <button key={v} type="button" aria-pressed={bit === v} onClick={() => setBit(v)} style={pill(bit === v)}>Encrypt {v}</button>
          ))}
          <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New key and encryption</button>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Secret s">{vec(key.s)}</Fact>
          <Fact label="Errors e">{vec(key.e.map(signed))}</Fact>
          <Fact label="Rows summed">{ct.rows.map((i) => i + 1).join(', ')}</Fact>
          <Fact label="u">{vec(ct.u)}</Fact>
          <Fact label="v">{ct.v}</Fact>
          <Fact label="d = v − ⟨u, s⟩">{dec.d}</Fact>
          <Fact label="Noise N">{signed(N)}</Fact>
          <Fact label="Decrypted">{dec.bit}</Fact>
          <Fact label="Result">{dec.bit === bit ? 'Correct' : 'Failed'}</Fact>
          <Fact label="Worst-case noise m·w">{worstCaseNoise(m, w)}</Fact>
          <Fact label="q/4">{(q / 4).toFixed(2)}</Fact>
          <Fact label="Failures in 1,000">{run ? `${run.failures}` : 'not yet'}</Fact>
        </dl>
        <button type="button" className="btn-secondary btn-sm" style={{ marginTop: 12 }}
          onClick={() => setTrials({ key: settingKey, ...failureRate({ ...params, trials: 1000 }) })}>
          Run 1,000 trials
        </button>
        <SettledReadout text={`n ${n}, m ${m}, q ${q}, noise width ${w}: d is ${dec.d}, noise ${N}, decrypted ${dec.bit}, ${dec.bit === bit ? 'correct' : 'failed'}.${run ? ` ${run.failures} failures in 1,000 trials.` : ''}`} />
      </div>
    </>
  )
}

function MoscaMode() {
  const [x, setX] = useState(10)
  const [y, setY] = useState(5)
  const [z, setZ] = useState(12)
  const r = mosca({ x, y, z })
  const verdict = r.late ? 'Already late' : 'In time'
  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="x, keep secret" value={x} min={0} max={30} onChange={setX} aria="x, years the data must stay secret" unit=" years" />
        <Dial label="y, migrate" value={y} min={0} max={20} onChange={setY} aria="y, years to migrate" unit=" years" />
        <Dial label="z, until a CRQC" value={z} min={1} max={40} onChange={setZ} aria="z, years until a cryptographically relevant quantum computer" unit=" years" />
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="x + y">{r.total}</Fact>
          <Fact label="z">{z}</Fact>
          <Fact label="Margin z − (x + y)">{signed(r.margin)}</Fact>
          <Fact label="Verdict">{verdict}</Fact>
        </dl>
        <SettledReadout text={`x ${x}, y ${y}, z ${z}: x plus y is ${r.total}. ${verdict}, margin ${r.margin} years.`} />
      </div>
    </>
  )
}

function SizesMode() {
  const all = [...SIZES.kem, ...SIZES.sig]
  const max = Math.max(...all.map((r) => r.bytes))
  const bytes = (id) => all.find((r) => r.id === id).bytes
  return (
    <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div role="list" aria-label="Sizes in bytes" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {all.map((r) => (
          <div role="listitem" key={r.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(9rem, 14rem) 1fr', gap: 8, alignItems: 'center', fontSize: 13 }}>
            <span>{r.label} {r.what}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span aria-hidden="true" style={{ display: 'inline-block', height: 12, width: `${Math.max(0.4, (100 * r.bytes) / max)}%`, background: r.pq ? 'var(--accent)' : 'var(--border-strong)' }} />
              <span className="font-mono">{r.bytes.toLocaleString('en-GB')}</span>
            </span>
          </div>
        ))}
      </div>
      <dl style={facts}>
        <Fact label="X25519 exchange">{handshakeBytes('x25519')} bytes</Fact>
        <Fact label="ML-KEM-768 exchange">{handshakeBytes('mlkem768').toLocaleString('en-GB')} bytes</Fact>
        <Fact label="Hybrid exchange">{handshakeBytes('hybrid').toLocaleString('en-GB')} bytes</Fact>
        <Fact label="ML-KEM / X25519">{(handshakeBytes('mlkem768') / handshakeBytes('x25519')).toFixed(1)}×</Fact>
        <Fact label="ML-DSA-65 / Ed25519 signature">{(bytes('mldsa65-sig') / bytes('ed25519')).toFixed(1)}×</Fact>
        <Fact label="SLH-DSA / Ed25519 signature">{(bytes('slhdsa-sig') / bytes('ed25519')).toFixed(1)}×</Fact>
      </dl>
    </div>
  )
}

export default function PqcLab({ lesson }) {
  const [mode, setMode] = useState('lwe')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction before you move a control, then read the number." />

      <div role="group" aria-label="Lab mode" style={row}>
        {MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)} style={pill(mode === m.id)}>
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'lwe' && <LweMode />}
      {mode === 'mosca' && <MoscaMode />}
      {mode === 'sizes' && <SizesMode />}
    </div>
  )
}
