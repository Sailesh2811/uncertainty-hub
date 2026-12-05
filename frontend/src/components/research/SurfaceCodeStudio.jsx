import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, ArrowLeft, ArrowRight, Check, ClipboardCopy, Compass, Cpu, Dice5, Download,
  Eraser, FlaskConical, Grid3x3, History, Play, RotateCcw, Square, Target, Wand2,
} from 'lucide-react'
import {
  DISTANCES, NOISE_MODELS, DECODERS, emptyErrors, sampleErrors, singleShot, wilson,
  createSweep, stepSweep, sweepPoints, sweepProgress, seriesOf,
} from '../../lib/research/surfaceCode.js'
import { railKeyDown } from '../projects/labRail.js'
import {
  PRECISIONS, RANGES, round3, gridFor, EXPECTED, PREDICTIONS, REPRO, pct,
  crossingsOf, headline, lambdasOf, configLabel, sweepCSV, notebookSummary,
} from '../../lib/research/thresholdBench.js'

// Threshold bench for the toric code (code capacity). The numerics, models and
// their limits are documented in lib/research/surfaceCode.js. Two ways in:
//   Reproduce: one button sets the published setup (bit flips, MWPM, d = 3, 5,
//     7 around 10%) and runs it, so the instrument is checked against the
//     paper before it is trusted;
//   Explore: any noise model, decoder, distances, range, precision and seed.
// Every completed or stopped run goes into a log with its full settings, and
// the current sweep exports as CSV or JSON.

const STAGES = [
  { id: 'lattice', label: 'Lattice' },
  { id: 'sweep', label: 'Sweep' },
  { id: 'results', label: 'Results' },
]

const MARKERS = ['circle', 'square', 'triangle', 'diamond']

// --- lattice view ---------------------------------------------------------------

function LatticeView({ L, shot, onToggle }) {
  const u = 34
  const pad = 14
  const size = L * u + pad * 2
  const x = (c) => pad + c * u
  const y = (r) => pad + r * u
  const defect = new Set(shot.defects.map(([r, c]) => `${r}|${c}`))
  const grownH = (r, c) => shot.grown && shot.grown[r * L + c] === 2
  const grownV = (r, c) => shot.grown && shot.grown[L * L + r * L + c] === 2
  const edgeClass = (err, corr, grown) => `rw-edge${err ? ' is-err' : ''}${corr ? ' is-corr' : ''}${grown && !err && !corr ? ' ftq-grown' : ''}`
  return (
    <div className="ftq-lattice-wrap" tabIndex={0} role="region" aria-label="Lattice">
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="ftq-lattice" role="img" aria-label={`Distance ${L} torus with ${shot.defects.length} defects`} focusable="false">
        {Array.from({ length: L }, (_, r) => Array.from({ length: L }, (_, c) => (
          <g key={`f${r}-${c}`}>
            <rect x={x(c)} y={y(r)} width={u} height={u} className="rw-face" />
            {defect.has(`${r}|${c}`) && <circle cx={x(c) + u / 2} cy={y(r) + u / 2} r={5} className="rw-defect" />}
          </g>
        )))}
        {shot.pairs.map(([i, j], k) => {
          const [r1, c1] = shot.defects[i]
          const [r2, c2] = shot.defects[j]
          return <line key={`m${k}`} x1={x(c1) + u / 2} y1={y(r1) + u / 2} x2={x(c2) + u / 2} y2={y(r2) + u / 2} className="rw-match" />
        })}
        {Array.from({ length: L }, (_, r) => Array.from({ length: L }, (_, c) => (
          <g key={`e${r}-${c}`} aria-hidden="true">
            {/* Pointer shortcut only; the "Flip one qubit" picker beside the
                lattice is the keyboard and screen-reader path. */}
            <line x1={x(c)} y1={y(r)} x2={x(c + 1)} y2={y(r)} className={edgeClass(shot.eH[r][c], shot.cH[r][c], grownH(r, c))}
              onClick={() => onToggle('eH', r, c)} />
            <line x1={x(c)} y1={y(r)} x2={x(c)} y2={y(r + 1)} className={edgeClass(shot.eV[r][c], shot.cV[r][c], grownV(r, c))}
              onClick={() => onToggle('eV', r, c)} />
          </g>
        )))}
        {/* the far edges repeat the first row and column: it is a torus */}
        <line x1={x(0)} y1={y(L)} x2={x(L)} y2={y(L)} className="ftq-wrap-edge" />
        <line x1={x(L)} y1={y(0)} x2={x(L)} y2={y(L)} className="ftq-wrap-edge" />
      </svg>
    </div>
  )
}

// Keyboard path to the same edge toggles the lattice takes by click.
function FlipPicker({ L, errors, onToggle }) {
  const [kind, setKind] = useState('eH')
  const [row, setRow] = useState(0)
  const [col, setCol] = useState(0)
  const r = Math.min(row, L - 1)
  const c = Math.min(col, L - 1)
  const on = Boolean(errors[kind]?.[r]?.[c])
  const idx = Array.from({ length: L }, (_, i) => i)
  return (
    <fieldset className="ftq-field ftq-flip">
      <legend className="ftq-field-label">Flip one qubit</legend>
      <div className="ftq-flip-row">
        <label>
          <span>Edge</span>
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="eH">Horizontal</option>
            <option value="eV">Vertical</option>
          </select>
        </label>
        <label>
          <span>Row</span>
          <select value={r} onChange={(e) => setRow(Number(e.target.value))}>
            {idx.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
        </label>
        <label>
          <span>Column</span>
          <select value={c} onChange={(e) => setCol(Number(e.target.value))}>
            {idx.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
        </label>
      </div>
      <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => onToggle(kind, r, c)}>
        {on ? 'Remove the X error' : 'Put an X error here'}
      </button>
    </fieldset>
  )
}

// --- threshold chart (log scale) ---------------------------------------------------

function Marker({ kind, x, y, hollow }) {
  const cls = `ftq-mark${hollow ? ' is-hollow' : ''}`
  if (kind === 'square') return <rect className={cls} x={x - 3.5} y={y - 3.5} width="7" height="7" />
  if (kind === 'triangle') return <path className={cls} d={`M${x} ${y - 4.5} L${x + 4.5} ${y + 3.5} L${x - 4.5} ${y + 3.5} Z`} />
  if (kind === 'diamond') return <path className={cls} d={`M${x} ${y - 5} L${x + 5} ${y} L${x} ${y + 5} L${x - 5} ${y} Z`} />
  return <circle className={cls} cx={x} cy={y} r="3.8" />
}

function ThresholdChart({ points, distances, ps, cross, expected }) {
  const W = 420, H = 250, padL = 46, padR = 40, padT = 12, padB = 34
  const pMin = Math.min(...ps), pMax = Math.max(...ps)
  const span = Math.max(pMax - pMin, 0.01)
  const x0 = pMin - span * 0.05, x1 = pMax + span * 0.05
  const lows = points.map((q) => wilson(q.fails, q.shots).lo).filter((v) => v > 0)
  const uppers = points.filter((q) => q.fails === 0).map((q) => 3 / q.shots)
  const floor = lows.length || uppers.length ? Math.min(...lows, ...uppers) : 1e-2
  const decMin = Math.min(-1, Math.max(-6, Math.floor(Math.log10(floor))))
  const xOf = (p) => padL + ((p - x0) / (x1 - x0)) * (W - padL - padR)
  const yOf = (v) => padT + (1 - (Math.log10(Math.max(v, 10 ** decMin)) - decMin) / -decMin) * (H - padT - padB)
  const decades = []
  for (let k = decMin; k <= 0; k++) decades.push(k)
  const ds = [...distances].sort((a, b) => a - b)
  const ticks = ps.length > 6 ? ps.filter((_, i) => i % 2 === 0) : ps

  // End-of-line labels, pushed apart where the curves meet.
  const labelY = {}
  const ends = ds.map((d) => {
    const series = seriesOf(points, d)
    if (!series.length) return null
    const q = series[series.length - 1]
    return { d, y: yOf(q.fails ? q.fails / q.shots : 3 / q.shots) + 3 }
  }).filter(Boolean).sort((a, b) => a.y - b.y)
  for (let i = 0; i < ends.length; i++) {
    if (i > 0 && ends[i].y - ends[i - 1].y < 11) ends[i].y = ends[i - 1].y + 11
    labelY[ends[i].d] = ends[i].y
  }

  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Threshold chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="ftq-chart" role="img" aria-label="Logical error rate against physical error rate, log scale">
        {decades.map((k) => (
          <g key={k}>
            <line className="jss-grid" x1={padL} x2={W - padR} y1={yOf(10 ** k)} y2={yOf(10 ** k)} />
            <text className="jss-axis" x={padL - 5} y={yOf(10 ** k) + 3} textAnchor="end">{k === 0 ? '1' : `1e${k}`}</text>
          </g>
        ))}
        {expected && expected.p >= x0 && expected.p <= x1 && (
          <g>
            <line className="ftq-expected" x1={xOf(expected.p)} x2={xOf(expected.p)} y1={padT} y2={H - padB} />
            <text className="jss-axis" x={xOf(expected.p) + 3} y={H - padB - 4}>expected</text>
          </g>
        )}
        {cross && cross.p !== null && (
          <g>
            <rect className="ftq-cross-band" x={xOf(cross.p - cross.err)} y={padT} width={Math.max(1, xOf(cross.p + cross.err) - xOf(cross.p - cross.err))} height={H - padT - padB} />
            <line className="ftq-cross" x1={xOf(cross.p)} x2={xOf(cross.p)} y1={padT} y2={H - padB} />
            <text className="jss-axis ftq-cross-label" x={xOf(cross.p) + 3} y={padT + 9}>crossing</text>
          </g>
        )}
        {ds.map((d, i) => {
          const series = seriesOf(points, d)
          if (!series.length) return null
          const pts = series.map((q) => {
            const w = wilson(q.fails, q.shots)
            const zero = q.fails === 0
            return { q, x: xOf(q.p), y: yOf(zero ? 3 / q.shots : w.rate), lo: yOf(w.lo), hi: yOf(w.hi), zero }
          })
          const line = pts.filter((t) => !t.zero)
          const last = pts[pts.length - 1]
          return (
            <g key={d} className={`ftq-series ftq-d${i}`}>
              {line.length > 1 && <path className="ftq-line" d={`M${line.map((t) => `${t.x.toFixed(1)},${t.y.toFixed(1)}`).join(' L')}`} />}
              {pts.map((t) => (
                <g key={t.q.p}>
                  {t.zero
                    ? <path className="ftq-errbar" d={`M${t.x} ${t.y + 4} V${t.y + 12} M${t.x - 3} ${t.y + 9} L${t.x} ${t.y + 12} L${t.x + 3} ${t.y + 9}`} fill="none" />
                    : <line className="ftq-errbar" x1={t.x} x2={t.x} y1={t.lo} y2={t.hi} />}
                  <Marker kind={MARKERS[i % 4]} x={t.x} y={t.y} hollow={t.zero} />
                  <title>{`d = ${d}, p = ${pct(t.q.p)}: ${t.q.fails} failures in ${t.q.shots.toLocaleString()} shots${t.zero ? ' (upper bound 3/n shown)' : ''}`}</title>
                </g>
              ))}
              <text className="ftq-series-label" x={last.x + 7} y={labelY[d]}>d={d}</text>
            </g>
          )
        })}
        <line className="jss-axis-line" x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} />
        {ticks.map((p) => (
          <text key={p} className="jss-axis" x={xOf(p)} y={H - padB + 13} textAnchor="middle">{(p * 100).toFixed(p * 100 % 1 ? 1 : 0)}</text>
        ))}
        <text className="jss-axis" x={(padL + W - padR) / 2} y={H - 4} textAnchor="middle">physical error rate p (%)</text>
        <text className="jss-axis" x={11} y={(padT + H - padB) / 2} textAnchor="middle" transform={`rotate(-90 11 ${(padT + H - padB) / 2})`}>logical error rate</text>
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

// --- the studio --------------------------------------------------------------------

export default function SurfaceCodeStudio({ rng = Math.random, shotScale = 1, budgetMs = 30 }) {
  const [stage, setStage] = useState('lattice')

  // Lattice (one X-sector error pattern, drawn).
  const [L, setL] = useState(5)
  const [latP, setLatP] = useState(0.06)
  const [latDecoder, setLatDecoder] = useState('mwpm')
  const [errors, setErrors] = useState(() => emptyErrors(5))
  const [touched, setTouched] = useState(false)
  const shot = useMemo(() => singleShot(L, errors, latDecoder), [L, errors, latDecoder])
  const nErr = useMemo(() => errors.eH.reduce((a, row) => a + row.reduce((s, v) => s + v, 0), 0) + errors.eV.reduce((a, row) => a + row.reduce((s, v) => s + v, 0), 0), [errors])

  function changeL(next) { setL(next); setErrors(emptyErrors(next)) }
  function sampleLattice() { setErrors(sampleErrors(L, latP, rng)); setTouched(true) }
  function toggleEdge(kind, r, c) {
    setErrors((prev) => {
      const next = { eH: prev.eH.map((row) => Uint8Array.from(row)), eV: prev.eV.map((row) => Uint8Array.from(row)) }
      next[kind][r][c] ^= 1
      return next
    })
    setTouched(true)
  }

  // Sweep settings.
  const [model, setModel] = useState('bitflip')
  const [decoder, setDecoder] = useState('mwpm')
  const [distances, setDistances] = useState([3, 5, 7])
  const [range, setRange] = useState('wide')
  const [centre, setCentre] = useState(0.1)
  const [precision, setPrecision] = useState('quick')
  const [seed, setSeed] = useState(1)
  const [prediction, setPrediction] = useState(null)

  // Current run and the log.
  const [points, setPoints] = useState([])
  const [runConfig, setRunConfig] = useState(null)
  const [status, setStatus] = useState('idle') // idle | running | done | partial | restored
  const [progress, setProgress] = useState(0)
  const [log, setLog] = useState([])
  const [note, setNote] = useState('')
  const sweepRef = useRef(null)
  const timerRef = useRef(null)

  const settings = { model, decoder, distances, range, centre, precision, seed }
  const ps = gridFor(range, centre)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  function haltTimer() {
    clearTimeout(timerRef.current)
    sweepRef.current = null
  }

  // A change to the device or the sweep throws the current result away; the
  // log keeps what was run.
  function clearCurrent() {
    haltTimer()
    setPoints([])
    setRunConfig(null)
    setStatus('idle')
    setProgress(0)
    setNote('')
  }
  function change(setter) {
    return (v) => { setter(v); clearCurrent() }
  }

  function finish(sweep, partial) {
    const pts = sweepPoints(sweep)
    const cfg = sweep.config
    const crossings = crossingsOf(pts, cfg.distances)
    setLog((prev) => [{
      id: prev.length ? prev[0].id + 1 : 1,
      at: new Date().toISOString(),
      config: cfg,
      points: pts,
      crossing: headline(crossings),
      partial,
    }, ...prev].slice(0, 12))
  }

  function start(next = settings) {
    haltTimer()
    const pre = PRECISIONS[next.precision]
    const config = {
      ...next,
      distances: [...next.distances].sort((a, b) => a - b),
      ps: gridFor(next.range, next.centre),
      targetFails: Math.max(5, Math.round(pre.targetFails * shotScale)),
      maxShots: Math.max(50, Math.round(pre.maxShots * shotScale)),
    }
    const sweep = createSweep(config)
    sweepRef.current = sweep
    setRunConfig(config)
    setPoints([])
    setProgress(0)
    setStatus('running')
    setNote('')
    const tick = () => {
      if (sweepRef.current !== sweep) return
      stepSweep(sweep, budgetMs)
      setPoints(sweepPoints(sweep))
      setProgress(sweepProgress(sweep))
      if (sweep.done) {
        sweepRef.current = null
        setStatus('done')
        finish(sweep, false)
        return
      }
      timerRef.current = setTimeout(tick, 0)
    }
    timerRef.current = setTimeout(tick, 0)
  }

  function stop() {
    const sweep = sweepRef.current
    if (!sweep) return
    haltTimer()
    setStatus('partial')
    finish(sweep, true)
  }

  function apply(next) {
    setModel(next.model); setDecoder(next.decoder); setDistances(next.distances)
    setRange(next.range); setCentre(next.centre); setPrecision(next.precision)
    if (next.seed !== undefined) setSeed(next.seed)
  }

  function runWith(patch) {
    const next = { ...settings, ...patch }
    apply(next)
    start(next)
  }

  function restore(entry) {
    haltTimer()
    apply(entry.config)
    setRunConfig(entry.config)
    setPoints(entry.points)
    setStatus('restored')
    setProgress(1)
  }

  const shownConfig = runConfig || { ...settings, ps }
  const crossings = crossingsOf(points, shownConfig.distances)
  const cross = headline(crossings)
  const lambdas = lambdasOf(points, shownConfig.distances)
  const lam3 = lambdas.filter((l) => Math.abs(l.p - 0.03) < 1e-9).sort((a, b) => a.err / a.value - b.err / b.value)[0] || null
  const expected = EXPECTED[`${shownConfig.decoder}|${shownConfig.model}`] || null
  const missed = crossings.length && !cross ? crossings[crossings.length - 1] : null
  const running = status === 'running'

  function exportCSV() {
    const ok = download(`toric_${shownConfig.model}_${shownConfig.decoder}_seed${shownConfig.seed}.csv`, sweepCSV(shownConfig, points), 'text/csv')
    setNote(ok ? 'CSV downloaded.' : 'This browser blocked the download.')
  }
  function exportJSON() {
    const body = {
      studio: 'toric code threshold bench',
      model: 'code capacity: errors on data qubits once, perfect syndrome extraction',
      config: shownConfig,
      points: points.map((q) => ({ ...q, ...wilson(q.fails, q.shots) })),
      crossings,
      lambdas,
      log,
    }
    const ok = download(`toric_sweep_seed${shownConfig.seed}.json`, JSON.stringify(body, null, 2), 'application/json')
    setNote(ok ? 'JSON downloaded, with the run log.' : 'This browser blocked the download.')
  }
  async function copySummary() {
    const text = notebookSummary(shownConfig, points, crossings, lambdas)
    try {
      await navigator.clipboard.writeText(text)
      setNote('Summary copied. Paste it into the Notebook tab.')
    } catch {
      setNote(text)
    }
  }

  // --- coach: the next question worth asking, from the log and the state ---
  const done = (pred) => log.some((e) => pred(e.config) && e.crossing)
  const coach = (() => {
    if (running) return { text: 'Running. Points appear as they finish. Stop keeps the points that are done and marks the run as partial.' }
    const sameAsSettings = runConfig && runConfig.range === range && runConfig.model === model && runConfig.decoder === decoder
    if (!log.some((e) => e.config.model === 'bitflip' && e.config.decoder === 'mwpm' && e.crossing)) {
      return {
        text: 'Check the instrument first. Does it reproduce the published threshold for bit flips with the matching decoder (MWPM), 10.3%? If it does, its other answers can be trusted.',
        cta: { label: 'Reproduce the paper', do: 'repro' },
      }
    }
    if (points.length && sameAsSettings && missed && missed.side === 'below' && range !== 'below') {
      return {
        text: `The bigger code is worse at every p from ${pct(missed.range[0], 0)} to ${pct(missed.range[1], 0)}, so this decoder's threshold, if it has one, is lower.`,
        cta: { label: 'Sweep 1% to 5%', do: 'below' },
        jump: 'results',
      }
    }
    if (points.length && sameAsSettings && missed && missed.side === 'above' && range !== 'wide') {
      return {
        text: `The bigger code wins at every p up to ${pct(missed.range[1], 0)}: the crossing is further right.`,
        cta: { label: 'Sweep 4% to 20%', do: 'wide' },
      }
    }
    if (cross && sameAsSettings && cross.err > 0.006 && range !== 'zoom') {
      const c = round3(Math.round(cross.p / 0.005) * 0.005)
      return {
        text: `The curves cross near ${pct(cross.p)}, but the points are 2% apart, so the error is ±${pct(cross.err)}. Put the points close to the crossing.`,
        cta: { label: `Zoom on ${pct(c)}`, do: 'zoom', centre: c },
      }
    }
    if (!done((c) => c.decoder === 'uf')) {
      return {
        text: 'MWPM finds the best pairing, but its run time grows like the cube of the number of defects. That is too slow to keep up with a running machine. Union-find is a faster, rougher decoder. Does the threshold survive the shortcut? Predict it in Sweep, then run.',
        cta: { label: 'Run 4% to 20% with union-find', do: 'uf' },
        jump: 'sweep',
      }
    }
    if (!done((c) => c.decoder === 'greedy') && !log.some((e) => e.config.decoder === 'greedy')) {
      return {
        text: 'Now the naive decoder: pair the two closest defects, then the next two. It is the fastest of the three. What does that cost?',
        cta: { label: 'Run 4% to 20% with greedy', do: 'greedy' },
      }
    }
    if (!done((c) => c.model === 'depolarizing')) {
      return {
        text: 'Real qubits suffer X, Y and Z errors. Depolarizing noise at rate p applies one of the three at random. Does the threshold in p move up or down? Predict, then run.',
        cta: { label: 'Run 4% to 20% with depolarizing noise', do: 'depol' },
        jump: 'sweep',
      }
    }
    if (!log.some((e) => e.config.range === 'below' && e.config.decoder === 'mwpm' && lambdasOf(e.points, e.config.distances).length)) {
      return {
        text: 'Below threshold, growing the code distance by two divides the logical error rate by a factor called Λ. How big is Λ at 3%, and how does it change with p?',
        cta: { label: 'Sweep 1% to 5%, bit flips, MWPM', do: 'lambda' },
        jump: 'results',
      }
    }
    return {
      text: lam3
        ? `At p = 3% you measured Λ = ${lam3.value.toFixed(1)}. Google's 2024 device reached Λ = 2.14 under real circuit noise. Open the Lattice surgery tab above to see what distance an algorithm needs at a given Λ.`
        : 'Open the Lattice surgery tab above to see what distance an algorithm needs at a given Λ, and compare with the Λ you measure here.',
    }
  })()

  function runCoach(cta) {
    if (cta.do === 'repro') runWith(REPRO)
    else if (cta.do === 'below') runWith({ range: 'below' })
    else if (cta.do === 'wide') runWith({ range: 'wide' })
    else if (cta.do === 'zoom') runWith({ range: 'zoom', centre: cta.centre })
    else if (cta.do === 'uf') runWith({ model: 'bitflip', decoder: 'uf', range: 'wide' })
    else if (cta.do === 'greedy') runWith({ model: 'bitflip', decoder: 'greedy', range: 'wide' })
    else if (cta.do === 'depol') runWith({ model: 'depolarizing', decoder: 'mwpm', range: 'wide' })
    else if (cta.do === 'lambda') runWith({ model: 'bitflip', decoder: 'mwpm', range: 'below', precision: 'careful' })
  }

  const lamp = running
    ? { tone: 'busy', label: `Running ${pct(progress, 0)}` }
    : status === 'partial' ? { tone: 'warn', label: 'Stopped, partial' }
      : status === 'done' ? { tone: 'ok', label: 'Sweep complete' }
        : status === 'restored' ? { tone: 'idle', label: 'Restored from log' }
          : { tone: 'idle', label: 'No data' }

  const stageDone = { lattice: touched, sweep: log.length > 0, results: note !== '' && !running }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)
  const toggleD = (d) => change(setDistances)(distances.includes(d) ? distances.filter((x) => x !== d) : [...distances, d].sort((a, b) => a - b))

  return (
    <div className="qrng-lab ftq-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Activity size={14} /> Finding the error threshold</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {NOISE_MODELS[shownConfig.model].label}, {DECODERS[shownConfig.decoder].label}</span>
            <span className={`qrng-lamp is-${lamp.tone}`}><span className="qrng-lamp-dot" /> {lamp.label}</span>
            <span className="sr-only" role="status">{running ? 'Running the sweep' : lamp.label}</span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Question:</strong> below what error rate per qubit does a bigger code protect
            better (the threshold), and how fast does the protection grow below that point?
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Threshold (where the curves cross)</span>
            <span className="qrng-readout-value">{cross ? pct(cross.p) : '·'}</span>
            <span className="qrng-readout-meta">
              {cross && <span className="mc-meta-line">± {pct(cross.err, 1)}, where d = {cross.small} and {cross.big} cross</span>}
              {!cross && missed && <span className="mc-meta-line">no crossing from {pct(missed.range[0], 0)} to {pct(missed.range[1], 0)}</span>}
              {!cross && !missed && <span className="mc-meta-line">{running ? 'waiting for points' : 'run a sweep'}</span>}
              {expected && <span className="mc-meta-line">expected {pct(expected.p)} ({expected.src})</span>}
              {lam3 && <span className="mc-meta-line">Λ({lam3.small}→{lam3.big}) at 3%: {lam3.value.toFixed(2)} ± {lam3.err.toFixed(2)}</span>}
              {prediction && (status === 'done' || status === 'partial') && <span className="mc-meta-line">your prediction: {prediction}</span>}
            </span>
          </div>
          <div className="ftq-display">
            <span className="qrng-screen-label">Logical error rate at each physical error rate (powers of ten, bars are 1σ)</span>
            <ThresholdChart points={points} distances={shownConfig.distances} ps={shownConfig.ps || ps} cross={cross} expected={expected} />
            <span className="qrng-screen-hint ftq-model-line">
              Code capacity (perfect syndrome) · {NOISE_MODELS[shownConfig.model].label} · {DECODERS[shownConfig.decoder].label} · {PRECISIONS[shownConfig.precision].blurb} · seed {shownConfig.seed}
            </span>
          </div>
        </div>

        {running && <div className="ftq-progress" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></div>}

        <div className="qrng-transport">
          <span className="ftq-transport-note">{distances.length ? `${distances.length} code distances × ${ps.length} error rates p` : 'Pick at least two code distances in Sweep'}</span>
          <div className="qrng-control-btns">
            {running ? (
              <button type="button" className="qrng-btn-primary" onClick={stop}><Square size={14} /> Stop</button>
            ) : (
              <button type="button" className="qrng-btn-primary" onClick={() => start()} disabled={distances.length < 2}><Play size={15} /> Run sweep</button>
            )}
            <button type="button" className="qrng-btn-ghost" onClick={() => runWith(REPRO)} disabled={running}><FlaskConical size={14} /> Reproduce paper</button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={clearCurrent} disabled={!points.length || running} aria-label="Clear results" title="Clear results"><RotateCcw size={14} /></button>
          </div>
        </div>
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text">
          <span className="qrng-coach-label">Worth asking</span>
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

      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Studio modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button key={st.id} type="button" role="tab" aria-selected={stage === st.id} tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}>
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'lattice' && <span className="qrng-rail-note">d = {L}</span>}
              {st.id === 'sweep' && <span className="qrng-rail-note">{DECODERS[decoder].label}</span>}
              {st.id === 'results' && <span className="qrng-rail-note">{log.length} in log</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES[stageIdx]?.label}>
          {stage === 'lattice' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Grid3x3 size={13} /> One cycle on a distance-{L} torus</span>
                <span className="qrng-stage-note">Click an edge, or use Flip one qubit, to put an X error on that qubit.</span>
              </header>
              <div className="ftq-lattice-row">
                <LatticeView L={L} shot={shot} onToggle={toggleEdge} />
                <div className="ftq-lattice-side">
                  <div className="ftq-field">
                    <span className="ftq-field-label">Code distance d</span>
                    <div className="bell-gate-row" role="group" aria-label="Distance">
                      {DISTANCES.map((d) => (
                        <button key={d} type="button" className={`qaoa-pill${L === d ? ' is-on' : ''}`} onClick={() => changeL(d)} aria-pressed={L === d}>{d}</button>
                      ))}
                    </div>
                  </div>
                  <div className="ftq-field">
                    <span className="ftq-field-label">Decoder</span>
                    <div className="bell-gate-row" role="group" aria-label="Decoder">
                      {Object.entries(DECODERS).map(([id, dec]) => (
                        <button key={id} type="button" className={`qaoa-pill${latDecoder === id ? ' is-on' : ''}`} onClick={() => setLatDecoder(id)} aria-pressed={latDecoder === id}>{dec.label}</button>
                      ))}
                    </div>
                  </div>
                  <label className="ftq-field">
                    <span className="ftq-field-label">Error chance per qubit, p = {pct(latP)}</span>
                    <input type="range" min="0.01" max="0.2" step="0.01" value={latP} onChange={(e) => setLatP(Number(e.target.value))} aria-valuetext={`p = ${pct(latP)} per qubit`} />
                  </label>
                  <FlipPicker L={L} errors={errors} onToggle={toggleEdge} />
                  <div className="qrng-control-btns">
                    <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={sampleLattice}><Dice5 size={14} /> Sample errors</button>
                    <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setErrors(emptyErrors(L))} disabled={nErr === 0}><Eraser size={13} /> Clear</button>
                  </div>
                  <p className="sr-only" role="status">
                    {nErr} X errors, {shot.defects.length} defects, logical qubit {shot.fail ? 'flipped' : 'protected'}.
                  </p>
                  <dl className="ftq-facts">
                    <div><dt>X errors</dt><dd>{nErr} of {2 * L * L} qubits</dd></div>
                    <div><dt>Defects</dt><dd>{shot.defects.length} <small>(checks that fired)</small></dd></div>
                    <div className={shot.fail ? 'is-bad' : 'is-good'}><dt>Logical qubit</dt><dd>{shot.fail ? 'flipped' : 'protected'}</dd></div>
                  </dl>
                </div>
              </div>
              <p className="jss-legend ftq-legend">
                <span><span className="rw-swatch rw-swatch-err" /> error</span>
                <span><span className="rw-swatch rw-swatch-corr" /> correction</span>
                <span><span className="rw-swatch rw-swatch-defect" /> defect</span>
                {latDecoder !== 'uf' ? <span><span className="rw-swatch rw-swatch-match" /> pairing</span> : <span><span className="rw-swatch ftq-swatch-grown" /> grown cluster</span>}
              </p>
              <p className="qrng-fault-hint">
                {shot.fail
                  ? `Error plus correction winds round the torus (${shot.a ? 'one way' : ''}${shot.a && shot.b ? ' and ' : ''}${shot.b ? 'the other way' : ''}). No check can see that chain, and it flips the logical qubit. The decoder picked the smallest set of errors that explains the defects, and the real error was a larger one.`
                  : nErr
                    ? 'Error plus correction closes into small loops that do not go all the way round the torus. Such loops are products of the checks themselves (stabilisers), so they do nothing to the logical qubit.'
                    : `Try two errors in a row, then ${Math.ceil(L / 2)} in a row: a distance-${L} code corrects any ${(L - 1) / 2} errors, and fails on some patterns of ${Math.ceil(L / 2)}.`}
                {' '}The torus has {2 * L * L} qubits. A flat (rotated planar) patch of the same distance has {L * L} data qubits. Only X errors are drawn. Z errors are decoded the same way, with faces and vertices swapped.
              </p>
            </section>
          )}

          {stage === 'sweep' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Cpu size={13} /> Noise model</span>
                <span className="qrng-stage-note">Errors land once, on data qubits, and the checks are read with no mistakes (code capacity).</span>
              </header>
              <div className="qrng-source-grid">
                {Object.entries(NOISE_MODELS).map(([id, m]) => (
                  <button key={id} type="button" className={`qrng-source${model === id ? ' is-on' : ''}`} onClick={() => change(setModel)(id)} aria-pressed={model === id}>
                    <span className="qrng-source-title">{m.label}</span>
                    <span className="qrng-source-blurb">{m.blurb}</span>
                  </button>
                ))}
              </div>

              <header className="qrng-stage-head">
                <span className="qrng-register-title">Decoder</span>
                <span className="qrng-stage-note">One seed gives every decoder the same errors.</span>
              </header>
              <div className="qrng-source-grid">
                {Object.entries(DECODERS).map(([id, dec]) => (
                  <button key={id} type="button" className={`qrng-source${decoder === id ? ' is-on' : ''}`} onClick={() => change(setDecoder)(id)} aria-pressed={decoder === id}>
                    <span className="qrng-source-title">{dec.label}</span>
                    <span className="qrng-source-blurb">{dec.blurb}</span>
                  </button>
                ))}
              </div>

              <div className="ftq-sweep-grid">
                <div className="ftq-field">
                  <span className="ftq-field-label">Code distances to compare</span>
                  <div className="bell-gate-row" role="group" aria-label="Distances">
                    {DISTANCES.map((d) => (
                      <button key={d} type="button" className={`qaoa-pill${distances.includes(d) ? ' is-on' : ''}`} onClick={() => toggleD(d)} aria-pressed={distances.includes(d)}>d = {d}</button>
                    ))}
                  </div>
                </div>
                <div className="ftq-field">
                  <span className="ftq-field-label">Range of physical error rates</span>
                  <div className="bell-gate-row" role="group" aria-label="Physical error rates">
                    {Object.entries(RANGES).map(([id, r]) => (
                      <button key={id} type="button" className={`qaoa-pill${range === id ? ' is-on' : ''}`} onClick={() => change(setRange)(id)} aria-pressed={range === id} title={r.blurb}>
                        {id === 'zoom' ? `${pct(centre)} ± 2%` : r.label}
                      </button>
                    ))}
                  </div>
                  {range === 'zoom' && (
                    <input type="range" min="0.03" max="0.18" step="0.005" value={centre} onChange={(e) => change(setCentre)(Number(e.target.value))} aria-label="Zoom centre" aria-valuetext={`${pct(centre)} physical error rate`} />
                  )}
                </div>
                <div className="ftq-field">
                  <span className="ftq-field-label">Precision per point</span>
                  <div className="bell-gate-row" role="group" aria-label="Precision per point">
                    {Object.entries(PRECISIONS).map(([id, pr]) => (
                      <button key={id} type="button" className={`qaoa-pill${precision === id ? ' is-on' : ''}`} onClick={() => change(setPrecision)(id)} aria-pressed={precision === id} title={pr.blurb}>{pr.label}</button>
                    ))}
                  </div>
                  <span className="ftq-field-note">{PRECISIONS[precision].blurb}. A point stops at whichever limit comes first, so rare failures get more shots.</span>
                </div>
                <label className="ftq-field">
                  <span className="ftq-field-label">Random seed (same seed, same errors)</span>
                  <span className="ftq-seed">
                    <input type="number" min="1" max="999999" value={seed} onChange={(e) => change(setSeed)(Math.max(1, Math.floor(Number(e.target.value) || 1)))} />
                    <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => change(setSeed)(seed + 1)}>Next seed</button>
                  </span>
                </label>
              </div>

              <header className="qrng-stage-head">
                <span className="qrng-register-title">Before you run (optional)</span>
                <span className="qrng-stage-note">Where will the two largest codes cross? Nothing is scored.</span>
              </header>
              <div className="bell-gate-row">
                {PREDICTIONS.map((o) => (
                  <button key={o} type="button" className={`qaoa-pill${prediction === o ? ' is-on' : ''}`} onClick={() => setPrediction(prediction === o ? null : o)} aria-pressed={prediction === o}>{o}</button>
                ))}
              </div>
            </section>
          )}

          {stage === 'results' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Activity size={13} /> Points</span>
                <span className="qrng-stage-note">Logical error rate, then failures out of shots. Hover a cell for the time per shot.</span>
              </header>
              {points.length ? (
                <div className="jss-scroll" tabIndex={0} role="region" aria-label="Sweep points table">
                  <table className="mc-sweep ftq-table">
                    <thead><tr><th>p</th>{shownConfig.distances.map((d) => <th key={d}>d = {d}</th>)}</tr></thead>
                    <tbody>
                      {(shownConfig.ps || ps).map((p) => (
                        <tr key={p}>
                          <td>{pct(p)}</td>
                          {shownConfig.distances.map((d) => {
                            const q = points.find((x) => x.d === d && Math.abs(x.p - p) < 1e-12)
                            if (!q) return <td key={d}>·</td>
                            const w = wilson(q.fails, q.shots)
                            return (
                              <td key={d} title={`${((q.ms * 1000) / q.shots).toFixed(0)} µs per shot`}>
                                {q.fails ? w.rate.toExponential(2) : `< ${(3 / q.shots).toExponential(1)}`}
                                <small> {q.fails}/{q.shots.toLocaleString()}</small>
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="qrng-empty">No sweep yet. Run one from the transport above.</p>}

              {crossings.length > 0 && (
                <ul className="ftq-list">
                  {crossings.map((c) => (
                    <li key={`${c.small}-${c.big}`}>
                      d = {c.small} and {c.big}: {c.p !== null
                        ? `cross at ${pct(c.p, 2)} ± ${pct(c.err, 2)}`
                        : c.side === 'above' ? 'the bigger code wins everywhere in range' : c.side === 'below' ? 'the bigger code loses everywhere in range' : 'no clean crossing'}
                    </li>
                  ))}
                  <li className="ftq-muted">Small codes cross a little below the true threshold, so quote the crossing of the two largest codes.</li>
                </ul>
              )}

              {lambdas.length > 0 && (
                <ul className="ftq-list">
                  {lambdas.map((l) => (
                    <li key={`${l.p}-${l.small}`}>Λ({l.small}→{l.big}) at {pct(l.p)}: {l.value.toFixed(2)} ± {l.err.toFixed(2)}</li>
                  ))}
                  <li className="ftq-muted">Λ is shown only where both codes have at least 10 failures. The simplest model, p_L ∝ (p/p_th)^((d+1)/2), predicts Λ ≈ p_th / p.</li>
                </ul>
              )}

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
                  {log.map((e) => (
                    <li key={e.id}>
                      <span className="ftq-log-main">
                        <strong>#{e.id}</strong> {configLabel(e.config)}
                        <span className="ftq-log-result">
                          {e.crossing ? ` crossing ${pct(e.crossing.p)} ± ${pct(e.crossing.err)}` : ' no crossing'}
                          {e.partial ? ', partial' : ''}
                        </span>
                      </span>
                      <button type="button" className="qrng-inline-fix" onClick={() => restore(e)} disabled={running}>Restore</button>
                    </li>
                  ))}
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
