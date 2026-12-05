import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Check, ClipboardCopy, Compass, Cpu, Dice5, Download, Eraser, FlaskConical,
  Gauge, History, Network, Play, RotateCcw, ShieldCheck, Skull, Square, Target, Wand2,
} from 'lucide-react'
import { CODES, FAMILIES, NOISE, DECODERS, codeFor, syndromeOf, decodeSector, judge, mulberry32 } from '../../lib/research/qldpc.js'
import { wilson } from '../../lib/research/surfaceCode.js'
import { railKeyDown } from '../projects/labRail.js'
import {
  PRECISIONS, RANGES, LAMBDAS, REPRO, PREDICTIONS, pct, createSweep, stepSweep, sweepProgress, sweepPoints,
  seriesOf, crossingsOf, headline, lightestOf, expectedFor, configLabel, sweepCSV, notebookSummary,
} from '../../lib/research/qldpcBench.js'

// Decoder bench for quantum LDPC codes. The question is how far below its
// threshold a decoder keeps a code, and what BP needs OSD for. Everything is
// code capacity (perfect syndromes); the model line under the chart says so.

const STAGES = [
  { id: 'code', label: 'Code' },
  { id: 'sweep', label: 'Sweep' },
  { id: 'results', label: 'Results' },
]
const MARKERS = ['circle', 'square', 'triangle']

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

function Marker({ kind, x, y, hollow }) {
  const cls = `ftq-mark${hollow ? ' is-hollow' : ''}`
  if (kind === 'square') return <rect className={cls} x={x - 3.5} y={y - 3.5} width="7" height="7" />
  if (kind === 'triangle') return <path className={cls} d={`M${x} ${y - 4.5} L${x + 4.5} ${y + 3.5} L${x - 4.5} ${y + 3.5} Z`} />
  return <circle className={cls} cx={x} cy={y} r="3.8" />
}

function SweepChart({ points, codes, ps, cross, expected }) {
  const W = 420, H = 250, padL = 46, padR = 62, padT = 12, padB = 34
  const span = Math.max(ps[ps.length - 1] - ps[0], 0.01)
  const x0 = ps[0] - span * 0.05, x1 = ps[ps.length - 1] + span * 0.05
  const lows = points.map((q) => wilson(q.fails, q.shots).lo).filter((v) => v > 0)
  const uppers = points.filter((q) => q.fails === 0).map((q) => 3 / q.shots)
  const floor = lows.length || uppers.length ? Math.min(...lows, ...uppers) : 1e-2
  const decMin = Math.min(-1, Math.max(-5, Math.floor(Math.log10(floor))))
  const xOf = (p) => padL + ((p - x0) / (x1 - x0)) * (W - padL - padR)
  const yOf = (v) => padT + (1 - (Math.log10(Math.max(v, 10 ** decMin)) - decMin) / -decMin) * (H - padT - padB)
  const decades = []
  for (let k = decMin; k <= 0; k++) decades.push(k)
  const labelY = {}
  const ends = codes.map((key) => {
    const s = seriesOf(points, key)
    if (!s.length) return null
    const q = s[s.length - 1]
    return { key, y: yOf(q.fails ? q.fails / q.shots : 3 / q.shots) + 3 }
  }).filter(Boolean).sort((a, b) => a.y - b.y)
  for (let i = 0; i < ends.length; i++) {
    if (i > 0 && ends[i].y - ends[i - 1].y < 11) ends[i].y = ends[i - 1].y + 11
    labelY[ends[i].key] = ends[i].y
  }
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Block error chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="ftq-chart" role="img" aria-label="Block error rate against physical error rate, log scale">
        {decades.map((k) => (
          <g key={k}>
            <line className="jss-grid" x1={padL} x2={W - padR} y1={yOf(10 ** k)} y2={yOf(10 ** k)} />
            <text className="jss-axis" x={padL - 5} y={yOf(10 ** k) + 3} textAnchor="end">{k === 0 ? '1' : `1e${k}`}</text>
          </g>
        ))}
        {expected && expected.p >= x0 && expected.p <= x1 && (
          <g>
            <line className="ftq-expected" x1={xOf(expected.p)} x2={xOf(expected.p)} y1={padT} y2={H - padB} />
            <text className="jss-axis" x={xOf(expected.p) + 3} y={H - padB - 4}>published</text>
          </g>
        )}
        {cross && cross.p !== null && (
          <g>
            <rect className="ftq-cross-band" x={xOf(cross.p - cross.err)} y={padT} width={Math.max(1, xOf(cross.p + cross.err) - xOf(cross.p - cross.err))} height={H - padT - padB} />
            <line className="ftq-cross" x1={xOf(cross.p)} x2={xOf(cross.p)} y1={padT} y2={H - padB} />
            <text className="jss-axis ftq-cross-label" x={xOf(cross.p) + 3} y={padT + 9}>crossing</text>
          </g>
        )}
        {codes.map((key, i) => {
          const s = seriesOf(points, key)
          if (!s.length) return null
          const pts = s.map((q) => {
            const w = wilson(q.fails, q.shots)
            const zero = q.fails === 0
            return { q, x: xOf(q.p), y: yOf(zero ? 3 / q.shots : w.rate), lo: yOf(w.lo), hi: yOf(w.hi), zero }
          })
          const line = pts.filter((t) => !t.zero)
          const last = pts[pts.length - 1]
          return (
            <g key={key} className={`ftq-series ftq-d${i}`}>
              {line.length > 1 && <path className="ftq-line" d={`M${line.map((t) => `${t.x.toFixed(1)},${t.y.toFixed(1)}`).join(' L')}`} />}
              {pts.map((t) => (
                <g key={t.q.p}>
                  {t.zero
                    ? <path className="ftq-errbar" d={`M${t.x} ${t.y + 4} V${t.y + 12} M${t.x - 3} ${t.y + 9} L${t.x} ${t.y + 12} L${t.x + 3} ${t.y + 9}`} fill="none" />
                    : <line className="ftq-errbar" x1={t.x} x2={t.x} y1={t.lo} y2={t.hi} />}
                  <Marker kind={MARKERS[i % 3]} x={t.x} y={t.y} hollow={t.zero} />
                  <title>{`${CODES[key].short}, p = ${pct(t.q.p)}: ${t.q.fails} failures in ${t.q.shots.toLocaleString()} shots${t.zero ? ' (upper bound 3/n shown)' : ''}`}</title>
                </g>
              ))}
              <text className="ftq-series-label" x={last.x + 7} y={labelY[key]}>{CODES[key].family === 'toric' ? `L=${CODES[key].l}` : `n=${2 * CODES[key].l * CODES[key].m}`}</text>
            </g>
          )
        })}
        <line className="jss-axis-line" x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} />
        {ps.map((p) => <text key={p} className="jss-axis" x={xOf(p)} y={H - padB + 13} textAnchor="middle">{pct(p, 0)}</text>)}
        <text className="jss-axis" x={(padL + W - padR) / 2} y={H - 4} textAnchor="middle">physical error rate p</text>
      </svg>
    </div>
  )
}

// Qubits in two l x m blocks (left: columns 0..lm-1 of Hx, right: lm..2lm-1),
// the X checks on their own grid between them.
function LatticeView({ code, err, syndrome, correction, onToggle }) {
  const { l, m, lm } = code
  const cell = Math.max(14, Math.min(26, Math.floor(260 / Math.max(l, m))))
  const gap = 22
  const gridW = m * cell
  const W = gridW * 3 + gap * 2 + 8
  const H = l * cell + 24
  const block = (offset, sector) => Array.from({ length: l }, (_, i) => Array.from({ length: m }, (_, j) => {
    const q = sector * lm + i * m + j
    const cx = offset + j * cell + cell / 2
    const cy = 20 + i * cell + cell / 2
    return (
      <g key={`q${q}`} className="sc-qubit-g" onClick={() => onToggle(q)} aria-hidden="true">
        <title>{`qubit ${q}${err[q] ? ', Z error' : ''}${correction && correction[q] ? ', in the correction' : ''}`}</title>
        <circle cx={cx} cy={cy} r={cell * 0.42} className="qldpc-hit" />
        {correction && correction[q] === 1 && <circle cx={cx} cy={cy} r={cell * 0.44} className="sc-correction-ring" />}
        <circle cx={cx} cy={cy} r={cell * 0.3} className={`qldpc-qubit${err[q] ? ' is-error' : ''}`} />
      </g>
    )
  }))
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Code layout">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} className="qldpc-lattice" role="img" aria-label={`${code.label}: left qubits, X checks, right qubits`}>
        <text x={gridW / 2} y={11} textAnchor="middle" className="jss-axis">left qubits</text>
        <text x={gridW + gap + gridW / 2} y={11} textAnchor="middle" className="jss-axis">X checks</text>
        <text x={2 * (gridW + gap) + gridW / 2} y={11} textAnchor="middle" className="jss-axis">right qubits</text>
        {block(0, 0)}
        {Array.from({ length: l }, (_, i) => Array.from({ length: m }, (_, j) => {
          const c = i * m + j
          const cx = gridW + gap + j * cell + cell / 2
          const cy = 20 + i * cell + cell / 2
          return <rect key={`c${c}`} x={cx - cell * 0.26} y={cy - cell * 0.26} width={cell * 0.52} height={cell * 0.52} rx={2} transform={`rotate(45 ${cx} ${cy})`} className={`qldpc-check${syndrome[c] ? ' is-lit' : ''}`} />
        }))}
        {block(2 * (gridW + gap), 1)}
      </svg>
    </div>
  )
}

function CodeBench({ codeKey, setCodeKey }) {
  const code = codeFor(codeKey)
  const [err, setErr] = useState(() => new Uint8Array(code.n))
  const [dec, setDec] = useState('osdcs')
  const [result, setResult] = useState(null)
  const [draw, setDraw] = useState(1)
  const [pick, setPick] = useState(0)
  const e = useMemo(() => (err.length === code.n ? err : new Uint8Array(code.n)), [err, code])
  const syndrome = useMemo(() => syndromeOf(code.z, e), [code, e])
  const lit = syndrome.reduce((a, v) => a + v, 0)
  const weight = e.reduce((a, v) => a + v, 0)
  const setE = (next) => { setErr(next); setResult(null) }
  function toggle(q) { const next = Uint8Array.from(e); next[q] ^= 1; setE(next) }
  function random() {
    const rng = mulberry32(draw)
    setDraw(draw + 1)
    setE(new Uint8Array(code.n).map(() => (rng() < 0.05 ? 1 : 0)))
  }
  function run() {
    const r = decodeSector(code.z, syndrome, 0.05, dec, { lambda: 20 })
    setResult({ ...r, ...judge(code.z, e, r.ehat), dec, cw: r.ehat.reduce((a, v) => a + v, 0) })
  }
  return (
    <section className="qrng-stage">
      <header className="qrng-stage-head">
        <span className="qrng-register-title"><Cpu size={13} /> Code</span>
        <span className="qrng-stage-note">n = {code.n} data qubits, k = {code.k} logical, d = {code.d} ({code.dSource}), checks of weight {code.checkWeight}.</span>
      </header>
      <div className="bell-gate-row" role="group" aria-label="Code">
        {Object.keys(CODES).map((k) => (
          <button key={k} type="button" className={`qaoa-pill${codeKey === k ? ' is-on' : ''}`} aria-pressed={codeKey === k} onClick={() => { setCodeKey(k); setErr(new Uint8Array(codeFor(k).n)); setResult(null) }}>{CODES[k].short}</button>
        ))}
      </div>
      <header className="qrng-stage-head">
        <span className="qrng-register-title"><Network size={13} /> Paint Z errors, then decode</span>
        <span className="qrng-stage-note">{weight} error{weight === 1 ? '' : 's'}, {lit} of {code.lm} X checks lit.</span>
      </header>
      <LatticeView code={code} err={e} syndrome={syndrome} correction={result ? result.ehat : null} onToggle={toggle} />
      {/* Keyboard path to the same toggle a click on a qubit makes. */}
      <div className="ftq-seed qldpc-pick">
        <label>
          <span className="ftq-field-label">Qubit (0 to {code.n - 1})</span>{' '}
          <input type="number" min="0" max={code.n - 1} value={pick} onChange={(ev) => setPick(Math.max(0, Math.min(code.n - 1, Math.floor(Number(ev.target.value) || 0))))} />
        </label>
        <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => toggle(Math.min(pick, code.n - 1))}>
          {e[Math.min(pick, code.n - 1)] ? 'Remove its Z error' : 'Put a Z error on it'}
        </button>
      </div>
      <p className="sr-only" role="status">{weight} error{weight === 1 ? '' : 's'}, {lit} of {code.lm} X checks lit.</p>
      <p className="jss-legend">
        <span><span className="rw-swatch rw-swatch-err" /> Z error</span>
        <span><span className="rw-swatch rw-swatch-corr" /> correction</span>
        <span><span className="qldpc-swatch-check" /> lit check</span>
      </p>
      <div className="bell-gate-row" role="group" aria-label="Decoder">
        {['bp', 'osd0', 'osdcs'].map((d) => <button key={d} type="button" className={`qaoa-pill${dec === d ? ' is-on' : ''}`} aria-pressed={dec === d} onClick={() => { setDec(d); setResult(null) }}>{DECODERS[d].label}</button>)}
      </div>
      <div className="qrng-control-btns">
        <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={run} disabled={weight === 0}><ShieldCheck size={14} /> Decode</button>
        <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={random}><Dice5 size={13} /> Random errors, p = 5%</button>
        <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setE(new Uint8Array(code.n))} disabled={weight === 0}><Eraser size={13} /> Clear</button>
      </div>
      <div role="status">
      {result && (
        <div className={`sc-verdict${result.fail ? ' is-fail' : ' is-pass'}`}>
          {result.fail ? <Skull size={16} aria-hidden="true" /> : <ShieldCheck size={16} aria-hidden="true" />}
          <span>
            {result.fail
              ? (result.logical
                ? `Logical error. Error plus correction is a logical operator of weight ${result.weight}, so d is at most ${result.weight} for this code.`
                : 'BP did not reproduce the syndrome, and BP alone has no fallback: the shot counts as a failure.')
              : `Corrected. ${result.converged ? `BP converged in ${result.iters} iteration${result.iters === 1 ? '' : 's'}` : `BP gave up after ${result.iters} iterations and OSD solved it`}; correction of weight ${result.cw} against ${weight} errors.`}
          </span>
        </div>
      )}
      </div>
      <p className="qrng-fault-hint">
        A correction does not have to equal the error: any correction that differs from it by a stabiliser is right. That freedom
        (degeneracy) is what confuses BP, which tries to find the error itself.
      </p>
    </section>
  )
}

export default function QLDPCStudio({ budgetMs = 30, scale = 1 }) {
  const [stage, setStage] = useState('code')
  const [codeKey, setCodeKey] = useState('bb72')
  const [family, setFamily] = useState('bb')
  const [decoder, setDecoder] = useState('osd0')
  const [model, setModel] = useState('bitflip')
  const [range, setRange] = useState('wide')
  const [precision, setPrecision] = useState('quick')
  const [lambda, setLambda] = useState(20)
  const [seed, setSeed] = useState(1)
  const [prediction, setPrediction] = useState(null)

  const [points, setPoints] = useState([])
  const [runConfig, setRunConfig] = useState(null)
  const [status, setStatus] = useState('idle')
  const [progress, setProgress] = useState(0)
  const [log, setLog] = useState([])
  const [note, setNote] = useState('')
  const sweepRef = useRef(null)
  const timerRef = useRef(null)

  const settings = { family, decoder, model, range, precision, lambda, seed }
  useEffect(() => () => clearTimeout(timerRef.current), [])

  function halt() { clearTimeout(timerRef.current); sweepRef.current = null }
  function clearCurrent() { halt(); setPoints([]); setRunConfig(null); setStatus('idle'); setProgress(0); setNote('') }
  const change = (setter) => (v) => { setter(v); clearCurrent() }

  function finish(sweep, partial) {
    setLog((prev) => [{ id: prev.length ? prev[0].id + 1 : 1, at: new Date().toISOString(), config: sweep.config, points: sweepPoints(sweep), partial }, ...prev].slice(0, 12))
  }

  function start(next = settings) {
    halt()
    const sweep = createSweep(next)
    if (scale !== 1) {
      sweep.config.targetFails = Math.max(5, Math.round(sweep.config.targetFails * scale))
      sweep.config.maxShots = Math.max(25, Math.round(sweep.config.maxShots * scale))
    }
    sweepRef.current = sweep
    setRunConfig(sweep.config)
    setPoints([])
    setProgress(0)
    setStatus('running')
    setNote('')
    const tick = () => {
      if (sweepRef.current !== sweep) return
      stepSweep(sweep, budgetMs)
      setPoints(sweepPoints(sweep))
      setProgress(sweepProgress(sweep))
      if (sweep.done) { sweepRef.current = null; setStatus('done'); finish(sweep, false); return }
      timerRef.current = setTimeout(tick, 0)
    }
    timerRef.current = setTimeout(tick, 0)
  }

  function stop() {
    const sweep = sweepRef.current
    if (!sweep) return
    halt()
    setStatus('partial')
    finish(sweep, true)
  }

  function apply(next) {
    setFamily(next.family); setDecoder(next.decoder); setModel(next.model); setRange(next.range)
    setPrecision(next.precision); setLambda(next.lambda)
    if (next.seed !== undefined) setSeed(next.seed)
  }
  function runWith(patch) { const next = { ...settings, ...patch }; apply(next); start(next) }
  function restore(entry) { halt(); apply(entry.config); setRunConfig(entry.config); setPoints(entry.points); setStatus('restored'); setProgress(1) }
  function pickFamily(f) { setFamily(f); if (f === 'bb' && decoder === 'mwpm') setDecoder('osd0'); clearCurrent() }

  const shown = runConfig || { ...settings, codes: FAMILIES[family].codes, ps: RANGES[range].ps }
  const crossings = crossingsOf(points, shown.codes)
  const cross = headline(crossings)
  const expected = expectedFor(shown)
  const light = lightestOf(points, shown.codes)
  const running = status === 'running'

  function exportCSV() {
    setNote(download(`qldpc_${shown.family}_${shown.decoder}_seed${shown.seed}.csv`, sweepCSV(shown, points), 'text/csv') ? 'CSV downloaded.' : 'This browser blocked the download.')
  }
  function exportJSON() {
    const body = { studio: 'qLDPC decoder bench', model: 'code capacity, perfect syndromes', config: shown, points, crossings, log }
    setNote(download(`qldpc_sweep_seed${shown.seed}.json`, JSON.stringify(body, null, 2), 'application/json') ? 'JSON downloaded, with the run log.' : 'This browser blocked the download.')
  }
  async function copySummary() {
    const text = notebookSummary(shown, points)
    try { await navigator.clipboard.writeText(text); setNote('Summary copied. Paste it into the Notebook tab.') } catch { setNote(text) }
  }

  const did = (pred) => log.some((e) => !e.partial && pred(e.config))
  const coach = (() => {
    if (running) return { text: 'Running. Each point stops at its failure target or its shot cap; Stop keeps the points already finished.' }
    if (!did((c) => c.family === 'toric' && c.decoder === 'osd0' && c.model === 'bitflip')) {
      return {
        text: 'Calibrate on the code BP+OSD was first benchmarked on. Roffe et al. found toric codes cross at 9.2% under BP+OSD-0. Where do L = 5, 7 and 9 cross here?',
        cta: { label: 'Reproduce the toric threshold', do: 'repro' },
      }
    }
    if (!did((c) => c.family === 'toric' && c.decoder === 'bp')) {
      return {
        text: 'Is OSD doing the work? Run the same toric codes with BP alone and see whether a bigger code still helps.',
        cta: { label: 'Rerun with BP only', do: 'bp' },
      }
    }
    if (!did((c) => c.family === 'bb')) {
      return {
        text: 'Now the bivariate-bicycle codes: 12, 8 and 12 logical qubits from 72, 108 and 144 data qubits. Does the bigger block always fail less? Predict, then run.',
        cta: { label: 'Sweep the BB family, 2% to 12%', do: 'bb' },
        jump: 'sweep',
      }
    }
    if (!did((c) => c.family === 'bb' && c.decoder === 'osdcs')) {
      return {
        text: 'OSD-0 takes the first solution it finds. Does searching single and paired flips (OSD-CS) buy anything on the BB codes, and where?',
        cta: { label: 'Rerun the BB family with OSD-CS', do: 'cs' },
      }
    }
    const g = log.find((e) => !e.partial && e.config.family === 'bb')
    const seen = g ? lightestOf(g.points, g.config.codes).find((l) => l.key === 'bb144') : null
    return {
      text: seen && seen.seen
        ? `The lightest logical your BB sweep found on the gross code had weight ${seen.seen}; the paper's distance is 12. Open the Overhead tab to see what those 12 logical qubits cost against surface-code patches.`
        : 'Open the Overhead tab to count what a BB block costs against surface-code patches, and what each decoder costs in time.',
    }
  })()

  function runCoach(cta) {
    if (cta.do === 'repro') runWith(REPRO)
    else if (cta.do === 'bp') runWith({ ...REPRO, decoder: 'bp' })
    else if (cta.do === 'bb') runWith({ family: 'bb', decoder: 'osd0', model: 'bitflip', range: 'wide' })
    else if (cta.do === 'cs') runWith({ family: 'bb', decoder: 'osdcs', model: 'bitflip', range: 'wide' })
  }

  const lamp = running ? { tone: 'busy', label: `Running ${pct(progress, 0)}` }
    : status === 'partial' ? { tone: 'warn', label: 'Stopped, partial' }
      : status === 'done' ? { tone: 'ok', label: 'Sweep complete' }
        : status === 'restored' ? { tone: 'idle', label: 'Restored from log' }
          : { tone: 'idle', label: 'No data' }
  const stageDone = { code: log.length > 0, sweep: log.some((e) => e.config.family === 'bb'), results: note !== '' }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)
  const lastPoint = points[points.length - 1]

  return (
    <div className="qrng-lab ftq-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Gauge size={14} /> Decoding high-rate codes</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {FAMILIES[shown.family].label}, {DECODERS[shown.decoder].label}</span>
            <span className={`qrng-lamp is-${lamp.tone}`}><span className="qrng-lamp-dot" /> {lamp.label}</span>
            <span className="sr-only" role="status">{running ? 'Running the sweep' : lamp.label}</span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span><strong>Question:</strong> below what error rate does a bigger code help, and with which decoder? What does it take to decode a code that packs many logical qubits into one block?</span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Threshold (where the curves cross)</span>
            <span className="qrng-readout-value">{cross ? pct(cross.p, 1) : '·'}</span>
            <span className="qrng-readout-meta">
              {cross ? <span className="mc-meta-line">± {pct(cross.err, 1)}, {CODES[cross.small].short} against {CODES[cross.big].short}</span>
                : <span className="mc-meta-line">{running ? 'waiting for two codes on a shared p' : points.length ? 'no crossing in this range' : 'run a sweep'}</span>}
              {crossings.filter((c) => !c.extreme && c.p !== null).map((c) => <span key={c.small} className="mc-meta-line">{CODES[c.small].short} × {CODES[c.big].short}: {pct(c.p, 1)} ± {pct(c.err, 1)}</span>)}
              {expected && <span className="mc-meta-line">published {pct(expected.p, 1)} ± {pct(expected.err, 1)}, {expected.src}</span>}
              {light.some((l) => l.seen) && <span className="mc-meta-line">lightest logical seen: {light.map((l) => `${l.seen || '·'} (d ${l.d})`).join(', ')}</span>}
              {prediction && (status === 'done' || status === 'partial') && <span className="mc-meta-line">your prediction: {prediction}</span>}
            </span>
          </div>
          <div className="ftq-display">
            <span className="qrng-screen-label">Chance a block fails at each error rate (powers of ten, bars are 1σ)</span>
            <SweepChart points={points} codes={shown.codes} ps={shown.ps} cross={cross} expected={expected} />
            <span className="qrng-screen-hint ftq-model-line">
              Code capacity, perfect syndromes · {NOISE[shown.model].label.toLowerCase()} · {DECODERS[shown.decoder].label}{shown.decoder === 'osdcs' ? ` λ ${shown.lambda}` : ''}, min-sum, up to n iterations · {PRECISIONS[shown.precision].blurb} · seed {shown.seed}
            </span>
          </div>
        </div>

        {running && <div className="ftq-progress" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></div>}

        <div className="qrng-transport">
          <span className="ftq-transport-note">{FAMILIES[family].label}, p {RANGES[range].label}{lastPoint && running ? `, at ${CODES[lastPoint.key].short}` : ''}</span>
          <div className="qrng-control-btns">
            {running
              ? <button type="button" className="qrng-btn-primary" onClick={stop}><Square size={14} /> Stop</button>
              : <button type="button" className="qrng-btn-primary" onClick={() => start()}><Play size={15} /> Run sweep</button>}
            <button type="button" className="qrng-btn-ghost" onClick={() => runWith(REPRO)} disabled={running}><FlaskConical size={14} /> Reproduce paper</button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={clearCurrent} disabled={!points.length || running} aria-label="Clear results" title="Clear results"><RotateCcw size={14} /></button>
          </div>
        </div>
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text"><span className="qrng-coach-label">Worth asking</span>{coach.text}</p>
        <div className="qrng-coach-actions">
          {coach.cta && <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)} disabled={running}><Wand2 size={13} /> {coach.cta.label}</button>}
          {coach.jump && coach.jump !== stage && <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setStage(coach.jump)}>Open {STAGES.find((s) => s.id === coach.jump).label} <ArrowRight size={13} /></button>}
        </div>
      </div>

      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Studio modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button key={st.id} type="button" role="tab" aria-selected={stage === st.id} tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}>
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'code' && <span className="qrng-rail-note">{CODES[codeKey].short}</span>}
              {st.id === 'sweep' && <span className="qrng-rail-note">{DECODERS[decoder].label}</span>}
              {st.id === 'results' && <span className="qrng-rail-note">{log.length} in log</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES[stageIdx]?.label}>
          {stage === 'code' && <CodeBench codeKey={codeKey} setCodeKey={setCodeKey} />}

          {stage === 'sweep' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">What to sweep</span>
                <span className="qrng-stage-note">With one seed, every decoder sees the same errors.</span>
              </header>
              <div className="ftq-sweep-grid">
                <div className="ftq-field">
                  <span className="ftq-field-label">Codes to compare</span>
                  <div className="bell-gate-row" role="group" aria-label="Codes">
                    {Object.entries(FAMILIES).map(([id, f]) => <button key={id} type="button" className={`qaoa-pill${family === id ? ' is-on' : ''}`} aria-pressed={family === id} onClick={() => pickFamily(id)}>{f.label}</button>)}
                  </div>
                  <span className="ftq-field-note">{FAMILIES[family].blurb}</span>
                </div>
                <div className="ftq-field">
                  <span className="ftq-field-label">Decoder</span>
                  <div className="bell-gate-row" role="group" aria-label="Decoder">
                    {Object.entries(DECODERS).map(([id, d]) => (
                      <button key={id} type="button" className={`qaoa-pill${decoder === id ? ' is-on' : ''}`} aria-pressed={decoder === id} disabled={id === 'mwpm' && family !== 'toric'} onClick={() => change(setDecoder)(id)} title={d.blurb}>{d.label}</button>
                    ))}
                  </div>
                  <span className="ftq-field-note">{DECODERS[decoder].blurb}</span>
                </div>
                {decoder === 'osdcs' && (
                  <div className="ftq-field">
                    <span className="ftq-field-label">Extra search depth λ</span>
                    <div className="bell-gate-row" role="group" aria-label="Search depth lambda">
                      {LAMBDAS.map((v) => <button key={v} type="button" className={`qaoa-pill${lambda === v ? ' is-on' : ''}`} aria-pressed={lambda === v} onClick={() => change(setLambda)(v)}>{v}</button>)}
                    </div>
                    <span className="ftq-field-note">Pairs among the first λ unreliable columns: {(lambda * (lambda - 1)) / 2} extra candidates per OSD call.</span>
                  </div>
                )}
                <div className="ftq-field">
                  <span className="ftq-field-label">Kind of error</span>
                  <div className="bell-gate-row" role="group" aria-label="Noise">
                    {Object.entries(NOISE).map(([id, nm]) => <button key={id} type="button" className={`qaoa-pill${model === id ? ' is-on' : ''}`} aria-pressed={model === id} onClick={() => change(setModel)(id)} title={nm.blurb}>{nm.label}</button>)}
                  </div>
                  <span className="ftq-field-note">{NOISE[model].blurb}</span>
                </div>
                <div className="ftq-field">
                  <span className="ftq-field-label">Range of physical error rates</span>
                  <div className="bell-gate-row" role="group" aria-label="Physical error rate">
                    {Object.entries(RANGES).map(([id, r]) => <button key={id} type="button" className={`qaoa-pill${range === id ? ' is-on' : ''}`} aria-pressed={range === id} onClick={() => change(setRange)(id)}>{r.label}</button>)}
                  </div>
                </div>
                <div className="ftq-field">
                  <span className="ftq-field-label">Precision per point</span>
                  <div className="bell-gate-row" role="group" aria-label="Precision per point">
                    {Object.entries(PRECISIONS).map(([id, pr]) => <button key={id} type="button" className={`qaoa-pill${precision === id ? ' is-on' : ''}`} aria-pressed={precision === id} onClick={() => change(setPrecision)(id)} title={pr.blurb}>{pr.label}</button>)}
                  </div>
                  <span className="ftq-field-note">{PRECISIONS[precision].blurb}. A toric L = 9 shot near threshold takes about 2 ms.</span>
                </div>
                <label className="ftq-field">
                  <span className="ftq-field-label">Seed</span>
                  <span className="ftq-seed">
                    <input type="number" min="1" value={seed} aria-label="Seed" onChange={(e) => change(setSeed)(Math.max(1, Math.floor(Number(e.target.value) || 1)))} />
                  </span>
                </label>
              </div>
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Before you run (optional)</span>
                <span className="qrng-stage-note">Where will the smallest and largest codes cross? Nothing is scored.</span>
              </header>
              <div className="bell-gate-row">
                {PREDICTIONS.map((o) => <button key={o} type="button" className={`qaoa-pill${prediction === o ? ' is-on' : ''}`} onClick={() => setPrediction(prediction === o ? null : o)} aria-pressed={prediction === o}>{o}</button>)}
              </div>
            </section>
          )}

          {stage === 'results' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Gauge size={13} /> Points</span>
                <span className="qrng-stage-note">A shot counts as failed if any of the k logical qubits ends up wrong.</span>
              </header>
              {points.length ? (
                <div className="jss-scroll" tabIndex={0} role="region" aria-label="Sweep points table">
                  <table className="mc-sweep ftq-table">
                    <thead><tr><th>code</th><th>p</th><th>block error rate</th><th>shots</th><th>BP settled</th><th>lightest logical error seen</th><th>µs per shot</th></tr></thead>
                    <tbody>
                      {shown.codes.flatMap((key) => seriesOf(points, key).map((q) => {
                        const w = wilson(q.fails, q.shots)
                        return (
                          <tr key={`${key}${q.p}`}>
                            <td>{CODES[key].short}</td>
                            <td>{pct(q.p, 0)}</td>
                            <td>{q.fails ? w.rate.toFixed(4) : `< ${(3 / q.shots).toFixed(4)}`}<small> [{w.lo.toFixed(4)}, {w.hi.toFixed(4)}]</small></td>
                            <td>{q.shots.toLocaleString()}</td>
                            <td>{shown.decoder === 'mwpm' ? '·' : pct(q.converged / q.shots, 0)}</td>
                            <td>{q.lightest || '·'}</td>
                            <td>{Math.round((q.ms * 1000) / q.shots)}</td>
                          </tr>
                        )
                      }))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="qrng-empty">No sweep yet. Run one from the transport above.</p>}
              <ul className="ftq-list">
                <li className="ftq-muted">The crossing is linear interpolation of the difference between two curves; its error is that difference's standard error over its slope. Three small codes leave finite-size drift, which is why the headline uses the widest pair.</li>
                <li className="ftq-muted">"Lightest" is the smallest weight of a residual that was a logical operator. Every logical has weight at least d, so it is an upper bound on d that the noise found on its own.</li>
              </ul>
              <div className="qrng-control-btns ftq-export">
                <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={exportCSV} disabled={!points.length}><Download size={13} /> CSV</button>
                <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={exportJSON} disabled={!points.length}><Download size={13} /> JSON</button>
                <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={copySummary} disabled={!points.length}><ClipboardCopy size={13} /> Copy for notebook</button>
              </div>
              <p className={note ? 'ftq-note' : 'sr-only'} role="status">{note}</p>
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><History size={13} /> Run log</span>
                <span className="qrng-stage-note">Kept until you leave the page.</span>
              </header>
              {log.length ? (
                <ol className="ftq-log">
                  {log.map((e) => {
                    const c = headline(crossingsOf(e.points, e.config.codes))
                    return (
                      <li key={e.id}>
                        <span className="ftq-log-main">
                          <strong>#{e.id}</strong> {configLabel(e.config)}
                          <span className="ftq-log-result">{c ? ` crossing ${pct(c.p, 1)} ± ${pct(c.err, 1)}` : ' no crossing'}{e.partial ? ', partial' : ''}</span>
                        </span>
                        <button type="button" className="qrng-inline-fix" onClick={() => restore(e)} disabled={running}>Restore</button>
                      </li>
                    )
                  })}
                </ol>
              ) : <p className="qrng-empty">Every completed or stopped sweep is logged here with its settings.</p>}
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
