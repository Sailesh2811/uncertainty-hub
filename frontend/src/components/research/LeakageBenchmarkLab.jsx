import { useMemo, useState } from 'react'
import { Gauge, TrendingDown, LineChart as LineIcon, Cpu } from 'lucide-react'
import {
  ANHARM_PRESETS, anharmRad, simulateGate, optimizeDRAG, optimizeGRAPE,
  decoherenceError, gateTimeSweep, rbCurve,
} from '../../lib/research/pulseControl.js'

// Benchmark & trade-off lab. Two experiments that quantify what the pulse studio
// shows qualitatively:
//   1. randomized benchmarking — the exponential survival decay whose rate is the
//      error per gate, for a plain Gaussian, analytic DRAG, and a GRAPE-style
//      numerical optimum;
//   2. the gate-time trade-off — total error vs gate duration, the sum of the
//      coherent (leakage / rotation) error that DRAG suppresses and the T1/T2
//      decoherence error that grows with time, giving an optimal gate length.

const TAUS = [6, 8, 10, 12, 15, 18, 22, 28, 36, 50, 70, 95]
const RB_LEN = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512]

export default function LeakageBenchmarkLab() {
  const [mhz, setMhz] = useState(-270)
  const [t1us, setT1us] = useState(60)
  const [tg, setTg] = useState(20)

  const delta = useMemo(() => anharmRad(mhz), [mhz])
  const t1ns = t1us * 1000
  const t2ns = t1us * 1000 * 1.3 // T2 ≈ 1.3 T1 for a decent transmon

  // per-method total error (coherent + decoherence) at the chosen gate time
  const atTg = useMemo(() => {
    const sigma = tg * 0.25
    const dec = decoherenceError(tg, t1ns, t2ns)
    const g = simulateGate({ delta, tg, sigma, beta: 0, steps: 240 })
    const dOpt = optimizeDRAG({ delta, tg, sigma })
    const grOpt = optimizeGRAPE({ delta, tg, sigma, seedBeta: dOpt.beta })
    return {
      dec,
      gaussian: g.error + dec,
      drag: dOpt.error + dec,
      grape: grOpt.error + dec,
      bestBeta: dOpt.beta,
    }
  }, [delta, tg, t1ns, t2ns])

  const rb = useMemo(() => ({
    gaussian: rbCurve({ errorPerGate: atTg.gaussian, lengths: RB_LEN, seed: 11 }),
    drag: rbCurve({ errorPerGate: atTg.drag, lengths: RB_LEN, seed: 12 }),
    grape: rbCurve({ errorPerGate: atTg.grape, lengths: RB_LEN, seed: 13 }),
  }), [atTg])

  const sweep = useMemo(
    () => gateTimeSweep({ delta, taus: TAUS, t1ns, t2ns, steps: 120 }),
    [delta, t1ns, t2ns],
  )
  const dragMin = sweep.reduce((a, b) => (b.drag < a.drag ? b : a), sweep[0])

  const lx = (m) => Math.log2(m)
  const lyErr = (e) => Math.log10(Math.max(e, 1e-6))

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        A pulse is only useful if it is both <strong>fast</strong> (little decoherence) and <strong>clean</strong>
        (little leakage). Randomized benchmarking reads the error per gate straight off an exponential decay,
        and the gate-time curve exposes the trade-off: shrink the gate and coherent leakage error explodes,
        stretch it and T1/T2 decoherence takes over. DRAG and GRAPE push the coherent floor down so the
        optimum moves to shorter, faster gates.
      </p>

      {/* controls */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Gauge size={13} style={{ verticalAlign: '-2px' }} /> Device & gate</span>
          <span className="vqe-bond-readout">Δ/2π = {mhz} MHz · T1 = {t1us} µs · t_g = {tg} ns</span>
        </div>
        <div className="rw-control-grid">
          <div className="rw-control">
            <span className="rw-control-label">Anharmonicity Δ/2π</span>
            <div className="bell-gate-row">
              {ANHARM_PRESETS.map((a) => (
                <button key={a.mhz} type="button" className={`qaoa-pill${mhz === a.mhz ? ' is-on' : ''}`} title={a.note} onClick={() => setMhz(a.mhz)}>
                  {a.mhz}
                </button>
              ))}
            </div>
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Coherence T1 = {t1us} µs</span>
            <input type="range" min="10" max="150" step="5" value={t1us} onChange={(e) => setT1us(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">RB gate time t_g = {tg} ns</span>
            <input type="range" min="6" max="60" step="1" value={tg} onChange={(e) => setTg(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
        </div>
      </div>

      {/* RB decay */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><LineIcon size={13} style={{ verticalAlign: '-2px' }} /> Randomized benchmarking</span>
          <span className="vqe-bond-readout">survival vs Clifford sequence length</span>
        </div>
        <LineChart
          W={620} H={240} xMin={0} xMax={lx(512)} yMin={0.45} yMax={1.01}
          xTicks={RB_LEN.map((m) => ({ x: lx(m), text: String(m) }))}
          yTicks={[0.5, 0.75, 1].map((v) => ({ v, text: v.toFixed(2) }))}
          xLabel="sequence length m (log scale)" yLabel="survival"
          series={[
            { label: 'Gaussian', cls: 'pulse-gauss-line', pts: rb.gaussian.points.map((p) => ({ x: lx(p.m), y: p.survival })), dots: true },
            { label: 'DRAG', cls: 'pulse-drag-line', pts: rb.drag.points.map((p) => ({ x: lx(p.m), y: p.survival })), dots: true },
            { label: 'GRAPE', cls: 'pulse-grape-line', pts: rb.grape.points.map((p) => ({ x: lx(p.m), y: p.survival })), dots: true },
          ]}
        />
        <div className="qaoa-scoreboard" style={{ marginTop: 12 }}>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Gaussian error/gate</span>
            <span className="qaoa-stat-value">{atTg.gaussian.toExponential(2)}</span>
            <span className="qaoa-stat-sub">no leakage correction</span>
          </div>
          <div className="qaoa-stat is-good">
            <span className="qaoa-stat-label">DRAG error/gate</span>
            <span className="qaoa-stat-value">{atTg.drag.toExponential(2)}</span>
            <span className="qaoa-stat-sub">β* = {atTg.bestBeta.toFixed(2)}</span>
          </div>
          <div className="qaoa-stat is-good">
            <span className="qaoa-stat-label">GRAPE error/gate</span>
            <span className="qaoa-stat-value">{atTg.grape.toExponential(2)}</span>
            <span className="qaoa-stat-sub">numeric optimum</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Decoherence floor</span>
            <span className="qaoa-stat-value">{atTg.dec.toExponential(2)}</span>
            <span className="qaoa-stat-sub">T1/T2 at t_g = {tg} ns</span>
          </div>
        </div>
      </div>

      {/* gate-time trade-off */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><TrendingDown size={13} style={{ verticalAlign: '-2px' }} /> Gate-time trade-off</span>
          <span className="vqe-bond-readout">total error = coherent + decoherence</span>
        </div>
        <LineChart
          W={620} H={260} xMin={lx(TAUS[0])} xMax={lx(TAUS[TAUS.length - 1])} yMin={-5.2} yMax={-0.8}
          xTicks={[6, 12, 20, 36, 60, 95].map((m) => ({ x: lx(m), text: String(m) }))}
          yTicks={[-1, -2, -3, -4, -5].map((v) => ({ v, text: `1e${v}` }))}
          xLabel="gate time t_g (ns, log scale)" yLabel="total error (log)"
          markers={[{ x: lx(dragMin.tg), cls: 'pulse-marker-opt', text: 'opt' }]}
          series={[
            { label: 'Gaussian', cls: 'pulse-gauss-line', pts: sweep.map((r) => ({ x: lx(r.tg), y: lyErr(r.gaussian) })) },
            { label: 'DRAG', cls: 'pulse-drag-line', pts: sweep.map((r) => ({ x: lx(r.tg), y: lyErr(r.drag) })) },
            { label: 'GRAPE', cls: 'pulse-grape-line', pts: sweep.map((r) => ({ x: lx(r.tg), y: lyErr(r.grape) })) },
            { label: 'decoherence', cls: 'pulse-decoh-line', pts: sweep.map((r) => ({ x: lx(r.tg), y: lyErr(r.decoherence) })) },
          ]}
        />
        <p className="qrng-empty" style={{ marginTop: 8 }}>
          The Gaussian curve rises steeply toward short gates — that is leakage. DRAG and GRAPE flatten it,
          so their total error tracks the rising decoherence line down to a much shorter optimal gate. The
          gap between DRAG and GRAPE is the extra squeeze from optimising amplitude as well as the DRAG
          coefficient — small here, decisive at very short gate times where first-order DRAG breaks down.
        </p>
      </div>

      {/* summary */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Cpu size={13} style={{ verticalAlign: '-2px' }} /> Optimal operating point</span>
          <span className="vqe-bond-readout">DRAG, minimum total error</span>
        </div>
        <div className="qaoa-scoreboard">
          <div className="qaoa-stat is-good">
            <span className="qaoa-stat-label">Best gate time</span>
            <span className="qaoa-stat-value">{dragMin.tg} ns</span>
            <span className="qaoa-stat-sub">DRAG total-error minimum</span>
          </div>
          <div className="qaoa-stat is-good">
            <span className="qaoa-stat-label">Error at optimum</span>
            <span className="qaoa-stat-value">{dragMin.drag.toExponential(2)}</span>
            <span className="qaoa-stat-sub">≈ {(dragMin.drag * 100).toFixed(3)}% per gate</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Coherent share</span>
            <span className="qaoa-stat-value">{((dragMin.dragCoherent / dragMin.drag) * 100).toFixed(0)}%</span>
            <span className="qaoa-stat-sub">leakage vs decoherence</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">DRAG β at optimum</span>
            <span className="qaoa-stat-value">{dragMin.bestBeta.toFixed(2)}</span>
            <span className="qaoa-stat-sub">≈ −λ, λ = 0.5</span>
          </div>
        </div>
        <p className="qrng-empty" style={{ marginTop: 8 }}>
          Motzoi et al. showed the derivative pulse removes leakage to first order in 1/Δ — an analytic
          result requiring no optimisation, which is why DRAG is the workhorse on real hardware. GRAPE, a
          gradient-based numerical optimiser over a free pulse shape, is the fallback when the anharmonicity
          is small or the gate must be extremely fast and first-order DRAG is no longer enough.
        </p>
      </div>
    </div>
  )
}

// --- generic multi-series line chart -----------------------------------------

function LineChart({ series, W = 620, H = 240, xMin, xMax, yMin, yMax, xTicks, yTicks, xLabel, yLabel, markers }) {
  const padL = 52, padR = 16, padT = 14, padB = 40
  const xOf = (x) => padL + ((x - xMin) / (xMax - xMin || 1)) * (W - padL - padR)
  const yOf = (y) => padT + (1 - (y - yMin) / (yMax - yMin || 1)) * (H - padT - padB)

  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={xLabel}>
        {(yTicks || []).map((t) => (
          <g key={`y${t.v}`}>
            <line x1={padL} y1={yOf(t.v)} x2={W - padR} y2={yOf(t.v)} className="qpe-axis-line" opacity="0.28" />
            <text x={padL - 8} y={yOf(t.v) + 4} textAnchor="end" className="vqe-axis">{t.text}</text>
          </g>
        ))}
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        {(xTicks || []).map((t) => (
          <text key={`x${t.x}`} x={xOf(t.x)} y={H - 22} textAnchor="middle" className="vqe-axis">{t.text}</text>
        ))}
        {(markers || []).map((m, i) => (
          <g key={`m${i}`}>
            <line x1={xOf(m.x)} y1={padT} x2={xOf(m.x)} y2={H - padB} className={m.cls} />
            <text x={xOf(m.x)} y={padT + 10} textAnchor="middle" className="vqe-axis">{m.text}</text>
          </g>
        ))}
        <text x={(W + padL) / 2} y={H - 5} textAnchor="middle" className="vqe-axis">{xLabel}</text>
        <text x={14} y={(H - padB + padT) / 2} textAnchor="middle" className="vqe-axis" transform={`rotate(-90 14 ${(H - padB + padT) / 2})`}>{yLabel}</text>
        {series.map((se) => (
          <g key={se.label}>
            <path d={'M' + se.pts.map((pt) => `${xOf(pt.x).toFixed(1)},${yOf(pt.y).toFixed(1)}`).join(' L')} fill="none" className={se.cls} />
            {se.dots && se.pts.map((pt, i) => <circle key={i} cx={xOf(pt.x)} cy={yOf(pt.y)} r={2.8} className={`${se.cls} pulse-dot`} />)}
          </g>
        ))}
      </svg>
      <div className="qgan-legend">
        {series.map((se) => (
          <span key={se.label} className="qgan-legend-item"><span className={`pulse-swatch ${se.cls}`} /> {se.label}</span>
        ))}
      </div>
    </div>
  )
}
