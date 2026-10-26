import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  landauZenerProblem, ising3Problem, partitionProblem, searchProblem, spectrum, run, landauZener,
  LZ_COUPLING, LZ_WIDTH,
} from '../../lib/quantum/adiabatic.js'

/*
 * The adiabatic lab: one engine, four problems.
 *
 * Choose a problem (a two-level Landau-Zener sweep, the chapter's three-qubit
 * Ising instance, the four-qubit partitioning instance, or search over N
 * items), the run time T and the schedule (linear s = t/T, or adapted, with
 * ds/dt ∝ Δ(s)²). The lab draws the spectrum of H(s) in the subspace the
 * state can reach, the overlap of the evolving state with the instantaneous
 * ground state, and reports the final success probability, the minimum gap
 * and the time scale max |⟨1|dH/ds|0⟩| / Δ_min².
 *
 * Every number comes from lib/quantum/adiabatic.js, exact evolution by
 * fourth-order Runge-Kutta on the full state.
 */

const PROBLEMS = [
  { id: 'lz', label: 'Two-level sweep' },
  { id: 'ising', label: 'Ising, 3 qubits' },
  { id: 'partition', label: 'Partition, 4 qubits' },
  { id: 'search', label: 'Search' },
]
const SEARCH_N = [4, 16, 64, 256]
const TIMES = [1, 2, 5, 10, 20, 40, 80, 100, 200, 400, 800]
const SCHEDULES = [
  { id: 'linear', label: 'Linear' },
  { id: 'adapted', label: 'Gap-adapted' },
]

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

function makeProblem(id, N) {
  if (id === 'lz') return landauZenerProblem()
  if (id === 'ising') return ising3Problem()
  if (id === 'partition') return partitionProblem()
  return searchProblem(N)
}

const W = 320
const H = 170
const L = 36
const R = 10
const TOP = 10
const B = 26
const path = (pts, sx, sy) => pts.map(([a, b], i) => `${i ? 'L' : 'M'}${sx(a).toFixed(1)},${sy(b).toFixed(1)}`).join(' ')

function Plot({ sGrid, levels, overlaps }) {
  const lo = Math.min(...levels.flat())
  const hi = Math.max(...levels.flat())
  const pad = (hi - lo) * 0.05 || 1
  const sx = (s) => L + (W - L - R) * s
  const sy = (e) => H - B - ((H - TOP - B) * (e - lo + pad)) / (hi - lo + 2 * pad)
  const oy = (p) => 92 - 76 * p
  const n = levels[0].length
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ display: 'block', width: '100%', maxWidth: '30rem', margin: '0 auto' }}
        aria-label={`Spectrum of H(s): ${n} levels the state can reach, ground level coloured.`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border-strong)" />
        <line x1={L} y1={TOP} x2={L} y2={H - B} stroke="var(--border-strong)" />
        {[0, 0.5, 1].map((t) => <text key={t} x={sx(t)} y={H - B + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
        <text x={L - 4} y={sy(lo) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{lo < 0 ? `−${(-lo).toFixed(1)}` : lo.toFixed(1)}</text>
        <text x={L - 4} y={sy(hi) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{hi < 0 ? `−${(-hi).toFixed(1)}` : hi.toFixed(1)}</text>
        <text x={(L + W) / 2} y={H - 2} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">path s</text>
        {Array.from({ length: n }, (_, j) => (
          <path key={j} d={path(sGrid.map((s, k) => [s, levels[k][j]]), sx, sy)} fill="none"
            stroke={j === 0 ? 'var(--accent)' : 'var(--border-strong)'} strokeWidth={j === 0 ? 2 : 1} />
        ))}
      </svg>
      <svg viewBox={`0 0 ${W} 112`} role="img" style={{ display: 'block', width: '100%', maxWidth: '30rem', margin: '0 auto' }}
        aria-label={`Overlap of the state with the instantaneous ground state, ending at ${overlaps[overlaps.length - 1].toFixed(3)}.`}>
        <line x1={L} y1={92} x2={W - R} y2={92} stroke="var(--border-strong)" />
        <line x1={L} y1={16} x2={L} y2={92} stroke="var(--border-strong)" />
        <text x={L - 4} y={95} fontSize="9" textAnchor="end" fill="var(--text-muted)">0</text>
        <text x={L - 4} y={19} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
        <text x={L + 4} y={10} fontSize="9" fill="var(--text-muted)">overlap with the ground state of H(s)</text>
        <text x={(L + W) / 2} y={108} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">path s</text>
        <path d={path(sGrid.map((s, k) => [s, overlaps[k]]), sx, oy)} fill="none" stroke="var(--signal)" strokeWidth="2" />
      </svg>
    </>
  )
}

export default function AdiabaticLab({ lesson }) {
  const [problemId, setProblemId] = useState('lz')
  const [N, setN] = useState(64)
  const [ti, setTi] = useState(4)
  const [schedule, setSchedule] = useState('linear')
  const T = TIMES[ti]

  const problem = useMemo(() => makeProblem(problemId, N), [problemId, N])
  const points = problemId === 'search' ? 401 : 201
  const sp = useMemo(() => spectrum(problem, points), [problem, points])
  const result = useMemo(() => run(problem, T, schedule, points, sp), [problem, T, schedule, points, sp])
  const scale = Math.max(...sp.coupling) / (sp.minGap * sp.minGap)
  const lzFormula = problemId === 'lz' && schedule === 'linear' ? 1 - landauZener(LZ_COUPLING, LZ_WIDTH / T) : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the success before you press anything, then read it." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Problem" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Problem</span>
          {PROBLEMS.map((p) => (
            <button key={p.id} type="button" aria-pressed={problemId === p.id} onClick={() => setProblemId(p.id)} style={pill(problemId === p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        {problemId === 'search' && (
          <div role="group" aria-label="Number of items N" style={row}>
            <span className="section-eyebrow" style={{ minWidth: 80 }}>Items N</span>
            {SEARCH_N.map((n) => (
              <button key={n} type="button" aria-pressed={N === n} onClick={() => setN(n)} style={pill(N === n)}>N = {n}</button>
            ))}
          </div>
        )}
        <div role="group" aria-label="Schedule" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Schedule</span>
          {SCHEDULES.map((s) => (
            <button key={s.id} type="button" aria-pressed={schedule === s.id} onClick={() => setSchedule(s.id)} style={pill(schedule === s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
          <span style={{ minWidth: 110 }}>Run time T</span>
          <input type="range" min="0" max={TIMES.length - 1} step="1" value={ti} onChange={(e) => setTi(Number(e.target.value))}
            aria-label="Run time T" aria-valuetext={String(T)} style={{ flex: 1, accentColor: 'var(--accent)' }} />
          <span className="font-mono">{T}</span>
        </label>
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Plot sGrid={sp.s} levels={sp.levels} overlaps={result.overlaps} />
        <dl style={facts}>
          <Fact label="Success">{result.success.toFixed(3)}</Fact>
          <Fact label="Minimum gap">{sp.minGap.toFixed(4)}</Fact>
          <Fact label="Gap is smallest at s">{sp.sAtMin.toFixed(3)}</Fact>
          <Fact label="Time scale">{scale.toFixed(1)}</Fact>
          {lzFormula !== null && <Fact label="Landau-Zener formula">{lzFormula.toFixed(3)}</Fact>}
          {problemId === 'search' && <Fact label="1/√N">{(1 / Math.sqrt(N)).toFixed(4)}</Fact>}
        </dl>
        <SettledReadout text={`${PROBLEMS.find((p) => p.id === problemId).label}, T ${T}, ${schedule} schedule: success ${result.success.toFixed(3)}, minimum gap ${sp.minGap.toFixed(4)}.`} />
      </div>
    </div>
  )
}
