import { useMemo, useState } from 'react'
import { TrendingUp, Activity, Gauge } from 'lucide-react'
import { PRIMES, generalizationSweep, shotSweep } from '../../lib/research/provableQML.js'

// Generalization & robustness lab. Two experiments that make the *provable* and
// *robust* parts of the speed-up quantitative:
//   1. learning curve — test accuracy vs training-set size for the quantum kernel
//      (rises toward 1 with a sample complexity that is polynomial in log p) versus
//      the classical kernel (pinned at chance);
//   2. shot robustness — the quantum accuracy as the kernel is estimated from a
//      finite number of SWAP-test shots, showing the separation survives noise.
// Plus a panel on the discrete-log hardness that the classical lower bound rests on.

const SIZES = [8, 16, 24, 32, 48, 64, 96, 128]
const SHOTS = [32, 64, 128, 256, 512, 1024, 4096]

export default function GeneralizationLab() {
  const [p, setP] = useState(257)

  const geom = useMemo(() => {
    const d = Math.max(8, Math.round((p - 1) / 4))
    const s = Math.floor((p - 1) / 6)
    return { d, s }
  }, [p])

  const learn = useMemo(
    () => generalizationSweep({ p, d: geom.d, s: geom.s, sizes: SIZES.filter((n) => n < p - 1), nTest: 80, shots: 0, seed: 7 }),
    [p, geom],
  )
  const robust = useMemo(
    () => shotSweep({ p, d: geom.d, s: geom.s, nTrain: 48, nTest: 80, shotList: SHOTS, seed: 7 }),
    [p, geom],
  )

  const bestQ = Math.max(...learn.map((r) => r.quantum))
  const classicalDLogCost = Math.round(Math.sqrt(p)) // ~ generic discrete-log (baby-step/giant-step)

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        A speed-up is only <strong>provable</strong> if the quantum learner succeeds with few samples
        <em> and</em> no classical learner can. It is only <strong>robust</strong> if it survives the
        finite-shot noise of estimating each kernel entry on hardware. These two curves measure exactly
        those claims — the quantum learning curve climbs to near-perfect accuracy while the classical one
        never leaves chance, and the accuracy holds up as the SWAP-test shot budget shrinks.
      </p>

      {/* prime selector */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Gauge size={13} style={{ verticalAlign: '-2px' }} /> Group size</span>
          <span className="vqe-bond-readout">d = {geom.d} · s = {geom.s}</span>
        </div>
        <div className="rw-control">
          <span className="rw-control-label">Prime p</span>
          <div className="bell-gate-row">
            {PRIMES.map((pr) => (
              <button key={pr.p} type="button" className={`qaoa-pill${p === pr.p ? ' is-on' : ''}`} title={pr.note} onClick={() => setP(pr.p)}>
                {pr.p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* learning curve */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><TrendingUp size={13} style={{ verticalAlign: '-2px' }} /> Learning curve</span>
          <span className="vqe-bond-readout">test accuracy vs training size</span>
        </div>
        <LineChart
          series={[
            { label: 'quantum kernel', cls: 'pqk-line-q', pts: learn.map((r) => ({ x: r.nTrain, y: r.quantum })) },
            { label: 'classical RBF', cls: 'pqk-line-c', pts: learn.map((r) => ({ x: r.nTrain, y: r.classical })) },
          ]}
          xLabel="training points" xMax={Math.max(...learn.map((r) => r.nTrain))}
          xLabels={learn.map((r) => ({ x: r.nTrain, text: String(r.nTrain) }))}
        />
        <div className="qaoa-scoreboard" style={{ marginTop: 12 }}>
          <div className="qaoa-stat is-good">
            <span className="qaoa-stat-label">Best quantum acc.</span>
            <span className="qaoa-stat-value">{(bestQ * 100).toFixed(1)}%</span>
            <span className="qaoa-stat-sub">reached by n = {learn.find((r) => r.quantum === bestQ)?.nTrain}</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Classical plateau</span>
            <span className="qaoa-stat-value">≈ 50%</span>
            <span className="qaoa-stat-sub">no signal in raw x</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Sample complexity</span>
            <span className="qaoa-stat-value">poly(log p)</span>
            <span className="qaoa-stat-sub">quantum learner</span>
          </div>
        </div>
      </div>

      {/* shot robustness */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Activity size={13} style={{ verticalAlign: '-2px' }} /> Shot robustness</span>
          <span className="vqe-bond-readout">quantum accuracy vs shots / kernel entry</span>
        </div>
        <LineChart
          series={[{ label: 'quantum kernel', cls: 'pqk-line-q', pts: robust.map((r) => ({ x: Math.log2(r.shots), y: r.test })) }]}
          xLabels={SHOTS.map((sh) => ({ x: Math.log2(sh), text: String(sh) }))}
          xLabel="shots per kernel entry (log scale)"
          xMin={Math.log2(SHOTS[0])} xMax={Math.log2(SHOTS[SHOTS.length - 1])}
        />
        <p className="qrng-empty" style={{ marginTop: 8 }}>
          Each kernel entry is a fidelity estimated from a Binomial(R, F) count, so its error shrinks like
          1/√R. The learner tolerates surprisingly few shots — the class blocks are large kernel values that
          survive the noise — which is what makes the speed-up <em>robust</em>, not just an artifact of
          infinitely precise kernels.
        </p>
      </div>

      {/* hardness panel */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Gauge size={13} style={{ verticalAlign: '-2px' }} /> Why classical fails: discrete-log hardness</span>
          <span className="vqe-bond-readout">the lower bound behind the separation</span>
        </div>
        <div className="qaoa-scoreboard">
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Feature map cost</span>
            <span className="qaoa-stat-value">O(log³ p)</span>
            <span className="qaoa-stat-sub">quantum, poly-time</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Classical dlog</span>
            <span className="qaoa-stat-value">~ √p</span>
            <span className="qaoa-stat-sub">≈ {classicalDLogCost.toLocaleString()} ops (BSGS), sub-exp best</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Separation</span>
            <span className="qaoa-stat-value">rigorous</span>
            <span className="qaoa-stat-sub">under DLP hardness</span>
          </div>
        </div>
        <p className="qrng-empty" style={{ marginTop: 8 }}>
          Liu, Arunachalam & Temme prove that <em>any</em> classical learner that could match the quantum
          kernel's accuracy on this family would yield an efficient discrete-log algorithm — contradicting a
          standard cryptographic assumption. The gap you see is therefore not a tuning artefact: it is a
          separation that holds against every polynomial-time classical method, the first end-to-end
          supervised-learning problem with a proven, robust quantum advantage.
        </p>
      </div>
    </div>
  )
}

// --- generic line chart ------------------------------------------------------

function LineChart({ series, xLabels, xLabel, xMin = 0, xMax = 1 }) {
  const W = 620, H = 260, padL = 46, padR = 18, padT = 16, padB = 44
  const xOf = (x) => padL + ((x - xMin) / (xMax - xMin || 1)) * (W - padL - padR)
  const yOf = (y) => padT + (1 - y) * (H - padT - padB) // y in [0,1] accuracy

  const ticks = xLabels || null

  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="chart">
        {/* y gridlines at accuracy 0,.25,.5,.75,1 */}
        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <g key={g}>
            <line x1={padL} y1={yOf(g)} x2={W - padR} y2={yOf(g)} className="qpe-axis-line" opacity="0.3" />
            <text x={padL - 8} y={yOf(g) + 4} textAnchor="end" className="vqe-axis">{(g * 100).toFixed(0)}%</text>
          </g>
        ))}
        {/* chance line */}
        <line x1={padL} y1={yOf(0.5)} x2={W - padR} y2={yOf(0.5)} className="pqk-chance-line" />
        <text x={W - padR - 4} y={yOf(0.5) - 5} textAnchor="end" className="vqe-axis">chance</text>

        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />

        {ticks
          ? ticks.map((t) => <text key={t.x} x={xOf(t.x)} y={H - 24} textAnchor="middle" className="vqe-axis">{t.text}</text>)
          : null}
        <text x={(W + padL) / 2} y={H - 6} textAnchor="middle" className="vqe-axis">{xLabel}</text>
        <text x={16} y={H / 2} textAnchor="middle" className="vqe-axis" transform={`rotate(-90 16 ${H / 2})`}>test accuracy</text>

        {series.map((se) => (
          <g key={se.label}>
            <path d={'M' + se.pts.map((pt) => `${xOf(pt.x).toFixed(1)},${yOf(pt.y).toFixed(1)}`).join(' L')} fill="none" className={se.cls} />
            {se.pts.map((pt, i) => <circle key={i} cx={xOf(pt.x)} cy={yOf(pt.y)} r={3.5} className={`${se.cls} pqk-dot`} />)}
          </g>
        ))}
      </svg>
      <div className="qgan-legend">
        {series.map((se) => (
          <span key={se.label} className="qgan-legend-item"><span className={`pqk-swatch ${se.cls === 'pqk-line-q' ? 'is-q' : 'is-c'}`} /> {se.label}</span>
        ))}
      </div>
    </div>
  )
}
