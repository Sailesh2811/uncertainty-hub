import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  preferenceMatrix, meanErrorCurve, bestRankTail, fkvBound, recommendationRun, topItems,
  costReadAll, costQuantumRec, costTang, tangCrossover, costQsvt, costBakshiTang, costPreviousClassical,
} from '../../lib/quantum/dequantization.js'

/*
 * The dequantization lab, three modes:
 *
 *  - Sampling: a preference matrix of chosen rank and size; the mean share of
 *    ‖A‖_F² left outside the span of k rows, for length-squared and uniform
 *    sampling (40 seeded runs each), with the best rank-r error and the
 *    Frieze-Kannan-Vempala bound. Full rank for contrast.
 *  - Recommend: subsample a five-taste matrix, reconstruct every user's row
 *    from k sampled rows (Tang style), and count how many of the five liked
 *    items appear in each user's top five.
 *  - Costs: log10 of the published cost formulas, constants dropped.
 *
 * Every number comes from lib/quantum/dequantization.js with fixed seeds, so
 * a setting gives the same number every time and the guided experiments can
 * quote it.
 */

const MODES = [
  { id: 'sampling', label: 'Sampling' },
  { id: 'recommend', label: 'Recommend' },
  { id: 'costs', label: 'Costs' },
]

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
    <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere' }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
// A power of ten, typeset: JSX text is not maths, so 10^25.6 would print raw.
const pow = (x) => <>10<sup>{x.toFixed(1)}</sup></>

function Dial({ label, value, min, max, step = 1, onChange, aria, text, shown }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={text ?? String(value)} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 40, textAlign: 'right' }}>{shown ?? text ?? value}</span>
    </label>
  )
}

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 80 }}>{label}</span>
      {options.map(([v, text]) => (
        <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => onChange(v)} style={pill(value === v)}>{text}</button>
      ))}
    </div>
  )
}

const K_MAX = 40

function SamplingMode() {
  const [full, setFull] = useState(false)
  const [rank, setRank] = useState(5)
  const [users, setUsers] = useState(200)
  const [k, setK] = useState(10)

  const data = useMemo(() => {
    const { A } = preferenceMatrix({ users, rank, fullRank: full })
    return {
      ls: meanErrorCurve(A, { scheme: 'ls', K: K_MAX, trials: 40, seed: 1 }),
      un: meanErrorCurve(A, { scheme: 'uniform', K: K_MAX, trials: 40, seed: 1 }),
      tail: bestRankTail(A, rank),
    }
  }, [full, rank, users])
  const ls = data.ls[k - 1]
  const un = data.un[k - 1]
  const bound = fkvBound(data.tail, rank, k)

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Choice label="Matrix" value={full} onChange={setFull} options={[[false, 'Low rank'], [true, 'Full rank']]} />
        <Choice label="Users" value={users} onChange={setUsers} options={[[100, '100'], [200, '200'], [400, '400']]} />
        <Dial label={full ? 'Tastes (row weights)' : 'Rank r'} value={rank} min={1} max={10} onChange={setRank} aria="Rank r" />
        <Dial label="Rows sampled k" value={k} min={1} max={K_MAX} onChange={setK} aria="Rows sampled k" />
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Size">{users} × 60</Fact>
          <Fact label="Length-squared error">{ls.toFixed(3)}</Fact>
          <Fact label="Uniform error">{un.toFixed(3)}</Fact>
          <Fact label={`Best rank-${rank} error`}>{data.tail.toFixed(3)}</Fact>
          <Fact label="FKV bound">{bound.toFixed(3)}</Fact>
        </dl>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10, marginBottom: 0 }}>
          Error is the share of ‖A‖<sub>F</sub>² outside the span of the k sampled rows, averaged over 40 seeded runs. The bound is the best rank-r error plus r/k.
        </p>
        <SettledReadout text={`${full ? 'Full rank' : `Rank ${rank}`}, ${users} users, ${k} rows: length-squared ${ls.toFixed(3)}, uniform ${un.toFixed(3)}.`} />
      </div>
    </>
  )
}

function RecommendMode() {
  const [p, setP] = useState(0.5)
  const [k, setK] = useState(20)
  const [scheme, setScheme] = useState('ls')
  const [user, setUser] = useState(0)
  const run = useMemo(() => recommendationRun({ p, k, scheme }), [p, k, scheme])
  const exact = run.exact[user].map((j) => j + 1).sort((a, b) => a - b)
  const recommended = topItems(run.recon[user]).map((j) => j + 1)

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Choice label="Observed" value={p} onChange={setP} options={[[0.3, '30%'], [0.5, '50%'], [0.7, '70%']]} />
        <Choice label="Sampling" value={scheme} onChange={setScheme} options={[['ls', 'Length-squared'], ['uniform', 'Uniform']]} />
        <Dial label="Rows sampled k" value={k} min={5} max={80} step={5} onChange={setK} aria="Rows sampled k" />
        <Dial label="User" value={user} min={0} max={199} onChange={setUser} aria="User" text={String(user + 1)} />
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Hits per user, of 5">{run.meanHits.toFixed(2)}</Fact>
          <Fact label="Own ratings only, of 5">{run.meanNaive.toFixed(2)}</Fact>
          <Fact label="Tastes in the sample">{run.tastesSampled} of 5</Fact>
          <Fact label="This user's taste">{run.taste[user] + 1}</Fact>
          <Fact label="Liked items">{exact.join(', ')}</Fact>
          <Fact label="Recommended">{recommended.join(', ')}</Fact>
          <Fact label="Hits for this user">{run.hits[user]} of 5</Fact>
        </dl>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10, marginBottom: 0 }}>
          200 users, 60 items, five tastes of 104, 52, 26, 12 and 6 users. Each user&apos;s observed row is projected onto the top five directions of the k sampled rows; a hit is a liked item in the top five recommended.
        </p>
        <SettledReadout text={`${Math.round(p * 100)}% observed, ${scheme === 'ls' ? 'length-squared' : 'uniform'}, ${k} rows: ${run.meanHits.toFixed(2)} hits per user of 5, ${run.tastesSampled} tastes sampled.`} />
      </div>
    </>
  )
}

function CostsMode() {
  const [logN, setLogN] = useState(6)
  const [k, setK] = useState(10)
  const [eps, setEps] = useState(0.1)
  const [d, setD] = useState(10)
  const size = { m: 10 ** logN, n: 10 ** logN }
  const rows = [
    { label: 'Read every entry, mn', v: costReadAll(size) },
    { label: 'Quantum recommendation (stand-in k·log₂(mn)²)', v: costQuantumRec({ ...size, k }) },
    { label: 'Tang 2019, k¹²ε⁻¹²log₂(mn)', v: costTang({ ...size, k, eps }) },
    { label: 'Quantum SVT, d√k/ε', v: costQsvt({ d, k, eps }) },
    { label: 'Bakshi and Tang 2024, d¹¹k²/ε²', v: costBakshiTang({ d, k, eps }) },
    { label: 'Previous classical, d²²k³/ε⁶', v: costPreviousClassical({ d, k, eps }) },
  ]
  const cross = tangCrossover(k, eps)

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Dial label="Size m = n" value={logN} min={3} max={15} onChange={setLogN} aria="Size exponent" text={`10 to the ${logN}`} shown={<>10<sup>{logN}</sup></>} />
        <Dial label="Rank k" value={k} min={1} max={50} onChange={setK} aria="Rank k" />
        <Choice label="Precision" value={eps} onChange={setEps} options={[[0.5, 'ε = 0.5'], [0.1, 'ε = 0.1'], [0.01, 'ε = 0.01']]} />
        <Dial label="Degree d" value={d} min={1} max={30} onChange={setD} aria="Degree d" />
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          {rows.map((r) => <Fact key={r.label} label={r.label}>{pow(r.v)}</Fact>)}
          <Fact label="Tang beats reading above">{pow(cross)} entries</Fact>
        </dl>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10, marginBottom: 0 }}>
          Asymptotic operation counts with constants and log factors dropped. Exponents: Tang (2019), Section 1.3, with σ = ‖A‖<sub>F</sub>/√k and the error parameter η held at 1; Bakshi and Tang (2024) for the three singular value transformation rows, with ‖A‖<sub>F</sub>/‖A‖ = √k (k is the stable rank). The previous classical bound is Chia et al. (2020). Kerenidis and Prakash (2017) state only poly(k) polylog(mn), so that row is a stand-in. The SVT rows assume the data is loaded and do not depend on size.
        </p>
        <SettledReadout text={`Size 10 to the ${logN}, rank ${k}, precision ${eps}: read all 10 to the ${rows[0].v.toFixed(1)}, Tang 10 to the ${rows[2].v.toFixed(1)}.`} />
      </div>
    </>
  )
}

export default function DequantizationLab({ lesson }) {
  const [mode, setMode] = useState('sampling')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction before you move a control, then read the number." />

      <div role="group" aria-label="Lab mode" style={row}>
        {MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)} style={pill(mode === m.id)}>
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'sampling' && <SamplingMode />}
      {mode === 'recommend' && <RecommendMode />}
      {mode === 'costs' && <CostsMode />}
    </div>
  )
}
