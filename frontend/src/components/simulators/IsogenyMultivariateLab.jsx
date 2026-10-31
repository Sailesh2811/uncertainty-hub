import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  toyCurve, toyEcdh, bruteLog, groupOrder, toySidh, secretScan, jText, ovKeygen, ovSign, ovVerify, ovForge,
  oilInvariance,
} from '../../lib/pqc/isogenyMultivariate.js'

/*
 * The isogeny and multivariate lab: three benches, all TOY SIZED and NOT
 * SECURE, and the bench says so.
 *
 * Curve: y² = x³ + 3x + 2 over F₉₇ (103 points) with G = (0, 14). Choose
 * two secrets for a toy elliptic-curve Diffie-Hellman exchange and see both
 * sides agree; then recover Alice's secret by trying k = 1, 2, 3, ...
 *
 * SIDH: the p = 431 exchange with secrets a (0 to 15) and b (0 to 26):
 * both walks, both public curves, both keys, and which of the 16 possible
 * secrets match Alice's public curve and her published torsion images.
 *
 * Oil and vinegar: a toy key over GF(31) with 2 oil variables and 2 or 4
 * vinegar variables. Choose a target, sign it, verify it, forge it by
 * guessing, and run the invariant-subspace check behind the Kipnis-Shamir
 * attack.
 *
 * Every number comes from lib/pqc/isogenyMultivariate.js.
 */

const MODES = [['curve', 'Curve'], ['sidh', 'SIDH'], ['ov', 'Oil and vinegar']]
const G = { x: 0, y: 14 }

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
const pt = (P) => (P === null ? '∞' : `(${P.x}, ${P.y})`)
const vec = (v) => `(${v.join(', ')})`

const Fact = ({ label, k, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }} data-fact={k}>{children}</dd>
  </div>
)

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

function Dial({ label, value, min, max, onChange }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 36, textAlign: 'right' }}>{value}</span>
    </label>
  )
}

const Toy = () => (
  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
    Toy sized and not secure: every number here is small enough to check by hand, and every secret can be found by trying them all.
  </p>
)

function CurveBench() {
  const E = useMemo(() => toyCurve(), [])
  const [a, setA] = useState(17)
  const [b, setB] = useState(42)
  const d = toyEcdh(E, G, a, b)
  const log = bruteLog(E, G, d.pubA)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Toy />
      <p style={{ margin: 0, fontSize: 13 }}>y² = x³ + 3x + 2 over F₉₇, {groupOrder(E)} points, G = (0, 14).</p>
      <Dial label="Alice's secret a" value={a} min={1} max={102} onChange={setA} />
      <Dial label="Bob's secret b" value={b} min={1} max={102} onChange={setB} />
      <dl style={facts}>
        <Fact label="Alice sends aG" k="pubA">{pt(d.pubA)}</Fact>
        <Fact label="Bob sends bG" k="pubB">{pt(d.pubB)}</Fact>
        <Fact label="Alice computes a(bG)" k="sharedA">{pt(d.sharedA)}</Fact>
        <Fact label="Bob computes b(aG)" k="sharedB">{pt(d.sharedB)}</Fact>
        <Fact label="Brute force finds a after" k="tries">{log.tries} tries</Fact>
      </dl>
      <SettledReadout text={`Secrets ${a} and ${b}: shared point ${pt(d.sharedA)}; brute force needs ${log.tries} tries.`} />
    </div>
  )
}

function SidhBench() {
  const [a, setA] = useState(7)
  const [b, setB] = useState(2)
  const r = useMemo(() => toySidh(a, b), [a, b])
  const scan = useMemo(() => secretScan(a), [a])
  const sameJ = scan.filter((x) => x.sameJ).map((x) => x.secret)
  const sameImg = scan.filter((x) => x.sameImages).map((x) => x.secret)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Toy />
      <p style={{ margin: 0, fontSize: 13 }}>p = 431 = 2⁴·3³ − 1, start curve y² = x³ + x with j = 1728 (4 mod 431).</p>
      <Dial label="Alice's secret a" value={a} min={0} max={15} onChange={setA} />
      <Dial label="Bob's secret b" value={b} min={0} max={26} onChange={setB} />
      <dl style={facts}>
        <Fact label="Alice's walk (j)" k="alicePath">{r.alicePath.map(jText).join(' → ')}</Fact>
        <Fact label="Bob's walk (j)" k="bobPath">{r.bobPath.map(jText).join(' → ')}</Fact>
        <Fact label="Alice's key" k="aliceKey">{jText(r.aliceKey)}</Fact>
        <Fact label="Bob's key" k="bobKey">{jText(r.bobKey)}</Fact>
        <Fact label="Secrets reaching Alice's j" k="sameJ">{sameJ.join(', ')}</Fact>
        <Fact label="Secrets reproducing her images" k="sameImg">{sameImg.join(', ')}</Fact>
      </dl>
      <SettledReadout text={`Secrets ${a} and ${b}: both keys are ${jText(r.aliceKey)}.`} />
    </div>
  )
}

function OvBench() {
  const [shape, setShape] = useState('unbalanced')
  const [t1, setT1] = useState(7)
  const [t2, setT2] = useState(19)
  const v = shape === 'balanced' ? 2 : 4
  const key = useMemo(() => ovKeygen({ q: 31, v, o: 2, seed: 1 }), [v])
  const t = [t1, t2]
  const sg = ovSign(key, t, 1)
  const ok = ovVerify(key, sg.s, t)
  const forge = useMemo(() => ovForge(key, [t1, t2], 1), [key, t1, t2])
  const inv = useMemo(() => oilInvariance(key), [key])
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Toy />
      <Choice label="Key shape" value={shape} onChange={setShape}
        options={[['unbalanced', 'Unbalanced, v = 4'], ['balanced', 'Balanced, v = 2']]} />
      <Dial label="Target t1" value={t1} min={0} max={30} onChange={setT1} />
      <Dial label="Target t2" value={t2} min={0} max={30} onChange={setT2} />
      <dl style={facts}>
        <Fact label="Vinegar (seeded)" k="vinegar">{vec(sg.vinegar)}</Fact>
        <Fact label="Linear system for the oil" k="system">{sg.system.map((r) => `[${r.join(', ')}]`).join(' ')} = {vec(sg.rhs)}</Fact>
        <Fact label="Oil" k="oil">{vec(sg.oil)}</Fact>
        <Fact label="Signature s" k="sig">{vec(sg.s)}</Fact>
        <Fact label="Public key check P(s) = t" k="verify">{ok ? 'yes' : 'no'}</Fact>
        <Fact label="Forger's guesses (seed 1)" k="forge">{forge ? forge.tries : 'over 100,000'}</Fact>
        <Fact label="Span of O and its image" k="span">{inv.spanRank}</Fact>
        <Fact label="Oil space invariant" k="invariant">{inv.invariant ? 'yes' : 'no'}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        q = 31, 2 oil variables and 2 equations, so a forger expects about 31² = 961 guesses. Invariant means the oil space can be found from the public key.
      </p>
      <SettledReadout text={`${shape} key, target ${vec(t)}: signature ${vec(sg.s)}, verified ${ok ? 'yes' : 'no'}.`} />
    </div>
  )
}

export default function IsogenyMultivariateLab({ lesson }) {
  const [mode, setMode] = useState('curve')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <div role="group" aria-label="Bench" style={row}>
        {MODES.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} style={pill(mode === k)}>{l}</button>
        ))}
      </div>
      {mode === 'curve' && <CurveBench />}
      {mode === 'sidh' && <SidhBench />}
      {mode === 'ov' && <OvBench />}
    </div>
  )
}
