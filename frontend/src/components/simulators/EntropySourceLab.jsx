import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import ShTreeDiagram from '../chapters/figures/ShTreeDiagram.jsx'
import ShInfoBars from '../chapters/figures/ShInfoBars.jsx'
import { bits } from '../chapters/figures/shShared.js'
import {
  SOURCES, SYMBOLS, JOINTS, TEXTS, normalise, sum, entropy, surprise, huffmanCodes, averageQuestions,
  infoSummary, textEntropy, letterCounts, log2,
} from '../../lib/info/shannon.js'

/*
 * The entropy lab: the Shannon Entropy lesson in one bench.
 *
 * Source mode: a distribution over four symbols (presets or four weights),
 * each symbol's surprise and its codeword in the best question tree, the
 * entropy H and the tree's average number of questions.
 * Two variables mode: a joint table of two bits (presets or four cell
 * weights) taken apart into H(X), H(Y), H(X, Y), the conditional entropies
 * and I(X:Y), with the information diagram.
 * Text mode: a sample or typed text, its letter frequencies and their
 * entropy in bits per letter.
 *
 * Every number comes from lib/info/shannon.js.
 */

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const cell = { padding: '4px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const same = (a, b) => sum(a.map((x, i) => Math.abs(x - b[i]))) < 1e-9

function Dial({ label, value, onChange, aria }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 110 }}>{label}</span>
      <input type="range" min={0} max={1} step={0.01} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={value.toFixed(2)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 44, textAlign: 'right' }}>{value.toFixed(2)}</span>
    </label>
  )
}

function Presets({ label, entries, isOn, onPick }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 90 }}>{label}</span>
      {entries.map(([k, text, value]) => (
        <button key={k} type="button" aria-pressed={isOn(value)} onClick={() => onPick(value)} style={pill(isOn(value))}>{text}</button>
      ))}
    </div>
  )
}

function SourceBench() {
  const [w, setW] = useState(SOURCES.dyadic.p)
  const p = normalise(w)
  const codes = huffmanCodes(p)
  const h = entropy(p)
  const L = averageQuestions(p)

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Presets label="Source" entries={Object.entries(SOURCES).map(([k, v]) => [k, v.label, v.p])} isOn={(v) => same(v, p)} onPick={setW} />
        {SYMBOLS.map((sym, i) => (
          <Dial key={sym} label={`Weight of ${sym}`} value={w[i]} aria={`Weight of ${sym}`}
            onChange={(x) => setW(w.map((y, j) => (j === i ? x : y)))} />
        ))}
      </div>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <ShTreeDiagram probs={p} symbols={SYMBOLS} />
        <div style={{ overflowX: 'auto' }}>
          <table aria-label="Symbols" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
            <thead>
              <tr style={{ color: 'var(--text-muted)' }}>
                <th scope="col" style={{ ...cell, textAlign: 'left' }}>Symbol</th>
                <th scope="col" style={cell}>p</th>
                <th scope="col" style={cell}>Surprise</th>
                <th scope="col" style={cell}>Codeword</th>
                <th scope="col" style={cell}>Questions</th>
              </tr>
            </thead>
            <tbody>
              {SYMBOLS.map((sym, i) => (
                <tr key={sym} data-symbol={sym} style={{ borderTop: '1px solid var(--border)' }}>
                  <th scope="row" style={{ ...cell, textAlign: 'left' }}>{sym}</th>
                  <td style={cell}>{p[i].toFixed(3)}</td>
                  <td style={cell}>{p[i] > 0 ? bits(surprise(p[i])) : '·'}</td>
                  <td style={cell}>{codes[i] == null ? '·' : (codes[i] || 'none')}</td>
                  <td style={cell}>{codes[i] == null ? '·' : codes[i].length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl style={facts}>
          <Fact label="Entropy H">{bits(h)}</Fact>
          <Fact label="Average questions">{bits(L)}</Fact>
          <Fact label="Extra over H">{bits(L - h)}</Fact>
          <Fact label="Most possible, log₂ 4">{bits(2)}</Fact>
        </dl>
        <SettledReadout text={`H ${bits(h)} bits, ${bits(L)} questions on average.`} />
      </div>
    </>
  )
}

const CELLS = ['X = 0, Y = 0', 'X = 0, Y = 1', 'X = 1, Y = 0', 'X = 1, Y = 1']

function PairBench() {
  const [w, setW] = useState(JOINTS.weather.table.flat())
  const flat = normalise(w)
  const table = [[flat[0], flat[1]], [flat[2], flat[3]]]
  const sm = infoSummary(table)

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Presets label="Table" entries={Object.entries(JOINTS).map(([k, v]) => [k, v.label, v.table.flat()])} isOn={(v) => same(v, flat)} onPick={setW} />
        {CELLS.map((c, i) => (
          <Dial key={c} label={c} value={w[i]} aria={`Weight of ${c}`} onChange={(x) => setW(w.map((y, j) => (j === i ? x : y)))} />
        ))}
      </div>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <ShInfoBars summary={sm} />
        <dl style={facts}>
          <Fact label="H(X)">{bits(sm.hx)}</Fact>
          <Fact label="H(Y)">{bits(sm.hy)}</Fact>
          <Fact label="H(X, Y)">{bits(sm.hxy)}</Fact>
          <Fact label="H(X | Y)">{bits(sm.hxGivenY)}</Fact>
          <Fact label="H(Y | X)">{bits(sm.hyGivenX)}</Fact>
          <Fact label="I(X:Y)">{bits(sm.mutual)}</Fact>
        </dl>
        <SettledReadout text={`H(X, Y) ${bits(sm.hxy)} bits, I(X:Y) ${bits(sm.mutual)} bits.`} />
      </div>
    </>
  )
}

function TextBench() {
  const [text, setText] = useState(TEXTS.english.text)
  const t = textEntropy(text)
  const top = Object.entries(letterCounts(text)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 6)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Presets label="Sample" entries={Object.entries(TEXTS).map(([k, v]) => [k, v.label, v.text])} isOn={(v) => v === text} onPick={setText} />
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
        <span>Text (only the letters a to z count)</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} aria-label="Text to measure"
          style={{ fontFamily: 'var(--font-mono)', fontSize: 13, padding: 8, border: '1px solid var(--border)', borderRadius: 4, background: 'var(--surface)', color: 'var(--text-primary)' }} />
      </label>
      <dl style={facts}>
        <Fact label="Letters">{t.letters}</Fact>
        <Fact label="Distinct letters">{t.distinct}</Fact>
        <Fact label="Bits per letter">{bits(t.entropy, 2)}</Fact>
        <Fact label="log₂ of distinct">{bits(t.ceiling, 2)}</Fact>
        <Fact label="log₂ 26">{bits(log2(26), 2)}</Fact>
        <Fact label="Most common">{top.map(([ch, c]) => `${ch} ${c}`).join(', ') || '·'}</Fact>
      </dl>
      <SettledReadout text={`${t.letters} letters, ${bits(t.entropy, 2)} bits per letter.`} />
    </div>
  )
}

export default function EntropySourceLab({ lesson }) {
  const [mode, setMode] = useState('source')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        <button type="button" aria-pressed={mode === 'source'} onClick={() => setMode('source')} style={pill(mode === 'source')}>Source</button>
        <button type="button" aria-pressed={mode === 'pair'} onClick={() => setMode('pair')} style={pill(mode === 'pair')}>Two variables</button>
        <button type="button" aria-pressed={mode === 'text'} onClick={() => setMode('text')} style={pill(mode === 'text')}>Text</button>
      </div>

      {mode === 'source' && <SourceBench />}
      {mode === 'pair' && <PairBench />}
      {mode === 'text' && <TextBench />}
    </div>
  )
}
