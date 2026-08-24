import { useMemo, useState } from 'react'
import {
  Sparkles, Dice5, Play, FlaskConical, Trash2, KeyRound, Zap,
} from 'lucide-react'

// Interactive Shor's-algorithm workbench.
//
// The student PERFORMS the attack: choose the number N to factor, pick a base a,
// set the size of the counting register t, then run quantum order-finding shot
// by shot and watch the factors fall out. Multiple shots and an experiment log
// let them measure how often it succeeds.
//
// The quantum part is simulated EXACTLY. After loading a^x mod N into the work
// register and applying the inverse QFT, the probability of measuring y in the
// t-qubit counting register is
//   P(y) = (1/M^2) * sum_{c=0}^{r-1} | sum_{k: c+kr < M} e^{2πi (c+kr) y / M} |^2
//        = (1/M^2) * sum_c (sin(L_c·θ/2) / sin(θ/2))^2,   θ = 2π r y / M,
// where M = 2^t, r is the true order of a mod N, and L_c is how many x ≡ c
// (mod r) fall below M. This is the genuine QPE peak structure (including the
// spread when r does not divide M). We sample y from P, run continued fractions
// to get a candidate period, and finish with the classical gcd factor step.

const SEMIPRIMES = [15, 21, 33, 35, 39, 51, 55]

const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b] } return a }
function modpow(base, exp, mod) {
  let r = 1
  base %= mod
  while (exp > 0) {
    if (exp & 1) r = (r * base) % mod
    base = (base * base) % mod
    exp = Math.floor(exp / 2)
  }
  return r
}
// multiplicative order of a mod N (a coprime to N)
function order(a, N) {
  let r = 1
  let cur = a % N
  while (cur !== 1) {
    cur = (cur * a) % N
    r++
    if (r > N) return 0
  }
  return r
}

// continued-fraction convergent denominators of num/den, capped at maxDen
function convergentDenominators(num, den, maxDen) {
  let a = num, b = den
  let k0 = 1, k1 = 0
  const denoms = []
  while (b !== 0) {
    const q = Math.floor(a / b)
    const k2 = q * k1 + k0
    if (k2 > maxDen) break
    if (k2 > 0) denoms.push(k2)
    k0 = k1; k1 = k2
    const t = a - q * b; a = b; b = t
  }
  return denoms
}

// exact QPE measurement distribution over y = 0..M-1 for true order r
function qpeDistribution(r, t) {
  const M = 1 << t
  const P = new Float64Array(M)
  const Ls = []
  for (let c = 0; c < r; c++) Ls.push(Math.floor((M - 1 - c) / r) + 1)
  for (let y = 0; y < M; y++) {
    const theta = (2 * Math.PI * r * y) / M
    const sh = Math.sin(theta / 2)
    let total = 0
    for (let c = 0; c < r; c++) {
      const L = Ls[c]
      if (Math.abs(sh) < 1e-12) total += L * L
      else { const s = Math.sin((L * theta) / 2) / sh; total += s * s }
    }
    P[y] = total / (M * M)
  }
  return P
}

function sampleIndex(P, u) {
  let acc = 0
  for (let y = 0; y < P.length; y++) { acc += P[y]; if (u <= acc) return y }
  return P.length - 1
}

// one quantum order-finding shot: sample y, recover r, try to factor
function oneShot(N, a, t, P, u) {
  const M = 1 << t
  const y = sampleIndex(P, u)
  const denoms = convergentDenominators(y, M, N)
  for (const d of denoms) {
    for (let mlt = 1; d * mlt <= N; mlt++) {
      const r = d * mlt
      if (r % 2 !== 0) continue
      if (modpow(a, r, N) !== 1) continue
      const x = modpow(a, Math.floor(r / 2), N)
      if (x === N - 1) continue
      const p = gcd(x - 1, N)
      const q = gcd(x + 1, N)
      if (p > 1 && p < N) return { y, r, p, q: N / p, ok: true }
      if (q > 1 && q < N) return { y, r, p: q, q: N / q, ok: true }
    }
  }
  return { y, ok: false }
}

export default function ShorLab() {
  const [N, setN] = useState(15)
  const [a, setA] = useState(7)
  const [t, setT] = useState(8)
  const [shot, setShot] = useState(null)
  const [log, setLog] = useState([])

  const coprime = gcd(a, N) === 1
  const r = useMemo(() => (coprime ? order(a, N) : 0), [a, N, coprime])
  const usable = coprime && r > 0 && r % 2 === 0 && modpow(a, Math.floor(r / 2), N) !== N - 1

  // true classical factors (target), for reference
  const target = useMemo(() => {
    let res = [1, N]
    for (let d = 2; d * d <= N; d++) {
      if (N % d === 0) { res = [d, N / d]; break }
    }
    return res
  }, [N])

  const P = useMemo(() => (usable ? qpeDistribution(r, t) : null), [usable, r, t])

  // modular-exponentiation sequence for the plot
  const seq = useMemo(() => {
    if (!coprime) return []
    const out = []
    const len = Math.min(2 * (r || 8) + 1, 24)
    for (let x = 0; x < len; x++) out.push(modpow(a, x, N))
    return out
  }, [a, N, coprime, r])

  function pickRandomA() {
    const valid = []
    for (let cand = 2; cand < N; cand++) if (gcd(cand, N) === 1) valid.push(cand)
    if (valid.length) setA(valid[Math.floor(Math.random() * valid.length)])
    setShot(null)
  }

  function changeN(next) {
    setN(next)
    // pick a sensible default base coprime to next
    let cand = 2
    while (cand < next && gcd(cand, next) !== 1) cand++
    setA(next === 15 ? 7 : cand)
    setShot(null)
  }

  function runOneShot() {
    if (!P) return
    setShot(oneShot(N, a, t, P, Math.random()))
  }

  function runManyShots() {
    if (!P) return
    const trials = 200
    let success = 0
    let last = null
    for (let i = 0; i < trials; i++) {
      const s = oneShot(N, a, t, P, Math.random())
      if (s.ok) { success++; last = s }
    }
    setShot(last || { ok: false })
    setLog([
      {
        id: Date.now(),
        N, a, t, trials,
        rate: success / trials,
        factors: last ? `${last.p}×${last.q}` : '—',
      },
      ...log,
    ].slice(0, 8))
  }

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Factor a number the way Shor&apos;s algorithm threatens RSA. Factoring <strong>N</strong> reduces
        to finding the <strong>period r</strong> of <em>f(x) = aˣ mod N</em> — the one step a quantum
        computer does fast. Pick <strong>N</strong> and a base <strong>a</strong>, then run quantum
        order-finding shot by shot and watch the factors appear. The measurement statistics are an exact
        simulation of the quantum phase estimation.
      </p>

      {/* N selector */}
      <div className="qrng-control-btns" style={{ flexWrap: 'wrap' }}>
        <span className="vqe-axis" style={{ alignSelf: 'center', marginRight: 4 }}>N =</span>
        {SEMIPRIMES.map((n) => (
          <button key={n} type="button" className={N === n ? 'qrng-btn-primary' : 'qrng-btn-ghost'} onClick={() => changeN(n)}>
            {n}
          </button>
        ))}
      </div>

      {/* base a */}
      <div className="qrng-register" style={{ marginTop: 'var(--space-xs)' }}>
        <div className="qaoa-layer">
          <label className="qaoa-slider">
            <span>Base a <strong>{a}</strong> {coprime ? `· order r = ${r || '—'}` : '· shares a factor with N!'}</span>
            <input type="range" min="2" max={N - 1} step="1" value={a} onChange={(e) => { setA(Number(e.target.value)); setShot(null) }} />
          </label>
          <label className="qaoa-slider">
            <span>Counting qubits t <strong>{t}</strong> (2ᵗ = {1 << t} outcomes)</span>
            <input type="range" min="5" max="10" step="1" value={t} onChange={(e) => { setT(Number(e.target.value)); setShot(null) }} />
          </label>
        </div>
        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button type="button" className="qrng-btn-ghost" onClick={pickRandomA}><Dice5 size={14} /> Random base a</button>
          <button type="button" className="qrng-btn-primary" onClick={runOneShot} disabled={!usable}><Play size={14} /> Run one shot</button>
          <button type="button" className="qrng-btn-primary" onClick={runManyShots} disabled={!usable}><FlaskConical size={14} /> Run 200 shots &amp; log</button>
        </div>
      </div>

      {/* status / scoreboard */}
      <div className="qaoa-scoreboard">
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">Target factors</span>
          <span className="qaoa-stat-value">{target[0]} × {target[1]}</span>
          <span className="qaoa-stat-sub">N = {N}</span>
        </div>
        <div className={`qaoa-stat${usable ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">Period r of a mod N</span>
          <span className="qaoa-stat-value">{coprime ? r || '—' : 'gcd!'}</span>
          <span className="qaoa-stat-sub">
            {!coprime ? `gcd(${a},${N}) = ${gcd(a, N)} is already a factor` : usable ? 'even & usable ✓' : 'odd / unusable — pick another a'}
          </span>
        </div>
        <div className={`qaoa-stat${shot && shot.ok ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">Last shot</span>
          <span className="qaoa-stat-value">{shot ? (shot.ok ? `${shot.p}×${shot.q}` : 'no factor') : '—'}</span>
          <span className="qaoa-stat-sub">{shot && shot.ok ? `measured y = ${shot.y}` : shot ? 'try again (peaks are probabilistic)' : 'run a shot'}</span>
        </div>
      </div>

      {/* charts */}
      <div className="vqe-charts">
        <ModExpChart seq={seq} N={N} a={a} r={r} coprime={coprime} />
        <PhaseChart P={P} t={t} r={r} usable={usable} shotY={shot ? shot.y : null} />
      </div>

      {/* factor walk-through for a successful shot */}
      {shot && shot.ok && (
        <div className="qrng-register" style={{ marginTop: 'var(--space-xs)' }}>
          <div className="qrng-register-head">
            <span className="qrng-register-title"><Zap size={13} style={{ verticalAlign: '-2px' }} /> How the factors fell out</span>
          </div>
          <p className="pw-step-body" style={{ margin: 0 }}>
            Measured y = {shot.y} → phase {(shot.y / (1 << t)).toFixed(4)} → continued fractions give
            period <strong>r = {shot.r}</strong>. Then a<sup>r/2</sup> = {a}<sup>{shot.r / 2}</sup> ={' '}
            {modpow(a, Math.floor(shot.r / 2), N)} mod {N}, so gcd({modpow(a, Math.floor(shot.r / 2), N) - 1}, {N}) and
            gcd({modpow(a, Math.floor(shot.r / 2), N) + 1}, {N}) give{' '}
            <strong>{N} = {shot.p} × {shot.q}</strong>.
          </p>
        </div>
      )}

      {/* experiment log */}
      {log.length > 0 && (
        <div className="qrng-register" style={{ marginTop: 'var(--space-sm)' }}>
          <div className="qrng-register-head">
            <span className="qrng-register-title"><FlaskConical size={13} style={{ verticalAlign: '-2px' }} /> Experiment log</span>
            <button type="button" className="qrng-btn-ghost" onClick={() => setLog([])} style={{ padding: '2px 8px' }}>
              <Trash2 size={12} /> Clear
            </button>
          </div>
          <div className="qk-log">
            <div className="qk-log-row qk-log-shor qk-log-head">
              <span>N</span><span>base a</span><span>t</span><span>shots</span><span>success</span><span>factors</span>
            </div>
            {log.map((e) => (
              <div className="qk-log-row qk-log-shor" key={e.id}>
                <span>{e.N}</span>
                <span>{e.a}</span>
                <span>{e.t}</span>
                <span>{e.trials}</span>
                <span className={e.rate >= 0.3 ? 'qk-log-good' : undefined}>{(e.rate * 100).toFixed(0)}%</span>
                <span>{e.factors}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="qrng-empty">
        <KeyRound size={13} style={{ verticalAlign: '-1px' }} /> RSA keys are products of two big primes,
        secure only because factoring is hard. Try a base a that <strong>shares a factor</strong> with N
        (gcd shortcut!), or an a with an <strong>odd period</strong> (no luck — pick another). Then run
        200 shots and watch the success rate: a few tries always crack it. Scale this to 2048-bit N and
        you have the attack the post-quantum-crypto migration is racing to prevent.
      </p>
    </div>
  )
}

// --- a^x mod N sequence, with the period highlighted ------------------------
function ModExpChart({ seq, N, a, r, coprime }) {
  const W = 300, H = 300, pad = 28
  const n = seq.length
  const bw = n ? (W - 2 * pad) / n : 0
  const yOf = (v) => H - pad - (v / Math.max(1, N)) * (H - 2 * pad)

  return (
    <div className="vqe-chart">
      <span className="vqe-chart-title">f(x) = {a}ˣ mod {N} {coprime && r ? `· period r = ${r}` : ''}</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Modular exponentiation sequence">
        {/* period shading */}
        {coprime && r > 0 && r < n && (
          <rect x={pad} y={pad} width={bw * r} height={H - 2 * pad} fill="rgba(99,102,241,0.12)" />
        )}
        {seq.map((v, x) => (
          <g key={x}>
            <rect x={pad + x * bw + 1} y={yOf(v)} width={Math.max(1, bw - 2)} height={H - pad - yOf(v)} fill={x % Math.max(1, r) === 0 && r ? '#8A7A93' : 'rgba(148,163,184,0.6)'} />
          </g>
        ))}
        <line x1={pad} y1={H - pad} x2={W - 6} y2={H - pad} className="vqe-marker-line" />
        <text x={pad} y={H - 8} className="vqe-axis">x = 0</text>
        <text x={W - 6} y={H - 8} className="vqe-axis" textAnchor="end">x</text>
        {!coprime && <text x={W / 2} y={H / 2} textAnchor="middle" className="vqe-axis">a shares a factor with N</text>}
      </svg>
      <span className="vqe-axis" style={{ display: 'block', marginTop: 4, opacity: 0.7 }}>
        the highlighted block repeats forever — its width is the period r
      </span>
    </div>
  )
}

// --- QPE measurement distribution ------------------------------------------
function PhaseChart({ P, t, r, usable, shotY }) {
  const W = 300, H = 300, pad = 24
  const M = 1 << t
  const maxP = P ? Math.max(...P) : 1
  const xOf = (y) => pad + (y / M) * (W - pad - 6)
  const yOf = (p) => H - pad - (p / (maxP || 1)) * (H - 2 * pad)

  // expected peak positions at j * M / r
  const peaks = []
  if (usable && r > 0) for (let j = 0; j < r; j++) peaks.push(Math.round((j * M) / r))

  return (
    <div className="vqe-chart">
      <span className="vqe-chart-title">QPE measurement P(y) {usable ? `· peaks at j·2ᵗ/${r}` : ''}</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Quantum phase estimation measurement distribution">
        {!usable ? (
          <text x={W / 2} y={H / 2} textAnchor="middle" className="vqe-axis">pick a usable base a (even period)</text>
        ) : (
          <>
            {peaks.map((py, i) => (
              <line key={`pk${i}`} x1={xOf(py)} y1={pad - 4} x2={xOf(py)} y2={H - pad} stroke="rgba(45, 212, 191,0.5)" strokeWidth="1" strokeDasharray="3 3" />
            ))}
            <path
              d={'M' + Array.from(P).map((p, y) => `${xOf(y).toFixed(1)},${yOf(p).toFixed(1)}`).join(' L')}
              className="vqe-curve"
            />
            {shotY != null && (
              <g>
                <line x1={xOf(shotY)} y1={pad - 6} x2={xOf(shotY)} y2={H - pad} stroke="#E4B5A4" strokeWidth="2" />
                <circle cx={xOf(shotY)} cy={pad - 6} r={3.5} fill="#E4B5A4" />
              </g>
            )}
          </>
        )}
        <line x1={pad} y1={H - pad} x2={W - 6} y2={H - pad} className="vqe-marker-line" />
        <text x={pad} y={H - 8} className="vqe-axis">y = 0</text>
        <text x={W - 6} y={H - 8} className="vqe-axis" textAnchor="end">2ᵗ</text>
      </svg>
      <span className="vqe-axis" style={{ display: 'block', marginTop: 4, opacity: 0.7 }}>
        the gold line marks your last measured outcome — it lands on a peak
      </span>
    </div>
  )
}
