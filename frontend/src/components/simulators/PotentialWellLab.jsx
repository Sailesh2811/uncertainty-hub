import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { sci } from '../chapters/figures/opShared.js'
import {
  wellEnergy, finiteWellStates, outsideProbability, solveGrid, barrierWave, barrierT, barrierTThick, kappaOf,
} from '../../lib/qm/potentials1d.js'

/*
 * The potential well lab: the Potentials in One Dimension lesson in one bench.
 *
 * Wells mode: an infinite or finite square well of chosen width L and depth
 * V0 for an electron. The energies and states come from the finite-difference
 * solver (lib/qm/potentials1d.js, solveGrid), with the exact energies beside
 * them; the finite well's exact energies come from its matching conditions.
 * Energies are measured from the bottom of the well.
 *
 * Barrier mode: an electron of energy E meets a barrier of height V0 and
 * width w. |ψ|² across it, T against E, and the exact and thick-barrier T.
 */

const GRID_INF = 200
const GRID_FIN = 1000
// The finite well sits in a computing box padded by at least 1.5 nm and five
// decay lengths of its longest tail, so the box wall does not squeeze a state.
const padFor = (states) => Math.max(1.5, 5 * Math.max(...states.map((s) => s.depth)))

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

function Dial({ label, value, min, max, step, onChange, aria, digits = 1 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={value.toFixed(digits)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 44, textAlign: 'right' }}>{value.toFixed(digits)}</span>
    </label>
  )
}

/** Solve the chosen well: exact and grid energies, and the grid states. */
function solveWell({ shape, L, V0 }) {
  if (shape === 'infinite') {
    const grid = solveGrid(() => 0, 0, L, GRID_INF, 4)
    return {
      x0: 0,
      x1: L,
      top: null,
      levels: grid.map((g, i) => ({ n: i + 1, exact: wellEnergy(i + 1, L), grid: g.E, xs: g.xs, psi: g.psi })),
    }
  }
  const a = L / 2
  const exact = finiteWellStates(V0, a)
  const pad = padFor(exact)
  const grid = solveGrid((x) => (Math.abs(x) < a ? 0 : V0), -a - pad, a + pad, GRID_FIN, exact.length + 1)
  return {
    pad,
    x0: -a - pad,
    x1: a + pad,
    top: V0,
    exactStates: exact,
    levels: exact.map((st, i) => ({ n: i + 1, exact: st.E, grid: grid[i].E, xs: grid[i].xs, psi: grid[i].psi })),
  }
}

function WellPlot({ shape, L, V0, sol, chosen }) {
  const W = 320
  const H = 180
  const P = 26
  const eTop = shape === 'infinite' ? sol.levels[3].exact * 1.15 : V0 * 1.25
  const sx = (x) => P + ((W - P - 8) * (x - sol.x0)) / (sol.x1 - sol.x0)
  const sy = (e) => H - 18 - ((H - 30) * e) / eTop
  const lv = sol.levels[chosen]
  const peak = Math.max(...lv.psi.map(Math.abs)) || 1
  const amp = shape === 'infinite' ? (sy(0) - sy(sol.levels[0].exact)) * 0.8 : (sy(0) - sy(V0)) * 0.3
  const a = L / 2
  const wall = shape === 'infinite'
    ? `M ${sx(0)} 8 L ${sx(0)} ${sy(0)} L ${sx(L)} ${sy(0)} L ${sx(L)} 8`
    : `M ${sx(sol.x0)} ${sy(V0)} L ${sx(-a)} ${sy(V0)} L ${sx(-a)} ${sy(0)} L ${sx(a)} ${sy(0)} L ${sx(a)} ${sy(V0)} L ${sx(sol.x1)} ${sy(V0)}`
  const curve = lv.xs.map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${(sy(lv.exact) - (amp * lv.psi[i]) / peak).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '28rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`${shape === 'infinite' ? 'Infinite' : 'Finite'} well, ${sol.levels.length} levels shown, state ${chosen + 1} drawn at ${lv.exact.toFixed(3)} electronvolts.`}>
      <path d={wall} fill="none" stroke="var(--text-secondary)" strokeWidth="2" />
      {sol.levels.map((l, i) => (
        <g key={l.n}>
          <line x1={sx(shape === 'infinite' ? 0 : -a)} y1={sy(l.exact)} x2={sx(shape === 'infinite' ? L : a)} y2={sy(l.exact)}
            stroke={i === chosen ? 'var(--accent)' : 'var(--border-strong)'} strokeDasharray="3 3" />
          <text x={W - 6} y={sy(l.exact) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{l.exact.toFixed(3)}</text>
        </g>
      ))}
      <path d={curve} fill="none" stroke="var(--signal)" strokeWidth="2" />
      <text x={P} y={H - 4} fontSize="9" fill="var(--text-muted)">x from {sol.x0.toFixed(2)} to {sol.x1.toFixed(2)} nm, energies in eV</text>
    </svg>
  )
}

function WellBench() {
  const [shape, setShape] = useState('infinite')
  const [L, setL] = useState(1)
  const [V0, setV0] = useState(1)
  const [n, setN] = useState(1)
  const sol = useMemo(() => solveWell({ shape, L, V0 }), [shape, L, V0])
  const chosen = Math.min(n, sol.levels.length) - 1
  const lv = sol.levels[chosen]
  const st = shape === 'finite' ? sol.exactStates[chosen] : null

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <div role="group" aria-label="Well" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 90 }}>Well</span>
          {[['infinite', 'Infinite'], ['finite', 'Finite']].map(([k, l]) => (
            <button key={k} type="button" aria-pressed={shape === k} onClick={() => setShape(k)} style={pill(shape === k)}>{l}</button>
          ))}
        </div>
        <Dial label="Width L (nm)" value={L} min={0.5} max={3} step={0.1} onChange={setL} aria="Well width L in nanometres" />
        {shape === 'finite' && (
          <Dial label="Depth V0 (eV)" value={V0} min={0.1} max={10} step={0.1} onChange={setV0} aria="Well depth V0 in electronvolts" />
        )}
        <div role="group" aria-label="State" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 90 }}>State n</span>
          {[1, 2, 3, 4].map((k) => (
            <button key={k} type="button" aria-pressed={n === k} disabled={k > sol.levels.length} onClick={() => setN(k)} style={pill(n === k)}>{k}</button>
          ))}
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <WellPlot shape={shape} L={L} V0={V0} sol={sol} chosen={chosen} />
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Dashed lines: the exact energies, measured from the bottom of the well. Cyan: the grid solution for the chosen state, drawn on its level. The grid has {shape === 'infinite' ? GRID_INF : GRID_FIN} points{shape === 'finite' ? ` on a box ${sol.pad.toFixed(1)} nm wider than the well on each side` : ''}.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table aria-label="Energies" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
            <thead>
              <tr style={{ color: 'var(--text-muted)' }}>
                <th scope="col" style={{ ...cell, textAlign: 'left' }}>n</th>
                <th scope="col" style={cell}>Exact (eV)</th>
                <th scope="col" style={cell}>Grid (eV)</th>
              </tr>
            </thead>
            <tbody>
              {sol.levels.map((l) => (
                <tr key={l.n} style={{ borderTop: '1px solid var(--border)' }}>
                  <th scope="row" style={{ ...cell, textAlign: 'left' }}>{l.n}</th>
                  <td style={cell}>{l.exact.toFixed(3)}</td>
                  <td style={cell}>{l.grid.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl style={facts}>
          <Fact label="Bound states">{shape === 'infinite' ? 'all n' : sol.levels.length}</Fact>
          <Fact label={`Exact E${chosen + 1}`}>{lv.exact.toFixed(3)} eV</Fact>
          <Fact label={`Grid E${chosen + 1}`}>{lv.grid.toFixed(3)} eV</Fact>
          <Fact label="Decay length">{st ? `${st.depth.toFixed(3)} nm` : '·'}</Fact>
          <Fact label="Outside the well">{st ? `${(100 * outsideProbability(st, L / 2)).toFixed(1)}%` : '0%'}</Fact>
        </dl>
        <SettledReadout text={`${shape === 'infinite' ? 'Infinite' : 'Finite'} well ${L.toFixed(1)} nanometres wide: state ${chosen + 1} at ${lv.exact.toFixed(3)} electronvolts.`} />
      </div>
    </>
  )
}

function BarrierPlot({ E, V0, w }) {
  const W = 320
  const H = 150
  const P = 26
  const x0 = -1
  const x1 = w + 1
  const sx = (x) => P + ((W - P - 8) * (x - x0)) / (x1 - x0)
  const sy = (y) => H - 18 - ((H - 30) * Math.min(4, y)) / 4
  const { density } = barrierWave(E, V0, w)
  const d = Array.from({ length: 301 }, (_, i) => x0 + ((x1 - x0) * i) / 300)
    .map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(density(x)).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '28rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`Probability density across a barrier ${V0.toFixed(1)} electronvolts high and ${w.toFixed(2)} nanometres wide at energy ${E.toFixed(1)}.`}>
      <rect x={sx(0)} y={8} width={sx(w) - sx(0)} height={H - 26} fill="var(--border-strong)" opacity="0.25" />
      <line x1={P} y1={sy(0)} x2={W - 8} y2={sy(0)} stroke="var(--border-strong)" />
      {[0, 2, 4].map((t) => <text key={t} x={P - 4} y={sy(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{t}</text>)}
      <text x={W - 8} y={H - 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">x (nm); barrier from 0 to {w.toFixed(2)}</text>
      <path d={d} fill="none" stroke="var(--signal)" strokeWidth="2" />
    </svg>
  )
}

function TransmissionPlot({ E, V0, w }) {
  const W = 320
  const H = 120
  const P = 26
  const EMAX = 6
  const sx = (e) => P + ((W - P - 8) * e) / EMAX
  const sy = (t) => H - 18 - (H - 30) * t
  const d = Array.from({ length: 300 }, (_, i) => 0.02 + ((EMAX - 0.02) * i) / 299)
    .map((e, i) => `${i ? 'L' : 'M'}${sx(e).toFixed(1)} ${sy(barrierT(e, V0, w)).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '28rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`Transmission against energy from 0 to 6 electronvolts, with the barrier top at ${V0.toFixed(1)}.`}>
      <line x1={P} y1={sy(0)} x2={W - 8} y2={sy(0)} stroke="var(--border-strong)" />
      <line x1={sx(V0)} y1={8} x2={sx(V0)} y2={sy(0)} stroke="var(--text-muted)" strokeDasharray="3 3" />
      {[0, 2, 4, 6].map((t) => <text key={t} x={sx(t)} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
      {[0, 1].map((t) => <text key={t} x={P - 4} y={sy(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{t}</text>)}
      <text x={W - 8} y={sy(0) - 4} fontSize="9" textAnchor="end" fill="var(--text-secondary)">E (eV)</text>
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2" />
      <circle cx={sx(E)} cy={sy(barrierT(E, V0, w))} r="4" fill="var(--signal)" />
    </svg>
  )
}

function BarrierBench() {
  const [V0, setV0] = useState(2)
  const [w, setW] = useState(0.5)
  const [E, setE] = useState(1)
  const T = barrierT(E, V0, w)
  const below = E < V0

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Dial label="Height V0 (eV)" value={V0} min={0.5} max={5} step={0.1} onChange={setV0} aria="Barrier height V0 in electronvolts" />
        <Dial label="Width w (nm)" value={w} min={0.1} max={1.5} step={0.05} onChange={setW} aria="Barrier width w in nanometres" digits={2} />
        <Dial label="Energy E (eV)" value={E} min={0.1} max={6} step={0.1} onChange={setE} aria="Electron energy E in electronvolts" />
      </div>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <BarrierPlot E={E} V0={V0} w={w} />
        <TransmissionPlot E={E} V0={V0} w={w} />
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Top: |ψ|² across the barrier (grey), with the incident wave scaled to 1; the level on the right is T. Bottom: T against E, with the barrier top dashed and your energy marked.
        </p>
        <dl style={facts}>
          <Fact label="κ">{below ? `${kappaOf(V0, E).toFixed(2)} per nm` : '·'}</Fact>
          <Fact label="T exact">{sci(T)}</Fact>
          <Fact label="T thick barrier">{below ? sci(barrierTThick(E, V0, w)) : '·'}</Fact>
          <Fact label="R">{sci(1 - T)}</Fact>
        </dl>
        <SettledReadout text={`Barrier ${V0.toFixed(1)} electronvolts, ${w.toFixed(2)} nanometres, energy ${E.toFixed(1)}: transmission ${sci(T)}.`} />
      </div>
    </>
  )
}

export default function PotentialWellLab({ lesson }) {
  const [mode, setMode] = useState('wells')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        <button type="button" aria-pressed={mode === 'wells'} onClick={() => setMode('wells')} style={pill(mode === 'wells')}>Wells</button>
        <button type="button" aria-pressed={mode === 'barrier'} onClick={() => setMode('barrier')} style={pill(mode === 'barrier')}>Barrier</button>
      </div>

      {mode === 'wells' ? <WellBench /> : <BarrierBench />}
    </div>
  )
}
