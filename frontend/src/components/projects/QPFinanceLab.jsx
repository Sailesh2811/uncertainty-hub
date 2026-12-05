import { useCallback, useMemo, useState } from 'react'
import {
  TrendingUp, Compass, Wand2, ArrowRight, Check, Target, Play, RotateCcw, Cpu,
} from 'lucide-react'
import {
  MARKET, marketOf, stats, bruteForce, greedy, minimalPenalty, weight, ising,
  qaoaProbs, tune, circuitCost, noisyProbs, xyPairs,
} from '../../lib/quantum/portfolio.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the portfolio optimisation project (intermediate).
//
// The lab this replaces reported QAOA's pick without ever comparing it with
// the simplest alternative, picking a basket that meets the budget at random,
// and QAOA usually lost that comparison. It also defaulted to a penalty of 1,
// which swamps returns and risks so thoroughly that the tuned circuit is the
// uniform superposition. Here every quantum number sits next to three
// classical ones (brute force, greedy and random guessing), and the student
// can watch the penalty stop working in both directions.
//
// Everything comes from lib/quantum/portfolio.js, which the code track mirrors
// and which is checked against Qiskit and Aer in its test.
//
// Three modules, three questions:
//   1. **Market**: which assets, how much risk aversion, what budget, and what
//      the classical answers are.
//   2. **Solver**: penalty QAOA against a mixer that cannot break the budget,
//      at depth 1 to 3.
//   3. **Hardware**: what the circuit costs, routed and not, and how much
//      gate error it takes to fall below random guessing.

const STAGES = [
  { id: 'market', label: 'Market' },
  { id: 'solver', label: 'Solver' },
  { id: 'hardware', label: 'Hardware' },
]

const MIXERS = [
  { id: 'x', label: 'Penalty and X mixer', note: 'budget kept by a penalty' },
  { id: 'xy', label: 'XY mixer from the Dicke state', note: 'budget built in' },
]
const LAMBDAS = [0.01, 0.03, 0.05, 0.1, 0.3, 1]
const ERRORS = [0, 0.003, 0.01, 0.03]
const DEFAULT_ASSETS = [0, 1, 2, 3, 4]

const pct = (v, d = 0) => (v == null ? '--' : `${(v * 100).toFixed(d)}%`)
const basketName = (k, names) => names.filter((_, i) => (k >> i) & 1).join(' + ') || 'nothing'

/* Every basket on a risk and return plane. Baskets that meet the budget are
   filled; the rest are rings. Size is the probability the circuit gives it,
   so the plot shows where the quantum state has put its weight. */
function Frontier({ market, B, probs, opt, pick }) {
  const W = 460
  const H = 220
  const pad = 32
  const n = market.mu.length
  const pts = Array.from({ length: 2 ** n }, (_, k) => ({ k, ...stats(k, market) })).filter((p) => p.held > 0)
  const maxR = Math.max(...pts.map((p) => p.risk)) * 1.05
  const maxRet = Math.max(...pts.map((p) => p.ret)) * 1.05
  const xOf = (r) => pad + (r / maxR) * (W - pad - 12)
  const yOf = (v) => H - pad - (v / maxRet) * (H - pad - 14)
  const pmax = probs ? Math.max(...probs) : 1

  return (
    <div className="pfo-plot">
      <span className="qrng-screen-label">Every basket: its risk against its return</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Risk and return of every basket">
        <line x1={pad} y1={H - pad} x2={W - 8} y2={H - pad} className="pfo-axis" />
        <line x1={pad} y1={10} x2={pad} y2={H - pad} className="pfo-axis" />
        {pts.map((p) => {
          const size = probs ? 2.5 + 9 * Math.sqrt(probs[p.k] / pmax) : 3.5
          return (
            <circle key={p.k} cx={xOf(p.risk)} cy={yOf(p.ret)} r={size}
              className={`pfo-pt${p.held === B ? ' is-feasible' : ''}${p.k === opt ? ' is-opt' : ''}`} />
          )
        })}
        {pick != null && pick > 0 && (
          <circle cx={xOf(stats(pick, market).risk)} cy={yOf(stats(pick, market).ret)} r={14} className="pfo-pick" />
        )}
        <text x={W - 8} y={H - 10} textAnchor="end" className="pfo-axis-text">risk (volatility) →</text>
        <text x={pad + 4} y={20} className="pfo-axis-text">return ↑</text>
      </svg>
      <span className="qrng-screen-hint">
        Each dot is one basket of assets. Filled dots hold exactly the budget, rings do not, and the
        outlined dot is the best basket. After a run, a bigger dot is a basket the circuit returns
        more often, and the large ring marks the one it returns most.
      </span>
    </div>
  )
}

export default function QPFinanceLab() {
  const [assets, setAssets] = useState(DEFAULT_ASSETS)
  const [q, setQ] = useState(2.5)
  const [B, setB] = useState(2)
  const [lam, setLam] = useState(0.05)
  const [mixer, setMixer] = useState('x')
  const [p, setP] = useState(1)
  const [p2, setP2] = useState(0)
  const [stage, setStage] = useState('market')
  const [run, setRun] = useState(null)

  const market = useMemo(() => marketOf(assets), [assets])
  const n = assets.length
  const params = useMemo(() => ({ q, lam, B }), [q, lam, B])
  const bf = useMemo(() => bruteForce(market, params), [market, params])
  const greedyPick = useMemo(() => greedy(market, params), [market, params])
  const lamMin = useMemo(() => minimalPenalty(market, params), [market, params])
  const model = useMemo(() => ising(market, params), [market, params])
  const cost = circuitCost(model, { mixer, p })
  const random = 1 / bf.feasibleCount
  const optInfeasible = weight(bf.best) !== B

  const fresh = (fn) => (...args) => { setRun(null); fn(...args) }
  const toggleAsset = (i) => {
    const next = assets.includes(i) ? assets.filter((a) => a !== i) : [...assets, i].sort((a, b) => a - b)
    if (next.length < 3) return
    setRun(null)
    if (B >= next.length) setB(next.length - 1)
    setAssets(next)
  }
  const changeQ = fresh(setQ)
  const changeB = fresh(setB)
  const changeLam = fresh(setLam)
  const changeMixer = fresh(setMixer)
  const changeP = fresh(setP)
  const changeP2 = fresh(setP2)

  // Tune and evaluate. `over` lets a coach action change a setting and run in
  // the same click, so its label can promise both.
  const solve = useCallback((over = {}) => {
    const mx = over.mixer ?? mixer
    const depth = over.p ?? p
    const noise = over.p2 ?? p2
    const t = tune(model, bf.E, depth, { mixer: mx, B })
    const ideal = qaoaProbs(model, t.gammas, t.betas, { mixer: mx, B })
    const cx = circuitCost(model, { mixer: mx, p: depth }).cx
    const { probs, fidelity } = noise ? noisyProbs(ideal, cx, noise) : { probs: ideal, fidelity: 1 }
    let pick = 0
    for (let k = 1; k < probs.length; k += 1) if (probs[k] > probs[pick]) pick = k
    const feasible = [...probs].reduce((s, v, k) => (weight(k) === B ? s + v : s), 0)
    if (over.mixer) setMixer(over.mixer)
    if (over.p) setP(over.p)
    if (over.p2 != null) setP2(over.p2)
    setRun({
      probs, pick, pOpt: probs[bf.bestFeasible], pIdeal: ideal[bf.bestFeasible], feasible,
      fidelity, mixer: mx, p: depth, p2: noise, gammas: t.gammas, betas: t.betas, cx,
    })
  }, [model, bf, B, mixer, p, p2])

  const stageDone = {
    market: run != null,
    solver: run != null && run.mixer === 'xy' && run.pOpt > random,
    hardware: run != null && run.p2 > 0,
  }

  let coach
  if (optInfeasible) {
    coach = {
      text: <>At λ = {lam} the penalty is too weak. The basket with the lowest energy is {basketName(bf.best, market.names)}, and it holds {weight(bf.best)} assets when the budget is {B}. The smallest penalty that fixes this is {lamMin.toFixed(3)}.</>,
      cta: { label: 'Raise the penalty to just above that', run: () => changeLam(LAMBDAS.find((v) => v > lamMin) ?? 1) },
      jump: 'market',
    }
  } else if (!run) {
    coach = {
      text: <>The best basket is {basketName(bf.bestFeasible, market.names)}. That was found by trying all {2 ** n} baskets. {bf.feasibleCount} baskets meet the budget, so a random pick among them is right {pct(random)} of the time. Tune a QAOA circuit with {p} {p === 1 ? 'layer' : 'layers'} and see whether it does better.</>,
      cta: { label: 'Tune QAOA', run: () => solve() },
      jump: null,
    }
  } else if (run.mixer === 'x' && !run.p2) {
    const beat = run.pOpt > random
    coach = {
      text: <>Penalty QAOA returns the best basket {pct(run.pOpt, 1)} of the time and meets the budget {pct(run.feasible)} of the time. A random pick among baskets on budget gives {pct(random, 1)}. {beat ? 'It edges ahead here, which is unusual.' : 'It loses.'} Most of the circuit's effort goes into keeping the budget. A mixer that only swaps a held asset for one not held never breaks the budget at all.</>,
      cta: { label: 'Switch to the XY mixer and tune', run: () => solve({ mixer: 'xy' }) },
      jump: 'solver',
    }
  } else if (run.mixer === 'xy' && run.p < 3 && !run.p2) {
    coach = {
      text: <>Every shot now meets the budget. The best basket comes out {pct(run.pOpt, 1)} of the time, against {pct(random, 1)} for random guessing. The circuit starts at exactly the random level, so all of the gain is QAOA's. Add layers and watch it grow, though not always evenly.</>,
      cta: { label: 'Go to depth 3 and tune', run: () => solve({ p: 3 }) },
      jump: 'solver',
    }
  } else if (!run.p2) {
    coach = {
      text: <>{pct(run.pOpt, 1)} with 3 layers, against {pct(random, 1)} for random guessing. The greedy rule, a few lines of ordinary code, {greedyPick === bf.bestFeasible ? 'finds the best basket outright' : 'misses the best basket here'}. Now put the {run.cx} CNOT gates on a real device.</>,
      cta: { label: 'Add 1% gate error and tune', run: () => solve({ p2: 0.01 }) },
      jump: 'hardware',
    }
  } else {
    coach = {
      text: <>At {(run.p2 * 100).toFixed(1)}% error per CNOT only {pct(run.fidelity)} of runs have no gate error. The chance of the best basket falls to {pct(run.pOpt, 1)}, and {run.pOpt > random ? 'it still beats' : 'it is now below'} random guessing at {pct(random, 1)}. Only {pct(run.feasible)} of shots meet the budget, because one error can change how many assets are held.</>,
      cta: null,
      jump: 'hardware',
    }
  }

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    risk: q !== 2.5,
    tuned: run != null,
    assets: n !== DEFAULT_ASSETS.length,
    noisy: run != null && run.p2 > 0,
  })

  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  return (
    <div className="qrng-lab pfo-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><TrendingUp size={14} /> Picking a basket with QAOA</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {n} assets, hold {B}</span>
            <span className={`qrng-lamp is-${optInfeasible ? 'warn' : 'idle'}`}>
              <span className="qrng-lamp-dot" /> {mixer === 'xy' ? 'XY mixer' : `penalty λ = ${lam}`}
            </span>
            <span className={`qrng-lamp is-${p2 ? 'warn' : 'idle'}`} role="status">
              <span className="qrng-lamp-dot" /> {p2 ? `${(p2 * 100).toFixed(1)}% per CNOT` : 'no noise'}
            </span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> find the best basket of {B} assets with QAOA. Then check it against
            three plain methods: picking a basket at random, adding one asset at a time, and trying
            every basket.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Chance of the best basket</span>
            <span className="qrng-readout-value">{run ? pct(run.pOpt, 1) : '--'}</span>
            <span className="sr-only" aria-live="polite">
              {run ? `Run finished: chance of the optimum ${pct(run.pOpt, 1)}, a random feasible guess ${pct(random, 1)}.` : ''}
            </span>
            <span className="qrng-readout-meta">
              <span className="pfo-meta-line">random feasible guess {pct(random, 1)}</span>
              {run && (
                <span className={`pfo-meta-line ${run.pOpt > random ? 'pfo-good' : 'pfo-bad'}`}>
                  {run.pOpt > random ? `${(run.pOpt / random).toFixed(1)}× random` : 'below random guessing'}
                </span>
              )}
              <span className="pfo-meta-line">on budget {run ? pct(run.feasible) : '--'}</span>
              <span className="pfo-meta-line">optimum {basketName(bf.bestFeasible, market.names)}</span>
            </span>
          </div>
          <div className="pfo-display">
            <Frontier market={market} B={B} probs={run ? run.probs : null} opt={bf.bestFeasible} pick={run ? run.pick : null} />
          </div>
        </div>

        <div className="qrng-transport">
          <div className="qrng-control-btns" style={{ flexWrap: 'wrap' }}>
            <span className="pfo-inline-label">Depth p</span>
            {[1, 2, 3].map((d) => (
              <button key={d} type="button" aria-pressed={p === d} aria-label={`Depth p ${d}`} className={p === d ? 'qrng-btn-primary' : 'qrng-btn-ghost'}
                onClick={() => changeP(d)}>{d}</button>
            ))}
          </div>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-primary" onClick={() => solve()} disabled={optInfeasible && mixer === 'x'}>
              <Play size={15} /> Tune QAOA
            </button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => setRun(null)}
              disabled={!run} aria-label="Clear the run" title="Clear the run">
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text">
          <span className="qrng-coach-label">Next step</span>
          {coach.text}
        </p>
        <div className="qrng-coach-actions">
          {coach.cta && (
            <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={coach.cta.run}>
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

      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Lab modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button key={st.id} type="button" role="tab" aria-selected={stage === st.id}
              tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}>
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'market' && <span className="qrng-rail-note">{bf.feasibleCount} baskets on budget</span>}
              {st.id === 'solver' && <span className="qrng-rail-note">{MIXERS.find((m) => m.id === mixer).note}</span>}
              {st.id === 'hardware' && <span className="qrng-rail-note">{cost.cx} CNOTs</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'market' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The assets, the goal and the plain answers</span>
              </header>
              <p className="qrng-alpha-note">
                Each asset is one qubit: 1 if you hold it, 0 if not. The circuit looks for the basket
                with the lowest energy, q·risk − return + λ·(assets held − B)². Risk is the variance
                of the basket: how much its value swings. The last term is the penalty for missing
                the budget B. Pick between three and six assets.
              </p>
              <div className="pfo-assets">
                {MARKET.map((a, i) => {
                  const on = assets.includes(i)
                  const held = on && (bf.bestFeasible >> assets.indexOf(i)) & 1
                  return (
                    <button key={a.name} type="button" aria-pressed={on}
                      className={`pfo-asset${on ? ' is-on' : ''}${held ? ' is-held' : ''}`}
                      onClick={() => toggleAsset(i)}>
                      <span className="pfo-asset-name">{a.name}</span>
                      <span className="pfo-asset-stat">return {(a.mu * 100).toFixed(0)}%, volatility {(a.sigma * 100).toFixed(0)}%</span>
                      {held ? <span className="pfo-asset-badge">in the best basket</span> : null}
                    </button>
                  )
                })}
              </div>
              <div className="pfo-sliders">
                <label className="qrng-shots">
                  <span>Risk aversion q <strong>{q.toFixed(1)}</strong> (how much risk counts)</span>
                  <input type="range" min="0" max="6" step="0.5" value={q}
                    onChange={(e) => changeQ(Number(e.target.value))} aria-label="Risk aversion q"
                    aria-valuetext={`q ${q.toFixed(1)}`} />
                </label>
                <label className="qrng-shots">
                  <span>Budget B: hold <strong>{B}</strong> of {n}</span>
                  <input type="range" min="1" max={n - 1} step="1" value={B}
                    onChange={(e) => changeB(Number(e.target.value))} aria-label="Budget B"
                    aria-valuetext={`${B} of ${n} assets`} />
                </label>
                <label className="qrng-shots">
                  <span>Penalty λ <strong>{lam}</strong></span>
                  <input type="range" min="0" max={LAMBDAS.length - 1} step="1"
                    value={Math.max(0, LAMBDAS.indexOf(lam))}
                    onChange={(e) => changeLam(LAMBDAS[Number(e.target.value)])} aria-label="Penalty λ"
                    aria-valuetext={`lambda ${lam}`} />
                </label>
              </div>
              <table className="lab-facts">
                <tbody>
                  <tr><th>Trying all {2 ** n} baskets (brute force)</th><td className="pfo-good">{basketName(bf.bestFeasible, market.names)}</td></tr>
                  <tr>
                    <th>Greedy: add the best asset, one at a time</th>
                    <td className={greedyPick === bf.bestFeasible ? 'pfo-good' : 'pfo-bad'}>
                      {basketName(greedyPick, market.names)}{greedyPick === bf.bestFeasible ? '' : ' (misses)'}
                    </td>
                  </tr>
                  <tr><th>A random basket on budget is the best one</th><td>{pct(random, 1)}<small> 1 in {bf.feasibleCount}</small></td></tr>
                  <tr>
                    <th>Smallest penalty that works</th>
                    <td className={optInfeasible ? 'pfo-bad' : undefined}>
                      {lamMin.toFixed(3)}{optInfeasible ? <small> above the current λ</small> : <small> below the current λ</small>}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>
          )}

          {stage === 'solver' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Two ways to keep to the budget</span>
              </header>
              <p className="qrng-alpha-note">
                Penalty QAOA starts with every basket at once and uses λ to push down the ones that
                break the budget. The XY mixer starts in the Dicke state: every basket that meets the
                budget, and no other. It only swaps a held asset for one not held, so it can never
                break the budget. In both, the angles γ and β are tuned one layer at a time to make
                the average energy as low as possible.
              </p>
              <div className="qrng-control-btns" style={{ flexWrap: 'wrap' }}>
                {MIXERS.map((m) => (
                  <button key={m.id} type="button" aria-pressed={mixer === m.id} className={mixer === m.id ? 'qrng-btn-primary' : 'qrng-btn-ghost'}
                    onClick={() => changeMixer(m.id)}>{m.label}</button>
                ))}
              </div>
              <table className="lab-facts">
                <tbody>
                  <tr><th>Layers (depth p)</th><td>{p}<small> each layer is one cost step and one mixer step</small></td></tr>
                  <tr><th>Tuned γ</th><td>{run ? run.gammas.map((g) => g.toFixed(3)).join(', ') : '--'}</td></tr>
                  <tr><th>Tuned β</th><td>{run ? run.betas.map((b) => b.toFixed(3)).join(', ') : '--'}</td></tr>
                  <tr><th>Chance of the best basket</th><td>{run ? pct(run.pOpt, 1) : '--'}<small> random {pct(random, 1)}</small></td></tr>
                  <tr><th>Shots on budget</th><td>{run ? pct(run.feasible, 1) : '--'}</td></tr>
                  <tr><th>Basket returned most often</th><td>{run ? basketName(run.pick, market.names) : '--'}</td></tr>
                </tbody>
              </table>
            </section>
          )}

          {stage === 'hardware' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">What the circuit costs, and when noise wins</span>
              </header>
              <p className="qrng-alpha-note">
                The penalty ties every asset to every other one, so each layer needs a two-qubit
                gate between every pair of qubits. Most real chips only link neighbours. Fitting the
                circuit to a line of qubits means adding SWAP gates to move qubits next to each other.
              </p>
              <div className="pfo-two">
                <table className="lab-facts">
                  <tbody>
                    <tr><th>Coupled pairs</th><td>{cost.couplings}<small> every pair, because of the penalty</small></td></tr>
                    <tr><th>CNOTs per cost layer</th><td>{cost.costCx}</td></tr>
                    {mixer === 'xy' && <tr><th>CNOTs per XY mixer</th><td>{cost.mixCx}<small> {xyPairs(n).length} ring pairs</small></td></tr>}
                    {mixer === 'xy' && <tr><th>Dicke state preparation</th><td>{cost.prepCx ?? '--'}<small> counted from Qiskit's standard routine</small></td></tr>}
                    <tr><th>Total at depth {p}</th><td className="pfo-bad">{cost.cx}</td></tr>
                    <tr>
                      <th>One cost layer on a line</th>
                      <td>{cost.lineLayerCx ?? '--'}<small> counted from Qiskit's router. It is {cost.costCx} when every pair is linked.</small></td>
                    </tr>
                  </tbody>
                </table>
                <div className="pfo-device">
                  <label className="qrng-shots">
                    <span>Error per CNOT <strong>{p2 ? `${(p2 * 100).toFixed(1)}%` : 'none'}</strong></span>
                    <input type="range" min="0" max={ERRORS.length - 1} step="1"
                      value={Math.max(0, ERRORS.indexOf(p2))}
                      onChange={(e) => changeP2(ERRORS[Number(e.target.value)])} aria-label="Error per CNOT"
                      aria-valuetext={p2 ? `${(p2 * 100).toFixed(1)} percent per CNOT` : 'no error'} />
                  </label>
                  <table className="lab-facts">
                    <tbody>
                      <tr><th>Runs where no gate fails</th><td>{pct((1 - (15 * p2) / 16) ** cost.cx, 1)}</td></tr>
                      <tr>
                        <th>Chance of the best basket</th>
                        <td className={run && run.pOpt < random ? 'pfo-bad' : undefined}>
                          {run ? pct(run.pOpt, 1) : '--'}<small> {run ? pct(run.pIdeal, 1) : '--'} with no noise</small>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <p className="qrng-attack-verdict is-warn">
                <Cpu size={13} style={{ verticalAlign: '-2px' }} />{' '}
                The noise model is simple: if any gate fails, the run returns a random basket. That
                is pessimistic, because a late error often leaves the answer right. For four assets
                and 2 layers at 1% error per CNOT it predicts 14.8% for the best basket, and the Aer
                simulator measures 15.3%. It leaves out SWAP gates and one-qubit errors, which would
                make the real result worse.
              </p>
            </section>
          )}

          <footer className="qrng-module-nav">
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" disabled={stageIdx === 0}
              onClick={() => setStage(STAGES[stageIdx - 1].id)}>Back</button>
            <span className="pfo-module-count">{stageIdx + 1} of {STAGES.length}</span>
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" disabled={stageIdx === STAGES.length - 1}
              onClick={() => setStage(STAGES[stageIdx + 1].id)}>Next</button>
          </footer>
        </div>
      </div>
    </div>
  )
}
