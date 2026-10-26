import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  ramseyFisher, simulateMle, histogram, deltaProduct, deltaGhz, bestGhzN, sql, heisenberg,
} from '../../lib/quantum/metrology.js'

/*
 * The limits lab, in two panels.
 *
 * A. One qubit: contrast C, true phase φ and shots N. The lab runs 500
 *    seeded Ramsey experiments, takes the maximum likelihood estimate of φ
 *    from each, and draws the histogram of estimates against a normal curve
 *    of the Cramér-Rao width 1/√(N F). Seed 1 is the first run, so the
 *    numbers the guided experiments quote are reproducible.
 * B. Scaling: N probes held for time t with dephasing rate γ, as a product
 *    state (F_Q = N e^{−2γt}) or an ideal GHZ state (F_Q = N² e^{−2Nγt}),
 *    with δφ = 1/√F_Q drawn against N on log axes beside 1/√N and 1/N.
 *
 * Every number comes from lib/quantum/metrology.js.
 */

const M = 500
const SHOTS = [10, 30, 100, 300, 1000]

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 13,
    cursor: 'pointer',
  }
}

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: '12px 0 0', fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const fmt = (v, d = 3) => `${v < -0.5 * 10 ** -d ? '−' : ''}${Math.abs(v).toFixed(d)}`

function Dial({ label, value, min, max, step, onChange, aria, unit = '', digits }) {
  const shown = digits != null ? value.toFixed(digits) : value
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${shown}${unit}`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono">{shown}{unit}</span>
    </label>
  )
}

// ── panel A: the histogram ─────────────────────────────────────────────────

const HW = 320
const HH = 150
const HP = 24

function EstimateHistogram({ estimates, phi, width }) {
  const lo = Math.max(0, phi - 4 * width)
  const hi = Math.min(Math.PI, phi + 4 * width)
  const bins = 30
  const counts = histogram(estimates, lo, hi, bins)
  const binW = (hi - lo) / bins
  const gauss = (x) => (M * binW * Math.exp(-((x - phi) ** 2) / (2 * width * width))) / (width * Math.sqrt(2 * Math.PI))
  const top = Math.max(...counts, gauss(phi), 1)
  const sx = (x) => HP + (HW - 2 * HP) * ((x - lo) / (hi - lo))
  const sy = (c) => HH - HP - (HH - 2 * HP) * (c / top)
  const curve = Array.from({ length: 81 }, (_, i) => lo + ((hi - lo) * i) / 80)
    .map((x) => `${sx(x).toFixed(1)},${sy(gauss(x)).toFixed(1)}`).join(' ')
  const deg = (r) => Math.round((r * 180) / Math.PI)

  return (
    <svg viewBox={`0 0 ${HW} ${HH}`} role="img" style={{ maxWidth: 420, width: '100%', display: 'block', margin: '0 auto' }}
      aria-label="Histogram of the 500 estimates with the Cramér-Rao normal curve over it.">
      <line x1={HP} y1={HH - HP} x2={HW - HP} y2={HH - HP} stroke="var(--border)" />
      {counts.map((c, i) => (
        <rect key={i} x={sx(lo + i * binW) + 0.5} y={sy(c)} width={Math.max(1, sx(lo + binW) - sx(lo) - 1)} height={HH - HP - sy(c)}
          fill="var(--accent)" opacity="0.55" />
      ))}
      <polyline points={curve} fill="none" stroke="var(--signal)" strokeWidth="2" />
      <line x1={sx(phi)} y1={HP - 4} x2={sx(phi)} y2={HH - HP} stroke="var(--text-secondary)" strokeDasharray="4 3" />
      <text x={HP} y={HH - HP + 13} fontSize="9" fill="var(--text-muted)">{deg(lo)}°</text>
      <text x={sx(phi)} y={HH - HP + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{deg(phi)}°</text>
      <text x={HW - HP} y={HH - HP + 13} fontSize="9" textAnchor="end" fill="var(--text-muted)">{deg(hi)}°</text>
      <text x={HW - HP} y={HP} fontSize="9" textAnchor="end" fill="var(--signal)">normal, width 1/√(N F)</text>
    </svg>
  )
}

// ── panel B: the scaling plot ──────────────────────────────────────────────

const SW = 320
const SH = 180
const SP = 36
const lx = (N) => SP + (SW - 2 * SP) * (Math.log10(N) / 3)
const ly = (d) => SP + (SH - 2 * SP) * ((1 - Math.log10(Math.min(10, Math.max(1e-3, d)))) / 4)
const NS = Array.from({ length: 61 }, (_, i) => 10 ** (i / 20))

function ScalingPlot({ gt, N }) {
  const path = (f) => NS.map((n) => `${lx(n).toFixed(1)},${ly(f(n)).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${SW} ${SH}`} role="img" style={{ maxWidth: 420, width: '100%', display: 'block', margin: '0 auto' }}
      aria-label={`Error against number of probes on log axes, at gamma t ${gt.toFixed(3)}.`}>
      <line x1={SP} y1={SH - SP} x2={SW - SP} y2={SH - SP} stroke="var(--border)" />
      <line x1={SP} y1={SP} x2={SP} y2={SH - SP} stroke="var(--border)" />
      {[1, 10, 100, 1000].map((t) => (
        <text key={t} x={lx(t)} y={SH - SP + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
      ))}
      {[10, 1, 0.1, 0.01, 0.001].map((t) => (
        <text key={t} x={SP - 4} y={ly(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{t}</text>
      ))}
      <polyline points={path(sql)} fill="none" stroke="var(--border-strong)" strokeDasharray="4 3" />
      <polyline points={path(heisenberg)} fill="none" stroke="var(--border-strong)" strokeDasharray="1 3" />
      <text x={lx(1000)} y={ly(sql(1000)) - 5} fontSize="9" textAnchor="end" fill="var(--text-muted)">1/√N</text>
      <text x={lx(1000)} y={ly(heisenberg(1000)) + 12} fontSize="9" textAnchor="end" fill="var(--text-muted)">1/N</text>
      <polyline points={path((n) => deltaProduct(n, gt))} fill="none" stroke="var(--accent)" strokeWidth="2" />
      <polyline points={path((n) => deltaGhz(n, gt))} fill="none" stroke="var(--signal)" strokeWidth="2" />
      <text x={SP + 6} y={SH - SP - 18} fontSize="9" fill="var(--accent)">product</text>
      <text x={SP + 6} y={SH - SP - 6} fontSize="9" fill="var(--signal)">GHZ</text>
      <line x1={lx(N)} y1={SP} x2={lx(N)} y2={SH - SP} stroke="var(--text-secondary)" strokeDasharray="2 3" />
      <text x={SW / 2} y={SH - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">probes N (log scale)</text>
    </svg>
  )
}

export default function LimitsLab({ lesson }) {
  const [C, setC] = useState(1)
  const [phiDeg, setPhiDeg] = useState(90)
  const [N, setN] = useState(100)
  const [seed, setSeed] = useState(1)

  const [probes, setProbes] = useState(100)
  const [gamma, setGamma] = useState(0)
  const [t, setT] = useState(0.1)

  const phi = (phiDeg * Math.PI) / 180
  const F = ramseyFisher(C, phi)
  const width = 1 / Math.sqrt(N * F)
  const run = useMemo(() => simulateMle({ N, C, phi, M, seed }), [N, C, phi, seed])

  const gt = gamma * t
  const dP = deltaProduct(probes, gt)
  const dG = deltaGhz(probes, gt)
  const best = bestGhzN(gt)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the width or the error before you move a dial, then read it." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p className="section-eyebrow" style={{ margin: 0 }}>A. One qubit, 500 experiments</p>
        <Dial label="Contrast C" value={C} min={0.1} max={1} step={0.05} onChange={setC} aria="Contrast C" digits={2} />
        <Dial label="True phase φ" value={phiDeg} min={5} max={175} step={5} onChange={setPhiDeg} aria="True phase phi" unit="°" />
        <div role="group" aria-label="Shots per experiment" style={row}>
          <span style={{ minWidth: 130, fontSize: 13 }}>Shots N</span>
          {SHOTS.map((s) => (
            <button key={s} type="button" aria-pressed={N === s} onClick={() => setN(s)} style={pill(N === s)}>{s}</button>
          ))}
        </div>

        <EstimateHistogram estimates={run.estimates} phi={phi} width={width} />

        <dl style={facts}>
          <Fact label="Fisher information F">{F.toFixed(3)}</Fact>
          <Fact label="Cramér-Rao width">{width.toFixed(3)}</Fact>
          <Fact label="Spread of estimates">{run.sd.toFixed(3)}</Fact>
          <Fact label="Mean estimate">{`${((run.mean * 180) / Math.PI).toFixed(1)}°`}</Fact>
          <Fact label="Bias">{fmt(run.bias)}</Fact>
          <Fact label="Variance over bound">{(run.variance / (width * width)).toFixed(2)}</Fact>
        </dl>
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setSeed((s) => s + 1)}>
          Run 500 new experiments
        </button>
        <SettledReadout text={`Contrast ${C.toFixed(2)}, phase ${phiDeg} degrees, ${N} shots: Cramér-Rao width ${width.toFixed(3)}, spread of estimates ${run.sd.toFixed(3)}, bias ${fmt(run.bias)}.`} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p className="section-eyebrow" style={{ margin: 0 }}>B. N probes, product or entangled</p>
        <Dial label="Probes N" value={probes} min={1} max={1000} step={1} onChange={setProbes} aria="Probes N" />
        <Dial label="Dephasing γ (per ms)" value={gamma} min={0} max={0.5} step={0.005} onChange={setGamma} aria="Dephasing rate gamma" digits={3} />
        <Dial label="Probe time t (ms)" value={t} min={0.01} max={1} step={0.01} onChange={setT} aria="Probe time t" digits={2} />

        <ScalingPlot gt={gt} N={probes} />

        <dl style={facts}>
          <Fact label="γt">{gt.toFixed(4)}</Fact>
          <Fact label="δφ, product">{dP.toFixed(4)}</Fact>
          <Fact label="δφ, entangled (GHZ)">{dG < 100 ? dG.toFixed(4) : dG.toExponential(2)}</Fact>
          <Fact label="Smaller error">{Math.abs(dP - dG) < 1e-12 ? 'Equal' : dG < dP ? 'Entangled' : 'Product'}</Fact>
          <Fact label="Best N for GHZ">{Number.isFinite(best) ? Math.round(best) : 'no limit'}</Fact>
        </dl>
        <SettledReadout text={`${probes} probes at gamma t ${gt.toFixed(4)}: product error ${dP.toFixed(4)}, entangled error ${dG < 100 ? dG.toFixed(4) : dG.toExponential(2)}.`} />
      </div>
    </div>
  )
}
