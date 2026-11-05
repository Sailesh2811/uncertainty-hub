import { useMemo, useState } from 'react'
import {
  coprimes,
  countingProbabilities,
  expectedPeaks,
  factorsFromOrder,
  multiplicativeOrder,
  periodFindingState,
  periodFromOutcome,
  sampleOutcome,
  successProbability,
  TARGETS,
} from '../../lib/quantum/shor.js'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

// Shor's algorithm, with the quantum part actually present.
//
// This lab used to compute a^x mod N in a loop, read the period off the list,
// and print the factors. Every number it showed was correct and none of them
// came from a quantum computer, so a reader could work the whole lab without
// meeting the algorithm.
//
// Now the chart is the marginal of a real two register statevector: an even
// superposition over exponents, a ladder of controlled modular
// multiplications, and an inverse quantum Fourier transform, all run by
// lib/quantum/shor.js. Shots are drawn from that distribution, and the period
// is recovered from the drawn integer by continued fractions rather than by
// looking at the sequence. That means the lab can fail the way the algorithm
// fails, which is the part worth showing.

const CHART_H = 160
const COUNTING_OPTIONS = [5, 6, 7, 8, 9]

function Distribution({ probs, peaks, last }) {
  const max = Math.max(...probs, 1e-12)
  const dense = probs.length > 64
  // With 512 outcomes, a 1px bar plus a 1px gap is 1023px: on a phone the
  // chart pushed the whole page sideways. Past 128 bars the gaps go, and the
  // chart scrolls inside its own box if it still does not fit.
  const gap = probs.length > 128 ? 0 : dense ? 1 : 2

  return (
    <div
      role="img"
      aria-label={`Distribution over ${probs.length} outcomes. Peaks at ${peaks.join(', ')}${last != null ? `; last shot read ${last}` : ''}.`}
      style={{ overflowX: 'auto' }}
    >
    <div style={{ display: 'flex', alignItems: 'flex-end', gap, height: CHART_H }}>
      {probs.map((p, k) => {
        const isPeak = peaks.includes(k)
        const isLast = k === last
        return (
          <div
            key={k}
            title={`outcome ${k}: ${(p * 100).toFixed(2)}%`}
            style={{
              flex: 1,
              minWidth: 1,
              height: `${Math.max((p / max) * 100, 0.6)}%`,
              // The last shot is a measured outcome, so it takes --signal.
              background: isLast
                ? 'var(--signal)'
                : isPeak ? 'var(--accent)' : 'var(--meter-track)',
              border: isLast ? '1px solid var(--signal)' : 'none',
              borderRadius: '2px 2px 0 0',
              transition: 'height 0.25s ease',
            }}
          />
        )
      })}
    </div>
    </div>
  )
}

function Stat({ label, value, tone }) {
  return (
    <div>
      <span className="section-eyebrow" style={{ display: 'block', marginBottom: 4 }}>{label}</span>
      <span
        className="font-mono"
        style={{
          fontSize: 15,
          color: tone === 'good' ? 'var(--accent-strong)'
            : tone === 'bad' ? 'var(--danger)' : 'var(--text-primary)',
        }}
      >
        {value}
      </span>
    </div>
  )
}

function Choice({ label, options, value, onPick, format = (v) => v }) {
  return (
    <div role="group" aria-label={label} style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onPick(option)}
          style={{
            padding: '5px 12px',
            borderRadius: 8,
            cursor: 'pointer',
            fontFamily: 'var(--font-mono)',
            fontSize: 13,
            border: `1px solid ${option === value ? 'var(--accent)' : 'var(--border)'}`,
            background: option === value ? 'var(--surface-muted)' : 'var(--surface-soft)',
            color: option === value ? 'var(--accent-strong)' : 'var(--text-secondary)',
          }}
        >
          {format(option)}
        </button>
      ))}
    </div>
  )
}

const REASON_TEXT = {
  ok: 'Factors found.',
  'odd-order': 'The period came back odd, so there is no a to the r/2 to work with. This base cannot factor N, however many shots you take.',
  'minus-one': 'a to the r/2 is minus one mod N, so both gcds are trivial. This base cannot factor N either.',
  trivial: 'Both gcds came back trivial. Pick another base.',
  'no-order': 'The outcome carried no usable fraction. This is the quantum part failing, and it costs one more shot.',
}

export default function ShorLab({ lesson, simulation }) {
  // The lesson JSON may name its own starting point; Reset returns to it.
  const defaults = { N: simulation?.N ?? 21, a: simulation?.a ?? 2, n: simulation?.counting ?? 9 }
  const [N, setN] = useState(defaults.N)
  const [a, setA] = useState(defaults.a)
  const [n, setN_] = useState(defaults.n)
  const [after, setAfter] = useState(true)
  const [log, setLog] = useState([])

  const bases = coprimes(N)
  const base = bases.includes(a) ? a : bases[0]

  const probs = useMemo(
    () => Array.from(countingProbabilities(periodFindingState(N, base, n))),
    [N, base, n],
  )
  const flat = useMemo(
    () => Array.from(countingProbabilities(periodFindingState(N, base, n, { throughQft: false }))),
    [N, base, n],
  )
  const rate = useMemo(() => successProbability(N, base, n), [N, base, n])

  const order = multiplicativeOrder(base, N)
  const peaks = expectedPeaks(n, order)
  const last = log[0]?.k ?? null
  const wins = log.filter((row) => row.factors).length

  const shoot = (count) => {
    const drawn = []
    for (let i = 0; i < count; i += 1) {
      const k = sampleOutcome(probs)
      const { r, from } = periodFromOutcome(k, n, base, N)
      const { factors, reason } = factorsFromOrder(N, base, r)
      drawn.push({ k, r, from, factors, reason: r ? reason : 'no-order' })
    }
    setLog((old) => [...drawn.reverse(), ...old].slice(0, 12))
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="soft-panel p-4 md:p-5">
        <div className="section-heading" style={{ marginBottom: 10 }}>
          <p className="section-eyebrow">Shor's Algorithm</p>
          <h3 className="section-title">Period finding, and the arithmetic around it</h3>
        </div>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.7 }}>
          The chart is the real measurement distribution of the counting register, taken from a
          two register simulation: superposition over exponents, controlled modular multiplication,
          then the inverse quantum Fourier transform. Each shot draws one outcome from it. The
          period is recovered from that outcome by continued fractions, and the factors follow by
          greatest common divisor, both classically.
        </p>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Watch which failures more shots can fix, and which ones need a different base."
      />

      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20 }}>
          <div>
            <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>Number N</span>
            <Choice
              label="Number N"
              options={TARGETS}
              value={N}
              onPick={(value) => { setN(value); setA(coprimes(value)[0]); setLog([]) }}
            />
          </div>
          <div>
            <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>Base a</span>
            <Choice label="Base a" options={bases} value={base} onPick={(value) => { setA(value); setLog([]) }} />
          </div>
          <div>
            <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>Counting qubits</span>
            <Choice
              label="Counting qubits"
              options={COUNTING_OPTIONS}
              value={n}
              onPick={(value) => { setN_(value); setLog([]) }}
            />
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginTop: 14 }}>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Try: with N = 21, take twenty shots at base 2, then switch to base 4, where the success rate per shot is 0%.
          </p>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => { setN(defaults.N); setA(defaults.a); setN_(defaults.n); setAfter(true); setLog([]) }}
            disabled={N === defaults.N && base === defaults.a && n === defaults.n && after && !log.length}
          >
            Reset
          </button>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <span className="section-eyebrow">
            {after ? 'Counting register after the inverse QFT' : 'Counting register before the transform'}
          </span>
          <Choice
            label="Show the counting register"
            options={['before', 'after']}
            value={after ? 'after' : 'before'}
            onPick={(value) => setAfter(value === 'after')}
          />
        </div>

        <Distribution probs={after ? probs : flat} peaks={after ? peaks : []} last={after ? last : null} />

        <p style={{ margin: '10px 0 0', color: 'var(--text-muted)', fontSize: 12.5, lineHeight: 1.6 }}>
          {after
            ? `Outcome 0 on the left, ${2 ** n - 1} on the right. The peaks sit at multiples of 2^n divided by r, which here is ${(2 ** n / order).toFixed(2)}.`
            : 'Exactly flat, at every setting. The period is in the register and no measurement of it can see the period until the transform runs.'}
        </p>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <button type="button" className="btn-primary" onClick={() => shoot(1)}>Take one shot</button>
          <button type="button" className="btn-secondary" onClick={() => shoot(20)}>Take twenty shots</button>
          <button type="button" className="btn-quiet" onClick={() => setLog([])} disabled={!log.length}>
            Clear
          </button>
        </div>
        <SettledReadout
          text={log.length === 0
            ? ''
            : `${log.length} ${log.length === 1 ? 'shot' : 'shots'} shown, ${wins} successful. Last shot k ${log[0].k}: ${log[0].factors
              ? `${N} = ${log[0].factors[0]} times ${log[0].factors[1]}.`
              : REASON_TEXT[log[0].reason]}`}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, marginBottom: 14 }}>
          <Stat label="True order r" value={order} tone="good" />
          <Stat
            label="Success rate per shot"
            value={`${(rate.factor * 100).toFixed(1)}%`}
            tone={rate.factor > 0 ? 'good' : 'bad'}
          />
          <Stat label="Shots shown" value={log.length} />
          <Stat label="Of those, successful" value={wins} tone={wins ? 'good' : undefined} />
        </div>

        {log.length === 0 && (
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.7 }}>
            Take a shot. Each one draws a single integer from the distribution above, and that
            integer is everything the quantum computer returns.
          </p>
        )}

        {log.length > 0 && (
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {log.map((row, i) => (
              <li
                key={`${row.k}-${i}`}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'auto auto 1fr',
                  gap: 12,
                  alignItems: 'baseline',
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  borderLeft: `3px solid ${row.factors ? 'var(--accent)' : 'var(--danger)'}`,
                  background: 'var(--surface-soft)',
                  fontSize: 12.5,
                }}
              >
                <span className="font-mono" style={{ color: 'var(--text-primary)' }}>k = {row.k}</span>
                <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                  {row.r ? `r = ${row.r}` : 'no period'}
                </span>
                <span style={{ color: row.factors ? 'var(--accent-strong)' : 'var(--text-muted)', lineHeight: 1.6 }}>
                  {row.factors
                    ? `${N} = ${row.factors[0]} times ${row.factors[1]}. ${row.from ? `The convergent used was ${row.from.p} over ${row.from.q}.` : ''}`
                    : REASON_TEXT[row.reason]}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}
