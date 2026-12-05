import { useMemo, useState } from 'react'
import {
  Network, Dices, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check, Target,
  Plus, Minus, Shuffle, Eraser, Mountain, Cpu, Layers, TrendingUp,
} from 'lucide-react'
import {
  maxCut, qaoaProbs, landscape, p1Formula, optimiseDepths, routingCost, singleQubitCount,
  circuitFidelity, noisyExpectedCut, sampleShots, TOPOLOGIES, GAMMA_RANGE, BETA_RANGE,
} from '../../lib/quantum/qaoa.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the QAOA Max-Cut project (intermediate).
//
// The old lab simulated QAOA with a cost layer exp(-iγC) while the code track
// used rzz(2γ), so an angle found in one gave a different answer in the
// other; and it was ideal only: no shots, no noise, no idea what the circuit
// costs on a chip. The bench now shares lib/quantum/qaoa.js's convention with
// the code, and has three modules:
//
//   1. **Graph**: draw or load a graph; brute-force Max-Cut and the
//      random-guessing baseline QAOA has to beat.
//   2. **Landscape**: the exact p = 1 expected cut over (γ, β), from the
//      closed-form formula; click to set the angles.
//   3. **Depth and hardware**: depth p, an optimiser, a device (connectivity,
//      CNOT error, readout error), the CNOT count after routing, and a sweep
//      that finds the best depth for that device.
//
// The console shows the expected cut on the chosen device and, after a run,
// the shots per cut value with an error bar.

const SHOT_MIN = 100
const SHOT_MAX = 10000
const SHOT_STEP = 100
const MIN_NODES = 3
const MAX_NODES = 8
const P_MAX = 4

const STAGES = [
  { id: 'graph', label: 'Graph' },
  { id: 'landscape', label: 'Landscape' },
  { id: 'hardware', label: 'Depth and hardware' },
]

const PRESETS = [
  { id: 'ring5', name: '5-ring', n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]] },
  { id: 'ring6', name: '6-ring', n: 6, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 5]] },
  { id: 'bowtie', name: 'Bowtie', n: 5, edges: [[0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [3, 4]] },
  { id: 'k4', name: 'K4', n: 4, edges: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] },
  { id: 'prism', name: 'Prism', n: 6, edges: [[0, 1], [1, 2], [0, 2], [3, 4], [4, 5], [3, 5], [0, 3], [1, 4], [2, 5]] },
]

const START_ANGLES = { gammas: [0.8], betas: [0.5] }
const REALISTIC = { topology: 'line', eps2: 0.01, readout: 0.02 }

const edgeKey = (i, j) => (i < j ? `${i}-${j}` : `${j}-${i}`)
const toEdges = (set) => [...set].map((k) => k.split('-').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1])
const pct = (v, d = 1) => `${(v * 100).toFixed(d)}%`
const bitsOf = (x, n) => Array.from({ length: n }, (_, k) => (x >> k) & 1).join('')

function nodePos(k, n, c, r) {
  const a = -Math.PI / 2 + (2 * Math.PI * k) / n
  return { x: c + r * Math.cos(a), y: c + r * Math.sin(a) }
}

/* The graph. Group 1 nodes are filled, group 0 hollow; a cut edge is solid in
   the level colour, an uncut one dashed. Shape carries the group, not hue. */
function GraphView({ n, edges, assignment, selected, onNode }) {
  const S = 240
  const pos = Array.from({ length: n }, (_, k) => nodePos(k, n, S / 2, 88))
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="mc-graph" role="group" aria-label="Editable graph">
      {edges.map(([i, j]) => {
        const cut = assignment !== null && ((assignment >> i) & 1) !== ((assignment >> j) & 1)
        return <line key={edgeKey(i, j)} x1={pos[i].x} y1={pos[i].y} x2={pos[j].x} y2={pos[j].y} className={`mc-edge${cut ? ' is-cut' : ''}`} />
      })}
      {pos.map((q, k) => {
        const side = assignment !== null ? (assignment >> k) & 1 : 0
        return (
          <g
            key={k}
            className={`mc-node${side ? ' is-one' : ''}${selected === k ? ' is-selected' : ''}`}
            role="button"
            tabIndex={0}
            aria-label={`Node ${k}${assignment !== null ? `, group ${side}` : ''}${selected === k ? ', selected' : ''}`}
            onClick={() => onNode(k)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNode(k) } }}
          >
            <circle cx={q.x} cy={q.y} r={15} />
            <text x={q.x} y={q.y} dy="0.35em" textAnchor="middle">{k}</text>
          </g>
        )
      })}
    </svg>
  )
}

/* One QAOA layer as a circuit: H, a ZZ block per edge (two dots joined), RX,
   then measurement. The layer repeats p times. */
function LayerCircuit({ n, edges, p }) {
  const rowH = 26
  const x0 = 44
  const col = 30
  const W = x0 + col * (edges.length + 3) + 20
  const H = rowH * n + 22
  const y = (q) => 14 + q * rowH
  const xH = x0 + 10
  const xZZ = (k) => x0 + col * (k + 1) + 10
  const xRX = x0 + col * (edges.length + 1) + 10
  const xM = x0 + col * (edges.length + 2) + 10
  return (
    <div className="mc-circuit" tabIndex={0} role="region" aria-label="QAOA layer circuit, scrolls sideways">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: `${W}px` }} role="img" aria-label={`One QAOA layer on ${n} qubits with ${edges.length} ZZ blocks, repeated ${p} times`}>
        {Array.from({ length: n }, (_, q) => (
          <g key={q}>
            <text className="mc-circuit-label" x="4" y={y(q) + 4}>q{q}</text>
            <line className="mc-circuit-wire" x1={x0 - 6} y1={y(q)} x2={W - 8} y2={y(q)} />
          </g>
        ))}
        {Array.from({ length: n }, (_, q) => (
          <g key={`h${q}`} className="mc-circuit-gate">
            <rect x={xH - 10} y={y(q) - 10} width="20" height="20" rx="4" />
            <text x={xH} y={y(q) + 4} textAnchor="middle">H</text>
          </g>
        ))}
        <rect className="mc-circuit-layer" x={xZZ(0) - 14} y="2" width={xRX - xZZ(0) + 28} height={H - 16} rx="6" />
        {edges.map(([i, j], k) => (
          <g key={edgeKey(i, j)} className="mc-circuit-zz">
            <line x1={xZZ(k)} y1={y(i)} x2={xZZ(k)} y2={y(j)} />
            <circle cx={xZZ(k)} cy={y(i)} r="4" />
            <circle cx={xZZ(k)} cy={y(j)} r="4" />
          </g>
        ))}
        {Array.from({ length: n }, (_, q) => (
          <g key={`rx${q}`} className="mc-circuit-gate">
            <rect x={xRX - 12} y={y(q) - 10} width="24" height="20" rx="4" />
            <text x={xRX} y={y(q) + 4} textAnchor="middle">RX</text>
          </g>
        ))}
        {Array.from({ length: n }, (_, q) => (
          <g key={`m${q}`} className="mc-circuit-gate mc-circuit-meter">
            <rect x={xM - 10} y={y(q) - 10} width="20" height="20" rx="4" />
            <path d={`M ${xM - 6} ${y(q) + 4} A 6 6 0 0 1 ${xM + 6} ${y(q) + 4}`} />
          </g>
        ))}
        <text className="mc-circuit-label" x={(xZZ(0) + xRX) / 2} y={H - 3} textAnchor="middle">one layer, repeated p = {p} times</text>
      </svg>
    </div>
  )
}

export default function QAOALab() {
  const [stage, setStage] = useState('graph')
  const [n, setN] = useState(5)
  const [edgeSet, setEdgeSet] = useState(() => new Set(PRESETS[0].edges.map(([i, j]) => edgeKey(i, j))))
  const [selectedNode, setSelectedNode] = useState(null)
  const [angles, setAngles] = useState(START_ANGLES)
  const [device, setDevice] = useState({ topology: 'all', eps2: 0, readout: 0 })
  const [shots, setShots] = useState(2000)
  const [sample, setSample] = useState(null)
  const [sweep, setSweep] = useState(null)

  const edges = useMemo(() => toEdges(edgeSet), [edgeSet])
  const p = angles.gammas.length
  const mc = useMemo(() => maxCut(n, edges), [n, edges])
  const probs = useMemo(() => qaoaProbs(n, edges, angles.gammas, angles.betas, mc.cuts), [n, edges, angles, mc])
  const ideal = useMemo(() => probs.reduce((s, v, x) => s + v * mc.cuts[x], 0), [probs, mc])
  const land = useMemo(() => landscape(n, edges), [n, edges])
  const route = useMemo(() => routingCost(n, edges, p, device.topology), [n, edges, p, device.topology])
  const fidelity = circuitFidelity(route.cx, singleQubitCount(n, edges, p), device.eps2)
  const nE = edges.length
  const random = nE / 2
  const noisy = noisyExpectedCut(ideal, nE, fidelity, device.readout)
  const isIdealDevice = device.eps2 === 0 && device.readout === 0
  const ratio = mc.best ? noisy / mc.best : 0
  const randomHit = mc.count / (1 << n)

  const mostLikely = useMemo(() => {
    let bx = 0
    for (let x = 1; x < probs.length; x++) if (probs[x] > probs[bx]) bx = x
    return bx
  }, [probs])
  const shownAssignment = sample ? sample.bestX : mostLikely

  // Predicted share of shots per cut value on this device (noise mixes in
  // uniform guesses; readout flips are left out of this bar-top marker).
  const predicted = useMemo(() => {
    const out = new Array(nE + 1).fill(0)
    const uni = 1 / probs.length
    for (let x = 0; x < probs.length; x++) out[mc.cuts[x]] += fidelity * probs[x] + (1 - fidelity) * uni
    return out
  }, [probs, mc, fidelity, nE])

  // ── Changes throw away what they made stale ──────────────────────────────
  function changeGraph(nextN, nextSet) {
    setN(nextN); setEdgeSet(nextSet); setSelectedNode(null)
    setSample(null); setSweep(null)
  }
  function changeAngles(next) { setAngles(next); setSample(null) }
  function changeDevice(patch) { setDevice((d) => ({ ...d, ...patch })); setSample(null); setSweep(null) }

  function clickNode(k) {
    if (selectedNode === null) { setSelectedNode(k); return }
    if (selectedNode === k) { setSelectedNode(null); return }
    const next = new Set(edgeSet)
    const key = edgeKey(selectedNode, k)
    if (next.has(key)) next.delete(key); else next.add(key)
    changeGraph(n, next)
  }
  function changeNodes(delta) {
    const next = Math.max(MIN_NODES, Math.min(MAX_NODES, n + delta))
    if (next === n) return
    const kept = new Set([...edgeSet].filter((key) => key.split('-').every((v) => Number(v) < next)))
    changeGraph(next, kept)
  }
  const loadPreset = (pr) => changeGraph(pr.n, new Set(pr.edges.map(([i, j]) => edgeKey(i, j))))
  function randomGraph() {
    const next = new Set()
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.random() < 0.45) next.add(edgeKey(i, j))
    if (!next.size) next.add(edgeKey(0, 1))
    changeGraph(n, next)
  }

  const toPeak = () => changeAngles({ gammas: [land.best.gamma], betas: [land.best.beta] })
  function optimise(depth = p) {
    const res = optimiseDepths(n, edges, depth)
    const last = res[res.length - 1]
    changeAngles({ gammas: last.gammas, betas: last.betas })
  }
  function setDepth(depth) {
    if (depth === p) return
    const g = angles.gammas.slice(0, depth); const b = angles.betas.slice(0, depth)
    while (g.length < depth) { g.push(g[g.length - 1] ?? 0.8); b.push(b[b.length - 1] ?? 0.5) }
    changeAngles({ gammas: g, betas: b })
  }
  function runShots(count = shots) {
    setSample(sampleShots({
      n, probs, cuts: mc.cuts, fidelity, readout: device.readout, shots: count, maxCutValue: mc.best, nEdges: nE,
    }))
  }
  function runSweep() {
    const res = optimiseDepths(n, edges, P_MAX)
    const rows = res.map((r) => {
      const rc = routingCost(n, edges, r.p, device.topology)
      const F = circuitFidelity(rc.cx, singleQubitCount(n, edges, r.p), device.eps2)
      return { ...r, cx: rc.cx, F, noisy: noisyExpectedCut(r.value, nE, F, device.readout) }
    })
    const best = rows.reduce((a, b) => (b.noisy > a.noisy + 1e-9 ? b : a))
    setSweep({ rows, bestP: best.p })
  }
  function applySweepDepth(depth) {
    const row = sweep.rows.find((r) => r.p === depth)
    changeAngles({ gammas: row.gammas, betas: row.betas })
  }

  // ── The coach: one next action, read off the current state ──────────────
  const nearRandom = mc.best > random && ideal - random < 0.25 * (land.best.value - random)
  const coach = useMemo(() => {
    if (!nE) {
      return { text: 'The graph has no edges, so there is nothing to cut. Click two nodes to join them, or load a preset.', cta: { label: 'Load the 5-ring', do: 'ring' } }
    }
    if (nearRandom) {
      return {
        text: `These angles give ⟨C⟩ = ${ideal.toFixed(3)}, barely above random guessing (${random.toFixed(2)}). The Landscape tab is a map of every pair of angles. It shows where the good ones are.`,
        cta: { label: 'Jump to the best angles', do: 'peak' },
        jump: 'landscape',
      }
    }
    if (!sample) {
      return {
        text: `The average cut is ${noisy.toFixed(3)}, which is ${pct(ratio, 0)} of the best possible cut, ${mc.best}. A real device does not return an average. It returns one string of bits per shot. Run shots to see the answer with its error bar.`,
        cta: { label: `Run ${shots.toLocaleString()} shots`, do: 'shots' },
      }
    }
    if (isIdealDevice) {
      return {
        text: `Sampled ⟨C⟩ = ${sample.mean.toFixed(3)} ± ${sample.stderr.toFixed(3)}. The best cut came up in ${pct(sample.hitRate, 0)} of shots, against ${pct(randomHit, 0)} for random guessing. That was a perfect device. Now try realistic hardware.`,
        cta: { label: 'Use a realistic device', do: 'realistic' },
      }
    }
    if (!sweep) {
      return {
        text: `On this device the circuit needs ${route.cx} CNOT gates. It runs with no fault only ${pct(fidelity, 0)} of the time, so ⟨C⟩ drops to ${noisy.toFixed(3)}. Is a circuit with more layers worth its extra CNOTs here?`,
        cta: { label: `Compare p = 1 to ${P_MAX}`, do: 'sweep' },
        jump: 'hardware',
      }
    }
    const best = sweep.rows.find((r) => r.p === sweep.bestP)
    if (p !== sweep.bestP) {
      return {
        text: `On this device p = ${sweep.bestP} scores best: ⟨C⟩ = ${best.noisy.toFixed(3)} with ${best.cx} CNOTs. On a perfect device more layers never hurt. Here each layer adds errors faster than it adds cut edges.`,
        cta: { label: `Use p = ${sweep.bestP}`, do: 'useBest' },
        jump: 'hardware',
      }
    }
    if (device.eps2 < 0.03) {
      return {
        text: `p = ${p} is the best number of layers for this device. Make the CNOTs worse and compare again to see the best number fall.`,
        cta: { label: 'Set CNOT error to 3%', do: 'eps3' },
        jump: 'hardware',
      }
    }
    return {
      text: 'At 3% CNOT error the circuit with fewest layers wins. Now try a graph with triangles, where even a perfect device scores lower at p = 1.',
      cta: { label: 'Load the Prism', do: 'prism' },
    }
  }, [nE, nearRandom, ideal, random, sample, noisy, ratio, mc.best, shots, isIdealDevice, randomHit, sweep, route.cx, fidelity, p, device.eps2])

  function runCoach(cta) {
    if (cta.do === 'ring') loadPreset(PRESETS[0])
    else if (cta.do === 'peak') toPeak()
    else if (cta.do === 'shots') runShots()
    else if (cta.do === 'realistic') changeDevice(REALISTIC)
    else if (cta.do === 'sweep') { runSweep(); setStage('hardware') }
    else if (cta.do === 'useBest') applySweepDepth(sweep.bestP)
    else if (cta.do === 'eps3') changeDevice({ eps2: 0.03 })
    else if (cta.do === 'prism') loadPreset(PRESETS[4])
  }

  const stageDone = {
    graph: nE > 0 && !!sample,
    landscape: ideal >= land.best.value - 0.02,
    hardware: !!sweep,
  }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    peak: nE > 0 && stageDone.landscape,
    sampled: nE > 0 && !!sample,
    sweep: !!sweep,
  })

  // The tallest bar stops short of the top, so its share fits above it.
  const maxBar = 1.2 * Math.max(1e-9, ...(sample ? sample.byCut.map((c) => c / sample.shots) : []), ...predicted)
  const showShares = nE + 1 <= 8

  // Landscape geometry.
  const LW = 360
  const LH = 200
  const cellW = LW / land.cols
  const cellH = LH / land.rows
  const span = Math.max(1e-9, land.best.value - land.min)
  const lx = (g) => (g / GAMMA_RANGE) * LW
  const ly = (b) => LH - (b / BETA_RANGE) * LH
  const landG = ((angles.gammas[0] % GAMMA_RANGE) + GAMMA_RANGE) % GAMMA_RANGE
  const landB = ((angles.betas[0] % BETA_RANGE) + BETA_RANGE) % BETA_RANGE
  function clickLandscape(e) {
    const r = e.currentTarget.getBoundingClientRect()
    const g = Math.min(0.999, Math.max(0, (e.clientX - r.left) / r.width)) * GAMMA_RANGE
    const b = Math.min(0.999, Math.max(0, 1 - (e.clientY - r.top) / r.height)) * BETA_RANGE
    changeAngles({ gammas: [g], betas: [b] })
  }

  const deviceLamp = isIdealDevice
    ? { tone: 'idle', label: 'Perfect device' }
    : { tone: 'warn', label: `${pct(device.eps2)} CNOT error` }

  return (
    <div className="qrng-lab mc-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Network size={14} /> Max-Cut with QAOA</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {p} layer{p === 1 ? '' : 's'} (p = {p})</span>
            <span className={`qrng-lamp is-${deviceLamp.tone}`} role="status"><span className="qrng-lamp-dot" /> {deviceLamp.label}</span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> split the nodes into two groups so that as many edges as possible
            join one group to the other (those edges are cut). First find angles that beat random
            guessing. Then find the number of layers that still wins on noisy hardware.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Average edges cut, ⟨C⟩</span>
            <span className="qrng-readout-value">{nE ? noisy.toFixed(3) : '--'}</span>
            <span className="qrng-readout-meta">
              <span className="mc-meta-line">{pct(ratio, 1)} of the best possible, {mc.best}</span>
              <span className="mc-meta-line">random guessing {random.toFixed(2)}</span>
              {!isIdealDevice && <span className="mc-meta-line">perfect device {ideal.toFixed(3)}</span>}
            </span>
          </div>

          <div className="mc-display">
            <div className="qrng-hist-head">
              <span className="qrng-screen-label">How many edges each shot cut</span>
              <span className="mc-hist-key">line: the share to expect</span>
            </div>
            <div className="qrng-bars" style={{ '--_bars': nE + 1 }}>
              {predicted.map((pr, c) => {
                const got = sample ? sample.byCut[c] / sample.shots : 0
                return (
                  <div
                    key={c}
                    className={`qrng-bar-col${c === mc.best ? ' mc-best' : ''}${got === 0 ? ' is-empty' : ''}`}
                    title={`${c} edges cut: ${sample ? pct(got) : 'no shots'}, predicted ${pct(pr)}`}
                  >
                    <div className="qrng-bar-track">
                      {showShares && got >= 0.005 && <span className="qrng-bar-count">{Math.round(got * 100)}%</span>}
                      <div className="qrng-bar-fill" style={{ height: `${(got / maxBar) * 100}%` }} />
                      <span className="mc-predicted" style={{ bottom: `${(pr / maxBar) * 100}%` }} />
                    </div>
                    <span className="qrng-bar-label">{c}</span>
                  </div>
                )
              })}
            </div>
            <span className="qrng-screen-hint">
              {sample
                ? <>Sampled ⟨C⟩ = {sample.mean.toFixed(3)} ± {sample.stderr.toFixed(3)} from {sample.shots.toLocaleString()} shots. The best possible cut came up in {pct(sample.hitRate)} of shots. Random guessing finds it in {pct(randomHit)}. The green bar is the best cut.</>
                : 'Each line is the share of shots to expect for that number of edges. Press Run to fill the bars.'}
            </span>
          </div>
        </div>

        <div className="qrng-transport">
          <label className="qrng-shots">
            <span>Shots <strong>{shots.toLocaleString()}</strong></span>
            <input type="range" min={SHOT_MIN} max={SHOT_MAX} step={SHOT_STEP} value={shots} aria-valuetext={`${shots.toLocaleString()} shots`} onChange={(e) => setShots(Number(e.target.value))} />
          </label>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-primary" onClick={() => runShots()} disabled={!nE}>
              <Dices size={16} /> Run {shots.toLocaleString()} shots
            </button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => setSample(null)} disabled={!sample} aria-label="Clear results" title="Clear results">
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </div>

      {coach && (
        <div className="qrng-coach">
          <span className="qrng-coach-icon"><Compass size={15} /></span>
          <p className="qrng-coach-text">
            <span className="qrng-coach-label">Next step</span>
            {coach.text}
          </p>
          <div className="qrng-coach-actions">
            {coach.cta && (
              <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}>
                <Wand2 size={13} /> {coach.cta.label}
              </button>
            )}
            {coach.jump && coach.jump !== stage && (
              <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setStage(coach.jump)}>
                Open {STAGES.find((s) => s.id === coach.jump).label} <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Modules ── */}
      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Lab modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={stage === st.id}
              tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}
            >
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'graph' && <span className="qrng-rail-note">{n} nodes, {nE} edges</span>}
              {st.id === 'landscape' && <span className="qrng-rail-note">peak {land.best.value.toFixed(2)}</span>}
              {st.id === 'hardware' && <span className="qrng-rail-note">{route.cx} CNOTs</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'graph' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The graph</span>
                <span className="qrng-stage-note">Click two nodes to add or remove the edge between them.</span>
                <span className="qaoa-stepper">
                  <button type="button" onClick={() => changeNodes(-1)} disabled={n <= MIN_NODES} aria-label="Remove a node"><Minus size={13} /></button>
                  <span>{n} nodes</span>
                  <button type="button" onClick={() => changeNodes(1)} disabled={n >= MAX_NODES} aria-label="Add a node"><Plus size={13} /></button>
                </span>
              </header>

              <div className="mc-graph-row">
                <GraphView n={n} edges={edges} assignment={nE ? shownAssignment : null} selected={selectedNode} onNode={clickNode} />
                <table className="lab-facts">
                  <tbody>
                    <tr><th>Best possible cut (every split tried)</th><td>{mc.best} of {nE} edges</td></tr>
                    <tr><th>Splits that reach it</th><td>{mc.count} of {1 << n}</td></tr>
                    <tr><th>Random guessing cuts on average</th><td>{random.toFixed(2)} edges</td></tr>
                    <tr><th>A random guess is the best cut</th><td>{pct(randomHit)} of the time</td></tr>
                    <tr><th>Shown on the graph</th><td>{bitsOf(shownAssignment, n)}, cuts {mc.cuts[shownAssignment]}<br /><small>{sample ? 'the best cut found in the last shots' : 'the most likely result'}</small></td></tr>
                  </tbody>
                </table>
              </div>

              <div className="oracle-presets">
                {PRESETS.map((pr) => (
                  <button key={pr.id} type="button" className="oracle-preset" onClick={() => loadPreset(pr)}>{pr.name}</button>
                ))}
                <button type="button" className="oracle-preset" onClick={randomGraph}><Shuffle size={12} /> Random</button>
                <button type="button" className="oracle-preset" onClick={() => changeGraph(n, new Set())}><Eraser size={12} /> Clear</button>
              </div>

              <p className="qrng-fault-hint">
                Filled nodes are one group and hollow nodes are the other. A solid edge is cut.
                Each result is a string of bits, one per node, in the order Qiskit uses. So 01010
                puts nodes 1 and 3 in the filled group.
              </p>
            </section>
          )}

          {stage === 'landscape' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Mountain size={13} /> Map of the angles (p = 1)</span>
                <span className="qrng-stage-note">
                  One layer has two angles, γ and β. The map shows the average cut for every pair. A stronger colour is a bigger cut, and the ring marks the best pair. Click the map, or use the two sliders under it, to set γ and β{p > 1 ? ' (this sets p back to 1)' : ''}.
                </span>
              </header>

              <div className="mc-land-wrap">
                <span className="mc-axis-y">β →</span>
                <svg viewBox={`0 0 ${LW} ${LH}`} className="mc-land" onClick={clickLandscape} role="img" aria-label={`p = 1 landscape, peak ${land.best.value.toFixed(3)}`}>
                  {land.grid.map((row, r) => row.map((v, c) => (
                    <rect
                      key={`${r}-${c}`}
                      x={c * cellW} y={LH - (r + 1) * cellH} width={cellW + 0.5} height={cellH + 0.5}
                      style={{ fill: `color-mix(in srgb, var(--_level-color) ${Math.round(((v - land.min) / span) * 100)}%, var(--surface-canvas))` }}
                    />
                  )))}
                  <circle className="mc-land-peak" cx={lx(land.best.gamma)} cy={ly(land.best.beta)} r="10" />
                  <circle className="mc-land-peak is-twin" cx={lx(GAMMA_RANGE - land.best.gamma)} cy={ly(BETA_RANGE - land.best.beta)} r="10" />
                  {p === 1 && <circle className="mc-land-here" cx={lx(((angles.gammas[0] % GAMMA_RANGE) + GAMMA_RANGE) % GAMMA_RANGE)} cy={ly(((angles.betas[0] % BETA_RANGE) + BETA_RANGE) % BETA_RANGE)} r="5" />}
                </svg>
                <span className="mc-axis-x">γ from 0 to π →</span>
              </div>

              {/* The keyboard path to the same choice as a click on the map. */}
              <div className="lab-sliders">
                <label className="qrng-shots">
                  <span>γ on the map <strong>{landG.toFixed(3)}</strong></span>
                  <input
                    type="range" min="0" max={GAMMA_RANGE * 0.999} step={GAMMA_RANGE / 100} value={landG}
                    aria-valuetext={`gamma ${landG.toFixed(3)} radians`}
                    onChange={(e) => changeAngles({ gammas: [Number(e.target.value)], betas: [landB] })}
                  />
                </label>
                <label className="qrng-shots">
                  <span>β on the map <strong>{landB.toFixed(3)}</strong></span>
                  <input
                    type="range" min="0" max={BETA_RANGE * 0.999} step={BETA_RANGE / 100} value={landB}
                    aria-valuetext={`beta ${landB.toFixed(3)} radians`}
                    onChange={(e) => changeAngles({ gammas: [landG], betas: [Number(e.target.value)] })}
                  />
                </label>
              </div>

              <table className="lab-facts">
                <tbody>
                  <tr><th>Best angles</th><td>⟨C⟩ = {land.best.value.toFixed(3)} at γ = {land.best.gamma.toFixed(3)}, β = {land.best.beta.toFixed(3)}</td></tr>
                  <tr><th>A second pair, just as good</th><td>γ = {(GAMMA_RANGE - land.best.gamma).toFixed(3)}, β = {(BETA_RANGE - land.best.beta).toFixed(3)}, same value</td></tr>
                  {p === 1 && <tr><th>Your angles</th><td>formula {p1Formula(n, edges, angles.gammas[0], angles.betas[0]).toFixed(4)}, simulation {ideal.toFixed(4)}</td></tr>}
                  <tr><th>Worst angles</th><td>{land.min.toFixed(3)}, which is below random guessing</td></tr>
                </tbody>
              </table>

              <div className="bell-angle-actions">
                <button type="button" className="qrng-inline-fix" onClick={toPeak}>Go to the best angles</button>
              </div>

              <p className="qrng-fault-hint">
                The map repeats every π in γ and every π/2 in β. Every best pair has a twin at
                (π − γ, π/2 − β). On a ring each edge gives ½ − ¼ sin 4β sin 4γ, so the best is ¾ of
                an edge. Load the Bowtie or K4 to compare. Triangles lower the best score, because a
                triangle can never have all three edges cut.
              </p>
            </section>
          )}

          {stage === 'hardware' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Layers size={13} /> Layers (depth p)</span>
                <span className="qaoa-layer-pick">
                  {Array.from({ length: P_MAX }, (_, i) => i + 1).map((d) => (
                    <button key={d} type="button" className={`qaoa-pill${p === d ? ' is-on' : ''}`} onClick={() => setDepth(d)} aria-pressed={p === d}>p = {d}</button>
                  ))}
                </span>
              </header>

              <div className="mc-angle-list">
                {angles.gammas.map((g, k) => (
                  <span key={k}>γ<sub>{k + 1}</sub> {g.toFixed(3)}, β<sub>{k + 1}</sub> {angles.betas[k].toFixed(3)}</span>
                ))}
                <button type="button" className="qrng-inline-fix" onClick={() => optimise()}>
                  <TrendingUp size={12} /> Optimise p = {p}
                </button>
              </div>

              <LayerCircuit n={n} edges={edges} p={p} />

              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Cpu size={13} /> Device</span>
                <span className="qrng-stage-note">Changing the device clears its shots and its comparison table.</span>
              </header>
              <div className="qrng-source-grid">
                {TOPOLOGIES.map((t) => (
                  <button key={t.id} type="button" className={`qrng-source${device.topology === t.id ? ' is-on' : ''}`} onClick={() => changeDevice({ topology: t.id })} aria-pressed={device.topology === t.id}>
                    <span className="qrng-source-title">{t.label}</span>
                    <span className="qrng-source-blurb">{t.blurb}</span>
                  </button>
                ))}
              </div>
              <div className="lab-sliders">
                <label className="qrng-shots">
                  <span>CNOT error <strong>{pct(device.eps2)}</strong></span>
                  <input type="range" min="0" max="0.05" step="0.001" value={device.eps2} aria-valuetext={`${pct(device.eps2)} CNOT error`} onChange={(e) => changeDevice({ eps2: Number(e.target.value) })} />
                </label>
                <label className="qrng-shots">
                  <span>Readout error <strong>{pct(device.readout)}</strong></span>
                  <input type="range" min="0" max="0.05" step="0.005" value={device.readout} aria-valuetext={`${pct(device.readout)} readout error`} onChange={(e) => changeDevice({ readout: Number(e.target.value) })} />
                </label>
              </div>

              <table className="lab-facts">
                <tbody>
                  <tr><th>CNOT gates the device needs</th><td>{route.cx} ({route.rzz} ZZ blocks × 2{route.swaps ? ` + ${route.swaps} SWAPs × 3` : ''})</td></tr>
                  <tr><th>Chance that no CNOT fails, F</th><td>{fidelity.toFixed(3)}</td></tr>
                  <tr><th>Average cut</th><td>perfect {ideal.toFixed(3)} → on this device {noisy.toFixed(3)}</td></tr>
                </tbody>
              </table>

              <div className="bell-angle-actions">
                <button type="button" className="qrng-inline-fix" onClick={runSweep} disabled={!nE}>Compare p = 1 to {P_MAX} on this device</button>
              </div>

              {sweep && (
                <table className="mc-sweep">
                  <thead>
                    <tr><th>Layers p</th><th>CNOTs</th><th>No fault, F</th><th>Perfect ⟨C⟩</th><th>On this device</th><th /></tr>
                  </thead>
                  <tbody>
                    {sweep.rows.map((r) => (
                      <tr key={r.p} className={r.p === sweep.bestP ? 'is-best' : ''}>
                        <td>{r.p}</td>
                        <td>{r.cx}</td>
                        <td>{r.F.toFixed(3)}</td>
                        <td>{r.value.toFixed(3)}</td>
                        <td>
                          <span className="mc-sweep-bar"><span style={{ width: `${Math.max(0, (r.noisy - random) / Math.max(1e-9, mc.best - random)) * 100}%` }} /></span>
                          {r.noisy.toFixed(3)}
                        </td>
                        <td>
                          {r.p === p
                            ? <small>current</small>
                            : <button type="button" className="qrng-inline-fix" onClick={() => applySweepDepth(r.p)}>Use</button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <p className="qrng-alpha-note">
                How the noise is modelled. With chance F no CNOT fails. Otherwise every bit comes
                out random. Each bit is then misread with the readout error r. So ⟨C⟩ on the device
                is |E|/2 + F(1 − 2r)²(⟨C⟩ − |E|/2), where |E| is the number of edges. This is a
                little too harsh. A real error does not scramble every qubit, so the full noisy
                simulation in code step 5 lands a little higher.
              </p>
              <p className="qrng-alpha-note">
                A device can only join qubits that sit next to each other. Reaching a far pair
                needs SWAP gates, and each SWAP costs 3 CNOTs. This is called routing. The gates
                inside one layer can go in any order, so the Lab picks a cheap order. For the
                5-ring on a line it needs 19 CNOTs at p = 1, the same as the Qiskit transpiler. At
                p = 2 it needs 35, where Qiskit at optimisation level 1 keeps the listed order and
                needs 42.
              </p>
            </section>
          )}

          <footer className="qrng-module-nav">
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx > 0 && setStage(STAGES[stageIdx - 1].id)} disabled={stageIdx === 0}>
              <ArrowLeft size={13} /> {stageIdx > 0 ? STAGES[stageIdx - 1].label : 'Back'}
            </button>
            <span className="qrng-module-count">{stageIdx + 1} / {STAGES.length}</span>
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx < STAGES.length - 1 && setStage(STAGES[stageIdx + 1].id)} disabled={stageIdx === STAGES.length - 1}>
              {stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1].label : 'Next'} <ArrowRight size={13} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
