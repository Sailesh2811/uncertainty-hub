import { useMemo, useState } from 'react'
import { Wand2, RotateCcw, Plus, Minus, Sparkles, Gauge, Boxes } from 'lucide-react'

// Interactive constrained-QAOA scheduling lab.
//
// This is the operations-research face of QAOA: a small JOB-SHOP / load-balancing
// problem solved as a *constrained* QUBO. Every number on screen is recomputed
// live from a real, exact complex state-vector QAOA simulation of the student's
// own problem instance.
//
// Encoding (the general one used for vehicle routing / job-shop):
//   * M = 2 machines, J jobs each with a processing time p_j.
//   * one binary variable x_{j,m} per (job, machine): "job j runs on machine m".
//   * ONE-HOT CONSTRAINT: each job must land on exactly one machine.
//       Sum_m x_{j,m} = 1  ->  penalty  lambda * (Sum_m x_{j,m} - 1)^2.
//   * OBJECTIVE: balance the machines (minimise makespan). We use the smooth
//       load-square objective  Sum_m (load_m)^2 , which is smallest when the
//       total work is split evenly.
//   * TOTAL COST  f(x) = Sum_m load_m^2  +  lambda * Sum_j (Sum_m x_{j,m} - 1)^2.
//
// QAOA phases each computational-basis state by exp(-i*gamma*f(x)) (f is diagonal
// in the Z basis, so no gate decomposition is needed for the simulation), then
// applies the standard RX(2*beta) mixer. The student tunes gamma/beta (or presses
// Auto-tune, a classical coordinate optimiser) and the PENALTY WEIGHT lambda -
// the central lever of constrained QAOA: too small and infeasible schedules
// dominate; too large and the objective landscape is washed out.

const M = 2 // machines (A, B)
const JOB_COLORS = ['#6ee7ff', '#94A3B8', '#f472b6', '#F472B6', '#2DD4BF']
const MACHINE_LABEL = ['A', 'B']
const MIN_JOBS = 2
const MAX_JOBS = 4

// --- problem analysis --------------------------------------------------------

// Decode basis state x into per-job machine bits, machine loads, penalty.
function analyzeState(x, jobs) {
  const loads = [0, 0]
  let penalty = 0
  for (let j = 0; j < jobs.length; j++) {
    const b0 = (x >> (M * j)) & 1
    const b1 = (x >> (M * j + 1)) & 1
    const s = b0 + b1
    penalty += (s - 1) * (s - 1) // one-hot: 0 when exactly one machine chosen
    loads[0] += jobs[j] * b0
    loads[1] += jobs[j] * b1
  }
  const objective = loads[0] * loads[0] + loads[1] * loads[1]
  return { loads, penalty, objective, makespan: Math.max(loads[0], loads[1]), feasible: penalty === 0 }
}

// Precompute the diagonal cost f(x) for every basis state.
function buildCosts(jobs, lambda) {
  const n = M * jobs.length
  const dim = 1 << n
  const cost = new Float64Array(dim)
  const feasible = new Uint8Array(dim)
  const makespan = new Float64Array(dim)
  const info = new Array(dim)
  let maxFeasObj = 1
  for (let x = 0; x < dim; x++) {
    const a = analyzeState(x, jobs)
    cost[x] = a.objective + lambda * a.penalty
    feasible[x] = a.feasible ? 1 : 0
    makespan[x] = a.makespan
    info[x] = a
    if (a.feasible && a.objective > maxFeasObj) maxFeasObj = a.objective
  }
  // gamma resolution is set by the objective scale so feasible states separate
  const gammaMax = (2 * Math.PI) / maxFeasObj
  return { n, dim, cost, feasible, makespan, info, gammaMax }
}

// --- exact QAOA state-vector simulator (diagonal cost) -----------------------

function runQAOA(n, cost, gammas, betas) {
  const dim = 1 << n
  const re = new Float64Array(dim)
  const im = new Float64Array(dim)
  re.fill(1 / Math.sqrt(dim)) // |+...+>
  for (let layer = 0; layer < gammas.length; layer++) {
    const g = gammas[layer]
    for (let x = 0; x < dim; x++) {
      const ph = -g * cost[x]
      const c = Math.cos(ph), s = Math.sin(ph)
      const r = re[x], ii = im[x]
      re[x] = r * c - ii * s
      im[x] = r * s + ii * c
    }
    const b = betas[layer]
    const cb = Math.cos(b), sb = Math.sin(b)
    for (let q = 0; q < n; q++) {
      const mask = 1 << q
      for (let x = 0; x < dim; x++) {
        if ((x & mask) === 0) {
          const y = x | mask
          const r0 = re[x], i0 = im[x], r1 = re[y], i1 = im[y]
          re[x] = cb * r0 + sb * i1
          im[x] = cb * i0 - sb * r1
          re[y] = cb * r1 + sb * i0
          im[y] = cb * i1 - sb * r0
        }
      }
    }
  }
  const probs = new Float64Array(dim)
  for (let x = 0; x < dim; x++) probs[x] = re[x] * re[x] + im[x] * im[x]
  return probs
}

function expectedCost(probs, cost) {
  let e = 0
  for (let x = 0; x < probs.length; x++) e += probs[x] * cost[x]
  return e
}

// Classical coordinate-descent over the angles to MINIMISE the expected cost.
function autoTune(n, cost, p, gammaMax) {
  const g = new Array(p).fill(gammaMax * 0.3)
  const b = new Array(p).fill(0.4)
  const GRID = 40
  for (let pass = 0; pass < 4; pass++) {
    for (let layer = 0; layer < p; layer++) {
      let best = Infinity, bv = g[layer]
      for (let t = 0; t < GRID; t++) {
        g[layer] = (gammaMax * t) / GRID
        const e = expectedCost(runQAOA(n, cost, g, b), cost)
        if (e < best) { best = e; bv = g[layer] }
      }
      g[layer] = bv
      best = Infinity; bv = b[layer]
      for (let t = 0; t < GRID; t++) {
        b[layer] = (Math.PI * t) / GRID
        const e = expectedCost(runQAOA(n, cost, g, b), cost)
        if (e < best) { best = e; bv = b[layer] }
      }
      b[layer] = bv
    }
  }
  return { g, b }
}

// --- component ---------------------------------------------------------------

export default function QAOALogisticsLab() {
  const [jobs, setJobs] = useState([3, 2, 4])
  const [lambda, setLambda] = useState(6)
  const [p, setP] = useState(1)
  const [gammas, setGammas] = useState([0.03])
  const [betas, setBetas] = useState([0.5])

  const model = useMemo(() => buildCosts(jobs, lambda), [jobs, lambda])

  const probs = useMemo(
    () => runQAOA(model.n, model.cost, gammas.slice(0, p), betas.slice(0, p)),
    [model, gammas, betas, p]
  )

  // brute-force optimum + how QAOA is doing on this instance
  const analysis = useMemo(() => {
    const { dim, feasible, makespan, info, cost } = model
    let optMakespan = Infinity
    let optObjective = Infinity
    for (let x = 0; x < dim; x++) {
      if (feasible[x]) {
        if (makespan[x] < optMakespan) optMakespan = makespan[x]
        if (info[x].objective < optObjective) optObjective = info[x].objective
      }
    }
    // most-likely FEASIBLE schedule (the answer we would report)
    let bestX = -1
    for (let x = 0; x < dim; x++) {
      if (feasible[x] && (bestX < 0 || probs[x] > probs[bestX])) bestX = x
    }
    // most-likely state overall (may be infeasible) for the ranked list
    const order = [...Array(dim).keys()].sort((a, c) => probs[c] - probs[a])
    const top = order.slice(0, 8)
    let feasProb = 0
    let optProb = 0
    for (let x = 0; x < dim; x++) {
      if (feasible[x]) {
        feasProb += probs[x]
        if (makespan[x] === optMakespan) optProb += probs[x]
      }
    }
    return {
      optMakespan, optObjective, bestX, top, feasProb, optProb,
      expCost: expectedCost(probs, cost),
      totalWork: jobs.reduce((a, b) => a + b, 0),
    }
  }, [model, probs, jobs])

  const bestInfo = analysis.bestX >= 0 ? model.info[analysis.bestX] : null
  const ratio = bestInfo && bestInfo.makespan > 0 ? analysis.optMakespan / bestInfo.makespan : 0

  // --- editing ---------------------------------------------------------------
  function setJobDur(idx, delta) {
    setJobs((prev) => prev.map((d, i) => (i === idx ? Math.max(1, Math.min(6, d + delta)) : d)))
  }
  function changeJobs(delta) {
    setJobs((prev) => {
      const next = Math.max(MIN_JOBS, Math.min(MAX_JOBS, prev.length + delta))
      if (next === prev.length) return prev
      if (next > prev.length) return [...prev, 3]
      return prev.slice(0, next)
    })
  }
  function setLayers(np) {
    setP(np)
    setGammas((prev) => { const o = prev.slice(0, np); while (o.length < np) o.push(0.03); return o })
    setBetas((prev) => { const o = prev.slice(0, np); while (o.length < np) o.push(0.5); return o })
  }
  function tune() {
    const { g, b } = autoTune(model.n, model.cost, p, model.gammaMax)
    setGammas(g)
    setBetas(b)
  }
  function resetAngles() {
    setGammas(new Array(p).fill(model.gammaMax * 0.3))
    setBetas(new Array(p).fill(0.5))
  }

  const maxTopProb = Math.max(1e-9, ...analysis.top.map((x) => probs[x]))

  // per-job machine label for a state ('A' | 'B' | '×' conflict | '–' none)
  function schedLabel(x) {
    return jobs.map((_, j) => {
      const b0 = (x >> (M * j)) & 1
      const b1 = (x >> (M * j + 1)) & 1
      if (b0 && b1) return '×'
      if (b0) return 'A'
      if (b1) return 'B'
      return '–'
    }).join(' ')
  }

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        This is QAOA doing an <strong>operations-research</strong> job: assign {jobs.length} jobs to{' '}
        <strong>2 machines</strong> to balance the workload (minimise the makespan). The catch is the{' '}
        <strong>constraint</strong> — every job must run on <em>exactly one</em> machine — which we
        enforce with a <strong>penalty term</strong> <code>λ·(Σ x − 1)²</code> added to the QUBO cost.
        Tune the angles, then push the <strong>penalty weight λ</strong>: too small and infeasible
        schedules take over, too large and the balance objective washes out. Everything updates live
        from an exact {model.n}-qubit QAOA state vector.
      </p>

      {/* Job editor */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            <Boxes size={13} style={{ verticalAlign: '-2px' }} /> Jobs &amp; processing times
          </span>
          <span className="qaoa-stepper">
            <button type="button" onClick={() => changeJobs(-1)} disabled={jobs.length <= MIN_JOBS} aria-label="Remove a job">
              <Minus size={13} />
            </button>
            <span>{jobs.length} jobs</span>
            <button type="button" onClick={() => changeJobs(1)} disabled={jobs.length >= MAX_JOBS} aria-label="Add a job">
              <Plus size={13} />
            </button>
          </span>
        </div>
        <div className="qaoa-graph-tools" style={{ gap: 'var(--space-sm)' }}>
          {jobs.map((d, j) => (
            <span key={j} className="qaoa-stepper" style={{ borderColor: JOB_COLORS[j] }}>
              <span
                style={{
                  width: 10, height: 10, borderRadius: 3, background: JOB_COLORS[j],
                  display: 'inline-block', marginRight: 4,
                }}
              />
              <button type="button" onClick={() => setJobDur(j, -1)} disabled={d <= 1} aria-label={`Shorten job ${j + 1}`}>
                <Minus size={12} />
              </button>
              <span>J{j + 1} · {d}h</span>
              <button type="button" onClick={() => setJobDur(j, 1)} disabled={d >= 6} aria-label={`Lengthen job ${j + 1}`}>
                <Plus size={12} />
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Scoreboard */}
      <div className="qaoa-scoreboard">
        <div className={`qaoa-stat${analysis.feasProb >= 0.6 ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">Feasible probability</span>
          <span className="qaoa-stat-value">{(analysis.feasProb * 100).toFixed(0)}%</span>
          <span className="qaoa-stat-sub">shots obeying the constraint</span>
        </div>
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">Best makespan (brute force)</span>
          <span className="qaoa-stat-value">{Number.isFinite(analysis.optMakespan) ? analysis.optMakespan : '–'}h</span>
          <span className="qaoa-stat-sub">of {analysis.totalWork}h total work</span>
        </div>
        <div className={`qaoa-stat${ratio >= 0.999 ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">QAOA top schedule</span>
          <span className="qaoa-stat-value">{bestInfo ? `${bestInfo.makespan}h` : '–'}</span>
          <span className="qaoa-stat-sub">{ratio >= 0.999 ? 'optimal' : `${(ratio * 100).toFixed(0)}% of optimum`}</span>
        </div>
        <div className={`qaoa-stat${analysis.optProb >= 0.4 ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">P(optimal &amp; feasible)</span>
          <span className="qaoa-stat-value">{(analysis.optProb * 100).toFixed(0)}%</span>
          <span className="qaoa-stat-sub">lands on a best schedule</span>
        </div>
      </div>

      {/* Best schedule Gantt */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Most-likely feasible schedule</span>
          <span className="vqe-bond-readout">
            {bestInfo ? `loads  A=${bestInfo.loads[0]}h · B=${bestInfo.loads[1]}h` : 'no feasible schedule yet'}
          </span>
        </div>
        {bestInfo ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '4px 2px' }}>
            {[0, 1].map((m) => {
              const scale = 100 / Math.max(1, analysis.totalWork)
              return (
                <div key={m} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 74, color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                    Machine {MACHINE_LABEL[m]}
                  </span>
                  <div style={{ flex: 1, display: 'flex', gap: 2, height: 26 }}>
                    {jobs.map((d, j) => {
                      const onThis = (analysis.bestX >> (M * j + m)) & 1
                      if (!onThis) return null
                      return (
                        <div
                          key={j}
                          title={`Job ${j + 1}: ${d}h`}
                          style={{
                            width: `${d * scale}%`, background: JOB_COLORS[j], borderRadius: 4,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: '#0b0f1a', fontSize: '0.72rem', fontWeight: 700,
                          }}
                        >
                          J{j + 1}
                        </div>
                      )
                    })}
                  </div>
                  <span style={{ width: 34, textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                    {bestInfo.loads[m]}h
                  </span>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="qrng-empty" style={{ margin: 0 }}>
            The circuit is putting almost no amplitude on a valid schedule — raise the penalty weight λ.
          </p>
        )}
      </div>

      {/* Penalty weight */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            <Gauge size={13} style={{ verticalAlign: '-2px' }} /> Penalty weight λ
          </span>
          <span className="vqe-bond-readout">how hard the constraint is enforced</span>
        </div>
        <div className="qaoa-layer">
          <label className="qaoa-slider">
            <span>λ <strong>{lambda.toFixed(1)}</strong></span>
            <input
              type="range" min="0" max="30" step="0.5" value={lambda}
              onChange={(e) => setLambda(Number(e.target.value))}
            />
          </label>
        </div>
      </div>

      {/* Depth + angles */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Circuit depth &amp; angles</span>
          <span className="qaoa-layer-pick">
            {[1, 2, 3].map((np) => (
              <button key={np} type="button" className={`qaoa-pill${p === np ? ' is-on' : ''}`} onClick={() => setLayers(np)}>
                p = {np}
              </button>
            ))}
          </span>
        </div>

        {Array.from({ length: p }, (_, layer) => (
          <div key={layer} className="qaoa-layer">
            <span className="qaoa-layer-tag">Layer {layer + 1}</span>
            <label className="qaoa-slider">
              <span>γ<sub>{layer + 1}</sub> <strong>{gammas[layer].toFixed(3)}</strong></span>
              <input
                type="range" min="0" max={model.gammaMax.toFixed(4)} step={(model.gammaMax / 200).toFixed(5)}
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
          <span className="qrng-stream-label">Most likely measurements (A / B per job)</span>
          <span className={`qrng-uniformity${analysis.feasProb >= 0.6 ? ' is-good' : ' is-biased'}`}>
            {(analysis.feasProb * 100).toFixed(0)}% feasible
          </span>
        </div>
        <div className="bell-amps">
          {analysis.top.map((x) => {
            const feas = model.feasible[x]
            const info = model.info[x]
            const prob = probs[x]
            return (
              <div key={x} className="bell-amp-row">
                <span
                  className="bell-amp-ket"
                  style={{ letterSpacing: '0.12em', color: feas ? 'var(--_level-color)' : 'var(--text-secondary)' }}
                >
                  {schedLabel(x)}
                </span>
                <span className="bell-amp-track">
                  <span
                    className="bell-amp-fill"
                    style={{
                      width: `${(prob / maxTopProb) * 100}%`,
                      ...(feas ? { background: 'var(--_level-color)' } : { opacity: 0.5 }),
                    }}
                  />
                </span>
                <span className="bell-amp-val">
                  {feas ? `makespan ${info.makespan}h` : 'infeasible'} · {(prob * 100).toFixed(1)}%
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <p className="qrng-empty">
        <Sparkles size={13} style={{ verticalAlign: '-1px' }} />{' '}
        {analysis.feasProb < 0.4 ? (
          <>Most of the amplitude is on <strong>infeasible</strong> schedules (× = both machines, – =
            none). Raise <strong>λ</strong> and re-tune so the penalty pushes those states up in cost
            and out of the state vector.</>
        ) : ratio >= 0.999 && analysis.optProb >= 0.4 ? (
          <>Solved: the constraint is satisfied and QAOA concentrates on an optimal, balanced schedule.
            Try adding a job or a second layer (higher <code>p</code>) and re-tune to see the depth
            help on a harder instance.</>
        ) : (
          <>Feasible but not yet optimal. Press <strong>Auto-tune</strong>, add a layer
            (<code>p</code>), or nudge <strong>λ</strong> — you want feasibility high <em>and</em> the
            top schedule at the brute-force makespan.</>
        )}
      </p>
    </div>
  )
}
