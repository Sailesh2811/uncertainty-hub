import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, BarChart3, Check, ClipboardCopy, Compass, Download, FlaskConical,
  Play, Shuffle, Square, Target, Wand2,
} from 'lucide-react'
import { porterThomasHistogram, distributionMetrics } from '../../lib/research/rcsXeb.js'
import { railKeyDown } from '../projects/labRail.js'
import {
  SCRAMBLE_DEPTHS, SCRAMBLE_REPRO, TOL, zHaar, s2Haar, createScrambleSweep, stepScrambleSweep,
  fitExcess, fitVelocity, scrambleCSV, oneCircuit,
} from '../../lib/research/xebBench.js'

// Scrambling lab: the statistics behind random circuit sampling. One circuit
// at a time, the output against Porter-Thomas; then sweeps over depth and
// size, averaged over random circuits, of two numbers:
//   Z = 2^n sum p^2, whose excess over the Haar value says how far the output
//     is from anti-concentrated (Dalzell, Hunter-Jones, Brandao: log depth);
//   S2, the entanglement across the middle of the chain, which sets the
//     bond dimension a matrix product state needs, so the classical cost.

const STAGES = [
  { id: 'one', label: 'One circuit' },
  { id: 'sweep', label: 'Sweep' },
  { id: 'results', label: 'Results' },
]
const QUBITS = [4, 6, 8, 10, 12]
const ONE_DEPTHS = [1, 2, 4, 8, 12, 16, 24]
const INSTANCES = [10, 20, 50]
const MARKS = ['circle', 'square', 'triangle', 'diamond', 'cross']

function Mark({ kind, x, y }) {
  if (kind === 'square') return <rect className="ftq-mark" x={x - 3.2} y={y - 3.2} width="6.4" height="6.4" />
  if (kind === 'triangle') return <path className="ftq-mark" d={`M${x} ${y - 4.2} L${x + 4.2} ${y + 3.2} L${x - 4.2} ${y + 3.2} Z`} />
  if (kind === 'diamond') return <path className="ftq-mark" d={`M${x} ${y - 4.5} L${x + 4.5} ${y} L${x} ${y + 4.5} L${x - 4.5} ${y} Z`} />
  if (kind === 'cross') return <path className="ftq-mark is-hollow" d={`M${x - 3.5} ${y - 3.5} L${x + 3.5} ${y + 3.5} M${x + 3.5} ${y - 3.5} L${x - 3.5} ${y + 3.5}`} />
  return <circle className="ftq-mark is-hollow" cx={x} cy={y} r="3.6" />
}

function Histogram({ hist }) {
  const W = 400, H = 210, padL = 36, padR = 10, padT = 10, padB = 30
  const top = Math.max(1, ...hist.observed, ...hist.theory)
  const xOf = (y) => padL + (y / 6) * (W - padL - padR)
  const yOf = (d) => padT + (1 - d / top) * (H - padT - padB)
  const bw = (W - padL - padR) / hist.centers.length
  const curve = Array.from({ length: 61 }, (_, i) => i / 10).map((y, i) => `${i ? 'L' : 'M'}${xOf(y).toFixed(1)},${yOf(Math.exp(-y)).toFixed(1)}`).join(' ')
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Porter-Thomas histogram">
      <svg viewBox={`0 0 ${W} ${H}`} className="ftq-chart" role="img" aria-label="Histogram of 2^n p against the Porter-Thomas density e^-y">
        {[0, 0.5, 1].map((g) => <line key={g} className="jss-grid" x1={padL} x2={W - padR} y1={yOf(g * top)} y2={yOf(g * top)} />)}
        {hist.centers.map((c, b) => {
          const h = (H - padT - padB) * (hist.observed[b] / top)
          return <rect key={b} className="rcs-pt-bar" x={xOf(c) - bw / 2 + 1} y={H - padB - h} width={bw - 2} height={Math.max(0, h)} />
        })}
        <path className="ftq-expected" d={curve} fill="none" />
        <line className="jss-axis-line" x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} />
        {[0, 1, 2, 3, 4, 5, 6].map((y) => <text key={y} className="jss-axis" x={xOf(y)} y={H - padB + 13} textAnchor="middle">{y}</text>)}
        <text className="jss-axis" x={(padL + W - padR) / 2} y={H - 3} textAnchor="middle">y = 2ⁿ p</text>
        <text className="jss-axis" x={padL - 4} y={yOf(top) + 4} textAnchor="end">{top.toFixed(1)}</text>
      </svg>
      <p className="jss-legend">
        <span><span className="rcs-swatch-bar" /> this circuit, all 2ⁿ outputs</span>
        <span><svg width="18" height="10" aria-hidden="true"><line className="ftq-expected" x1="0" x2="18" y1="5" y2="5" /></svg> Porter-Thomas e<sup>−y</sup></span>
      </p>
    </div>
  )
}

function ExcessChart({ rows, ns }) {
  const W = 420, H = 240, padL = 44, padR = 34, padT = 10, padB = 32
  const dMax = SCRAMBLE_DEPTHS[SCRAMBLE_DEPTHS.length - 1]
  // Only points resolved from zero (2 standard errors) are drawn; the rest are noise.
  const resolved = rows.filter((r) => r.excess > 2 * r.zErr && r.excess > 0)
  const pos = resolved
  const decMin = Math.max(-3, Math.floor(Math.log10(Math.min(0.1, ...pos.map((r) => r.excess)))))
  const decMax = Math.max(1, Math.ceil(Math.log10(Math.max(1, ...pos.map((r) => r.excess)))))
  const xOf = (d) => padL + (d / dMax) * (W - padL - padR)
  const yOf = (v) => padT + ((decMax - Math.log10(Math.max(v, 10 ** decMin))) / (decMax - decMin)) * (H - padT - padB)
  const decades = []
  for (let k = decMin; k <= decMax; k++) decades.push(k)
  // End-of-line labels, pushed apart where the curves meet.
  const labelY = {}
  const ends = ns.map((n) => {
    const pts = pos.filter((r) => r.n === n).sort((a, b) => a.depth - b.depth)
    return pts.length ? { n, y: yOf(pts[pts.length - 1].excess) + 3 } : null
  }).filter(Boolean).sort((a, b) => a.y - b.y)
  for (let i = 0; i < ends.length; i++) {
    if (i > 0 && ends[i].y - ends[i - 1].y < 11) ends[i].y = ends[i - 1].y + 11
    labelY[ends[i].n] = ends[i].y
  }
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Collision excess chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="ftq-chart" role="img" aria-label="Excess collision Z minus its Haar value against depth, log scale">
        {decades.map((k) => (
          <g key={k}>
            <line className="jss-grid" x1={padL} x2={W - padR} y1={yOf(10 ** k)} y2={yOf(10 ** k)} />
            <text className="jss-axis" x={padL - 5} y={yOf(10 ** k) + 3} textAnchor="end">{k === 0 ? '1' : k === 1 ? '10' : `1e${k}`}</text>
          </g>
        ))}
        {ns.map((n, i) => {
          const pts = pos.filter((r) => r.n === n).sort((a, b) => a.depth - b.depth)
          if (!pts.length) return null
          const fit = fitExcess(rows, n)
          const lastP = pts[pts.length - 1]
          return (
            <g key={n} className={`ftq-series ftq-d${i % 4}`}>
              {pts.length > 1 && <path className="ftq-line" d={`M${pts.map((r) => `${xOf(r.depth).toFixed(1)},${yOf(r.excess).toFixed(1)}`).join(' L')}`} />}
              {pts.map((r) => (
                <g key={r.depth}>
                  <line className="ftq-errbar" x1={xOf(r.depth)} x2={xOf(r.depth)} y1={yOf(Math.max(r.excess - r.zErr, 10 ** decMin))} y2={yOf(r.excess + r.zErr)} />
                  <Mark kind={MARKS[i % MARKS.length]} x={xOf(r.depth)} y={yOf(r.excess)} />
                  <title>{`n = ${n}, depth ${r.depth}: Z = ${r.Z.toFixed(3)} ± ${r.zErr.toFixed(3)}, Haar ${zHaar(n).toFixed(3)}`}</title>
                </g>
              ))}
              {fit && fit.depthStar <= dMax && <line className="rcs-dstar" x1={xOf(fit.depthStar)} x2={xOf(fit.depthStar)} y1={yOf(TOL * zHaar(n)) - 5} y2={yOf(TOL * zHaar(n)) + 5} />}
              <text className="ftq-series-label" x={xOf(lastP.depth) + 6} y={labelY[n]}>n={n}</text>
            </g>
          )
        })}
        <line className="ftq-expected" x1={padL} x2={W - padR} y1={yOf(TOL * 2)} y2={yOf(TOL * 2)} />
        <text className="jss-axis" x={padL + 4} y={yOf(TOL * 2) + 11}>5% of Haar</text>
        <line className="jss-axis-line" x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} />
        {[0, 4, 8, 12, 16, 20, 24].map((d) => <text key={d} className="jss-axis" x={xOf(d)} y={H - padB + 13} textAnchor="middle">{d}</text>)}
        <text className="jss-axis" x={(padL + W - padR) / 2} y={H - 3} textAnchor="middle">cycles</text>
      </svg>
    </div>
  )
}

function EntanglementChart({ rows, ns }) {
  const W = 420, H = 190, padL = 44, padR = 34, padT = 10, padB = 32
  const dMax = SCRAMBLE_DEPTHS[SCRAMBLE_DEPTHS.length - 1]
  const sMax = Math.max(1, ...ns.map(s2Haar))
  const xOf = (d) => padL + (d / dMax) * (W - padL - padR)
  const yOf = (s) => padT + (1 - s / sMax) * (H - padT - padB)
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Entanglement chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="ftq-chart" role="img" aria-label="Entanglement across the middle of the chain against depth">
        {[0, Math.round(sMax / 2), Math.round(sMax)].map((s) => (
          <g key={s}>
            <line className="jss-grid" x1={padL} x2={W - padR} y1={yOf(s)} y2={yOf(s)} />
            <text className="jss-axis" x={padL - 5} y={yOf(s) + 3} textAnchor="end">{s}</text>
          </g>
        ))}
        {ns.map((n, i) => {
          const pts = rows.filter((r) => r.n === n).sort((a, b) => a.depth - b.depth)
          if (!pts.length) return null
          const lastP = pts[pts.length - 1]
          return (
            <g key={n} className={`ftq-series ftq-d${i % 4}`}>
              <line className="ftq-expected" x1={padL} x2={W - padR} y1={yOf(s2Haar(n))} y2={yOf(s2Haar(n))} />
              {pts.length > 1 && <path className="ftq-line" d={`M${pts.map((r) => `${xOf(r.depth).toFixed(1)},${yOf(r.S2).toFixed(1)}`).join(' L')}`} />}
              {pts.map((r) => <Mark key={r.depth} kind={MARKS[i % MARKS.length]} x={xOf(r.depth)} y={yOf(r.S2)} />)}
              <text className="ftq-series-label" x={xOf(lastP.depth) + 6} y={yOf(lastP.S2) + 3}>n={n}</text>
            </g>
          )
        })}
        <line className="jss-axis-line" x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} />
        {[0, 4, 8, 12, 16, 20, 24].map((d) => <text key={d} className="jss-axis" x={xOf(d)} y={H - padB + 13} textAnchor="middle">{d}</text>)}
        <text className="jss-axis" x={(padL + W - padR) / 2} y={H - 3} textAnchor="middle">cycles</text>
        <text className="jss-axis" x={11} y={(padT + H - padB) / 2} textAnchor="middle" transform={`rotate(-90 11 ${(padT + H - padB) / 2})`}>S₂ (bits)</text>
      </svg>
    </div>
  )
}

function download(name, text, type) {
  try {
    const url = URL.createObjectURL(new Blob([text], { type }))
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
    return true
  } catch {
    return false
  }
}

export default function PorterThomasLab({ budgetMs = 30 }) {
  const [stage, setStage] = useState('one')
  const [n, setN] = useState(10)
  const [depth, setDepth] = useState(2)
  const [seed, setSeed] = useState(1)
  const [seenDeep, setSeenDeep] = useState(false)

  const [ns, setNs] = useState([6, 8, 10])
  const [instances, setInstances] = useState(20)
  const [sweepSeed, setSweepSeed] = useState(1)
  const [rows, setRows] = useState([])
  const [runConfig, setRunConfig] = useState(null)
  const [status, setStatus] = useState('idle')
  const [progress, setProgress] = useState(0)
  const [note, setNote] = useState('')
  const sweepRef = useRef(null)
  const timerRef = useRef(null)

  const one = oneCircuit(n, depth, seed)
  const hist = porterThomasHistogram(one.probs, 30, 6)
  const metrics = distributionMetrics(one.probs)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  function halt() { clearTimeout(timerRef.current); sweepRef.current = null }
  function clearSweep() { halt(); setRows([]); setRunConfig(null); setStatus('idle'); setProgress(0); setNote('') }
  function showDepth(d) { setDepth(d); if (d >= 16) setSeenDeep(true) }

  function start(next = { ns, instances, seed: sweepSeed }) {
    halt()
    const sweep = createScrambleSweep(next)
    sweepRef.current = sweep
    setRunConfig(sweep.config)
    setRows([])
    setStatus('running')
    setProgress(0)
    setNote('')
    setStage('sweep')
    const tick = () => {
      if (sweepRef.current !== sweep) return
      stepScrambleSweep(sweep, budgetMs)
      setRows([...sweep.rows])
      setProgress(sweep.cursor / sweep.jobs.length)
      if (sweep.done) { sweepRef.current = null; setStatus('done'); return }
      timerRef.current = setTimeout(tick, 0)
    }
    timerRef.current = setTimeout(tick, 0)
  }
  function stop() { if (!sweepRef.current) return; halt(); setStatus('partial') }
  function reproduce() { setNs(SCRAMBLE_REPRO.ns); setInstances(SCRAMBLE_REPRO.instances); start({ ...SCRAMBLE_REPRO, seed: sweepSeed }) }

  const shownNs = runConfig ? runConfig.ns : ns
  const fits = shownNs.map((k) => fitExcess(rows, k)).filter(Boolean)
  const vels = shownNs.map((k) => fitVelocity(rows, k)).filter(Boolean)
  const meanRate = fits.length ? fits.reduce((a, f) => a + f.perCycle, 0) / fits.length : null
  const meanVel = vels.length ? vels.reduce((a, v) => a + v.bitsPerCycle, 0) / vels.length : null
  const running = status === 'running'
  const inSweep = stage !== 'one'

  function exportCSV() {
    setNote(download(`scrambling_seed${runConfig.seed}.csv`, scrambleCSV(runConfig, rows), 'text/csv') ? 'CSV downloaded.' : 'This browser blocked the download.')
  }
  async function copySummary() {
    const text = `Setup: 1D brickwork random circuits, n = ${runConfig.ns.join(', ')}, depths ${SCRAMBLE_DEPTHS[0]} to ${SCRAMBLE_DEPTHS[SCRAMBLE_DEPTHS.length - 1]}, ${runConfig.instances} circuits per point, seed ${runConfig.seed}. ` +
      fits.map((f) => `n = ${f.n}: excess collision falls by ×${f.perCycle.toFixed(3)} per cycle from ${f.amp.toFixed(2)}, reaching 5% of Haar at depth ${f.depthStar.toFixed(1)}.`).join(' ') +
      (meanVel ? ` Entanglement across the middle grows by about ${meanVel.toFixed(2)} bits per cycle before saturating.` : '')
    try { await navigator.clipboard.writeText(text); setNote('Summary copied. Paste it into the Notebook tab.') } catch { setNote(text) }
  }

  const coach = (() => {
    if (running) return { text: 'Running. Each point averages Z and S₂ over random circuits.' }
    if (depth < 8 && !seenDeep) {
      return {
        text: `At depth ${depth} the output is far from Porter-Thomas: Z = ${metrics.Z.toFixed(2)} against ${metrics.zHaar.toFixed(2)} for a Haar-random state. A few strings carry most of the weight, which makes them easy to guess. How deep must the circuit be before that stops?`,
        cta: { label: 'Show depth 24', do: 'deep' },
      }
    }
    if (!rows.length) {
      return {
        text: 'One circuit is one sample. Dalzell, Hunter-Jones and Brandão proved that 1D random circuits anti-concentrate in a depth that grows only like log n. Check it over many circuits.',
        cta: { label: 'Reproduce: n = 4 to 12, 20 circuits a point', do: 'repro' },
      }
    }
    if (meanRate && fits.length >= 2) {
      const a = fits[0], b = fits[fits.length - 1]
      return {
        text: `The excess falls by about ×${meanRate.toFixed(2)} per cycle at every size, while its size grows with n (${a.amp.toFixed(1)} at n = ${a.n}, ${b.amp.toFixed(1)} at n = ${b.n}). A fixed rate and an amplitude growing like n give a depth that grows like log n. Entanglement tells the cost story: ${meanVel ? `about ${meanVel.toFixed(2)} bits per cycle` : 'it grows'} until it saturates.`,
        jump: 'results',
      }
    }
    return { text: 'Add more sizes or circuits per point: the fit needs at least three resolved points per size.', jump: 'sweep' }
  })()

  function runCoach(cta) {
    if (cta.do === 'deep') { setStage('one'); showDepth(24) } else if (cta.do === 'repro') reproduce()
  }

  const stageDone = { one: seenDeep, sweep: rows.length > 0 && !running, results: note !== '' }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)
  const toggleN = (k) => { setNs((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k].sort((x, y) => x - y))); clearSweep() }

  return (
    <div className="qrng-lab ftq-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><BarChart3 size={14} /> How deep is deep enough?</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {inSweep ? `n = ${shownNs.join(', ')}` : `n = ${n}, depth ${depth}`}</span>
            <span className={`qrng-lamp is-${running ? 'busy' : status === 'partial' ? 'warn' : rows.length ? 'ok' : 'idle'}`}><span className="qrng-lamp-dot" /> {running ? `Running ${Math.round(progress * 100)}%` : status === 'partial' ? 'Stopped, partial' : rows.length ? 'Sweep complete' : 'No sweep'}</span>
            <span className="sr-only" role="status">{running ? 'Running the sweep' : status === 'partial' ? 'Stopped, partial' : rows.length ? 'Sweep complete' : 'No sweep'}</span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span><strong>Question:</strong> how deep must a random circuit be before its output is spread out enough to be hard to guess, and what does that depth cost a classical simulator?</span>
        </p>

        <div className="qrng-screen">
          {inSweep ? (
            <div className="qrng-readout">
              <span className="qrng-screen-label">Each cycle multiplies the excess by</span>
              <span className="qrng-readout-value">{meanRate ? `×${meanRate.toFixed(2)}` : '·'}</span>
              <span className="qrng-readout-meta">
                {fits.map((f) => <span key={f.n} className="mc-meta-line">n = {f.n}: 5% of Haar at depth {f.depthStar.toFixed(1)}</span>)}
                {meanVel && <span className="mc-meta-line">S₂ grows {meanVel.toFixed(2)} bits per cycle</span>}
                {!fits.length && <span className="mc-meta-line">{running ? 'waiting for points' : 'run a sweep'}</span>}
              </span>
            </div>
          ) : (
            <div className="qrng-readout">
              <span className="qrng-screen-label">Collision score Z = 2ⁿ Σp²</span>
              <span className="qrng-readout-value">{metrics.Z.toFixed(2)}</span>
              <span className="qrng-readout-meta">
                <span className="mc-meta-line">fully random (Haar) state {metrics.zHaar.toFixed(3)}, all outputs equal 1</span>
                <span className="mc-meta-line">Var(y) = Z − 1 = {metrics.varRescaled.toFixed(2)}</span>
                <span className="mc-meta-line">S₂ across the middle {one.ent.s2.toFixed(2)} of {one.ent.haar.toFixed(2)} bits (Haar)</span>
                <span className="mc-meta-line">a matrix product state needs bond dimension ≥ {Math.ceil(2 ** one.ent.s2)}</span>
              </span>
            </div>
          )}
          <div className="ftq-display">
            {inSweep ? (
              <>
                <span className="qrng-screen-label">How far Z is from a fully random state, at each depth (powers of ten; points within 2σ of zero hidden)</span>
                <ExcessChart rows={rows} ns={shownNs} />
                <span className="qrng-screen-label">Entanglement across the middle (dashed: a fully random state)</span>
                <EntanglementChart rows={rows} ns={shownNs} />
              </>
            ) : (
              <>
                <span className="qrng-screen-label">Chance of each output, for one circuit</span>
                <Histogram hist={hist} />
              </>
            )}
            <span className="qrng-screen-hint ftq-model-line">Ideal (noiseless) 1D brickwork circuits, exact statevector · {inSweep ? `${runConfig ? runConfig.instances : instances} circuits a point · seed ${runConfig ? runConfig.seed : sweepSeed}` : `circuit seed ${seed}`}</span>
          </div>
        </div>

        {running && <div className="ftq-progress" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></div>}

        <div className="qrng-transport">
          <span className="ftq-transport-note">{inSweep ? `${shownNs.length} sizes × ${SCRAMBLE_DEPTHS.length} depths` : 'Every change recomputes the exact distribution'}</span>
          <div className="qrng-control-btns">
            {inSweep ? (running
              ? <button type="button" className="qrng-btn-primary" onClick={stop}><Square size={14} /> Stop</button>
              : <button type="button" className="qrng-btn-primary" onClick={() => start()} disabled={!ns.length}><Play size={15} /> Run sweep</button>)
              : <button type="button" className="qrng-btn-primary" onClick={() => setSeed(seed + 1)}><Shuffle size={14} /> New circuit</button>}
            <button type="button" className="qrng-btn-ghost" onClick={reproduce} disabled={running}><FlaskConical size={14} /> Reproduce paper</button>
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
        <nav className="qrng-rail" role="tablist" aria-label="Scrambling lab modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button key={st.id} type="button" role="tab" aria-selected={stage === st.id} tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}>
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES[stageIdx]?.label}>
          {stage === 'one' && (
            <section className="qrng-stage">
              <div className="ftq-sweep-grid">
                <div className="ftq-field">
                  <span className="ftq-field-label">Qubits n</span>
                  <div className="bell-gate-row" role="group" aria-label="Qubits n">
                    {QUBITS.map((q) => <button key={q} type="button" className={`qaoa-pill${n === q ? ' is-on' : ''}`} onClick={() => setN(q)} aria-pressed={n === q}>{q}</button>)}
                  </div>
                </div>
                <div className="ftq-field">
                  <span className="ftq-field-label">Depth (cycles)</span>
                  <div className="bell-gate-row" role="group" aria-label="Depth in cycles">
                    {ONE_DEPTHS.map((d) => <button key={d} type="button" className={`qaoa-pill${depth === d ? ' is-on' : ''}`} onClick={() => showDepth(d)} aria-pressed={depth === d}>{d}</button>)}
                  </div>
                </div>
              </div>
              <p className="qrng-fault-hint">
                For a Haar-random state the probabilities 2ⁿp follow Porter-Thomas, e<sup>−y</sup>: most strings are rarer than
                average and a few are a few times likelier. Shallow circuits pile weight on few strings (Z large). The
                histogram counts all {(2 ** n).toLocaleString()} outputs of one circuit, so it is exact, but it is one circuit:
                the Sweep module averages many.
              </p>
            </section>
          )}

          {stage === 'sweep' && (
            <section className="qrng-stage">
              <div className="ftq-sweep-grid">
                <div className="ftq-field">
                  <span className="ftq-field-label">Qubit counts to compare</span>
                  <div className="bell-gate-row" role="group" aria-label="Sizes">
                    {QUBITS.map((q) => <button key={q} type="button" className={`qaoa-pill${ns.includes(q) ? ' is-on' : ''}`} onClick={() => toggleN(q)} aria-pressed={ns.includes(q)} disabled={running}>n = {q}</button>)}
                  </div>
                </div>
                <div className="ftq-field">
                  <span className="ftq-field-label">Circuits per point</span>
                  <div className="bell-gate-row" role="group" aria-label="Circuits per point">
                    {INSTANCES.map((k) => <button key={k} type="button" className={`qaoa-pill${instances === k ? ' is-on' : ''}`} onClick={() => { setInstances(k); clearSweep() }} aria-pressed={instances === k} disabled={running}>{k}</button>)}
                  </div>
                  <span className="ftq-field-note">Depths {SCRAMBLE_DEPTHS.join(', ')}. Z and S₂ are averaged over the circuits; bars are standard errors.</span>
                </div>
                <label className="ftq-field">
                  <span className="ftq-field-label">Random seed</span>
                  <span className="ftq-seed"><input type="number" min="1" value={sweepSeed} onChange={(e) => { setSweepSeed(Math.max(1, Math.floor(Number(e.target.value) || 1))); clearSweep() }} /></span>
                </label>
              </div>
              <p className="qrng-fault-hint">
                The excess Z − Z<sub>Haar</sub> is fitted as A·λ<sup>d</sup> over the points more than 3 standard errors above
                zero. Where A·λ<sup>d</sup> falls to 5% of the Haar value is the anti-concentration depth, marked on each curve.
              </p>
            </section>
          )}

          {stage === 'results' && (
            <section className="qrng-stage">
              {fits.length ? (
                <div className="jss-scroll" tabIndex={0} role="region" aria-label="Scrambling fits table">
                  <table className="mc-sweep ftq-table">
                    <thead><tr><th>qubits n</th><th>factor λ per cycle</th><th>start size A</th><th>A / n</th><th>depth to reach 5%</th><th>entanglement gained per cycle</th></tr></thead>
                    <tbody>
                      {shownNs.map((k) => {
                        const f = fits.find((x) => x.n === k)
                        const v = vels.find((x) => x.n === k)
                        return (
                          <tr key={k}>
                            <td>{k}</td>
                            <td>{f ? f.perCycle.toFixed(3) : '·'}</td>
                            <td>{f ? f.amp.toFixed(2) : '·'}</td>
                            <td>{f ? (f.amp / k).toFixed(2) : '·'}</td>
                            <td>{f ? f.depthStar.toFixed(1) : '·'}</td>
                            <td>{v ? `${v.bitsPerCycle.toFixed(2)} bits` : '·'}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : <p className="qrng-empty">Run a sweep with at least two sizes to fit the excess.</p>}
              <ul className="ftq-list">
                <li className="ftq-muted">On a line, entanglement across the middle grows at a fixed rate per cycle, so a matrix product state of bond dimension 2^(rate × depth) simulates the circuit for any n. That is why these circuits are easy for a classical computer, and why advantage experiments use a 2D grid, where the cut grows with √n.</li>
                <li className="ftq-muted">The fit uses only resolved points, so a size whose excess drops into the noise early has fewer points; sizes from 4 to 12 qubits cannot by themselves tell log n from other slow growth; the fixed rate and the growing amplitude are the evidence.</li>
              </ul>
              <div className="qrng-control-btns ftq-export">
                <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={exportCSV} disabled={!rows.length}><Download size={13} /> CSV</button>
                <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={copySummary} disabled={!fits.length}><ClipboardCopy size={13} /> Copy for notebook</button>
                <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={clearSweep} disabled={!rows.length || running}>Clear</button>
              </div>
              <p className={note ? 'ftq-note' : 'sr-only'} role="status">{note}</p>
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
