import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import LwPlane from '../chapters/figures/LwPlane.jsx'
import {
  GOOD_BASIS, BAD_BASIS, TARGET, babai, closestByEnum, gaussReduce, norm, orthogonality,
  kemTrials, kemNoiseVariance, kemFailureEstimate, kemFlow,
  LEAK_SECRET, leakExperiment, acceptance, SIG_TOY, toySigKeygen, toySign, toyVerify,
} from '../../lib/pqc/lattice.js'
import {
  plane, num, vec, Q_OPTIONS, K_OPTIONS, ETA_OPTIONS, COUNT_OPTIONS, REJECT_OPTIONS,
} from '../chapters/figures/lwShared.js'

/*
 * The lattice lab: the Lattice-Based Cryptography lesson on three benches.
 * Everything is a toy, small enough to print, and the UI says so.
 *
 * Lattice: the good basis, the bad basis, or the bad basis after Gauss
 * reduction; a target t; Babai rounding against the true closest point.
 *
 * Module LWE: a toy ML-KEM-shaped encryption with n = 8 coefficients, module
 * rank k, modulus q and noise η. 200 seeded exchanges give the noise spread,
 * the largest noise and the wrong bits; one exchange at a chosen seed shows
 * the message, the decrypted bits and the two toy keys.
 *
 * Signatures: a toy Fiat-Shamir signer with secret (1, −1, 0, 1). Average
 * c·z over the published signatures with rejection off or on; then sign
 * "hello" and verify the signature against two messages.
 *
 * Every number comes from lib/pqc/lattice.js.
 */

const MODES = [['lattice', 'Lattice'], ['lwe', 'Module LWE'], ['sig', 'Signatures']]
const BASIS_CHOICES = [['good', 'Good basis'], ['bad', 'Bad basis'], ['reduced', 'Bad, after Gauss']]
const REDUCED = gaussReduce(BAD_BASIS)
const BASES = { good: GOOD_BASIS, bad: BAD_BASIS, reduced: REDUCED.basis }
const SEEDS = [1, 2, 3]
const MESSAGES = ['hello', 'hellp']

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

const pairs = (opts) => opts.map((o) => [o.value, o.label])

function Fact({ id, label, children }) {
  return (
    <div>
      <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
      <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere' }} data-fact={id}>{children}</dd>
    </div>
  )
}

function Slider({ label, value, min, max, step, onChange }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 96 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={num(value, 1)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 40, textAlign: 'right' }}>{num(value, 1)}</span>
    </label>
  )
}

const p = plane()

function LatticeBench() {
  const [which, setWhich] = useState('good')
  const [tx, setTx] = useState(TARGET[0])
  const [ty, setTy] = useState(TARGET[1])
  const B = BASES[which]
  const t = [tx, ty]
  const b = babai(B, t)
  const c = closestByEnum(B, t)
  const hit = b.p[0] === c.p[0] && b.p[1] === c.p[1]

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Basis" options={BASIS_CHOICES} value={which} onChange={setWhich} />
      <Slider label="Target x" value={tx} min={0} max={22} step={0.1} onChange={setTx} />
      <Slider label="Target y" value={ty} min={0} max={18} step={0.1} onChange={setTy} />
      <LwPlane p={p} B={B} rem={20} label={`Target ${vec(t, 1)}: Babai lands on ${vec(b.p)}, the closest point is ${vec(c.p)}.`}>
        {(q) => (
          <g>
            <line x1={q.sx(t[0])} y1={q.sy(t[1])} x2={q.sx(b.p[0])} y2={q.sy(b.p[1])} stroke="var(--accent)" strokeDasharray="3 2" />
            <circle cx={q.sx(c.p[0])} cy={q.sy(c.p[1])} r="6.5" fill="none" stroke="var(--text-secondary)" strokeDasharray="2 2" />
            <circle cx={q.sx(b.p[0])} cy={q.sy(b.p[1])} r="4.5" fill="none" stroke="var(--accent)" strokeWidth="2" />
            <path d={`M${q.sx(t[0]) - 4} ${q.sy(t[1]) - 4} l8 8 m-8 0 l8 -8`} stroke="var(--text-primary)" strokeWidth="1.6" />
          </g>
        )}
      </LwPlane>
      <dl style={facts}>
        <Fact id="basis" label="Basis">{vec(B[0])}, {vec(B[1])}</Fact>
        <Fact id="lengths" label="Lengths">{num(norm(B[0]))}, {num(norm(B[1]))}</Fact>
        <Fact id="sine" label="Squareness (sine of the angle)">{num(orthogonality(B), 3)}</Fact>
        <Fact id="babai" label="Babai rounding">{vec(b.p)}, distance {num(b.distance)}</Fact>
        <Fact id="closest" label="Closest point (by search)">{vec(c.p)}, distance {num(c.distance)}</Fact>
        <Fact id="verdict" label="Verdict">{hit ? 'Babai found it' : 'Babai missed'}</Fact>
      </dl>
      {which === 'reduced' && (
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }} data-fact="steps">
          Gauss reduction of the bad basis took {REDUCED.steps.length} steps, subtracting {REDUCED.steps.map((s) => num(s.m, 0)).join(', then ')} times the shorter vector.
        </p>
      )}
      <SettledReadout text={`${which} basis, target ${vec(t, 1)}: Babai ${vec(b.p)} at ${num(b.distance)}, closest ${vec(c.p)}.`} />
    </div>
  )
}

function LweBench() {
  const [q, setQ] = useState(3329)
  const [k, setK] = useState(2)
  const [eta, setEta] = useState(2)
  const [seed, setSeed] = useState(1)
  const params = { n: 8, k, q, eta }
  const r = kemTrials(params)
  const f = kemFlow(params, seed)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Modulus" options={pairs(Q_OPTIONS)} value={q} onChange={setQ} />
      <Choice label="Module rank" options={pairs(K_OPTIONS)} value={k} onChange={setK} />
      <Choice label="Noise" options={pairs(ETA_OPTIONS)} value={eta} onChange={setEta} />
      <span className="section-eyebrow">200 seeded exchanges, 8 bits each</span>
      <dl style={facts}>
        <Fact id="spread" label="Predicted noise spread">{num(Math.sqrt(kemNoiseVariance(params)))}</Fact>
        <Fact id="budget" label="Budget q/4">{num(q / 4, 2)}</Fact>
        <Fact id="maxnoise" label="Largest noise seen">{r.maxNoise}</Fact>
        <Fact id="wrong" label="Wrong bits">{r.bitErrors} of {r.bits.toLocaleString('en-US')}</Fact>
        <Fact id="estimate" label="Normal estimate">{num(kemFailureEstimate(params) * r.bits, 1)}</Fact>
      </dl>
      <Choice label="One exchange, seed" options={SEEDS.map((s) => [s, String(s)])} value={seed} onChange={setSeed} />
      <dl style={facts}>
        <Fact id="message" label="Message sent">{f.m.join('')}</Fact>
        <Fact id="decrypted" label="Message decrypted">{f.dec.m.join('')}</Fact>
        <Fact id="noise" label="Noise per bit">{f.noise.map((x) => num(x, 0)).join(', ')}</Fact>
        <Fact id="keys" label="Toy keys, sender and receiver">{f.keyAlice}, {f.keyBob}</Fact>
        <Fact id="agree" label="Keys agree">{f.agree ? 'Yes' : 'No'}</Fact>
      </dl>
      <SettledReadout text={`q ${q}, k ${k}, eta ${eta}: ${r.bitErrors} wrong bits of ${r.bits}. Seed ${seed}: keys ${f.agree ? 'agree' : 'differ'}.`} />
    </div>
  )
}

const SIG_KEY = toySigKeygen()
const SIG = toySign(SIG_KEY, 'hello')

function SigBench() {
  const [count, setCount] = useState(20000)
  const [reject, setReject] = useState(false)
  const [msg, setMsg] = useState('hello')
  const r = leakExperiment(LEAK_SECRET, { count, reject })
  const matches = r.guess.filter((g, i) => g === LEAK_SECRET[i]).length

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Signatures seen" options={pairs(COUNT_OPTIONS)} value={count} onChange={setCount} />
      <Choice label="Signer" options={pairs(REJECT_OPTIONS)} value={reject} onChange={setReject} />
      <dl style={facts}>
        <Fact id="averages" label="Averages of c · z">{r.estimate.map((x) => num(x, 2)).join(', ')}</Fact>
        <Fact id="guess" label="Rounded guess">{vec(r.guess)}</Fact>
        <Fact id="matches" label="Matches the secret (1, −1, 0, 1)">{matches} of 4</Fact>
        <Fact id="attempts" label="Attempts per signature">{num(r.attempts / r.published, 3)}</Fact>
        <Fact id="predicted" label="Predicted">{num(reject ? 1 / acceptance(SIG_TOY) : 1, 3)}</Fact>
      </dl>
      <span className="section-eyebrow">A toy signature of the message hello</span>
      <dl style={facts}>
        <Fact id="z" label="Response z">{vec(SIG.z)}</Fact>
        <Fact id="c" label="Challenge c">{num(SIG.c, 0)}</Fact>
        <Fact id="tries" label="Attempts used">{SIG.attempts}</Fact>
      </dl>
      <Choice label="Verify against" options={MESSAGES.map((m) => [m, m])} value={msg} onChange={setMsg} />
      <p className="font-mono" style={{ margin: 0, fontSize: 13 }} data-fact="verify">
        {toyVerify(SIG_KEY, msg, SIG) ? 'Valid' : 'Invalid'}
      </p>
      <SettledReadout text={`${count} signatures, rejection ${reject ? 'on' : 'off'}: guess matches the secret in ${matches} of 4.`} />
    </div>
  )
}

export default function LatticeLab({ lesson }) {
  const [mode, setMode] = useState('lattice')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
        A toy: every lattice, key and signature here is small enough to print, and none of it is secure.
      </p>
      <div role="group" aria-label="Bench" style={row}>
        {MODES.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} style={pill(mode === k)}>{l}</button>
        ))}
      </div>
      {mode === 'lattice' && <LatticeBench />}
      {mode === 'lwe' && <LweBench />}
      {mode === 'sig' && <SigBench />}
    </div>
  )
}
