import { useMemo, useState } from 'react'
import { Sparkles, RotateCcw, Plus, Minus, Wand2, Shuffle, Eraser, Scissors } from 'lucide-react'

// Fully customizable QAOA Max-Cut explorer.
//
// The whole point of this lab is that *the student's choices drive every
// number on screen*. They:
//   1. Build their OWN graph (add/remove nodes, click two nodes to toggle an
//      edge, or load a preset / random graph).
//   2. Pick the circuit depth p (1-3 QAOA layers).
//   3. Hand-tune the cost angles gamma and the mixer angles beta with sliders,
//      OR press Auto-tune to let a classical optimizer find good angles.
//
// Everything below — the expected cut, the probability landscape, the colored
// partition on the graph, the approximation ratio — is recomputed live from a
// real (exact, complex) state-vector QAOA simulation of whatever graph they made.

// --- exact QAOA state-vector simulator (Max-Cut) -----------------------------

// Number of edges cut by assignment x (bit k = which side node k is on).
function cutValue(x, edges) {
  let c = 0
  for (let e = 0; e < edges.length; e++) {
    const i = edges[e][0]
    const j = edges[e][1]
    if (((x >> i) & 1) !== ((x >> j) & 1)) c++
  }
  return c
}

// Run p layers of QAOA on n qubits. Cost unitary is diagonal (phase = -gamma *
// cut(x)); mixer is RX(2*beta) on every qubit. Returns probabilities, the cut
// of each basis state, and the expected (average) cut value.
function runQAOA(n, edges, gammas, betas) {
  const dim = 1 << n
  const re = new Array(dim)
  const im = new Array(dim)
  const cuts = new Array(dim)
  const amp0 = 1 / Math.sqrt(dim)
  for (let x = 0; x < dim; x++) {
    re[x] = amp0
    im[x] = 0
    cuts[x] = cutValue(x, edges)
  }

  for (let layer = 0; layer < gammas.length; layer++) {
    // Cost layer: multiply each amplitude by exp(-i * gamma * cut(x)).
    const g = gammas[layer]
    for (let x = 0; x < dim; x++) {
      const ph = -g * cuts[x]
      const c = Math.cos(ph)
      const s = Math.sin(ph)
      const r = re[x]
      const ii = im[x]
      re[x] = r * c - ii * s
      im[x] = r * s + ii * c
    }
    // Mixer layer: RX(2*beta) = cos(beta) I - i sin(beta) X on each qubit.
    const b = betas[layer]
    const cb = Math.cos(b)
    const sb = Math.sin(b)
    for (let q = 0; q < n; q++) {
      const mask = 1 << q
      for (let x = 0; x < dim; x++) {
        if ((x & mask) === 0) {
          const y = x | mask
          const r0 = re[x]
          const i0 = im[x]
          const r1 = re[y]
          const i1 = im[y]
          re[x] = cb * r0 + sb * i1
          im[x] = cb * i0 - sb * r1
          re[y] = cb * r1 + sb * i0
          im[y] = cb * i1 - sb * r0
        }
      }
    }
  }

  const probs = new Array(dim)
  let expCut = 0
  for (let x = 0; x < dim; x++) {
    const p = re[x] * re[x] + im[x] * im[x]
    probs[x] = p
    expCut += p * cuts[x]
  }
  return { probs, cuts, expCut }
}

// Classical coordinate-ascent over the angles to maximize the expected cut.
function autoTune(n, edges, p) {
  const g = new Array(p).fill(0.6)
  const b = new Array(p).fill(0.4)
  const GRID = 48
  for (let pass = 0; pass < 5; pass++) {
    for (let layer = 0; layer < p; layer++) {
      let best = -Infinity
      let bestv = g[layer]
      for (let t = 0; t < GRID; t++) {
        const v = (2 * Math.PI * t) / GRID
        g[layer] = v
        const c = runQAOA(n, edges, g, b).expCut
        if (c > best) { best = c; bestv = v }
      }
      g[layer] = bestv
      best = -Infinity
      bestv = b[layer]
      for (let t = 0; t < GRID; t++) {
        const v = (Math.PI * t) / GRID
        b[layer] = v
        const c = runQAOA(n, edges, g, b).expCut
        if (c > best) { best = c; bestv = v }
      }
      b[layer] = bestv
    }
  }
  return { g, b }
}

// --- graph helpers -----------------------------------------------------------

const edgeKey = (i, j) => (i < j ? `${i}-${j}` : `${j}-${i}`)

function edgesFromSet(set) {
  return [...set].map((k) => k.split('-').map(Number))
}

const PRESETS = [
  { name: 'Triangle', n: 3, edges: [[0, 1], [1, 2], [0, 2]] },
  { name: '4-cycle', n: 4, edges: [[0, 1], [1, 2], [2, 3], [0, 3]] },
  { name: '5-cycle', n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]] },
  { name: 'Bowtie', n: 5, edges: [[0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [3, 4]] },
  { name: 'K4', n: 4, edges: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] },
]

const MIN_NODES = 3
const MAX_NODES = 7

function nodePos(k, n, cx, cy, r) {
  const a = -Math.PI / 2 + (2 * Math.PI * k) / n
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }
}

export default function QAOALab() {
  const [n, setN] = useState(5)
  const [edgeSet, setEdgeSet] = useState(
    () => new Set(PRESETS[2].edges.map(([i, j]) => edgeKey(i, j)))
  )
  const [p, setP] = useState(1)
  const [gammas, setGammas] = useState([0.8])
  const [betas, setBetas] = useState([0.5])
  const [selected, setSelected] = useState(null)

  const edges = useMemo(() => edgesFromSet(edgeSet), [edgeSet])

  // Live QAOA result for the current graph + angles.
  const result = useMemo(
    () => runQAOA(n, edges, gammas.slice(0, p), betas.slice(0, p)),
    [n, edges, gammas, betas, p]
  )

  // Brute-force optimum and the most-likely QAOA outcome.
  const analysis = useMemo(() => {
    const dim = 1 << n
    let optCut = 0
    for (let x = 0; x < dim; x++) optCut = Math.max(optCut, result.cuts[x])
    let bestX = 0
    for (let x = 1; x < dim; x++) if (result.probs[x] > result.probs[bestX]) bestX = x
    // top outcomes for the histogram
    const order = [...Array(dim).keys()].sort((a, c) => result.probs[c] - result.probs[a])
    const top = order.slice(0, Math.min(8, dim))
    // probability of landing on an optimal assignment
    let probOpt = 0
    for (let x = 0; x < dim; x++) if (result.cuts[x] === optCut) probOpt += result.probs[x]
    return { optCut, bestX, bestCut: result.cuts[bestX], top, probOpt }
  }, [n, result])

  const ratio = analysis.optCut ? result.expCut / analysis.optCut : 0

  // --- editing ---------------------------------------------------------------
  function clickNode(k) {
    if (selected === null) { setSelected(k); return }
    if (selected === k) { setSelected(null); return }
    const key = edgeKey(selected, k)
    setEdgeSet((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
    setSelected(null)
  }

  function changeNodes(delta) {
    const next = Math.max(MIN_NODES, Math.min(MAX_NODES, n + delta))
    if (next === n) return
    setEdgeSet((prev) => {
      const kept = new Set()
      for (const key of prev) {
        const [i, j] = key.split('-').map(Number)
        if (i < next && j < next) kept.add(key)
      }
      return kept
    })
    setSelected(null)
    setN(next)
  }

  function loadPreset(preset) {
    setN(preset.n)
    setEdgeSet(new Set(preset.edges.map(([i, j]) => edgeKey(i, j))))
    setSelected(null)
  }

  function randomGraph() {
    const next = new Set()
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (Math.random() < 0.5) next.add(edgeKey(i, j))
      }
    }
    // guarantee at least one edge so the lab isn't empty
    if (next.size === 0) next.add(edgeKey(0, 1 % n || 1))
    setEdgeSet(next)
    setSelected(null)
  }

  function setLayers(np) {
    setP(np)
    setGammas((prev) => {
      const out = prev.slice(0, np)
      while (out.length < np) out.push(0.8)
      return out
    })
    setBetas((prev) => {
      const out = prev.slice(0, np)
      while (out.length < np) out.push(0.5)
      return out
    })
  }

  function tune() {
    const { g, b } = autoTune(n, edges, p)
    setGammas(g)
    setBetas(b)
  }

  function resetAngles() {
    setGammas(new Array(p).fill(0.8))
    setBetas(new Array(p).fill(0.5))
  }

  // --- render geometry -------------------------------------------------------
  const SIZE = 260
  const cx = SIZE / 2
  const cy = SIZE / 2
  const radius = 96
  const positions = Array.from({ length: n }, (_, k) => nodePos(k, n, cx, cy, radius))
  const partition = analysis.bestX // color nodes by the most-likely assignment
  const bitString = Array.from({ length: n }, (_, k) => (partition >> k) & 1).join('')

  const maxProb = Math.max(1e-9, ...analysis.top.map((x) => result.probs[x]))

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        QAOA splits the nodes of a graph into two groups to <strong>cut as many edges as
        possible</strong> (Max-Cut). Everything here runs on <em>your</em> graph: click two
        nodes to add or remove an edge, change the depth <code>p</code>, then drag the{' '}
        <strong>γ</strong> (cost) and <strong>β</strong> (mixer) sliders — or press{' '}
        <strong>Auto-tune</strong> — and watch the partition and the success probability
        respond live.
      </p>

      {/* Graph builder */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Your graph — click two nodes to toggle an edge</span>
          <span className="qaoa-stepper">
            <button type="button" onClick={() => changeNodes(-1)} disabled={n <= MIN_NODES} aria-label="Remove a node">
              <Minus size={13} />
            </button>
            <span>{n} nodes</span>
            <button type="button" onClick={() => changeNodes(1)} disabled={n >= MAX_NODES} aria-label="Add a node">
              <Plus size={13} />
            </button>
          </span>
        </div>

        <div className="qaoa-graph-wrap">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="qaoa-graph" role="img" aria-label="Editable graph">
            {edges.map(([i, j]) => {
              const a = positions[i]
              const b = positions[j]
              const cut = ((partition >> i) & 1) !== ((partition >> j) & 1)
              return (
                <line
                  key={edgeKey(i, j)}
                  x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                  className={`qaoa-edge${cut ? ' is-cut' : ''}`}
                />
              )
            })}
            {positions.map((pos, k) => {
              const side = (partition >> k) & 1
              return (
                <g
                  key={k}
                  className={`qaoa-node side-${side}${selected === k ? ' is-selected' : ''}`}
                  onClick={() => clickNode(k)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clickNode(k) } }}
                >
                  <circle cx={pos.x} cy={pos.y} r={17} />
                  <text x={pos.x} y={pos.y} dy="0.35em" textAnchor="middle">{k}</text>
                </g>
              )
            })}
          </svg>
          <div className="qaoa-legend">
            <span><span className="qaoa-dot side-0" /> Group A</span>
            <span><span className="qaoa-dot side-1" /> Group B</span>
            <span><span className="qaoa-edge-key" /> Edge cut</span>
          </div>
        </div>

        <div className="qaoa-graph-tools">
          {PRESETS.map((preset) => (
            <button key={preset.name} type="button" className="qaoa-chipbtn" onClick={() => loadPreset(preset)}>
              {preset.name}
            </button>
          ))}
          <button type="button" className="qaoa-chipbtn" onClick={randomGraph}>
            <Shuffle size={12} /> Random
          </button>
          <button type="button" className="qaoa-chipbtn" onClick={() => { setEdgeSet(new Set()); setSelected(null) }}>
            <Eraser size={12} /> Clear
          </button>
        </div>
      </div>

      {/* Live scoreboard — all driven by the student's graph + angles */}
      <div className="qaoa-scoreboard">
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">Expected cut ⟨C⟩</span>
          <span className="qaoa-stat-value">{result.expCut.toFixed(2)}</span>
          <span className="qaoa-stat-sub">avg edges cut per shot</span>
        </div>
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">Best (true Max-Cut)</span>
          <span className="qaoa-stat-value">{analysis.optCut}</span>
          <span className="qaoa-stat-sub">of {edges.length} edges</span>
        </div>
        <div className={`qaoa-stat${ratio >= 0.9 ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">Approximation ratio</span>
          <span className="qaoa-stat-value">{(ratio * 100).toFixed(0)}%</span>
          <span className="qaoa-stat-sub">⟨C⟩ / Max-Cut</span>
        </div>
        <div className={`qaoa-stat${analysis.probOpt >= 0.5 ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">P(optimal)</span>
          <span className="qaoa-stat-value">{(analysis.probOpt * 100).toFixed(0)}%</span>
          <span className="qaoa-stat-sub">chance of a best cut</span>
        </div>
      </div>

      {/* Depth + angle controls */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Circuit depth &amp; angles</span>
          <span className="qaoa-layer-pick">
            {[1, 2, 3].map((np) => (
              <button
                key={np}
                type="button"
                className={`qaoa-pill${p === np ? ' is-on' : ''}`}
                onClick={() => setLayers(np)}
              >
                p = {np}
              </button>
            ))}
          </span>
        </div>

        {Array.from({ length: p }, (_, layer) => (
          <div key={layer} className="qaoa-layer">
            <span className="qaoa-layer-tag">Layer {layer + 1}</span>
            <label className="qaoa-slider">
              <span>γ<sub>{layer + 1}</sub> <strong>{gammas[layer].toFixed(2)}</strong></span>
              <input
                type="range" min="0" max={(2 * Math.PI).toFixed(3)} step="0.01"
                value={gammas[layer]}
                onChange={(e) => setGammas((prev) => prev.map((g, i) => (i === layer ? Number(e.target.value) : g)))}
              />
            </label>
            <label className="qaoa-slider">
              <span>β<sub>{layer + 1}</sub> <strong>{betas[layer].toFixed(2)}</strong></span>
              <input
                type="range" min="0" max={Math.PI.toFixed(3)} step="0.01"
                value={betas[layer]}
                onChange={(e) => setBetas((prev) => prev.map((b, i) => (i === layer ? Number(e.target.value) : b)))}
              />
            </label>
          </div>
        ))}

        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button type="button" className="qrng-btn-primary" onClick={tune}>
            <Wand2 size={16} /> Auto-tune angles
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={resetAngles}>
            <RotateCcw size={14} /> Reset angles
          </button>
        </div>
      </div>

      {/* Outcome landscape */}
      <div className="qrng-histogram">
        <div className="qrng-hist-head">
          <span className="qrng-stream-label">Most likely measurements</span>
          <span className={`qrng-uniformity${analysis.bestCut === analysis.optCut ? ' is-good' : ' is-biased'}`}>
            <Scissors size={12} style={{ verticalAlign: '-1px' }} /> Top answer {bitString} cuts {analysis.bestCut}/{analysis.optCut}
          </span>
        </div>
        <div className="bell-amps">
          {analysis.top.map((x) => {
            const bits = Array.from({ length: n }, (_, k) => (x >> k) & 1).join('')
            const prob = result.probs[x]
            const isOpt = result.cuts[x] === analysis.optCut && analysis.optCut > 0
            return (
              <div key={x} className="bell-amp-row">
                <span className="bell-amp-ket" style={isOpt ? { color: 'var(--_level-color)' } : undefined}>
                  {bits}
                </span>
                <span className="bell-amp-track">
                  <span
                    className="bell-amp-fill"
                    style={{
                      width: `${(prob / maxProb) * 100}%`,
                      ...(isOpt ? { background: 'var(--_level-color)' } : {}),
                    }}
                  />
                </span>
                <span className="bell-amp-val">cut {result.cuts[x]} · {(prob * 100).toFixed(1)}%</span>
              </div>
            )
          })}
        </div>
      </div>

      {edges.length === 0 ? (
        <p className="qrng-empty">
          Your graph has no edges. Click two nodes to connect them, or load a preset above.
        </p>
      ) : (
        <p className="qrng-empty">
          <Sparkles size={13} style={{ verticalAlign: '-1px' }} /> Hand-tune the sliders to push the
          approximation ratio up, then hit <strong>Auto-tune</strong> to see how close a classical
          optimizer gets. Add a layer (higher <code>p</code>) and tune again — deeper circuits can
          reach a higher cut.
        </p>
      )}
    </div>
  )
}
