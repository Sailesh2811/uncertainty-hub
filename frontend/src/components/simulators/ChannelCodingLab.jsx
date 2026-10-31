import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  CODES, SOURCES, averageLength, bscCapacity, entropy, huffman, kraftSum, simulateCodes,
} from '../../lib/info/coding.js'

/*
 * The channel coding lab: Shannon's two theorems on one bench.
 *
 * Source mode: pick one of four sources over A, B, C, D and read Huffman's
 * code, its average length L, the entropy H and the Kraft sum.
 * Channel mode: set the flip probability p of a binary symmetric channel,
 * send seeded random data bits raw, with the length-3 repetition code and
 * with the Hamming [7,4] code, and compare each decoded bit error rate with
 * its exact value, and each rate with the capacity 1 − h(p).
 *
 * Every number comes from lib/info/coding.js.
 */

const BITS = [1000, 10000, 100000]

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
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const cell = { padding: '4px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }

function SourceBench() {
  const [key, setKey] = useState('dyadic')
  const src = SOURCES[key]
  const code = huffman(src.p)
  const H = entropy(src.p)
  const L = averageLength(src.p, code.lengths)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <div role="group" aria-label="Source" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 70 }}>Source</span>
        {Object.entries(SOURCES).map(([k, v]) => (
          <button key={k} type="button" aria-pressed={key === k} onClick={() => setKey(k)} style={pill(key === k)}>{v.label}</button>
        ))}
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table aria-label="Huffman code" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)' }}>
              <th scope="col" style={{ ...cell, textAlign: 'left' }}>Symbol</th>
              <th scope="col" style={cell}>p</th>
              <th scope="col" style={cell}>Codeword</th>
              <th scope="col" style={cell}>Length</th>
            </tr>
          </thead>
          <tbody>
            {src.symbols.map((s, i) => (
              <tr key={s} data-symbol={s} style={{ borderTop: '1px solid var(--border)' }}>
                <th scope="row" style={{ ...cell, textAlign: 'left' }}>{s}</th>
                <td style={cell}>{src.p[i].toFixed(3)}</td>
                <td style={cell}>{code.words[i]}</td>
                <td style={cell}>{code.lengths[i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl style={facts}>
        <Fact label="Entropy H">{H.toFixed(3)} bits</Fact>
        <Fact label="Average length L">{L.toFixed(3)} bits</Fact>
        <Fact label="L − H">{(L - H).toFixed(3)} bits</Fact>
        <Fact label="Kraft sum">{kraftSum(code.lengths).toFixed(3)}</Fact>
        <Fact label="Fixed-length code">2 bits</Fact>
      </dl>
      <SettledReadout text={`${src.label}: Huffman codewords ${code.words.join(', ')}. L ${L.toFixed(3)} bits, H ${H.toFixed(3)} bits.`} />
    </div>
  )
}

function ChannelBench() {
  const [p, setP] = useState(0.1)
  const [n, setN] = useState(10000)
  const [seed, setSeed] = useState(1)
  const sim = useMemo(() => simulateCodes(p, n, seed), [p, n, seed])
  const C = bscCapacity(p)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
        <span style={{ minWidth: 130 }}>Flip probability p</span>
        <input type="range" min={0} max={0.3} step={0.01} value={p} onChange={(e) => setP(Number(e.target.value))}
          aria-label="Flip probability" aria-valuetext={p.toFixed(2)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
        <span className="font-mono" style={{ minWidth: 44, textAlign: 'right' }}>{p.toFixed(2)}</span>
      </label>
      <div role="group" aria-label="Data bits" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 70 }}>Data bits</span>
        {BITS.map((b) => (
          <button key={b} type="button" aria-pressed={n === b} onClick={() => setN(b)} style={pill(n === b)}>{b.toLocaleString('en-US')}</button>
        ))}
      </div>
      <div style={row}>
        <span className="section-eyebrow" style={{ minWidth: 70 }}>Seed</span>
        <span className="font-mono" aria-live="polite">seed {seed}</span>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New seed</button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table aria-label="Codes on the channel" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)' }}>
              <th scope="col" style={{ ...cell, textAlign: 'left' }}>Code</th>
              <th scope="col" style={cell}>Rate</th>
              <th scope="col" style={cell}>Exact error</th>
              <th scope="col" style={cell}>Measured error</th>
              <th scope="col" style={cell}>Wrong bits</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(CODES).map(([k, c]) => (
              <tr key={k} data-code={k} style={{ borderTop: '1px solid var(--border)' }}>
                <th scope="row" style={{ ...cell, textAlign: 'left' }}>{c.label}</th>
                <td style={cell}>{c.rate.toFixed(3)}</td>
                <td style={cell}>{c.ber(p).toFixed(4)}</td>
                <td style={cell}>{sim[k].ber.toFixed(4)}</td>
                <td style={cell}>{sim[k].errors.toLocaleString('en-US')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Error is the fraction of data bits decoded wrongly. Exact error is the formula; measured error is one seeded run.
      </p>
      <dl style={facts}>
        <Fact label="Capacity 1 − h(p)">{C.toFixed(3)} bits</Fact>
        <Fact label="Hamming rate">{(4 / 7).toFixed(3)}</Fact>
        <Fact label="Hamming against capacity">{4 / 7 < C ? 'Below capacity' : 'Above capacity'}</Fact>
      </dl>
      <SettledReadout text={`p ${p.toFixed(2)}, ${n} bits, seed ${seed}. Measured errors: none ${sim.raw.ber.toFixed(4)}, repetition ${sim.rep3.ber.toFixed(4)}, Hamming ${sim.hamming.ber.toFixed(4)}. Capacity ${C.toFixed(3)}.`} />
    </div>
  )
}

export default function ChannelCodingLab({ lesson }) {
  const [mode, setMode] = useState('source')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        <button type="button" aria-pressed={mode === 'source'} onClick={() => setMode('source')} style={pill(mode === 'source')}>Source</button>
        <button type="button" aria-pressed={mode === 'channel'} onClick={() => setMode('channel')} style={pill(mode === 'channel')}>Channel</button>
      </div>

      {mode === 'source' ? <SourceBench /> : <ChannelBench />}
    </div>
  )
}
