import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  LABELS2, PRESETS, normalise, sum, sampleSeeded, frequencies, standardError, marginals,
  independenceGap, conditionalAGivenB, readoutPosterior, READOUT, twoPaths, deg,
} from '../../lib/toolkit/probability.js'

/*
 * The probability lab: the fifth lesson of QTM 01, Mathematical Methods for
 * Quantum Technologies, in one bench.
 *
 * Distributions mode: choose a distribution over 00, 01, 10, 11 (three
 * presets or four weights), draw N seeded shots, and read each outcome's
 * frequency with its standard error and 95% band, the marginals, a test of
 * independence, p(a = 1 | b = 1), and Bayes' rule on a noisy readout.
 * Two paths mode: two amplitudes of chosen size and relative phase, with the
 * quantum probability |a1 + a2|² beside the classical sum |a1|² + |a2|².
 * The sizes are bounded so |a1| + |a2| ≤ 1 (see fitSizes).
 *
 * Every number comes from lib/toolkit/probability.js.
 */

const SHOTS = [10, 100, 1000, 10000]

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, margin: '12px 0 0', fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const f3 = (v) => (v == null ? '·' : `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`)
const cell = { padding: '4px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }

function Dial({ label, value, min, max, step, onChange, aria, unit = '', digits = 2 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${step < 1 ? value.toFixed(digits) : value}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 44, textAlign: 'right' }}>{step < 1 ? value.toFixed(digits) : value}{unit}</span>
    </label>
  )
}

/* Probabilities as outlined bars, frequencies as dots with 95% whiskers. */
function ShotChart({ probs, freqs, ses }) {
  const W = 300
  const H = 150
  const PAD = 28
  const BW = 44
  const gap = (W - 2 * PAD - 4 * BW) / 3
  const top = Math.min(1, Math.max(0.3, ...probs, ...freqs.map((f, i) => f + 2 * ses[i])) * 1.1)
  const sy = (p) => H - PAD - ((H - 2 * PAD) * Math.min(p, top)) / top
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`Probabilities and measured frequencies. ${LABELS2.map((l, i) => `${l}: probability ${probs[i].toFixed(2)}, frequency ${freqs[i].toFixed(3)}`).join('; ')}.`}>
      <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border-strong)" />
      <text x={PAD - 4} y={sy(0) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">0</text>
      <text x={PAD - 4} y={sy(top) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{top.toFixed(2)}</text>
      {probs.map((p, i) => {
        const cx = PAD + i * (BW + gap) + BW / 2
        const lo = Math.max(0, freqs[i] - 2 * ses[i])
        const hi = freqs[i] + 2 * ses[i]
        return (
          <g key={LABELS2[i]}>
            <rect x={cx - BW / 2} y={sy(p)} width={BW} height={sy(0) - sy(p)} fill="var(--accent)" fillOpacity="0.12" stroke="var(--accent)" />
            <line x1={cx} y1={sy(hi)} x2={cx} y2={sy(lo)} stroke="var(--signal)" strokeWidth="2" />
            <line x1={cx - 6} y1={sy(hi)} x2={cx + 6} y2={sy(hi)} stroke="var(--signal)" strokeWidth="2" />
            <line x1={cx - 6} y1={sy(lo)} x2={cx + 6} y2={sy(lo)} stroke="var(--signal)" strokeWidth="2" />
            <circle cx={cx} cy={sy(freqs[i])} r="4" fill="var(--signal)" />
            <text x={cx} y={H - PAD + 14} fontSize="10" textAnchor="middle" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{LABELS2[i]}</text>
          </g>
        )
      })}
    </svg>
  )
}

function DistributionBench() {
  const [w, setW] = useState(PRESETS.uniform.p)
  const [n, setN] = useState(100)
  const [seed, setSeed] = useState(1)
  const [prior, setPrior] = useState(0.5)
  const [hit, setHit] = useState(READOUT.hit)
  const [falseOne, setFalseOne] = useState(READOUT.falseOne)

  const probs = normalise(w)
  const counts = useMemo(() => sampleSeeded(normalise(w), n, seed), [w, n, seed])
  const freqs = frequencies(counts)
  const ses = freqs.map((f) => standardError(f, n))
  const m = marginals(probs)
  const mf = marginals(freqs)
  const gap = independenceGap(probs)
  const cond = conditionalAGivenB(probs, 1, 1)
  const bayes = readoutPosterior({ prior, hit, falseOne })
  const presetOn = (p) => sum(p.map((x, i) => Math.abs(x - probs[i]))) < 1e-9

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Distribution" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 90 }}>Distribution</span>
          {Object.entries(PRESETS).map(([k, v]) => (
            <button key={k} type="button" aria-pressed={presetOn(v.p)} onClick={() => setW(v.p)} style={pill(presetOn(v.p))}>{v.label}</button>
          ))}
        </div>
        {LABELS2.map((l, i) => (
          <Dial key={l} label={`Weight of ${l}`} value={w[i]} min={0} max={1} step={0.01} aria={`Weight of ${l}`}
            onChange={(x) => setW(w.map((y, j) => (j === i ? x : y)))} />
        ))}
        <div role="group" aria-label="Shots" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 90 }}>Shots</span>
          {SHOTS.map((s) => (
            <button key={s} type="button" aria-pressed={n === s} onClick={() => setN(s)} style={pill(n === s)}>{s.toLocaleString('en-US')}</button>
          ))}
        </div>
        <div style={row}>
          <span className="section-eyebrow" style={{ minWidth: 90 }}>Seed</span>
          <span className="font-mono" aria-live="polite">seed {seed}</span>
          <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New seed</button>
          <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <ShotChart probs={probs} freqs={freqs} ses={ses} />
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Outlined bars: probabilities. Dots: measured frequencies. Whiskers: the 95% band, two standard errors either side, with the standard error computed from the measured frequency. At 10 shots the band is only rough, and a count of 0 draws a band of zero width, which is not a real error bar.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table aria-label="Shot results" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
            <thead>
              <tr style={{ color: 'var(--text-muted)' }}>
                <th scope="col" style={{ ...cell, textAlign: 'left' }}>Outcome</th>
                <th scope="col" style={cell}>p</th>
                <th scope="col" style={cell}>Count</th>
                <th scope="col" style={cell}>Freq.</th>
                <th scope="col" style={cell}>SE</th>
                <th scope="col" style={cell}>95% band</th>
              </tr>
            </thead>
            <tbody>
              {LABELS2.map((l, i) => (
                <tr key={l} data-outcome={l} style={{ borderTop: '1px solid var(--border)' }}>
                  <th scope="row" style={{ ...cell, textAlign: 'left' }}>{l}</th>
                  <td style={cell}>{probs[i].toFixed(3)}</td>
                  <td style={cell}>{counts[i]}</td>
                  <td style={cell}>{freqs[i].toFixed(3)}</td>
                  <td style={cell}>{ses[i].toFixed(3)}</td>
                  <td style={cell}>{freqs[i].toFixed(3)} ± {(2 * ses[i]).toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl style={facts}>
          <Fact label="p(a = 1)">{f3(m.a[1])}</Fact>
          <Fact label="p(b = 1)">{f3(m.b[1])}</Fact>
          <Fact label="Measured p(a = 1)">{f3(mf.a[1])}</Fact>
          <Fact label="Measured p(b = 1)">{f3(mf.b[1])}</Fact>
          <Fact label="Largest gap from independence">{f3(gap)}</Fact>
          <Fact label="Verdict">{gap < 1e-9 ? 'Independent' : 'Not independent'}</Fact>
          <Fact label="p(a = 1 | b = 1)">{f3(cond)}</Fact>
        </dl>
        <SettledReadout text={`${n} shots, seed ${seed}. ${LABELS2.map((l, i) => `${l} frequency ${freqs[i].toFixed(3)}`).join(', ')}. ${gap < 1e-9 ? 'Independent' : 'Not independent'}.`} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="section-eyebrow">Readout and Bayes&apos; rule</span>
        <Dial label="Prior p(in 1)" value={prior} min={0.01} max={0.99} step={0.01} onChange={setPrior} aria="Prior probability in 1" />
        <Dial label="p(read 1 | in 1)" value={hit} min={0.5} max={1} step={0.01} onChange={setHit} aria="Probability of reading 1 when in 1" />
        <Dial label="p(read 1 | in 0)" value={falseOne} min={0} max={0.2} step={0.01} onChange={setFalseOne} aria="Probability of reading 1 when in 0" />
        <dl style={{ ...facts, margin: 0 }}>
          <Fact label="p(in 1, read 1)">{f3(bayes.joint1)}</Fact>
          <Fact label="p(in 0, read 1)">{f3(bayes.joint0)}</Fact>
          <Fact label="p(read 1)">{f3(bayes.read1)}</Fact>
          <Fact label="p(in 1 | read 1)">{f3(bayes.posterior)}</Fact>
        </dl>
        <SettledReadout text={`Prior ${prior.toFixed(2)}: given a reading of 1, the qubit was in 1 with probability ${f3(bayes.posterior)}.`} />
      </div>
    </>
  )
}

/*
 * The two sizes are path amplitudes into one outcome of a normalised state,
 * so |a1 + a2|² must be a probability at every phase. Its largest value is
 * (|a1| + |a2|)², reached in phase, so the bench keeps |a1| + |a2| ≤ 1:
 * moving one size past what the other leaves lowers the other to fit.
 * Sizes are on a 0.05 grid, so the arithmetic is done in twentieths.
 */
const fitSizes = (moved, other) => {
  const m = Math.round(moved * 20)
  return [m / 20, Math.min(Math.round(other * 20), 20 - m) / 20]
}

function PathsBench() {
  const [m1, setM1] = useState(0.5)
  const [m2, setM2] = useState(0.5)
  const [phi, setPhi] = useState(0)
  const r = twoPaths(m1, m2, deg(phi))
  const q = Math.abs(r.quantum) < 5e-7 ? 0 : r.quantum
  const moveA1 = (x) => { const [a, b] = fitSizes(x, m2); setM1(a); setM2(b) }
  const moveA2 = (x) => { const [b, a] = fitSizes(x, m1); setM2(b); setM1(a) }

  return (
    <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Dial label="Size |a1|" value={m1} min={0} max={1} step={0.05} onChange={moveA1} aria="Size of amplitude a1" />
      <Dial label="Size |a2|" value={m2} min={0} max={1} step={0.05} onChange={moveA2} aria="Size of amplitude a2" />
      <Dial label="Relative phase φ" value={phi} min={0} max={360} step={5} unit="°" onChange={setPhi} aria="Relative phase phi" />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        |a1| + |a2| stays at 1 or below, so the quantum probability never passes 1. Raising one size past that lowers the other.
      </p>
      <dl style={{ ...facts, margin: 0 }}>
        <Fact label="|a1| + |a2|">{(m1 + m2).toFixed(2)}</Fact>
        <Fact label="Quantum |a1 + a2|²">{f3(q)}</Fact>
        <Fact label="Classical |a1|² + |a2|²">{f3(r.classical)}</Fact>
        <Fact label="Interference term">{f3(r.cross)}</Fact>
      </dl>
      <SettledReadout text={`Sizes ${m1.toFixed(2)} and ${m2.toFixed(2)}, phase ${phi} degrees: quantum ${f3(q)}, classical ${f3(r.classical)}.`} />
    </div>
  )
}

export default function ProbabilityLab({ lesson }) {
  const [mode, setMode] = useState('dist')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        <button type="button" aria-pressed={mode === 'dist'} onClick={() => setMode('dist')} style={pill(mode === 'dist')}>Distributions</button>
        <button type="button" aria-pressed={mode === 'paths'} onClick={() => setMode('paths')} style={pill(mode === 'paths')}>Two paths</button>
      </div>

      {mode === 'dist' ? <DistributionBench /> : <PathsBench />}
    </div>
  )
}
