import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  bits, simonRun, simonExpectedRuns, classicalSearch, expectedCollisionQueries, bvProbabilities, bvClassical,
  seededRng,
} from '../../lib/quantum/queryComplexity.js'

/*
 * The query lab: count oracle calls for Simon's problem and for
 * Bernstein-Vazirani.
 *
 * Simon mode: choose n (2 to 5), a hidden s ≠ 0 and a seed. Each shot is one
 * run of Simon's circuit, sampled from the exact output distribution: one
 * query, one outcome z with z·s = 0. The equations are reduced over GF(2) as
 * they arrive, and the candidates for s shrink until one is left. A seeded
 * classical collision search on the same function races it.
 *
 * BV mode: one quantum query reads s; the classical strategy needs n.
 *
 * Every number comes from lib/quantum/queryComplexity.js. The same seed
 * always gives the same runs, which is what lets the guided experiments
 * quote them.
 */

const DEFAULT_S = { 2: 0b11, 3: 0b110, 4: 0b1011, 5: 0b10110 }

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }

export default function QueryLab({ lesson }) {
  const [mode, setMode] = useState('simon')
  const [n, setN] = useState(3)
  const [s, setS] = useState(DEFAULT_S[3])
  const [seed, setSeed] = useState(1)
  const [shown, setShown] = useState(0)
  const [classical, setClassical] = useState(false)
  const [bvRan, setBvRan] = useState(false)

  const clearRuns = () => { setShown(0); setClassical(false); setBvRan(false) }
  const chooseN = (k) => { setN(k); setS(DEFAULT_S[k]); clearRuns() }
  const flip = (i) => {
    const next = s ^ (1 << (n - 1 - i))
    if (mode === 'simon' && next === 0) return
    setS(next)
    clearRuns()
  }
  const randomS = () => {
    const rng = seededRng(seed * 7919 + n)
    setS(1 + Math.floor(rng() * (2 ** n - 1)))
    clearRuns()
  }
  const chooseMode = (m) => {
    setMode(m)
    if (m === 'simon' && s === 0) setS(DEFAULT_S[n])
    clearRuns()
  }

  const sLabel = bits(s, n)
  const run = mode === 'simon' && s !== 0 ? simonRun(n, s, seed) : null
  const steps = run ? run.steps.slice(0, shown) : []
  const last = steps[steps.length - 1]
  const candidates = last ? last.candidates.length : 2 ** n - 1
  const solved = last && last.candidates.length === 1 ? bits(last.candidates[0], n) : null
  const search = run && classical ? classicalSearch(n, s, seed) : null

  const bvP = mode === 'bv' ? bvProbabilities(n, s) : null
  const bvMeasured = bvP ? bvP.findIndex((p) => p > 0.5) : -1
  const bvC = mode === 'bv' ? bvClassical(n, s) : null

  const summary = mode === 'simon'
    ? `Simon, ${n} bits, s ${sLabel}, seed ${seed}: ${shown} queries, ${candidates} candidates left${solved ? `, solved s ${solved}` : ''}.`
    : `Bernstein-Vazirani, ${n} bits, s ${sLabel}: one quantum query${bvRan ? ` reads ${bits(bvMeasured, n)}` : ''}, ${n} classical queries.`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the count before you press a button, then read it." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Problem" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Problem</span>
          <button type="button" aria-pressed={mode === 'simon'} onClick={() => chooseMode('simon')} style={pill(mode === 'simon')}>Simon</button>
          <button type="button" aria-pressed={mode === 'bv'} onClick={() => chooseMode('bv')} style={pill(mode === 'bv')}>Bernstein-Vazirani</button>
        </div>
        <div role="group" aria-label="Number of bits" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Bits n</span>
          {[2, 3, 4, 5].map((k) => (
            <button key={k} type="button" aria-pressed={n === k} onClick={() => chooseN(k)} style={pill(n === k)}>{k}</button>
          ))}
        </div>
        <div role="group" aria-label="Hidden string s" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Hidden s</span>
          {sLabel.split('').map((c, i) => (
            <button key={i} type="button" aria-pressed={c === '1'} aria-label={`Bit ${i + 1} of s`} onClick={() => flip(i)} style={pill(c === '1')}>{c}</button>
          ))}
          <button type="button" className="btn-secondary btn-sm" onClick={randomS}>Random s</button>
        </div>
        {mode === 'simon' && (
          <div style={row}>
            <span className="section-eyebrow" style={{ minWidth: 80 }}>Seed</span>
            <span className="font-mono" aria-label="Seed">{seed}</span>
            <button type="button" className="btn-secondary btn-sm" onClick={() => { setSeed((x) => x + 1); clearRuns() }}>Next seed</button>
            <button type="button" className="btn-secondary btn-sm" onClick={() => { setSeed(1); clearRuns() }}>Seed 1</button>
          </div>
        )}
      </div>

      {mode === 'simon' && run && (
        <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={row}>
            <button type="button" className="btn-secondary btn-sm" disabled={!!solved} onClick={() => setShown((k) => Math.min(k + 1, run.steps.length))}>Run one shot</button>
            <button type="button" className="btn-secondary btn-sm" disabled={!!solved} onClick={() => setShown(run.steps.length)}>Run until solved</button>
            <button type="button" className="btn-secondary btn-sm" onClick={() => setClassical(true)}>Run classical search</button>
            <button type="button" className="btn-secondary btn-sm" onClick={clearRuns}>Reset runs</button>
          </div>

          <div>
            <p className="section-eyebrow" style={{ margin: '0 0 6px' }}>Outcomes z, each an equation z·s = 0</p>
            <ol className="font-mono" style={{ margin: 0, paddingLeft: 24, fontSize: 13, minHeight: 24 }} aria-label="Outcomes">
              {steps.map((st, i) => (
                <li key={i} style={{ color: st.fresh ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                  {bits(st.z, n)} {st.fresh ? '(new equation)' : '(adds nothing)'}, {st.candidates.length} left
                </li>
              ))}
            </ol>
          </div>

          <dl style={facts}>
            <Fact label="Queries used">{shown}</Fact>
            <Fact label="Independent equations">{last ? last.rank : 0} of {n - 1}</Fact>
            <Fact label="Candidates left">{candidates}</Fact>
            <Fact label="Solved s">{solved || 'not yet'}</Fact>
            <Fact label="Expected quantum queries">{simonExpectedRuns(n).toFixed(3)}</Fact>
            <Fact label="Classical search queries">{search ? String(search.queries) : 'not yet'}</Fact>
            <Fact label="Classical pair found">{search && search.pair ? `${bits(search.pair[0], n)}, ${bits(search.pair[1], n)}` : 'not yet'}</Fact>
            <Fact label="Expected classical queries">{expectedCollisionQueries(n).toFixed(3)}</Fact>
          </dl>
          <SettledReadout text={summary} />
        </div>
      )}

      {mode === 'bv' && (
        <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={row}>
            <button type="button" className="btn-secondary btn-sm" onClick={() => setBvRan(true)}>Run the quantum query</button>
          </div>
          <dl style={facts}>
            <Fact label="Quantum queries">1</Fact>
            <Fact label="Measured">{bvRan ? `${bits(bvMeasured, n)} (probability ${bvP[bvMeasured].toFixed(3)})` : 'not yet'}</Fact>
            <Fact label="Classical queries">{bvC.queries.length}</Fact>
            <Fact label="Classical answers">{bvC.queries.map((q) => `f(${bits(q.x, n)}) = ${q.fx}`).join(', ')}</Fact>
          </dl>
          <SettledReadout text={summary} />
        </div>
      )}
    </div>
  )
}
