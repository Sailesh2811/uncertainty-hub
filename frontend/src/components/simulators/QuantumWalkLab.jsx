import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  jacobiEigen,
  pathGraph,
  ctqwEvolver,
  searchHamiltonian,
  uniformVector,
  searchHittingTime,
} from '../../lib/quantum/quantumWalk.js'

/*
 * The quantum walks lab, in the three constructions the chapter teaches.
 *
 *  - Coined: the discrete Hadamard walk on a line, from a chosen starting coin
 *    state, against the classical binomial walk.
 *  - Continuous: e^{-iAt} on a path graph, with no coin, against the
 *    classical continuous-time random walk on the same graph. Both are read
 *    off one diagonalisation of A, because the classical generator here is
 *    2I - A (every node of the path has two neighbours except the ends, which
 *    the time range never reaches), so e^{-(2I - A)t} shares A's eigenvectors.
 *  - Search: the Childs-Goldstone Hamiltonian on the complete graph, from
 *    the uniform superposition, against the classical n - 1 hitting time.
 *
 * Every number comes from lib/quantum/quantumWalk.js, the module the chapter
 * figures run, so the lab and the chapter cannot disagree.
 */
const cx = (re, im = 0) => ({ re, im })
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im)
const cscale = (a, s) => cx(a.re * s, a.im * s)
const cabs2 = (a) => a.re * a.re + a.im * a.im

const MAX = 40 // half-width of the line
const DEFAULT_STEPS = 25
const T_MAX = 16 // continuous time: the quantum front moves at speed 2, so it stays clear of the ends
const DEFAULT_T = 8
const SEARCH_SIZES = [8, 16, 32]

const COINS = {
  zero: { label: '|0⟩', name: 'coin 0', amp: [cx(1), cx(0)] },
  one: { label: '|1⟩', name: 'coin 1', amp: [cx(0), cx(1)] },
  sym: { label: '(|0⟩ + i|1⟩)/√2', name: 'the symmetric coin', amp: [cx(1 / Math.SQRT2), cx(0, 1 / Math.SQRT2)] },
}

const MODES = [
  { key: 'coined', label: 'Coined walk' },
  { key: 'continuous', label: 'Continuous time' },
  { key: 'search', label: 'Search' },
]

function simulateCoined(steps, coin) {
  // amp[coin][pos], pos index 0..2*MAX, center = MAX
  const size = 2 * MAX + 1
  let amp = [new Array(size).fill(null).map(() => cx(0)), new Array(size).fill(null).map(() => cx(0))]
  amp[0][MAX] = COINS[coin].amp[0]
  amp[1][MAX] = COINS[coin].amp[1]

  for (let s = 0; s < steps; s += 1) {
    const next = [new Array(size).fill(null).map(() => cx(0)), new Array(size).fill(null).map(() => cx(0))]
    for (let p = 0; p < size; p += 1) {
      const a0 = amp[0][p], a1 = amp[1][p]
      if (cabs2(a0) < 1e-18 && cabs2(a1) < 1e-18) continue
      // Hadamard coin
      const c0 = cscale(cadd(a0, a1), 1 / Math.SQRT2)
      const c1 = cscale(cadd(a0, cscale(a1, -1)), 1 / Math.SQRT2)
      // shift: coin 0 moves left, coin 1 moves right
      if (p - 1 >= 0) next[0][p - 1] = cadd(next[0][p - 1], c0)
      if (p + 1 < size) next[1][p + 1] = cadd(next[1][p + 1], c1)
    }
    amp = next
  }

  const dist = new Array(size).fill(0)
  for (let p = 0; p < size; p += 1) dist[p] = cabs2(amp[0][p]) + cabs2(amp[1][p])
  return dist
}

// Classical binomial random walk distribution after a number of steps.
function classicalCoined(steps) {
  const size = 2 * MAX + 1
  const dist = new Array(size).fill(0)
  let logC = 0
  for (let k = 0; k <= steps; k += 1) {
    if (k > 0) logC += Math.log((steps - k + 1) / k)
    const prob = Math.exp(logC - steps * Math.log(2))
    const pos = MAX + (2 * k - steps)
    if (pos >= 0 && pos < size) dist[pos] += prob
  }
  return dist
}

// One diagonalisation of the path's adjacency matrix, shared by both
// continuous-time walks and built the first time the mode is opened.
let pathCache = null
function pathWalks() {
  if (pathCache) return pathCache
  const size = 2 * MAX + 1
  const A = pathGraph(size)
  const start = Array.from({ length: size }, (_, i) => (i === MAX ? 1 : 0))
  const { values, vectors } = jacobiEigen(A)
  const coeffs = values.map((_, k) => vectors[MAX][k])
  pathCache = {
    quantum: ctqwEvolver(A, start),
    classical(t) {
      // e^{-(2I - A)t} applied to the start node, written as a spectral sum.
      const p = new Array(size).fill(0)
      for (let k = 0; k < size; k += 1) {
        const w = Math.exp((values[k] - 2) * t) * coeffs[k]
        for (let j = 0; j < size; j += 1) p[j] += w * vectors[j][k]
      }
      return p.map((x) => Math.max(0, x))
    },
  }
  return pathCache
}

const searchCache = new Map()
function searchWalk(n) {
  if (!searchCache.has(n)) {
    searchCache.set(n, {
      evolver: ctqwEvolver(searchHamiltonian(n, 0), uniformVector(n)),
      peak: searchHittingTime(n),
      horizon: 2.2 * Math.PI * Math.sqrt(n),
    })
  }
  return searchCache.get(n)
}

function stdOf(view, key) {
  const mean = view.reduce((s, v) => s + v.pos * v[key], 0)
  const sq = view.reduce((s, v) => s + v.pos * v.pos * v[key], 0)
  return Math.sqrt(Math.max(0, sq - mean * mean))
}

const pill = (active) => ({
  padding: '6px 12px', borderRadius: 9, cursor: 'pointer',
  fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13,
  border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
  background: active ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
  color: active ? 'var(--accent-strong)' : 'var(--text-secondary)',
})

const INTRO = {
  coined: 'A Hadamard coin walk on a line. Each step applies H to the coin qubit, then shifts the position left on coin |0⟩ and right on coin |1⟩. The faint bars are a classical walk with a fair coin. Pick the starting coin state and slide the number of steps.',
  continuous: 'A continuous-time walk on a path of 81 nodes, with no coin. The evolution is U(t) = e^(-iAt), where A is the path graph\'s adjacency matrix. The faint bars are the classical continuous-time random walk on the same path. Slide the time t.',
  search: 'A continuous-time search on the complete graph of n nodes. The Hamiltonian is H = -A/n - |m⟩⟨m|, the walk starts in the uniform superposition, and node 0 is the marked node m. Slide the time t and watch the probability on the marked node.',
}

function Bars({ view, maxP, markedPos = null }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 200 }}>
      {view.map(v => (
        <div key={v.pos} style={{ flex: 1, position: 'relative', height: '100%', display: 'flex', alignItems: 'flex-end', minWidth: 0 }}>
          {v.c != null && (
            <div style={{
              position: 'absolute', bottom: 0, left: '15%', right: '15%',
              height: `${(v.c / maxP) * 100}%`, background: 'color-mix(in srgb, var(--text-muted) 45%, transparent)', borderRadius: '2px 2px 0 0',
            }} />
          )}
          <div style={{
            position: 'relative', width: '70%', marginLeft: '15%',
            height: `${(v.q / maxP) * 100}%`, minHeight: v.q > 1e-4 ? 1 : 0,
            background: v.pos === markedPos ? 'var(--signal)' : 'var(--accent)', borderRadius: '2px 2px 0 0', opacity: 0.85,
          }} />
        </div>
      ))}
    </div>
  )
}

function Legend({ classicalLabel, marked }) {
  const chip = (bg) => ({ width: 12, height: 12, borderRadius: 3, background: bg })
  const item = { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }
  return (
    <div style={{ display: 'flex', gap: 16, marginBottom: 12, flexWrap: 'wrap' }}>
      <span style={item}><span style={chip('var(--accent)')} /> Quantum walk</span>
      {marked && <span style={item}><span style={chip('var(--signal)')} /> Marked node</span>}
      {classicalLabel && (
        <span style={item}><span style={chip('color-mix(in srgb, var(--text-muted) 60%, transparent)')} /> {classicalLabel}</span>
      )}
    </div>
  )
}

function Slider({ label, value, shown, min, max, step, onChange, valuetext, onReset, resetDisabled }) {
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8, gap: 8 }}>
        <span className="section-eyebrow">{label}</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{shown}</span>
          <button type="button" className="btn-secondary btn-sm" onClick={onReset} disabled={resetDisabled}>Reset</button>
        </span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={valuetext}
        style={{ width: '100%', accentColor: 'var(--accent)' }} />
    </>
  )
}

export default function QuantumWalkLab({ lesson }) {
  const [mode, setMode] = useState('coined')
  const [coin, setCoin] = useState('zero')
  const [steps, setSteps] = useState(DEFAULT_STEPS)
  const [t, setT] = useState(DEFAULT_T)
  const [n, setN] = useState(16)
  const [searchFrac, setSearchFrac] = useState(0)

  const lineView = useMemo(() => {
    if (mode === 'search') return null
    let q, c, reach
    if (mode === 'coined') {
      q = simulateCoined(steps, coin)
      c = classicalCoined(steps)
      reach = steps + 1
    } else {
      const walks = pathWalks()
      q = walks.quantum(t).map(cabs2)
      c = walks.classical(t)
      reach = Math.min(MAX, Math.ceil(2 * t + 4))
    }
    const view = []
    for (let p = Math.max(0, MAX - reach); p <= Math.min(2 * MAX, MAX + reach); p += 1) {
      view.push({ pos: p - MAX, q: q[p], c: c[p] })
    }
    return view
  }, [mode, steps, coin, t])

  const search = mode === 'search' ? searchWalk(n) : null
  const searchT = search ? searchFrac * search.horizon : 0
  const searchView = useMemo(() => {
    if (!search) return null
    return search.evolver(searchT).map((a, i) => ({ pos: i, q: cabs2(a), c: null }))
  }, [search, searchT])

  const view = lineView || searchView
  const maxP = mode === 'search' ? 1 : Math.max(...view.map(v => Math.max(v.q, v.c)), 1e-9)

  let readout
  let spoken
  if (mode === 'search') {
    const pMarked = view[0].q
    readout = (
      <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: '12px 0 0', fontSize: 13 }}>
        <div><dt style={{ color: 'var(--text-muted)' }}>P(marked) at t = {searchT.toFixed(2)}</dt><dd className="font-mono" style={{ margin: 0 }}>{(pMarked * 100).toFixed(1)} percent</dd></div>
        <div><dt style={{ color: 'var(--text-muted)' }}>First peak</dt><dd className="font-mono" style={{ margin: 0 }}>{(search.peak.quantumProb * 100).toFixed(1)} percent at t = {search.peak.quantumTime.toFixed(2)}</dd></div>
        <div><dt style={{ color: 'var(--text-muted)' }}>Classical walk, expected steps</dt><dd className="font-mono" style={{ margin: 0 }}>n - 1 = {n - 1}</dd></div>
      </dl>
    )
    spoken = `n ${n}, time ${searchT.toFixed(2)}: probability on the marked node ${(pMarked * 100).toFixed(1)} percent. The first peak is ${(search.peak.quantumProb * 100).toFixed(1)} percent at time ${search.peak.quantumTime.toFixed(2)}.`
  } else {
    const qStd = stdOf(view, 'q')
    const cStd = stdOf(view, 'c')
    const quantumPeak = view.reduce((best, v) => (v.q > best.q ? v : best), view[0])
    const classicalPeak = view.reduce((best, v) => (v.c > best.c ? v : best), view[0])
    const when = mode === 'coined' ? `After ${steps} steps` : `At t = ${t}`
    readout = (
      <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: '12px 0 0', fontSize: 13 }}>
        <div><dt style={{ color: 'var(--text-muted)' }}>Quantum standard deviation</dt><dd className="font-mono" style={{ margin: 0 }}>{qStd.toFixed(2)}</dd></div>
        <div><dt style={{ color: 'var(--text-muted)' }}>Classical standard deviation</dt><dd className="font-mono" style={{ margin: 0 }}>{cStd.toFixed(2)}</dd></div>
        <div><dt style={{ color: 'var(--text-muted)' }}>Tallest quantum bar</dt><dd className="font-mono" style={{ margin: 0 }}>position {quantumPeak.pos}</dd></div>
      </dl>
    )
    spoken = `${when}: quantum standard deviation ${qStd.toFixed(2)}, classical ${cStd.toFixed(2)}. The quantum walk's tallest bar is at position ${quantumPeak.pos} with probability ${(quantumPeak.q * 100).toFixed(1)} percent; the classical walk's is at position ${classicalPeak.pos} with ${(classicalPeak.c * 100).toFixed(1)} percent.`
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Each experiment names the mode it uses. Move the slider slowly and compare the two sets of bars at each stop." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Walk" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {MODES.map(m => (
            <button key={m.key} type="button" aria-pressed={mode === m.key} onClick={() => setMode(m.key)} style={pill(mode === m.key)}>
              {m.label}
            </button>
          ))}
        </div>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
          {INTRO[mode]}
        </p>
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {mode === 'coined' && (
          <>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="section-eyebrow" id="qw-coin-label">Starting coin</span>
              <div role="group" aria-labelledby="qw-coin-label" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {Object.entries(COINS).map(([key, c]) => (
                  <button key={key} type="button" aria-pressed={coin === key} onClick={() => setCoin(key)} style={pill(coin === key)}>
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Slider
                label="Steps" value={steps} shown={steps} min={1} max={MAX} step={1}
                onChange={setSteps} valuetext={`${steps} steps`}
                onReset={() => setSteps(DEFAULT_STEPS)} resetDisabled={steps === DEFAULT_STEPS}
              />
            </div>
          </>
        )}
        {mode === 'continuous' && (
          <Slider
            label="Time t" value={t} shown={t.toFixed(1)} min={0} max={T_MAX} step={0.5}
            onChange={setT} valuetext={`t ${t}`}
            onReset={() => setT(DEFAULT_T)} resetDisabled={t === DEFAULT_T}
          />
        )}
        {mode === 'search' && (
          <>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="section-eyebrow" id="qw-size-label">Graph size</span>
              <div role="group" aria-labelledby="qw-size-label" style={{ display: 'flex', gap: 6 }}>
                {SEARCH_SIZES.map(size => (
                  <button key={size} type="button" aria-pressed={n === size} onClick={() => setN(size)} style={pill(n === size)}>
                    n = {size}
                  </button>
                ))}
              </div>
            </div>
            <Slider
              label="Time t" value={searchFrac} shown={searchT.toFixed(2)} min={0} max={1} step={0.005}
              onChange={setSearchFrac} valuetext={`t ${searchT.toFixed(2)}`}
              onReset={() => setSearchFrac(0)} resetDisabled={searchFrac === 0}
            />
          </>
        )}
      </div>

      <div className="soft-panel p-4 md:p-5">
        <Legend
          classicalLabel={mode === 'coined' ? 'Classical walk' : mode === 'continuous' ? 'Classical continuous-time walk' : null}
          marked={mode === 'search'}
        />
        <Bars view={view} maxP={maxP} markedPos={mode === 'search' ? 0 : null} />
        <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
          {mode === 'search'
            ? `node 0 (marked) to node ${n - 1}, bar height is probability on a scale of 0 to 1`
            : `position relative to start (${view[0].pos} to +${view[view.length - 1].pos})`}
        </p>
        {readout}
        <SettledReadout text={spoken} />
      </div>
    </div>
  )
}
