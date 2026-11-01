import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  KEX, SIGNERS, schemeById, handshake, chainCounts, INITIAL_WINDOW, timingAttack, successRate, bruteForce, SECRET,
  migrationPlan,
} from '../../lib/pqc/standards.js'

/*
 * The deployment lab: the NIST Standards in Use lesson on three benches.
 *
 * Handshake: choose a key exchange and a signature scheme for the server's
 * certificate chain (with or without two Certificate Transparency
 * timestamps) and read the bytes each side sends, and whether the server's
 * first flight fits in ten TCP segments.
 *
 * Timing attack: the toy secret 3f9a1c behind a comparison that stops at the
 * first mismatch, or a constant-time one. Choose samples per guess and a
 * seed; the attacker recovers the secret one character at a time. The bench
 * also shows the success rate over 50 seeds and brute force for comparison.
 *
 * Migration: Mosca's inequality over an illustrative inventory, for a chosen
 * z (years until a quantum computer that breaks today's public keys).
 *
 * Every number comes from lib/pqc/standards.js.
 */

const MODES = [['handshake', 'Handshake'], ['timing', 'Timing attack'], ['migration', 'Migration']]
const SAMPLES = [10, 30, 100, 300]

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
const cell = { padding: '4px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }
const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const n = (v) => v.toLocaleString('en-US')
const pct = (v) => `${Math.round(v * 100)}%`
const signed = (v) => (v < 0 ? `−${Math.abs(v)}` : String(v))

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 110 }}>{label}</span>
      {options.map(([k, l]) => (
        <button key={String(k)} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={pill(value === k)}>{l}</button>
      ))}
    </div>
  )
}

const Fact = ({ label, id, children }) => (
  <div><dt style={{ color: 'var(--text-muted)' }}>{label}</dt><dd className="font-mono" style={{ margin: 0 }} data-fact={id}>{children}</dd></div>
)

function HandshakeBench() {
  const [kex, setKex] = useState('x25519')
  const [sig, setSig] = useState('ecdsa-p256')
  const [scts, setScts] = useState(true)
  const h = handshake({ kex, sig, scts })
  const { publicKeys, signatures } = chainCounts({ scts })
  const s = schemeById(sig)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Key exchange" options={KEX.map((k) => [k.id, k.name])} value={kex} onChange={setKex} />
      <Choice label="Signatures" options={SIGNERS.map((id) => [id, schemeById(id).name])} value={sig} onChange={setSig} />
      <Choice label="Timestamps" options={[[true, 'Two timestamps'], [false, 'None']]} value={scts} onChange={setScts} />
      <dl style={facts}>
        <Fact label="Client sends" id="client">{n(h.client)} bytes</Fact>
        <Fact label="Server sends" id="server">{n(h.server)} bytes</Fact>
        <Fact label="Of which keys and signatures" id="auth">{n(h.auth)} bytes</Fact>
        <Fact label="Both ways" id="total">{n(h.total)} bytes</Fact>
        <Fact label={`Server flight against ${n(INITIAL_WINDOW)} bytes`} id="verdict">{h.extraRoundTrip ? 'One extra round trip' : 'Fits in ten segments'}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        The chain carries {publicKeys} public keys of {n(s.pk)} bytes and {signatures} signatures of {n(s.sig)} bytes. Only cryptographic material is counted; real certificates add names, dates and extensions.
      </p>
      <SettledReadout text={`${KEX.find((k) => k.id === kex).name} with ${s.name}: the server sends ${n(h.server)} bytes, ${h.extraRoundTrip ? 'one extra round trip' : 'within ten segments'}.`} />
    </div>
  )
}

function TimingBench() {
  const [mode, setMode] = useState('leaky')
  const [samples, setSamples] = useState(100)
  const [seed, setSeed] = useState(1)
  const run = useMemo(() => timingAttack({ mode, samples, seed }), [mode, samples, seed])
  const rate = useMemo(() => successRate({ mode, samples }), [mode, samples])
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Comparison" options={[['leaky', 'Stops at first mismatch'], ['constant', 'Constant time']]} value={mode} onChange={setMode} />
      <Choice label="Samples per guess" options={SAMPLES.map((v) => [v, n(v)])} value={samples} onChange={setSamples} />
      <div style={row}>
        <span className="section-eyebrow" style={{ minWidth: 110 }}>Seed</span>
        <span className="font-mono" aria-live="polite">seed {seed}</span>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((v) => v + 1)}>New seed</button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
      </div>
      <dl style={facts}>
        <Fact label="Recovered" id="recovered">{run.recovered}</Fact>
        <Fact label="Characters right" id="right">{run.right} of {SECRET.length}</Fact>
        <Fact label="Timings and tries used" id="queries">{n(run.queries)}</Fact>
        <Fact label="Success over 50 seeds" id="rate">{pct(rate)}</Fact>
        <Fact label="Brute force, expected tries" id="brute">{n(bruteForce().expected)}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        The toy secret is {SECRET}. Each timing has noise of 3 units; a matching character adds 1 unit in the leaky comparison. The last character is found by trying guesses until one is accepted. Toy parameters, insecure on purpose.
      </p>
      <SettledReadout text={`${mode === 'leaky' ? 'Leaky' : 'Constant-time'} comparison, ${samples} samples, seed ${seed}: recovered ${run.recovered}, ${run.right} of ${SECRET.length} right.`} />
    </div>
  )
}

function MigrationBench() {
  const [z, setZ] = useState(15)
  const plan = migrationPlan(z)
  const late = plan.filter((s) => s.late)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
        <span style={{ minWidth: 200 }}>Years to a quantum computer z</span>
        <input type="range" min={5} max={30} step={1} value={z} onChange={(e) => setZ(Number(e.target.value))}
          aria-label="Years to a quantum computer z" aria-valuetext={`${z} years`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
        <span className="font-mono" style={{ minWidth: 30, textAlign: 'right' }}>{z}</span>
      </label>
      <div style={{ overflowX: 'auto' }}>
        <table aria-label="Migration plan" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)' }}>
              <th scope="col" style={{ ...cell, textAlign: 'left' }}>System</th>
              <th scope="col" style={cell}>x</th>
              <th scope="col" style={cell}>y</th>
              <th scope="col" style={cell}>x + y</th>
              <th scope="col" style={cell}>Margin z − (x + y)</th>
              <th scope="col" style={cell}>Status</th>
            </tr>
          </thead>
          <tbody>
            {plan.map((s) => (
              <tr key={s.id} data-system={s.id} style={{ borderTop: '1px solid var(--border)' }}>
                <th scope="row" style={{ ...cell, textAlign: 'left', fontFamily: 'inherit' }}>{s.name}</th>
                <td style={cell}>{s.x}</td>
                <td style={cell}>{s.y}</td>
                <td style={cell}>{s.total}</td>
                <td style={cell}>{signed(s.margin)}</td>
                <td style={cell}>{s.late ? 'Late' : 'On time'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl style={facts}>
        <Fact label="Already late" id="late">{late.length} of {plan.length}</Fact>
        <Fact label="Most overdue" id="first">{plan[0].name}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        x is how long the system must stay protected (for authentication, how long a deployed key must be trusted); y is how long its migration takes. The systems and their numbers are illustrative.
      </p>
      <SettledReadout text={`At z = ${z}, ${late.length} of ${plan.length} systems are late.`} />
    </div>
  )
}

export default function PqcDeploymentLab({ lesson }) {
  const [mode, setMode] = useState('handshake')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <div role="group" aria-label="Bench" style={row}>
        {MODES.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} style={pill(mode === k)}>{l}</button>
        ))}
      </div>
      {mode === 'handshake' && <HandshakeBench />}
      {mode === 'timing' && <TimingBench />}
      {mode === 'migration' && <MigrationBench />}
    </div>
  )
}
