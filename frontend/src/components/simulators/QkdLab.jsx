import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { ketOf } from '../../lib/quantum/bb84.js'
import {
  runLink, summarise, predictedQber, ABORT_QBER,
} from '../../lib/quantum/qkdAttacks.js'

/*
 * The BB84 link bench.
 *
 * Choose the number of rounds, the fraction f of qubits Eve intercepts and
 * resends, the channel noise p and the fraction of sifted bits Alice and Bob
 * reveal to check. The link runs from a seeded generator through
 * lib/quantum/bb84.js (the same code as the BB84 project), so run 1 always
 * shows the same numbers and the guided experiments can quote them. Moving
 * the sample fraction re-selects the sample without re-sending anything.
 */

const DEFAULTS = { rounds: 1000, f: 0, noise: 0, sample: 0.2 }
const SHOWN = 12

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const pct = (x) => (x === null ? '·' : `${(100 * x).toFixed(1)}%`)

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

function Dial({ label, value, min, max, step, onChange, show }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 150 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={show(value)} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 48, textAlign: 'right' }}>{show(value)}</span>
    </label>
  )
}

const cell = { padding: '4px 8px', borderBottom: '1px solid var(--border)', textAlign: 'center', whiteSpace: 'nowrap' }

export default function QkdLab({ lesson }) {
  const [rounds, setRounds] = useState(DEFAULTS.rounds)
  const [f, setF] = useState(DEFAULTS.f)
  const [noise, setNoise] = useState(DEFAULTS.noise)
  const [sample, setSample] = useState(DEFAULTS.sample)
  const [seed, setSeed] = useState(1)

  const sent = useMemo(() => runLink({ rounds, f, noise, sample: 0, seed }).records, [rounds, f, noise, seed])
  const r = useMemo(() => summarise(sent, sample), [sent, sample])
  const predicted = predictedQber(f, noise)
  const decision = r.abort ? 'Abort' : 'Keep'

  const reset = () => {
    setRounds(DEFAULTS.rounds)
    setF(DEFAULTS.f)
    setNoise(DEFAULTS.noise)
    setSample(DEFAULTS.sample)
    setSeed(1)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the error rate before you run, then read it." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Rounds sent" value={rounds} min={200} max={2000} step={100} onChange={setRounds} show={(v) => String(v)} />
        <Dial label="Eve intercepts f" value={f} min={0} max={1} step={0.05} onChange={setF} show={(v) => v.toFixed(2)} />
        <Dial label="Channel noise p" value={noise} min={0} max={0.1} step={0.01} onChange={setNoise} show={(v) => v.toFixed(2)} />
        <Dial label="Sifted bits sampled" value={sample} min={0.1} max={0.5} step={0.05} onChange={setSample} show={(v) => v.toFixed(2)} />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New run</button>
          <button type="button" className="btn-secondary btn-sm" onClick={reset}>Reset to run 1</button>
          <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-muted)' }}>Run {seed}</span>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginTop: 0 }}>The first {SHOWN} rounds</p>
        <div style={{ overflowX: 'auto' }}>
          <table className="font-mono" style={{ borderCollapse: 'collapse', fontSize: 12, width: '100%' }}>
            <thead>
              <tr>
                {['#', 'Alice bit', 'Alice basis', 'Sent', 'Eve basis', 'Bob basis', 'Bob bit', 'Kept', 'Error'].map((h) => (
                  <th key={h} scope="col" style={{ ...cell, color: 'var(--text-muted)', fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sent.slice(0, SHOWN).map((x, i) => (
                <tr key={i} style={{ opacity: x.kept ? 1 : 0.55 }}>
                  <td style={cell}>{i + 1}</td>
                  <td style={cell}>{x.aBit}</td>
                  <td style={cell}>{x.aBasis}</td>
                  <td style={cell}>{ketOf(x.aBit, x.aBasis)}</td>
                  <td style={cell}>{x.eve ? x.eve.basis : '·'}</td>
                  <td style={cell}>{x.bBasis}</td>
                  <td style={cell}>{x.bBit}</td>
                  <td style={cell}>{x.kept ? 'yes' : 'no'}</td>
                  <td style={{ ...cell, color: x.error ? 'var(--signal)' : undefined, fontWeight: x.error ? 700 : undefined }}>{x.error ? 'yes' : x.kept ? 'no' : '·'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '8px 0 0' }}>
          Faded rows had different bases and are dropped at sifting. A dot means Eve left that qubit alone.
        </p>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Sifted length">{r.sifted}</Fact>
          <Fact label="Sampled bits">{r.sampled}</Fact>
          <Fact label="Errors in the sample">{r.sampleErrors}</Fact>
          <Fact label="Sampled error rate">{pct(r.qber)}</Fact>
          <Fact label="Predicted error rate">{pct(predicted)}</Fact>
          <Fact label="Error rate on every sifted bit">{pct(r.trueQber)}</Fact>
          <Fact label="Decision">{decision}</Fact>
          <Fact label="Secret fraction">{r.secret.toFixed(3)}</Fact>
          <Fact label="Kept bits">{r.kept}</Fact>
          <Fact label="Secret bits">{r.secretBits}</Fact>
          <Fact label="Kept bits Eve knows">{r.eveKnows}</Fact>
        </dl>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '12px 0 0' }}>
          Alice and Bob see only the sample. They abort above {pct(ABORT_QBER)}, where 1 − 2h(Q) reaches zero.
          The error rate on every sifted bit and what Eve knows are shown for you, not for them.
        </p>
        <SettledReadout text={`Run ${seed}, ${rounds} rounds, Eve ${f.toFixed(2)}, noise ${noise.toFixed(2)}: sifted ${r.sifted}, sampled error rate ${pct(r.qber)}, predicted ${pct(predicted)}. ${decision}, secret fraction ${r.secret.toFixed(3)}.`} />
      </div>
    </div>
  )
}
