import { useMemo, useState } from 'react'
import { Zap, RotateCcw, ShieldCheck, Dices, Activity, Play, Skull } from 'lucide-react'
import {
  buildSurfaceCode, buildGraph, syndromeOf, decode, isLogicalFailure, logicalErrorRate,
} from '../../lib/quantum/surfaceCode.js'

// Interactive surface-code sandbox for the "build a logical qubit" project.
//
// The student PAINTS real X errors onto data qubits by clicking them, watches
// the Z-stabilizer syndromes light up in real time, then runs a real
// minimum-weight-matching decoder and finds out whether the logical qubit
// survived or a logical error slipped through. A Monte-Carlo sweep then shows
// the threshold: distance-5 beats distance-3 only once the physical error rate
// drops below ~10%.

const CELL = 46
const PAD = 34

function angleSortedPolygon(code, stab) {
  const [cy, cx] = stab.pos
  return stab.qubits
    .map((q) => {
      const [r, c] = code.dataPos[q]
      return { q, r, c, ang: Math.atan2(r - cy, c - cx) }
    })
    .sort((a, b) => a.ang - b.ang)
    .map(({ r, c }) => `${PAD + c * CELL},${PAD + r * CELL}`)
    .join(' ')
}

export default function SurfaceCodeLab() {
  const [d, setD] = useState(3)
  const [errors, setErrors] = useState(() => new Set())
  const [decoded, setDecoded] = useState(null) // { correction, matches, residualFail }
  const [sweep, setSweep] = useState(null) // threshold data
  const [sweeping, setSweeping] = useState(false)

  const code = useMemo(() => buildSurfaceCode(d), [d])
  const graph = useMemo(() => buildGraph(code), [code])
  const syndrome = useMemo(() => syndromeOf(code, errors), [code, errors])
  const litCount = syndrome.reduce((a, v) => a + v, 0)

  const width = PAD * 2 + (d - 1) * CELL
  const height = PAD * 2 + (d - 1) * CELL + CELL // extra room for boundary stabs
  const zlSet = useMemo(() => new Set(code.Z_L), [code])

  function changeDistance(nd) {
    setD(nd)
    setErrors(new Set())
    setDecoded(null)
  }

  function toggleQubit(q) {
    setErrors((prev) => {
      const next = new Set(prev)
      if (next.has(q)) next.delete(q); else next.add(q)
      return next
    })
    setDecoded(null)
  }

  function clearAll() {
    setErrors(new Set())
    setDecoded(null)
  }

  function randomErrors() {
    const next = new Set()
    for (let q = 0; q < code.nData; q++) if (Math.random() < 0.12) next.add(q)
    setErrors(next)
    setDecoded(null)
  }

  function runDecode() {
    const { correction, matches } = decode(code, graph, syndrome)
    const fail = isLogicalFailure(code, errors, correction)
    setDecoded({ correction, matches, fail })
  }

  function runSweep() {
    setSweeping(true)
    // defer so the button shows its busy state before the (sync) crunch
    setTimeout(() => {
      const ps = [0.02, 0.04, 0.06, 0.08, 0.1, 0.12, 0.15, 0.18]
      const trials = 4000
      const d3 = ps.map((p) => ({ p, rate: logicalErrorRate(3, p, trials) }))
      const d5 = ps.map((p) => ({ p, rate: logicalErrorRate(5, p, trials) }))
      setSweep({ ps, d3, d5 })
      setSweeping(false)
    }, 30)
  }

  const correction = decoded?.correction || new Set()

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        A surface code spreads <strong>one logical qubit</strong> across many physical ones. Click the
        round <strong>data qubits</strong> to inject X errors — the diamond <strong>stabilizers</strong>{' '}
        light up wherever an error chain ends. Then hit <strong>Decode</strong>: a minimum-weight
        matching decoder pairs up the lit syndromes and proposes a correction. You win if the logical
        qubit survives; you lose if an error chain quietly crossed the lattice.
      </p>

      {/* distance picker */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Code distance d</span>
          <span className="vqe-bond-readout">{code.nData} data · {code.stabs.length} Z-stabilizers</span>
        </div>
        <div className="bell-gate-row">
          {[3, 5].map((nd) => (
            <button
              key={nd}
              type="button"
              className={`bell-toggle${d === nd ? ' is-on' : ''}`}
              onClick={() => changeDistance(nd)}
              aria-pressed={d === nd}
            >
              <span className="bell-toggle-label">d = {nd}</span>
              <span className="bell-toggle-sub">corrects ≤{(nd - 1) / 2} error{(nd - 1) / 2 === 1 ? '' : 's'}</span>
            </button>
          ))}
        </div>
      </div>

      {/* the lattice */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            <Activity size={13} style={{ verticalAlign: '-2px' }} /> Surface-code lattice
          </span>
          <span className={`qrng-uniformity${litCount ? ' is-biased' : ' is-good'}`}>
            {litCount} syndrome{litCount === 1 ? '' : 's'} lit
          </span>
        </div>

        <div className="sc-board-wrap">
          <svg viewBox={`0 0 ${width} ${height}`} className="sc-board" role="img" aria-label="Surface code lattice">
            {/* logical-Z column highlight (left column) */}
            <rect
              x={PAD - CELL * 0.32} y={PAD - CELL * 0.32}
              width={CELL * 0.64} height={(d - 1) * CELL + CELL * 0.64}
              className="sc-logical-strip"
            />

            {/* stabilizer plaquettes */}
            {code.stabs.map((s, i) => (
              <polygon
                key={`p${i}`}
                points={angleSortedPolygon(code, s)}
                className={`sc-plaquette${syndrome[i] ? ' is-lit' : ''}`}
              />
            ))}

            {/* matching lines (after decode) */}
            {decoded?.matches.map((mt, i) => {
              const [ay, ax] = code.stabs[mt.a].pos
              const x1 = PAD + ax * CELL, y1 = PAD + ay * CELL
              if (mt.b == null) {
                const toTop = ay < (d - 1) / 2
                const y2 = toTop ? PAD - CELL * 0.7 : PAD + (d - 1) * CELL + CELL * 0.7
                return <line key={`m${i}`} x1={x1} y1={y1} x2={x1} y2={y2} className="sc-match sc-match-boundary" />
              }
              const [by, bx] = code.stabs[mt.b].pos
              return <line key={`m${i}`} x1={x1} y1={y1} x2={PAD + bx * CELL} y2={PAD + by * CELL} className="sc-match" />
            })}

            {/* stabilizer centers */}
            {code.stabs.map((s, i) => {
              const [y, x] = s.pos
              return (
                <rect
                  key={`s${i}`}
                  x={PAD + x * CELL - 7} y={PAD + y * CELL - 7}
                  width={14} height={14} rx={3}
                  transform={`rotate(45 ${PAD + x * CELL} ${PAD + y * CELL})`}
                  className={`sc-stab${syndrome[i] ? ' is-lit' : ''}`}
                />
              )
            })}

            {/* data qubits */}
            {code.dataPos.map(([r, c], q) => {
              const cx = PAD + c * CELL, cy = PAD + r * CELL
              const hasErr = errors.has(q)
              const inCorr = correction.has(q)
              const onLogical = zlSet.has(q)
              return (
                <g key={`q${q}`} className="sc-qubit-g" onClick={() => toggleQubit(q)}>
                  <circle cx={cx} cy={cy} r={13} className="sc-qubit-hit" />
                  {inCorr && <circle cx={cx} cy={cy} r={15} className="sc-correction-ring" />}
                  <circle
                    cx={cx} cy={cy} r={10}
                    className={`sc-qubit${hasErr ? ' is-error' : ''}${onLogical ? ' is-logical' : ''}`}
                  />
                  {hasErr && <text x={cx} y={cy + 4} textAnchor="middle" className="sc-qubit-x">X</text>}
                </g>
              )
            })}
          </svg>

          <div className="sc-legend">
            <span className="sc-legend-item"><span className="sc-dot sc-dot-data" /> data qubit</span>
            <span className="sc-legend-item"><span className="sc-dot sc-dot-err" /> X error</span>
            <span className="sc-legend-item"><span className="sc-dot sc-dot-stab" /> stabilizer</span>
            <span className="sc-legend-item"><span className="sc-dot sc-dot-lit" /> lit syndrome</span>
            <span className="sc-legend-item"><span className="sc-dot sc-dot-corr" /> correction</span>
          </div>
        </div>

        {/* controls */}
        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button type="button" className="qrng-btn-primary" onClick={runDecode} disabled={litCount === 0 && errors.size === 0}>
            <ShieldCheck size={16} /> Decode &amp; correct
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={randomErrors} title="Sprinkle random errors (p = 0.12)">
            <Dices size={14} /> Random
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={clearAll} disabled={errors.size === 0} title="Clear all errors">
            <RotateCcw size={14} />
          </button>
        </div>

        {/* verdict */}
        {decoded && (
          <div className={`sc-verdict${decoded.fail ? ' is-fail' : ' is-pass'}`}>
            {decoded.fail
              ? <><Skull size={16} /> Logical error! A correction was applied, but the error chain crossed the lattice — the logical qubit flipped. Try fewer errors, or raise the distance.</>
              : <><ShieldCheck size={16} /> Corrected. The decoder matched every syndrome and the logical qubit survived. The correction (rings) cancels your errors back to a clean state.</>}
          </div>
        )}
        {!decoded && (
          <p className="qrng-empty">
            <Zap size={13} style={{ verticalAlign: '-1px' }} /> Click data qubits to add errors. A
            single error lights two stabilizers (its chain ends); errors that reach a boundary light only one.
          </p>
        )}
      </div>

      {/* threshold sweep */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Threshold experiment</span>
          <span className="vqe-bond-readout">logical error rate vs physical p</span>
        </div>
        <p className="sc-sweep-intro">
          Bigger codes only help <em>below threshold</em>. Run thousands of random trials and compare
          d = 3 against d = 5: below the crossing point, the larger code wins; above it, adding qubits
          makes things <em>worse</em>.
        </p>
        <button type="button" className="qrng-btn-primary" onClick={runSweep} disabled={sweeping}>
          {sweeping ? <><Play size={16} className="animate-spin" /> Running trials…</> : <><Play size={16} /> Run threshold sweep</>}
        </button>
        {sweep && <ThresholdChart sweep={sweep} />}
      </div>
    </div>
  )
}

function ThresholdChart({ sweep }) {
  const W = 620, H = 240, padL = 48, padB = 36, padT = 16, padR = 14
  const xs = sweep.ps
  const xMin = xs[0], xMax = xs[xs.length - 1]
  const xOf = (p) => padL + ((p - xMin) / (xMax - xMin)) * (W - padL - padR)
  const yMax = Math.max(0.3, ...sweep.d3.map((d) => d.rate), ...sweep.d5.map((d) => d.rate))
  const yOf = (r) => padT + (1 - r / yMax) * (H - padT - padB)
  const line = (series) => 'M' + series.map((d) => `${xOf(d.p).toFixed(1)},${yOf(d.rate).toFixed(1)}`).join(' L')

  // approximate crossing point for an annotation
  let cross = null
  for (let i = 1; i < xs.length; i++) {
    const a0 = sweep.d3[i - 1].rate - sweep.d5[i - 1].rate
    const a1 = sweep.d3[i].rate - sweep.d5[i].rate
    if (a0 <= 0 && a1 > 0) { cross = (xs[i - 1] + xs[i]) / 2; break }
  }

  return (
    <div className="vqe-chart" style={{ width: '100%', marginTop: 'var(--space-sm)' }}>
      <span className="vqe-chart-title">Logical error rate vs physical error rate</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Threshold plot">
        {/* axes */}
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
        {/* break-even diagonal reference removed for clarity */}
        {cross != null && (
          <>
            <line x1={xOf(cross)} y1={padT} x2={xOf(cross)} y2={H - padB} className="sc-threshold-line" />
            <text x={xOf(cross)} y={padT + 10} textAnchor="middle" className="sc-threshold-label">
              threshold ≈ {(cross * 100).toFixed(0)}%
            </text>
          </>
        )}
        <path d={line(sweep.d3)} className="sc-curve sc-curve-d3" />
        <path d={line(sweep.d5)} className="sc-curve sc-curve-d5" />
        {sweep.d3.map((dpt, i) => <circle key={`a${i}`} cx={xOf(dpt.p)} cy={yOf(dpt.rate)} r={3} className="sc-pt-d3" />)}
        {sweep.d5.map((dpt, i) => <circle key={`b${i}`} cx={xOf(dpt.p)} cy={yOf(dpt.rate)} r={3} className="sc-pt-d5" />)}
        {/* x ticks */}
        {xs.map((p) => (
          <text key={`t${p}`} x={xOf(p)} y={H - padB + 14} textAnchor="middle" className="vqe-axis">{(p * 100).toFixed(0)}%</text>
        ))}
        <text x={padL - 8} y={yOf(yMax) + 4} textAnchor="end" className="vqe-axis">{(yMax * 100).toFixed(0)}%</text>
        <text x={padL - 8} y={H - padB} textAnchor="end" className="vqe-axis">0</text>
        {/* legend */}
        <g>
          <line x1={W - 150} y1={padT + 6} x2={W - 128} y2={padT + 6} className="sc-curve sc-curve-d3" />
          <text x={W - 122} y={padT + 10} className="sc-legend-text">d = 3</text>
          <line x1={W - 80} y1={padT + 6} x2={W - 58} y2={padT + 6} className="sc-curve sc-curve-d5" />
          <text x={W - 52} y={padT + 10} className="sc-legend-text">d = 5</text>
        </g>
      </svg>
    </div>
  )
}
