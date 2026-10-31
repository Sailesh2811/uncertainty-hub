import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  hammingParams, mcelieceKeygen, mcelieceEncrypt, mcelieceDecrypt, bruteForceAttack, toyKeyBits, str,
  lamportKeygen, lamportSign, lamportVerify, revealed, forgeableFraction, forge, short,
  toyLeaves, merkleRoot, authPath, verifyPath, merkleSchemeSizes,
} from '../../lib/pqc/codeHash.js'

/*
 * The code- and hash-based cryptography lab, three benches. Every key is a
 * TOY with no security, and the bench says so.
 *
 * McEliece: a Hamming code of length 7, 15, 31 or 63 (seed 1) hidden as
 * G' = S·G·P. Set the first four message bits (the rest repeat 1011) and the
 * error position; read the ciphertext and the decryption with the secret,
 * then attack without the key by trying every error position.
 *
 * Lamport: a toy key (seed 1) on an 8-bit slice of SHA-256. Sign Pay Bob 10,
 * check it against another message, sign Pay Bob 20 with the same key, then
 * forge a message from what the two signatures revealed.
 *
 * Merkle: a tree over 2^h one-time public keys. Pick a leaf, read its
 * authentication path and climb to the root; try the wrong leaf; read the
 * size of a WOTS+ (w = 16) signature under a tree of that height.
 *
 * Every number comes from lib/pqc/codeHash.js.
 */

const MODES = [['mceliece', 'McEliece'], ['lamport', 'Lamport'], ['merkle', 'Merkle']]
const CODES = [[3, '[7,4]'], [4, '[15,11]'], [5, '[31,26]'], [6, '[63,57]']]
const HEIGHTS = [[2, 'h = 2'], [3, 'h = 3'], [4, 'h = 4'], [10, 'h = 10']]
const MSG1 = 'Pay Bob 10'
const MSG2 = 'Pay Bob 20'
const OTHER = 'Pay Bob 11'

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

const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const toyNote = { margin: 0, fontSize: 12, color: 'var(--text-muted)' }

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 96 }}>{label}</span>
      {options.map(([k, l]) => (
        <button key={String(k)} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={pill(value === k)}>{l}</button>
      ))}
    </div>
  )
}

const Fact = ({ label, k, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere' }} data-fact={k}>{children}</dd>
  </div>
)

/** The message: four chosen bits, then 1011 repeated to length k. */
const messageFor = (k, first) => Array.from({ length: k }, (_, i) => (i < 4 ? first[i] : [1, 0, 1, 1][i % 4]))
const clip = (bits) => (bits.length > 24 ? `${str(bits.slice(0, 24))}… (${bits.length} bits)` : str(bits))

function McElieceBench() {
  const [r, setR] = useState(3)
  const [first, setFirst] = useState([1, 0, 1, 1])
  const [err, setErr] = useState(5)
  const [attacked, setAttacked] = useState(false)
  const { n, k } = hammingParams(r)
  const e = Math.min(err, n)
  const key = useMemo(() => mcelieceKeygen(r, 1), [r])
  const m = messageFor(k, first)
  const c = mcelieceEncrypt(key.Gpub, m, e - 1)
  const plain = mcelieceDecrypt(key, c).m
  const attack = attacked ? bruteForceAttack(key.Gpub, c) : null
  const reset = (fn) => (...a) => { setAttacked(false); fn(...a) }

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={toyNote}>A toy: a Hamming code corrects one error, and the attack below breaks it in at most n + 1 tries. Real McEliece uses Goppa codes with tens of errors.</p>
      <Choice label="Code" options={CODES} value={r} onChange={reset(setR)} />
      <div role="group" aria-label="First four message bits" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 96 }}>Message</span>
        {first.map((b, i) => (
          <button key={i} type="button" aria-pressed={b === 1} aria-label={`Message bit ${i + 1}`} style={pill(b === 1)}
            onClick={reset(() => setFirst(first.map((x, j) => (j === i ? x ^ 1 : x))))}>{b}</button>
        ))}
        {k > 4 && <span style={toyNote}>then 1011 repeated, {k} bits in all</span>}
      </div>
      <label style={{ ...row, fontSize: 13 }}>
        <span className="section-eyebrow" style={{ minWidth: 96 }}>Error at</span>
        <input type="range" min={1} max={n} step={1} value={e} onChange={(ev) => { setAttacked(false); setErr(Number(ev.target.value)) }}
          aria-label="Position of the error" style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
        <span className="font-mono">{e}</span>
      </label>
      <dl style={facts}>
        <Fact label="Public key (full matrix)" k="pkbits">{toyKeyBits(r).full.toLocaleString('en-US')} bits</Fact>
        <Fact label="Message m" k="message">{clip(m)}</Fact>
        <Fact label="Ciphertext c = m·G' + e" k="cipher">{clip(c)}</Fact>
        <Fact label="Decrypted with the secret" k="plain">{clip(plain)}</Fact>
      </dl>
      <div style={row}>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setAttacked(true)}>Attack without the key</button>
      </div>
      {attack && (
        <dl style={facts}>
          <Fact label="Candidate words tested" k="attack-tries">{attack.tries}</Fact>
          <Fact label="Recovered message" k="attack-msg">{clip(attack.m)}</Fact>
        </dl>
      )}
      <SettledReadout text={`Ciphertext ${clip(c)} decrypts to ${clip(plain)}.${attack ? ` The attack found it in ${attack.tries} tries.` : ''}`} />
    </div>
  )
}

function LamportBench() {
  const [second, setSecond] = useState(false)
  const [forged, setForged] = useState(null)
  const key = useMemo(() => lamportKeygen(1), [])
  const s1 = lamportSign(key, MSG1)
  const known = revealed(key, second ? [MSG1, MSG2] : [MSG1])
  const both = known.filter(([a, b]) => a && b).length
  const frac = forgeableFraction(known)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={toyNote}>A toy: it signs only 8 bits of SHA-256, so it offers no security. Real Lamport signs all 256 bits.</p>
      <dl style={facts}>
        <Fact label={`Digest of ${MSG1}`} k="digest1">{str(s1.digest)}</Fact>
        <Fact label="Signature (8 secrets)" k="sig1">{s1.sig.map((x) => x.slice(0, 6)).join(' ')}</Fact>
        <Fact label={`Verifies for ${MSG1}`} k="verify-own">{lamportVerify(key.pk, MSG1, s1.sig) ? 'yes' : 'no'}</Fact>
        <Fact label={`Same signature, ${OTHER}`} k="verify-other">{lamportVerify(key.pk, OTHER, s1.sig) ? 'yes' : 'no'}</Fact>
      </dl>
      <div style={row}>
        <button type="button" aria-pressed={second} style={pill(second)} onClick={() => { setForged(null); setSecond(!second) }}>
          Also sign {MSG2} with the same key
        </button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setForged(forge(known) || { msg: null })}>Try to forge</button>
      </div>
      <dl style={facts}>
        <Fact label="Rows with both secrets known" k="both">{both} of 8</Fact>
        <Fact label="Digests now forgeable" k="fraction">1/{Math.round(1 / frac)}</Fact>
        {forged && <Fact label="Forged message" k="forged">{forged.msg}</Fact>}
        {forged && <Fact label="Messages tried" k="forge-tries">{forged.tries}</Fact>}
        {forged && <Fact label="Forgery verifies" k="forge-verifies">{forged.msg && lamportVerify(key.pk, forged.msg, forged.sig) ? 'yes' : 'no'}</Fact>}
      </dl>
      <SettledReadout text={`${both} rows fully known; 1 in ${Math.round(1 / frac)} digests forgeable.${forged ? ` Forged ${forged.msg} after ${forged.tries} tries.` : ''}`} />
    </div>
  )
}

function MerkleBench() {
  const [h, setH] = useState(3)
  const [leaf, setLeaf] = useState(5)
  const [wrong, setWrong] = useState(false)
  const leaves = useMemo(() => toyLeaves(h), [h])
  const root = useMemo(() => merkleRoot(leaves), [leaves])
  const i = Math.min(leaf, leaves.length - 1)
  const path = authPath(leaves, i)
  const shown = wrong ? leaves[(i + 1) % leaves.length] : leaves[i]
  const ok = verifyPath(shown, i, path, root)
  const size = merkleSchemeSizes(h)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={toyNote}>The leaves are hashes of labels, not real one-time keys. The signature size below is for WOTS+ with w = 16 under a tree of this height.</p>
      <Choice label="Tree height" options={HEIGHTS} value={h} onChange={(v) => { setH(v); setLeaf(Math.min(leaf, 2 ** v - 1)) }} />
      <label style={{ ...row, fontSize: 13 }}>
        <span className="section-eyebrow" style={{ minWidth: 96 }}>Leaf</span>
        <input type="range" min={0} max={leaves.length - 1} step={1} value={i} onChange={(ev) => setLeaf(Number(ev.target.value))}
          aria-label="Leaf used to sign" style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
        <span className="font-mono">{i}</span>
      </label>
      <div style={row}>
        <button type="button" aria-pressed={wrong} style={pill(wrong)} onClick={() => setWrong(!wrong)}>Present the wrong leaf</button>
      </div>
      <dl style={facts}>
        <Fact label="Root (public key)" k="root">{short(root)}</Fact>
        <Fact label="Authentication path" k="path">{path.map(short).join(' ')}</Fact>
        <Fact label="Hashes in the path" k="path-len">{path.length}</Fact>
        <Fact label="Climbs to the root" k="verify">{ok ? 'yes' : 'no'}</Fact>
        <Fact label="Signatures this tree allows" k="capacity">{size.signatures.toLocaleString('en-US')}</Fact>
        <Fact label="WOTS+ signature size" k="sigbytes">{size.sigBytes.toLocaleString('en-US')} bytes</Fact>
      </dl>
      <SettledReadout text={`Height ${h}, leaf ${i}: path of ${path.length} hashes, verifies ${ok ? 'yes' : 'no'}.`} />
    </div>
  )
}

export default function CodeHashLab({ lesson }) {
  const [mode, setMode] = useState('mceliece')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then run the bench and read the result." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'mceliece' && <McElieceBench />}
      {mode === 'lamport' && <LamportBench />}
      {mode === 'merkle' && <MerkleBench />}
    </div>
  )
}
