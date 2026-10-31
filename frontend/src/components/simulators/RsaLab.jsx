import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { grouped, REASONS, SMALL_PRIMES, TARGETS } from '../chapters/figures/rsShared.js'
import {
  keygen, encrypt, decrypt, sign, verify, malleate, guessAttack, trialDivision, pollardRho,
  shorClassical, successFraction, TEXTBOOK,
} from '../../lib/pqc/rsa.js'

/*
 * The RSA lab: the RSA and the Quantum Threat lesson on three benches.
 *
 * Keys: two primes and an exponent make a key; encrypt, decrypt, sign and
 * verify one message.
 * Attack: factor a modulus by trial division and Pollard rho, and by
 * Shor's reduction from the order of a chosen base (the order itself found
 * here by brute force, the step a quantum computer would do).
 * Flaws: textbook RSA attacked by guessing a small message and by
 * multiplying a ciphertext.
 *
 * Every key is a toy and not secure; the lab says so. Every number comes
 * from lib/pqc/rsa.js.
 */

const MODES = [['keys', 'Keys'], ['attack', 'Attack'], ['flaws', 'Flaws']]
const EXPONENTS = [3, 5, 7, 17, 257]
// Bases offered for Shor's reduction. The largest modulus has none: its
// orders are too long to find by brute force, which is the point.
const BASES = { 3233: [2, 3, 5, 7], 10403: [2, 3, 5, 6] }
const SECRETS = [[0, 'No (0)'], [1, 'Yes (1)'], [42, 'Bid 42']]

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
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const note = { margin: 0, fontSize: 12, color: 'var(--text-muted)' }

function Pills({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 110 }}>{label}</span>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => onChange(v)} style={pill(value === v)}>{l}</button>
      ))}
    </div>
  )
}

function Choose({ label, value, options, onChange }) {
  return (
    <label style={{ ...row, fontSize: 13 }}>
      <span className="section-eyebrow" style={{ minWidth: 110 }}>{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  )
}

function KeysBench() {
  const [p, setP] = useState(61)
  const [q, setQ] = useState(53)
  const [e, setE] = useState(17)
  const [m, setM] = useState(65)
  const key = keygen(p, q, e)
  const msg = key.ok ? Math.min(Math.max(0, m), Number(key.N) - 1) : m
  const c = key.ok ? encrypt(msg, key) : null
  const s = key.ok ? sign(msg, key) : null

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choose label="Prime p" value={p} options={SMALL_PRIMES} onChange={setP} />
      <Choose label="Prime q" value={q} options={SMALL_PRIMES} onChange={setQ} />
      <Choose label="Exponent e" value={e} options={EXPONENTS} onChange={setE} />
      <label style={{ ...row, fontSize: 13 }}>
        <span className="section-eyebrow" style={{ minWidth: 110 }}>Message m</span>
        <input type="number" aria-label="Message m" min="0" value={m} onChange={(ev) => setM(Number(ev.target.value))} style={{ width: 110 }} />
      </label>
      {key.ok ? (
        <dl style={facts}>
          <Fact label="Modulus N">{grouped(key.N)}</Fact>
          <Fact label="φ(N)">{grouped(key.phi)}</Fact>
          <Fact label="Private exponent d">{grouped(key.d)}</Fact>
          <Fact label="Message used">{grouped(msg)}</Fact>
          <Fact label="Ciphertext c">{grouped(c)}</Fact>
          <Fact label="Decrypted">{grouped(decrypt(c, key))}</Fact>
          <Fact label="Signature s">{grouped(s)}</Fact>
          <Fact label="Signature verifies">{verify(s, msg, key) ? 'Yes' : 'No'}</Fact>
        </dl>
      ) : (
        <dl style={facts}><Fact label="No key">{key.reason}</Fact></dl>
      )}
      <p style={note}>A toy key: anyone can factor N at this size. A message at or above N is reduced to N − 1.</p>
      <SettledReadout text={key.ok ? `N ${key.N}, d ${key.d}. ${msg} encrypts to ${c}.` : key.reason} />
    </div>
  )
}

function AttackBench() {
  const [N, setN] = useState(3233)
  const [a, setA] = useState(2)
  const td = trialDivision(N)
  const rho = pollardRho(N)
  const bases = BASES[N]
  const base = bases ? (bases.includes(a) ? a : bases[0]) : null
  const run = base ? shorClassical(N, base) : null
  const succ = bases ? successFraction(N) : null

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Pills label="Modulus N" options={TARGETS.map((t) => [t.N, t.label])} value={N} onChange={(v) => { setN(v); setA(2) }} />
      <dl style={facts}>
        <Fact label="Trial divisions">{grouped(td.divisions)}</Fact>
        <Fact label="Pollard rho steps">{grouped(rho.steps)}</Fact>
        <Fact label="Factor found">{grouped(td.factor)}</Fact>
      </dl>
      <span className="section-eyebrow">Shor&apos;s reduction</span>
      {bases ? (
        <>
          <Pills label="Base a" options={bases.map((b) => [b, `a = ${b}`])} value={base} onChange={setA} />
          <dl style={facts}>
            <Fact label="Order r">{run.r ?? '·'}</Fact>
            <Fact label="a to the r/2 mod N">{run.half ?? '·'}</Fact>
            <Fact label="Factors from the gcds">{run.factors ? run.factors.join(' × ') : 'none'}</Fact>
            <Fact label="Bases that work">{`${succ.good} of ${succ.total}`}</Fact>
          </dl>
          <p style={note}>{REASONS[run.reason]}</p>
        </>
      ) : (
        <p style={note}>Orders mod this N run to hundreds of billions, too long to find by stepping through powers. Finding them fast is exactly the job Shor&apos;s algorithm gives a quantum computer.</p>
      )}
      <SettledReadout text={`N ${N}: ${td.divisions} trial divisions, ${rho.steps} rho steps${run ? `; base ${base}, order ${run.r}, ${run.factors ? 'factors found' : 'no factors'}` : ''}.`} />
    </div>
  )
}

const KEY = keygen(TEXTBOOK.p, TEXTBOOK.q, TEXTBOOK.e)

function FlawsBench() {
  const [secret, setSecret] = useState(1)
  const [k, setK] = useState(2)
  const c = encrypt(secret, KEY)
  const guessed = guessAttack(c, Array.from({ length: 101 }, (_, i) => i), KEY)
  const c65 = encrypt(TEXTBOOK.m, KEY)
  const tampered = malleate(c65, k, KEY)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={note}>Textbook key: N = 3233, e = 17. No padding, and not secure.</p>
      <span className="section-eyebrow">Guessing a small message</span>
      <Pills label="Secret message" options={SECRETS} value={secret} onChange={setSecret} />
      <dl style={facts}>
        <Fact label="Ciphertext seen">{grouped(c)}</Fact>
        <Fact label="Attacker's matching guess">{guessed === null ? 'none' : grouped(guessed)}</Fact>
      </dl>
      <span className="section-eyebrow">Tampering with a ciphertext</span>
      <label style={{ ...row, fontSize: 13 }}>
        <span className="section-eyebrow" style={{ minWidth: 110 }}>Multiplier k</span>
        <input type="range" min="1" max="10" step="1" value={k} onChange={(ev) => setK(Number(ev.target.value))}
          aria-label="Multiplier k" aria-valuetext={String(k)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
        <span className="font-mono" style={{ minWidth: 30, textAlign: 'right' }}>{k}</span>
      </label>
      <dl style={facts}>
        <Fact label="Original ciphertext of 65">{grouped(c65)}</Fact>
        <Fact label="Tampered ciphertext">{grouped(tampered)}</Fact>
        <Fact label="Receiver decrypts">{grouped(decrypt(tampered, KEY))}</Fact>
      </dl>
      <SettledReadout text={`Secret ${secret} encrypts to ${c}; the guess ${guessed} matches. With k = ${k} the tampered ciphertext decrypts to ${decrypt(tampered, KEY)}.`} />
    </div>
  )
}

export default function RsaLab({ lesson }) {
  const [mode, setMode] = useState('keys')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab. Every key here is a toy and not secure." />
      <Pills label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'keys' && <KeysBench />}
      {mode === 'attack' && <AttackBench />}
      {mode === 'flaws' && <FlawsBench />}
    </div>
  )
}
