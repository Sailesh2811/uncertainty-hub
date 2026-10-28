import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  h, cascadeEfficiency, finiteKeyLength, toeplitzSeed, toeplitzHash, linkObservables, rateOf, optimalMu,
  maxDistance, transmittance, formatSci,
} from '../../lib/quantum/qkdPipeline.js'

/*
 * The key pipeline lab: the classical half of QKD, then the photons.
 *
 * "One block" makes a seeded error pattern of exactly round(Q n) errors in n
 * sifted bits, runs four passes of Cascade on it, counts every parity, and
 * then sizes the final key with every subtraction shown (ε = 10⁻¹⁰, as many
 * test bits as key bits) and hashes it with a random Toeplitz matrix.
 *
 * "The link" is the GYS fibre link of Lo, Ma and Chen 2005: distance, μ and
 * decoy on or off, with the gain, the error rate, the rate per pulse and the
 * best μ.
 *
 * Every number comes from lib/quantum/qkdPipeline.js.
 */

const SIZES = [1000, 2000, 5000, 10000, 20000]
const EPS = 1e-10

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const int = (x) => Math.round(x).toLocaleString('en-US')

function Dial({ label, value, min, max, step, onChange, aria, text }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 110 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={text} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 64, textAlign: 'right' }}>{text}</span>
    </label>
  )
}

function OneBlock() {
  const [n, setN] = useState(10000)
  const [qPct, setQPct] = useState(3)
  const [seed, setSeed] = useState(1)
  const q = qPct / 100

  const run = useMemo(() => cascadeEfficiency(n, q, { seed }), [n, q, seed])
  const budget = finiteKeyLength({ n, q, leak: run.leaked, k: n, eps: EPS })
  const preview = useMemo(() => {
    if (budget.length === 0) return ''
    const s = toeplitzSeed(n, budget.length, seed + 2000)
    return toeplitzHash(run.corrected, budget.length, s, 32).join('')
  }, [n, budget.length, seed, run.corrected])

  const cell = { padding: '4px 8px', borderBottom: '1px solid var(--border)', textAlign: 'right' }

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Sifted bits n" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Bits n</span>
          {SIZES.map((s) => (
            <button key={s} type="button" aria-pressed={n === s} onClick={() => setN(s)} style={pill(n === s)}>
              {s.toLocaleString('en-US')}
            </button>
          ))}
        </div>
        <Dial label="Error rate Q" value={qPct} min={0.5} max={12} step={0.5} onChange={setQPct} aria="Error rate Q in percent" text={`${qPct.toFixed(1)}%`} />
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setSeed((s) => s + 1)}>
          New error pattern
        </button>
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ overflowX: 'auto' }}>
        <p className="section-eyebrow" style={{ marginTop: 0 }}>Cascade, {run.passes.length} passes, {int(Math.round(q * n))} errors to find</p>
        <table style={{ borderCollapse: 'collapse', fontSize: 13, fontFamily: 'var(--font-mono)', width: '100%' }}>
          <thead>
            <tr>
              {['Pass', 'Block size', 'Block parities', 'BINARY parities', 'Fixed', 'Errors left'].map((t) => (
                <th key={t} scope="col" style={{ ...cell, color: 'var(--text-muted)', fontWeight: 500 }}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {run.passes.map((p) => (
              <tr key={p.pass} data-pass={p.pass}>
                <th scope="row" style={cell}>{p.pass}</th>
                <td style={cell}>{p.blockSize}</td>
                <td style={cell}>{p.blockParities}</td>
                <td style={cell}>{p.binaryParities}</td>
                <td style={cell}>{p.fixed}{p.reopened ? ` (${p.reopened} reopened)` : ''}</td>
                <td style={cell}>{p.errorsLeft}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl style={{ ...facts, marginTop: 12 }}>
          <Fact label="Parities revealed">{int(run.leaked)}</Fact>
          <Fact label="Shannon limit n h(Q)">{int(n * h(q))}</Fact>
          <Fact label="Efficiency f">{run.f.toFixed(3)}</Fact>
          <Fact label="Errors left at the end">{run.errorsLeft}</Fact>
        </dl>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginTop: 0 }}>Privacy amplification, <span style={{ textTransform: 'none' }}>ε</span> = 10⁻¹⁰</p>
        <dl style={facts}>
          <Fact label="Sifted bits">{int(n)}</Fact>
          <Fact label="Phase error bound Q + δ">{(budget.qPhase * 100).toFixed(2)}%</Fact>
          <Fact label="− phase term n h(Q + δ)">{int(budget.phase)}</Fact>
          <Fact label="− reconciliation leak">{int(budget.leak)}</Fact>
          <Fact label="− check hash">{budget.verify.toFixed(1)}</Fact>
          <Fact label="− hashing cost">{budget.pa.toFixed(1)}</Fact>
          <Fact label="Final key length">{int(budget.length)}</Fact>
          <Fact label="Final fraction">{(budget.length / n).toFixed(3)}</Fact>
        </dl>
        <p className="font-mono" style={{ fontSize: 13, margin: '12px 0 0', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
          {preview ? `First 32 bits of the Toeplitz hash: ${preview}` : 'No key: the subtractions use up the whole block.'}
        </p>
        <SettledReadout text={`${n} bits at ${qPct.toFixed(1)} percent: Cascade revealed ${run.leaked} parities, f ${run.f.toFixed(3)}, ${run.errorsLeft} errors left. Final key ${budget.length} bits.`} />
      </div>
    </>
  )
}

function TheLink() {
  const [L, setL] = useState(50)
  const [mu, setMu] = useState(0.5)
  const [decoy, setDecoy] = useState(true)
  const { Q, E } = linkObservables(L, mu)
  const rate = rateOf(decoy)(L, mu)
  const best = useMemo(() => optimalMu(L, decoy), [L, decoy])
  const range = useMemo(() => maxDistance(decoy), [decoy])
  const show = (r) => (r > 0 ? formatSci(r) : 'no key')

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Decoy states" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Decoys</span>
          <button type="button" aria-pressed={decoy} onClick={() => setDecoy(true)} style={pill(decoy)}>On</button>
          <button type="button" aria-pressed={!decoy} onClick={() => setDecoy(false)} style={pill(!decoy)}>Off</button>
        </div>
        <Dial label="Distance" value={L} min={0} max={200} step={5} onChange={setL} aria="Distance in km" text={`${L} km`} />
        <Dial label="Mean μ" value={mu} min={0.001} max={1} step={0.001} onChange={setMu} aria="Mean photon number mu" text={mu.toFixed(3)} />
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}
          onClick={() => setMu(Math.max(0.001, Number(best.mu.toFixed(3))))}>
          Use the best μ
        </button>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Transmittance η">{formatSci(transmittance(L))}</Fact>
          <Fact label={<>Gain Q<sub>μ</sub></>}>{formatSci(Q)}</Fact>
          <Fact label={<>Error rate E<sub>μ</sub></>}>{(E * 100).toFixed(2)}%</Fact>
          <Fact label="Rate per pulse">{show(rate)}</Fact>
          <Fact label="Best μ here">{best.rate > 0 ? best.mu.toFixed(3) : 'none'}</Fact>
          <Fact label="Rate at the best μ">{show(best.rate)}</Fact>
          <Fact label="Range">{range.toFixed(1)} km</Fact>
        </dl>
        <p style={{ fontSize: 13, margin: '12px 0 0', color: 'var(--text-secondary)' }}>
          The link is the GYS system as modelled by Lo, Ma and Chen (2005): fibre loss 0.21 dB/km, detector
          efficiency 4.5%, dark counts 1.7 × 10⁻⁶ per pulse, optical error 3.3%, reconciliation f = 1.22, and
          infinitely many decoys when Decoys is On. The range is the longest distance with any key at the best μ.
        </p>
        <SettledReadout text={`${decoy ? 'With' : 'Without'} decoys at ${L} km and mu ${mu.toFixed(3)}: rate ${show(rate)} per pulse. Best rate here ${show(best.rate)}.`} />
      </div>
    </>
  )
}

export default function KeyPipelineLab({ lesson }) {
  const [mode, setMode] = useState('block')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the number before you move a control, then read it." />

      <div role="group" aria-label="Lab mode" style={row}>
        <button type="button" aria-pressed={mode === 'block'} onClick={() => setMode('block')} style={pill(mode === 'block')}>One block</button>
        <button type="button" aria-pressed={mode === 'link'} onClick={() => setMode('link')} style={pill(mode === 'link')}>The link</button>
      </div>

      {mode === 'block' ? <OneBlock /> : <TheLink />}
    </div>
  )
}
