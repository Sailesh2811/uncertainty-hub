import { useMemo, useState } from 'react'
import { SlidersHorizontal, Waves, Activity, Target } from 'lucide-react'
import { ANHARM_PRESETS, anharmRad, simulateGate, betaSweep, optimizeDRAG } from '../../lib/research/pulseControl.js'

// Pulse-shaping studio. Drive a qutrit transmon with a Gaussian on the in-phase
// (I) channel and a DRAG derivative term on the quadrature (Q) channel, then
// watch the population dynamics — in particular the transient leakage into |2⟩
// that DRAG is designed to cancel. Sweep the DRAG coefficient β and see the
// leakage collapse at the optimum (β ≈ −0.5, the classic λ = 0.5 value).

const BETAS = Array.from({ length: 31 }, (_, i) => -1.5 + i * 0.1)

export default function PulseStudio() {
  const [mhz, setMhz] = useState(-270)
  const [tg, setTg] = useState(20)
  const [beta, setBeta] = useState(-0.5)

  const delta = useMemo(() => anharmRad(mhz), [mhz])
  const sigma = tg * 0.25

  const gate = useMemo(
    () => simulateGate({ delta, tg, sigma, beta, steps: 260, sampleTraj: true }),
    [delta, tg, sigma, beta],
  )
  const sweep = useMemo(() => betaSweep({ delta, tg, sigma, betas: BETAS }), [delta, tg, sigma])
  const opt = useMemo(() => optimizeDRAG({ delta, tg, sigma }), [delta, tg, sigma])

  const traj = gate.traj || []
  const peakLeak = Math.max(...traj.map((s) => s.p2), 1e-9)
  const iMax = Math.max(...traj.map((s) => Math.abs(s.I)), 1e-9)
  const qMax = Math.max(...traj.map((s) => Math.abs(s.Q)), 1e-9)
  const envMax = Math.max(iMax, qMax)

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        A transmon is a qutrit: above |0⟩ and |1⟩ lurks |2⟩, detuned by the anharmonicity Δ. A fast
        Gaussian X pulse is spectrally broad, so it drives the off-resonant 1↔2 transition and leaks
        population out of the qubit. <strong>DRAG</strong> adds a quadrature pulse Q(t) = β·İ(t)/Δ — the
        derivative of the envelope — which cancels that leakage to first order. Shape the pulse below and
        watch |2⟩ fill and empty as you tune β.
      </p>

      {/* controls */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><SlidersHorizontal size={13} style={{ verticalAlign: '-2px' }} /> Pulse & transmon</span>
          <span className="vqe-bond-readout">Δ/2π = {mhz} MHz · t_g = {tg} ns · peak Ω/2π ≈ {gate.peakRabiMHz.toFixed(0)} MHz</span>
        </div>
        <div className="rw-control-grid">
          <div className="rw-control">
            <span className="rw-control-label">Anharmonicity Δ/2π</span>
            <div className="bell-gate-row">
              {ANHARM_PRESETS.map((a) => (
                <button key={a.mhz} type="button" className={`qaoa-pill${mhz === a.mhz ? ' is-on' : ''}`}
                  title={a.note} onClick={() => setMhz(a.mhz)}>
                  {a.mhz}
                </button>
              ))}
            </div>
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Gate time t_g = {tg} ns</span>
            <input type="range" min="6" max="60" step="1" value={tg} onChange={(e) => setTg(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">DRAG coefficient β = {beta.toFixed(2)}</span>
            <input type="range" min="-1.5" max="1.5" step="0.02" value={beta} onChange={(e) => setBeta(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Optimal β (numeric) = {opt.beta.toFixed(2)}</span>
            <div className="qrng-control-btns">
              <button type="button" className="qrng-btn-ghost" onClick={() => setBeta(Number(opt.beta.toFixed(2)))}>
                <Target size={14} /> Snap to DRAG optimum
              </button>
              <button type="button" className="qrng-btn-ghost" onClick={() => setBeta(0)}>
                Reset β = 0 (no DRAG)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* envelopes */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Waves size={13} style={{ verticalAlign: '-2px' }} /> Control envelopes I(t), Q(t)</span>
          <span className="vqe-bond-readout">Gaussian in-phase · DRAG derivative quadrature</span>
        </div>
        <LineChart
          W={620} H={200} xMin={0} xMax={tg} yMin={-envMax * 1.15} yMax={envMax * 1.15}
          zeroLine
          xTicks={[0, tg / 2, tg].map((x) => ({ x, text: x.toFixed(0) }))}
          yTicks={[-envMax, 0, envMax].map((v) => ({ v, text: (v * 1000 / (2 * Math.PI)).toFixed(0) }))}
          xLabel="time (ns)" yLabel="Ω/2π (MHz)"
          series={[
            { label: 'I(t) in-phase', cls: 'pulse-i-line', pts: traj.map((s) => ({ x: s.t, y: s.I })) },
            { label: 'Q(t) DRAG', cls: 'pulse-q-line', pts: traj.map((s) => ({ x: s.t, y: s.Q })) },
          ]}
        />
      </div>

      {/* population dynamics */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Activity size={13} style={{ verticalAlign: '-2px' }} /> Population dynamics (start |0⟩)</span>
          <span className="vqe-bond-readout">peak |2⟩ leakage during pulse: {(peakLeak * 100).toFixed(3)}%</span>
        </div>
        <LineChart
          W={620} H={220} xMin={0} xMax={tg} yMin={0} yMax={1.02}
          xTicks={[0, tg / 2, tg].map((x) => ({ x, text: x.toFixed(0) }))}
          yTicks={[0, 0.5, 1].map((v) => ({ v, text: v.toFixed(1) }))}
          xLabel="time (ns)" yLabel="population"
          series={[
            { label: '|0⟩', cls: 'pulse-p0', pts: traj.map((s) => ({ x: s.t, y: s.p0 })) },
            { label: '|1⟩', cls: 'pulse-p1', pts: traj.map((s) => ({ x: s.t, y: s.p1 })) },
            { label: '|2⟩ leakage (×20)', cls: 'pulse-p2', pts: traj.map((s) => ({ x: s.t, y: Math.min(1, s.p2 * 20) })) },
          ]}
        />
        <p className="qrng-empty" style={{ marginTop: 8 }}>
          The |2⟩ curve is magnified ×20 to be visible. Without DRAG it swells mid-pulse and leaves a
          residue at the end; at the optimal β the quadrature drive steers that amplitude back down so the
          gate ends cleanly inside the {'{'}|0⟩,|1⟩{'}'} subspace.
        </p>
      </div>

      {/* leakage vs beta */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Target size={13} style={{ verticalAlign: '-2px' }} /> Leakage & gate error vs DRAG coefficient</span>
          <span className="vqe-bond-readout">minimum defines the DRAG prescription</span>
        </div>
        <LineChart
          W={620} H={220} xMin={-1.5} xMax={1.5} yMin={-6.2} yMax={-1.8}
          xTicks={[-1.5, -1, -0.5, 0, 0.5, 1, 1.5].map((x) => ({ x, text: x.toString() }))}
          yTicks={[-2, -3, -4, -5, -6].map((v) => ({ v, text: `1e${v}` }))}
          xLabel="DRAG coefficient β" yLabel="value (log scale)"
          markers={[
            { x: beta, cls: 'pulse-marker', text: 'β' },
            { x: sweep.bestBeta, cls: 'pulse-marker-opt', text: 'β*' },
          ]}
          series={[
            { label: 'gate error', cls: 'pulse-err-line', pts: sweep.points.map((p) => ({ x: p.beta, y: Math.log10(Math.max(p.error, 1e-9)) })) },
            { label: '|2⟩ leakage', cls: 'pulse-leak-line', pts: sweep.points.map((p) => ({ x: p.beta, y: Math.log10(Math.max(p.leakage, 1e-9)) })) },
          ]}
        />
      </div>

      {/* scoreboard */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Target size={13} style={{ verticalAlign: '-2px' }} /> Gate quality at current β</span>
          <span className="vqe-bond-readout">leakage-corrected average gate fidelity</span>
        </div>
        <div className="qaoa-scoreboard">
          <div className="qaoa-stat is-good">
            <span className="qaoa-stat-label">Gate fidelity</span>
            <span className="qaoa-stat-value">{(gate.fidelity * 100).toFixed(4)}%</span>
            <span className="qaoa-stat-sub">1 − F = {gate.error.toExponential(2)}</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Leakage to |2⟩</span>
            <span className="qaoa-stat-value">{gate.leakage.toExponential(2)}</span>
            <span className="qaoa-stat-sub">end-of-gate, avg over inputs</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Improvement vs β=0</span>
            <span className="qaoa-stat-value">{(sweep.points.find((p) => Math.abs(p.beta) < 1e-9).error / Math.max(gate.error, 1e-12)).toFixed(0)}×</span>
            <span className="qaoa-stat-sub">error reduction</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Peak Rabi Ω/2π</span>
            <span className="qaoa-stat-value">{gate.peakRabiMHz.toFixed(0)}</span>
            <span className="qaoa-stat-sub">MHz</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// --- generic multi-series line chart -----------------------------------------

function LineChart({ series, W = 620, H = 220, xMin, xMax, yMin, yMax, xTicks, yTicks, xLabel, yLabel, markers, zeroLine }) {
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
        {zeroLine && yMin < 0 && yMax > 0 && (
          <line x1={padL} y1={yOf(0)} x2={W - padR} y2={yOf(0)} className="qpe-axis-line" opacity="0.5" />
        )}
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        {(xTicks || []).map((t) => (
          <text key={`x${t.x}`} x={xOf(t.x)} y={H - 22} textAnchor="middle" className="vqe-axis">{t.text}</text>
        ))}
        {(markers || []).map((m, i) => (
          m.x >= xMin && m.x <= xMax ? (
            <g key={`m${i}`}>
              <line x1={xOf(m.x)} y1={padT} x2={xOf(m.x)} y2={H - padB} className={m.cls} />
              <text x={xOf(m.x)} y={padT + 10} textAnchor="middle" className="vqe-axis">{m.text}</text>
            </g>
          ) : null
        ))}
        <text x={(W + padL) / 2} y={H - 5} textAnchor="middle" className="vqe-axis">{xLabel}</text>
        <text x={14} y={(H - padB + padT) / 2} textAnchor="middle" className="vqe-axis" transform={`rotate(-90 14 ${(H - padB + padT) / 2})`}>{yLabel}</text>
        {series.map((se) => (
          <path key={se.label} d={'M' + se.pts.map((pt) => `${xOf(pt.x).toFixed(1)},${yOf(pt.y).toFixed(1)}`).join(' L')} fill="none" className={se.cls} />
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
