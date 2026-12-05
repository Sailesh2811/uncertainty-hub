import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Compass, Gauge, Layers, Play, Scale, Square, Target, Timer, Wand2 } from 'lucide-react'
import {
  CODES, FAMILIES, NOISE, codeFor, overhead, budgetSplit, surfacePatch, blockQubits, BRAVYI,
  createComparison, stepComparison,
} from '../../lib/research/qldpc.js'
import { wilson } from '../../lib/research/surfaceCode.js'
import { pct, LAMBDAS } from '../../lib/research/qldpcBench.js'
import { railKeyDown } from '../projects/labRail.js'

// What a bivariate-bicycle block costs. Two questions: how many physical
// qubits per logical qubit, counted the same way on both sides, and how much
// classical work each decoder spends per shot. Both are measured or counted
// here; the paper's circuit-level figure is quoted beside them, not mixed in.

const STAGES = [
  { id: 'count', label: 'Count' },
  { id: 'decode', label: 'Decoder cost' },
]
const BB_KEYS = FAMILIES.bb.codes
const SHOTS = [1000, 3000, 10000]

function Bars({ rows }) {
  const W = 420, H = 30 + rows.length * 40, padL = 132, padR = 92
  const max = Math.max(...rows.map((r) => r.v))
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Qubit count chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="ftq-chart" role="img" aria-label="Physical qubits for the same logical qubits">
        {rows.map((r, i) => {
          const y = 14 + i * 40
          const w = Math.max(2, (r.v / max) * (W - padL - padR))
          return (
            <g key={r.label}>
              <text className="jss-axis" x={padL - 8} y={y + 12} textAnchor="end">{r.label}</text>
              <text className="jss-axis" x={padL - 8} y={y + 24} textAnchor="end">{r.sub}</text>
              <rect x={padL} y={y} width={w} height={24} rx={4} className={r.cls} />
              <text className="jss-axis" x={padL + w + 6} y={y + 16}>{r.v.toLocaleString()}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export default function OverheadLab({ budgetMs = 30 }) {
  const [stage, setStage] = useState('count')
  const [key, setKey] = useState('bb144')
  const code = codeFor(key)
  const [dSurface, setDSurface] = useState(code.d)
  const [budget, setBudget] = useState(1000)
  const ov = overhead(code, dSurface)
  const split = budgetSplit(budget, code, dSurface)

  const [p, setP] = useState(0.05)
  const [model, setModel] = useState('bitflip')
  const [lambda, setLambda] = useState(20)
  const [shots, setShots] = useState(3000)
  const [seed, setSeed] = useState(1)
  const [cmp, setCmp] = useState(null)
  const [running, setRunning] = useState(false)
  const ref = useRef(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  function halt() { clearTimeout(timer.current); ref.current = null; setRunning(false) }
  const change = (setter) => (v) => { setter(v); halt(); setCmp(null) }
  function pickCode(k) { setKey(k); setDSurface(CODES[k].d); halt(); setCmp(null) }

  function run() {
    halt()
    const c = createComparison({ key, p, model, lambda, seed, shots })
    ref.current = c
    setRunning(true)
    const tick = () => {
      if (ref.current !== c) return
      stepComparison(c, budgetMs)
      setCmp({ ...c, fails: { ...c.fails }, ms: { ...c.ms } })
      if (c.finished) { ref.current = null; setRunning(false); return }
      timer.current = setTimeout(tick, 0)
    }
    timer.current = setTimeout(tick, 0)
  }

  const rows = cmp && cmp.done ? ['bp', 'osd0', 'osdcs'].map((d) => {
    const w = wilson(cmp.fails[d], cmp.done)
    const us = ((cmp.ms.bp + (d === 'bp' ? 0 : cmp.ms[d])) * 1000) / cmp.done
    return { d, label: d === 'bp' ? 'BP only' : d === 'osd0' ? 'BP+OSD-0' : `BP+OSD-CS, λ ${cmp.config.lambda}`, ...w, fails: cmp.fails[d], us }
  }) : []

  const coach = (() => {
    if (running) return { text: 'Running. Every shot is decoded three ways on the same error; Stop keeps the shots already done.' }
    if (stage === 'count' && dSurface === code.d) {
      return { text: `At matched distance d = ${code.d} the block needs ${ov.bb} qubits against ${ov.surface.toLocaleString()} for ${code.k} surface patches. Bravyi et al. compare at equal logical error instead and quote about 3,000. Which surface distance gets you there?`, cta: { label: 'Set the surface code to d = 13', do: 'd13' } }
    }
    if (!cmp || !cmp.finished) {
      return { text: 'A smaller block only helps if it can be decoded in time. How much work does OSD add, and how often is it needed?', cta: { label: `Compare decoders on ${code.short} at ${pct(p, 0)}`, do: 'run' }, jump: 'decode' }
    }
    const osdShare = 1 - cmp.bpConverged / cmp.done
    return { text: `BP alone failed to converge on ${pct(osdShare, 0)} of shots; every one of those needed OSD, which is Gaussian elimination on a ${code.lm} by ${code.n} matrix. Raise p and watch that share and the time per shot grow together.` }
  })()

  function runCoach(cta) {
    if (cta.do === 'd13') setDSurface(13)
    else if (cta.do === 'run') { setStage('decode'); run() }
  }

  const stageIdx = STAGES.findIndex((s) => s.id === stage)
  const lamp = running ? { tone: 'busy', label: `Decoding ${pct(cmp ? cmp.done / shots : 0, 0)}` }
    : cmp && cmp.finished ? { tone: 'ok', label: 'Comparison complete' }
      : cmp ? { tone: 'warn', label: 'Stopped, partial' } : { tone: 'idle', label: 'No decoder run' }

  return (
    <div className="qrng-lab ftq-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Scale size={14} /> How many qubits does it save?</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {code.label}</span>
            <span className={`qrng-lamp is-${lamp.tone}`}><span className="qrng-lamp-dot" /> {lamp.label}</span>
            <span className="sr-only" role="status">{running ? 'Decoding' : lamp.label}</span>
          </span>
        </header>
        <p className="qrng-mission">
          <Target size={14} />
          <span><strong>Question:</strong> counting every physical qubit on both sides, how many does a BB block save, and what does decoding it cost?</span>
        </p>
        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Qubits saved, counted the same way on both sides</span>
            <span className="qrng-readout-value">{ov.saving.toFixed(1)}×</span>
            <span className="qrng-readout-meta">
              <span className="mc-meta-line">{ov.bb} qubits ({code.n} data + {code.n} check) for {code.k} logical</span>
              <span className="mc-meta-line">against {code.k} × {surfacePatch(dSurface)} = {ov.surface.toLocaleString()} for d = {dSurface} patches</span>
              <span className="mc-meta-line">data qubits only would say {ov.dataOnly.toFixed(1)}×, which is not like for like</span>
              {key === 'bb144' && <span className="mc-meta-line">Bravyi et al.: {BRAVYI.bb} against about {BRAVYI.surface.toLocaleString()} at p = 0.1%, circuit-level</span>}
            </span>
          </div>
          <div className="ftq-display">
            <span className="qrng-screen-label">Physical qubits for {code.k} logical qubits</span>
            <Bars rows={[
              { label: code.short, sub: `d = ${code.d}`, v: ov.bb, cls: 'qldpc-bar-good' },
              { label: `${code.k} surface patches`, sub: `d = ${dSurface}`, v: ov.surface, cls: 'qldpc-bar-base' },
              ...(key === 'bb144' ? [{ label: 'Paper\'s estimate', sub: 'equal suppression', v: BRAVYI.surface, cls: 'qldpc-bar-base' }] : []),
            ]} />
            <span className="qrng-screen-hint ftq-model-line">
              BB: n data + n ancillas (one per check). Rotated surface code: d² data + d² − 1 measure qubits per patch. Routing, magic states and decoders not counted.
            </span>
          </div>
        </div>
        <div className="qrng-transport">
          <span className="ftq-transport-note">Surface distance {dSurface}</span>
          <div className="qrng-control-btns">
            {running
              ? <button type="button" className="qrng-btn-primary" onClick={halt}><Square size={14} /> Stop</button>
              : <button type="button" className="qrng-btn-primary" onClick={() => { setStage('decode'); run() }}><Play size={15} /> Compare decoders</button>}
          </div>
        </div>
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text"><span className="qrng-coach-label">Worth asking</span>{coach.text}</p>
        <div className="qrng-coach-actions">
          {coach.cta && <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}><Wand2 size={13} /> {coach.cta.label}</button>}
          {coach.jump && coach.jump !== stage && <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setStage(coach.jump)}>Open {STAGES.find((s) => s.id === coach.jump).label} <ArrowRight size={13} /></button>}
        </div>
      </div>

      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Lab modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button key={st.id} type="button" role="tab" aria-selected={stage === st.id} tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${(st.id === 'decode' && cmp?.finished) || (st.id === 'count' && dSurface !== code.d) ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}>
              <span className="qrng-rail-num">{(st.id === 'decode' && cmp?.finished) ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {st.id === 'decode' && cmp?.finished && <span className="sr-only"> (complete)</span>}
            </button>
          ))}
        </nav>
        <div className="qrng-module" role="tabpanel" aria-label={STAGES[stageIdx]?.label}>
          <section className="qrng-stage">
            <header className="qrng-stage-head">
              <span className="qrng-register-title"><Layers size={13} /> Code</span>
              <span className="qrng-stage-note">n = {code.n}, k = {code.k}, d = {code.d} ({code.dSource}).</span>
            </header>
            <div className="bell-gate-row">
              {BB_KEYS.map((k) => <button key={k} type="button" className={`qaoa-pill${key === k ? ' is-on' : ''}`} aria-pressed={key === k} onClick={() => pickCode(k)}>{CODES[k].short}</button>)}
            </div>
          </section>

          {stage === 'count' && (
            <section className="qrng-stage">
              <div className="ftq-sweep-grid">
                <label className="ftq-field">
                  <span className="ftq-field-label">Surface-code distance {dSurface}</span>
                  <input type="range" min="3" max="25" step="1" value={dSurface} onChange={(e) => setDSurface(Number(e.target.value))} aria-valuetext={`distance ${dSurface}`} />
                  <span className="ftq-field-note">Matched distance is {code.d}. Matching the logical error rate needs a circuit-level study; the paper's answer for the gross code is about 3,000 qubits.</span>
                </label>
                <label className="ftq-field">
                  <span className="ftq-field-label">Hardware budget {budget.toLocaleString()} qubits</span>
                  <input type="range" min="200" max="10000" step="100" value={budget} onChange={(e) => setBudget(Number(e.target.value))} aria-valuetext={`${budget.toLocaleString()} qubits`} />
                </label>
              </div>
              <div className="jss-scroll" tabIndex={0} role="region" aria-label="Qubit budget table">
                <table className="mc-sweep ftq-table">
                  <thead><tr><th></th><th>blocks or patches</th><th>logical qubits</th><th>physical qubits used</th></tr></thead>
                  <tbody>
                    <tr><td>{code.short} blocks of {blockQubits(code)}</td><td>{split.blocks}</td><td>{split.bbLogical}</td><td>{split.bbUsed.toLocaleString()}</td></tr>
                    <tr><td>surface patches of {surfacePatch(dSurface)}</td><td>{split.patches}</td><td>{split.surfaceLogical}</td><td>{split.surfaceUsed.toLocaleString()}</td></tr>
                  </tbody>
                </table>
              </div>
              <p className="qrng-fault-hint">
                Only whole blocks count: {budget.toLocaleString()} qubits hold {split.blocks} block{split.blocks === 1 ? '' : 's'} and leave {(budget - split.bbUsed).toLocaleString()} idle. The BB code also needs long-range
                connections (each qubit talks to six others, two of them far away on the torus), which a surface-code chip does not.
              </p>
            </section>
          )}

          {stage === 'decode' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Timer size={13} /> Three decoders, same errors</span>
                <span className="qrng-stage-note">Time is measured in this browser: belief propagation plus each extra OSD step.</span>
              </header>
              <div className="ftq-sweep-grid">
                <label className="ftq-field">
                  <span className="ftq-field-label">Physical error rate {pct(p, 1)}</span>
                  <input type="range" min="0.01" max="0.1" step="0.005" value={p} disabled={running} onChange={(e) => change(setP)(Number(e.target.value))} aria-valuetext={`${pct(p, 1)} physical error rate`} />
                </label>
                <div className="ftq-field">
                  <span className="ftq-field-label">Kind of error</span>
                  <div className="bell-gate-row" role="group" aria-label="Noise">
                    {Object.entries(NOISE).map(([id, nm]) => <button key={id} type="button" className={`qaoa-pill${model === id ? ' is-on' : ''}`} aria-pressed={model === id} disabled={running} onClick={() => change(setModel)(id)}>{nm.label}</button>)}
                  </div>
                </div>
                <div className="ftq-field">
                  <span className="ftq-field-label">Extra search depth λ (OSD-CS)</span>
                  <div className="bell-gate-row" role="group" aria-label="OSD-CS depth lambda">
                    {LAMBDAS.map((v) => <button key={v} type="button" className={`qaoa-pill${lambda === v ? ' is-on' : ''}`} aria-pressed={lambda === v} disabled={running} onClick={() => change(setLambda)(v)}>{v}</button>)}
                  </div>
                </div>
                <div className="ftq-field">
                  <span className="ftq-field-label">Shots</span>
                  <div className="bell-gate-row" role="group" aria-label="Shots">
                    {SHOTS.map((v) => <button key={v} type="button" className={`qaoa-pill${shots === v ? ' is-on' : ''}`} aria-pressed={shots === v} disabled={running} onClick={() => change(setShots)(v)}>{v.toLocaleString()}</button>)}
                  </div>
                </div>
                <label className="ftq-field">
                  <span className="ftq-field-label">Random seed</span>
                  <span className="ftq-seed"><input type="number" min="1" value={seed} aria-label="Seed" disabled={running} onChange={(e) => change(setSeed)(Math.max(1, Math.floor(Number(e.target.value) || 1)))} /></span>
                </label>
              </div>
              {rows.length ? (
                <div className="jss-scroll" tabIndex={0} role="region" aria-label="Decoder comparison table">
                  <table className="mc-sweep ftq-table qldpc-cost">
                    <thead><tr><th>decoder</th><th>block error rate</th><th>failures</th><th>µs per shot</th></tr></thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.d}>
                          <td>{r.label}</td>
                          <td>{r.rate.toFixed(4)}<small> [{r.lo.toFixed(4)}, {r.hi.toFixed(4)}]</small></td>
                          <td>{r.fails} / {cmp.done.toLocaleString()}</td>
                          <td>{Math.round(r.us)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="qrng-empty">Run the comparison to fill this table.</p>}
              {cmp && cmp.done > 0 && (
                <p className="qrng-fault-hint">
                  <Gauge size={12} /> BP converged on {cmp.bpConverged.toLocaleString()} of {cmp.done.toLocaleString()} shots ({pct(cmp.bpConverged / cmp.done, 0)}), {(cmp.iters / cmp.done).toFixed(1)} iterations a shot on average; OSD-CS tried {cmp.bpConverged === cmp.done ? 0 : Math.round(cmp.tried / Math.max(1, (cmp.done - cmp.bpConverged)))} candidates per OSD call.
                  {!cmp.finished && !running ? ' Stopped early: partial.' : ''}
                </p>
              )}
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
