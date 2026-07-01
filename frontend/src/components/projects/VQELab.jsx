import { useEffect, useMemo, useRef, useState } from 'react'
import { Sparkles, RotateCcw, Wand2, Play, Atom } from 'lucide-react'

// Interactive VQE lab for the H2 ground state.
//
// The numbers here are REAL: the [R, a, b, K] table was generated from an exact
// minimal-basis (STO-3G) H2 calculation (Szabo-Ostlund Gaussian integrals + full
// CI), verified against the known result E_min = -1.137 Ha at R = 0.74 angstrom.
//
// After the standard symmetry reduction, minimal-basis H2 lives in a 2-state
// space spanned by the Hartree-Fock determinant |psi_g^2> (qubit |01>) and the
// double excitation |psi_u^2> (qubit |10>). A one-parameter ("UCC") ansatz
//   |psi(theta)> = cos(theta)|01> + sin(theta)|10>
// has the exact energy
//   E(theta) = a cos^2(theta) + b sin^2(theta) + K sin(2 theta)
// where a = <01|H|01> = the HF energy, b = <10|H|10>, K = the coupling. The VQE
// job is to vary theta to minimize E; the true ground state is the lower
// eigenvalue (a+b)/2 - sqrt(((a-b)/2)^2 + K^2). Everything below is driven by
// these formulas, so the student's bond length and angle move the real physics.

// [ R(angstrom), a, b, K ]  — exact STO-3G H2, see header.
const H2_CURVE = [
  [0.30, -0.59383, 2.64077, 0.16082], [0.35, -0.78045, 2.20921, 0.16257],
  [0.40, -0.90436, 1.85092, 0.16452], [0.45, -0.98751, 1.54805, 0.16662],
  [0.50, -1.04300, 1.28932, 0.16887], [0.55, -1.07905, 1.06690, 0.17124],
  [0.60, -1.10113, 0.87493, 0.17373], [0.65, -1.11300, 0.70874, 0.17632],
  [0.70, -1.11735, 0.56447, 0.17900], [0.75, -1.11615, 0.43884, 0.18177],
  [0.80, -1.11085, 0.32899, 0.18463], [0.85, -1.10251, 0.23248, 0.18756],
  [0.90, -1.09191, 0.14724, 0.19057], [0.95, -1.07964, 0.07155, 0.19365],
  [1.00, -1.06611, 0.00401, 0.19679], [1.05, -1.05166, -0.05652, 0.19998],
  [1.10, -1.03654, -0.11096, 0.20322], [1.15, -1.02096, -0.16003, 0.20649],
  [1.20, -1.00511, -0.20435, 0.20979], [1.25, -0.98911, -0.24442, 0.21310],
  [1.30, -0.97311, -0.28068, 0.21642], [1.35, -0.95720, -0.31350, 0.21973],
  [1.40, -0.94148, -0.34321, 0.22302], [1.45, -0.92602, -0.37011, 0.22629],
  [1.50, -0.91087, -0.39447, 0.22954], [1.55, -0.89610, -0.41652, 0.23274],
  [1.60, -0.88173, -0.43650, 0.23590], [1.65, -0.86780, -0.45458, 0.23901],
  [1.70, -0.85434, -0.47096, 0.24207], [1.75, -0.84135, -0.48579, 0.24508],
  [1.80, -0.82885, -0.49921, 0.24802], [1.85, -0.81684, -0.51136, 0.25090],
  [1.90, -0.80533, -0.52235, 0.25371], [1.95, -0.79432, -0.53229, 0.25646],
  [2.00, -0.78379, -0.54128, 0.25914], [2.05, -0.77375, -0.54940, 0.26175],
  [2.10, -0.76418, -0.55674, 0.26429], [2.15, -0.75507, -0.56336, 0.26677],
  [2.20, -0.74640, -0.56932, 0.26917], [2.25, -0.73817, -0.57470, 0.27151],
  [2.30, -0.73035, -0.57954, 0.27378], [2.35, -0.72294, -0.58388, 0.27599],
  [2.40, -0.71591, -0.58779, 0.27812], [2.45, -0.70925, -0.59128, 0.28020],
  [2.50, -0.70294, -0.59440, 0.28221],
]

const R_MIN = H2_CURVE[0][0]
const R_MAX = H2_CURVE[H2_CURVE.length - 1][0]
const R_EQ = 0.74

// Linear-interpolate (a, b, K) at an arbitrary bond length.
function coeffsAt(R) {
  if (R <= R_MIN) return H2_CURVE[0].slice(1)
  if (R >= R_MAX) return H2_CURVE[H2_CURVE.length - 1].slice(1)
  let i = 0
  while (i < H2_CURVE.length - 1 && H2_CURVE[i + 1][0] < R) i++
  const [r0, a0, b0, k0] = H2_CURVE[i]
  const [r1, a1, b1, k1] = H2_CURVE[i + 1]
  const t = (R - r0) / (r1 - r0)
  return [a0 + t * (a1 - a0), b0 + t * (b1 - b0), k0 + t * (k1 - k0)]
}

const energyAt = (a, b, K, th) =>
  a * Math.cos(th) ** 2 + b * Math.sin(th) ** 2 + K * Math.sin(2 * th)
const exactGround = (a, b, K) => (a + b) / 2 - Math.hypot((a - b) / 2, K)
const upperState = (a, b, K) => (a + b) / 2 + Math.hypot((a - b) / 2, K)
// dE/dtheta, used by the gradient-descent "optimizer" animation.
const gradAt = (a, b, K, th) => -(a - b) * Math.sin(2 * th) + 2 * K * Math.cos(2 * th)

export default function VQELab() {
  const [R, setR] = useState(R_EQ)
  const [theta, setTheta] = useState(0) // start at the HF reference
  const [optimizing, setOptimizing] = useState(false)
  const [history, setHistory] = useState([]) // energies during optimization
  const rafRef = useRef(null)

  const [a, b, K] = useMemo(() => coeffsAt(R), [R])
  const energy = energyAt(a, b, K, theta)
  const exact = exactGround(a, b, K)
  const hf = a
  const upper = upperState(a, b, K)
  const error = energy - exact // how far above the true ground state (Ha)
  const corrCaptured = hf === exact ? 1 : (hf - energy) / (hf - exact) // 0..1
  const pHF = Math.cos(theta) ** 2
  const pExc = Math.sin(theta) ** 2

  // Stop any running optimization when inputs change out from under it.
  function cancelOpt() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    setOptimizing(false)
  }
  useEffect(() => () => cancelOpt(), [])

  function setBond(next) {
    cancelOpt()
    setHistory([])
    setR(next)
  }

  function setAngle(next) {
    cancelOpt()
    setHistory([])
    setTheta(next)
  }

  // Animated VQE: roll theta downhill on E(theta) from wherever it is now,
  // recording the energy each iteration so the convergence chart draws live.
  function optimize() {
    cancelOpt()
    setOptimizing(true)
    let th = theta
    const lr = 0.12
    const hist = [energyAt(a, b, K, th)]
    setHistory(hist)
    let iter = 0
    const step = () => {
      const g = gradAt(a, b, K, th)
      th -= lr * g
      iter++
      const e = energyAt(a, b, K, th)
      hist.push(e)
      setTheta(((th % Math.PI) + Math.PI) % Math.PI)
      setHistory([...hist])
      if (iter < 60 && Math.abs(g) > 1e-4) {
        rafRef.current = requestAnimationFrame(step)
      } else {
        rafRef.current = null
        setOptimizing(false)
      }
    }
    rafRef.current = requestAnimationFrame(step)
  }

  function reset() {
    cancelOpt()
    setHistory([])
    setTheta(0)
  }

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        VQE finds a molecule&apos;s lowest energy by preparing a tunable quantum state and letting a
        classical optimizer search for the angle that minimizes it. Here it is the real H<sub>2</sub>{' '}
        molecule (exact minimal-basis energies). Pull the <strong>bond length</strong> to reshape the
        molecule, drag the <strong>ansatz angle θ</strong> to mix the Hartree–Fock state with its
        double excitation, then hit <strong>Run VQE</strong> and watch the energy roll down to the true
        ground state.
      </p>

      {/* Molecule + bond length */}
      <MoleculePanel R={R} pHF={pHF} onBond={setBond} />

      {/* Live energy scoreboard */}
      <div className="qaoa-scoreboard">
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">VQE energy ⟨H⟩</span>
          <span className="qaoa-stat-value">{energy.toFixed(4)}</span>
          <span className="qaoa-stat-sub">Hartree, at θ = {theta.toFixed(2)}</span>
        </div>
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">Exact ground</span>
          <span className="qaoa-stat-value">{exact.toFixed(4)}</span>
          <span className="qaoa-stat-sub">full-CI target</span>
        </div>
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">Hartree–Fock</span>
          <span className="qaoa-stat-value">{hf.toFixed(4)}</span>
          <span className="qaoa-stat-sub">θ = 0, no entanglement</span>
        </div>
        <div className={`qaoa-stat${error < 1.6e-3 ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">Error vs exact</span>
          <span className="qaoa-stat-value">{(error * 1000).toFixed(1)}</span>
          <span className="qaoa-stat-sub">mHa · {error < 1.6e-3 ? 'chemical accuracy ✓' : 'aim &lt; 1.6'}</span>
        </div>
      </div>

      {/* Ansatz state + angle control */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Ansatz |ψ(θ)⟩ = cos θ |01⟩ + sin θ |10⟩</span>
          <span className="vqe-corr">{(corrCaptured * 100).toFixed(0)}% correlation captured</span>
        </div>

        <div className="bell-amps">
          <AmpRow label="|01⟩" sub="Hartree–Fock" prob={pHF} />
          <AmpRow label="|10⟩" sub="double excitation" prob={pExc} accent />
        </div>

        <div className="qaoa-layer" style={{ marginTop: 'var(--space-sm)' }}>
          <label className="qaoa-slider">
            <span>θ (ansatz angle) <strong>{theta.toFixed(3)}</strong></span>
            <input
              type="range" min="0" max={Math.PI.toFixed(3)} step="0.005"
              value={theta}
              onChange={(e) => setAngle(Number(e.target.value))}
            />
          </label>
        </div>

        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button type="button" className="qrng-btn-primary" onClick={optimize} disabled={optimizing}>
            {optimizing ? <><Play size={16} className="animate-spin" /> Optimizing…</> : <><Wand2 size={16} /> Run VQE</>}
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset to HF
          </button>
        </div>
      </div>

      {/* Energy landscape + dissociation curve side by side */}
      <div className="vqe-charts">
        <LandscapeChart a={a} b={b} K={K} theta={theta} exact={exact} hf={hf} upper={upper} />
        <DissociationChart R={R} energy={energy} />
      </div>

      {/* Convergence trace appears once the optimizer runs */}
      {history.length > 1 && (
        <ConvergenceChart history={history} exact={exact} />
      )}

      <p className="qrng-empty">
        <Sparkles size={13} style={{ verticalAlign: '-1px' }} /> Set the bond near{' '}
        <strong>0.74 Å</strong> (H<sub>2</sub>&apos;s equilibrium) and run VQE to hit chemical accuracy.
        Then stretch the bond past <strong>1.5 Å</strong>: Hartree–Fock fails badly as the molecule
        breaks, but the entangled VQE ansatz still tracks the true ground state — that gap is exactly
        the electron correlation VQE recovers.
      </p>
    </div>
  )
}

function AmpRow({ label, sub, prob, accent }) {
  return (
    <div className="bell-amp-row">
      <span className="bell-amp-ket" style={accent ? { color: 'var(--_level-color)' } : undefined}>
        {label}
      </span>
      <span className="bell-amp-track">
        <span
          className="bell-amp-fill"
          style={{ width: `${prob * 100}%`, ...(accent ? { background: 'var(--_level-color)' } : {}) }}
        />
      </span>
      <span className="bell-amp-val">{sub} · {(prob * 100).toFixed(0)}%</span>
    </div>
  )
}

// ---- Molecule visual: two H atoms, separation and bond glow track the inputs ---
function MoleculePanel({ R, pHF, onBond }) {
  const W = 320, H = 120, cx = W / 2, cy = H / 2
  // map R (0.3..2.5 A) to a pleasing pixel separation
  const sep = 28 + ((R - R_MIN) / (R_MAX - R_MIN)) * 150
  const xL = cx - sep / 2, xR = cx + sep / 2
  const bondOpacity = 0.25 + 0.6 * pHF // bonding character lights the bond up

  return (
    <div className="qrng-register">
      <div className="qrng-register-head">
        <span className="qrng-register-title"><Atom size={13} style={{ verticalAlign: '-2px' }} /> H₂ molecule</span>
        <span className="vqe-bond-readout">{R.toFixed(2)} Å {Math.abs(R - R_EQ) < 0.02 ? '· equilibrium' : ''}</span>
      </div>
      <div className="vqe-molecule-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="vqe-molecule" role="img" aria-label="Hydrogen molecule">
          {/* shared electron cloud between the nuclei */}
          <defs>
            <radialGradient id="vqe-cloud" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--_level-color)" stopOpacity={0.55 * pHF + 0.1} />
              <stop offset="100%" stopColor="var(--_level-color)" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse className="vqe-cloud" cx={cx} cy={cy} rx={sep / 2 + 22} ry={26} fill="url(#vqe-cloud)" />
          <line className="vqe-bond" x1={xL} y1={cy} x2={xR} y2={cy} style={{ opacity: bondOpacity }} />
          {[xL, xR].map((x, i) => (
            <g key={i} className="vqe-atom" style={{ transition: 'transform 0.25s' }}>
              <circle cx={x} cy={cy} r={15} className="vqe-nucleus" />
              <text x={x} y={cy} dy="0.35em" textAnchor="middle" className="vqe-atom-label">H</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="qaoa-layer">
        <label className="qaoa-slider">
          <span>Bond length R <strong>{R.toFixed(2)} Å</strong></span>
          <input
            type="range" min={R_MIN} max={R_MAX} step="0.01"
            value={R}
            onChange={(e) => onBond(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  )
}

// ---- E(theta) landscape with the live angle marker ----------------------------
function LandscapeChart({ a, b, K, theta, exact, hf, upper }) {
  const W = 300, H = 170, pad = 26
  const yMin = exact - 0.06 * (upper - exact)
  const yMax = upper + 0.06 * (upper - exact)
  const xOf = (th) => pad + (th / Math.PI) * (W - pad - 8)
  const yOf = (e) => H - pad - ((e - yMin) / (yMax - yMin)) * (H - pad - 10)

  const pts = []
  for (let i = 0; i <= 80; i++) {
    const th = (i / 80) * Math.PI
    pts.push(`${xOf(th).toFixed(1)},${yOf(energyAt(a, b, K, th)).toFixed(1)}`)
  }
  const path = 'M' + pts.join(' L')

  const mx = xOf(theta), my = yOf(energyAt(a, b, K, theta))

  return (
    <div className="vqe-chart">
      <span className="vqe-chart-title">Energy landscape E(θ)</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Energy versus ansatz angle">
        {/* exact + HF reference lines */}
        <line x1={pad} y1={yOf(exact)} x2={W - 8} y2={yOf(exact)} className="vqe-ref-exact" />
        <text x={W - 10} y={yOf(exact) - 4} className="vqe-ref-label" textAnchor="end">exact</text>
        <line x1={pad} y1={yOf(hf)} x2={W - 8} y2={yOf(hf)} className="vqe-ref-hf" />
        <text x={W - 10} y={yOf(hf) - 4} className="vqe-ref-label" textAnchor="end">HF</text>
        <path d={path} className="vqe-curve" />
        {/* live marker */}
        <line x1={mx} y1={pad - 6} x2={mx} y2={H - pad} className="vqe-marker-line" />
        <circle cx={mx} cy={my} r={5.5} className="vqe-marker-dot" />
        <text x={pad} y={H - 6} className="vqe-axis">θ=0</text>
        <text x={W - 8} y={H - 6} className="vqe-axis" textAnchor="end">π</text>
      </svg>
    </div>
  )
}

// ---- Dissociation curve E(R), with the user's current energy plotted ----------
function DissociationChart({ R, energy }) {
  const W = 300, H = 170, pad = 30
  const exactPts = H2_CURVE.map(([r, a, bb, k]) => [r, exactGround(a, bb, k)])
  const hfPts = H2_CURVE.map(([r, a]) => [r, a])
  const allE = [...exactPts, ...hfPts].map((p) => p[1])
  const yMin = Math.min(...allE) - 0.04
  const yMax = Math.max(...allE) + 0.04
  const xOf = (r) => pad + ((r - R_MIN) / (R_MAX - R_MIN)) * (W - pad - 8)
  const yOf = (e) => H - pad - ((e - yMin) / (yMax - yMin)) * (H - pad - 10)
  const toPath = (pts) => 'M' + pts.map(([r, e]) => `${xOf(r).toFixed(1)},${yOf(e).toFixed(1)}`).join(' L')

  return (
    <div className="vqe-chart">
      <span className="vqe-chart-title">Dissociation curve E(R)</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Energy versus bond length">
        <path d={toPath(hfPts)} className="vqe-ref-hf vqe-diss-line" />
        <path d={toPath(exactPts)} className="vqe-curve" />
        {/* current bond length marker + the energy the student currently holds */}
        <line x1={xOf(R)} y1={pad - 6} x2={xOf(R)} y2={H - pad} className="vqe-marker-line" />
        <circle cx={xOf(R)} cy={yOf(energy)} r={5.5} className="vqe-marker-dot" />
        <text x={pad} y={H - 6} className="vqe-axis">{R_MIN} Å</text>
        <text x={W - 8} y={H - 6} className="vqe-axis" textAnchor="end">{R_MAX} Å</text>
      </svg>
    </div>
  )
}

// ---- Convergence trace drawn live as the optimizer runs -----------------------
function ConvergenceChart({ history, exact }) {
  const W = 620, H = 90, pad = 28
  const eMax = Math.max(...history)
  const eMin = Math.min(exact, ...history)
  const span = Math.max(1e-6, eMax - eMin)
  const xOf = (i) => pad + (history.length <= 1 ? 0 : (i / (history.length - 1)) * (W - pad - 10))
  const yOf = (e) => 12 + ((eMax - e) / span) * (H - 24)
  const path = 'M' + history.map((e, i) => `${xOf(i).toFixed(1)},${yOf(e).toFixed(1)}`).join(' L')
  const last = history[history.length - 1]

  return (
    <div className="qrng-register">
      <div className="qrng-register-head">
        <span className="qrng-register-title">Optimizer convergence</span>
        <span className="vqe-bond-readout">{last.toFixed(4)} Ha · {history.length} steps</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="vqe-converge" role="img" aria-label="Energy versus iteration">
        <line x1={pad} y1={yOf(exact)} x2={W - 10} y2={yOf(exact)} className="vqe-ref-exact" />
        <text x={W - 12} y={yOf(exact) - 4} className="vqe-ref-label" textAnchor="end">exact ground</text>
        <path d={path} className="vqe-curve" />
        {history.map((e, i) => (
          <circle key={i} cx={xOf(i)} cy={yOf(e)} r={2.2} className="vqe-converge-dot" />
        ))}
      </svg>
    </div>
  )
}
