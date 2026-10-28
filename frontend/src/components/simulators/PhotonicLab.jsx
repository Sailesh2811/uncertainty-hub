import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  hom, haarUnitary, fourierUnitary, bosonDistribution, samplePatterns, totalVariation, collisionFreeProbability,
  patternCount, collisionFreeCount, dualRailGate, applyGate, blochVector, abs2,
} from '../../lib/quantum/photonics.js'

/*
 * The photonic lab: three benches on the linear optics of the chapter.
 *
 *  - Beam splitter: two photons, one per input, with reflectivity R and
 *    overlap x; the output pattern probabilities, against distinguishable
 *    photons and fermions.
 *  - Boson sampler: n photons in the first n of m modes of a seeded random
 *    (Haar) or Fourier interferometer; exact probabilities by permanents, a
 *    seeded 1,000-shot sample, and the distinguishable prediction.
 *  - Dual-rail gate: splitter θ1, phase φ, splitter θ2 on one photon; the
 *    detection probabilities and the Bloch vector.
 *
 * Every number comes from lib/quantum/photonics.js.
 */

const SHOTS = 1000
const BENCHES = [
  { id: 'hom', label: 'Beam splitter' },
  { id: 'sampler', label: 'Boson sampler' },
  { id: 'gate', label: 'Dual-rail gate' },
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
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const f3 = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

function Dial({ label, value, min, max, step, onChange, aria, unit = '', digits = 0 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 120 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value.toFixed(digits)}${unit}`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 48, textAlign: 'right' }}>{value.toFixed(digits)}{unit}</span>
    </label>
  )
}

function HomBench() {
  const [R, setR] = useState(0.5)
  const [x, setX] = useState(1)
  const h = hom(R, x)
  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Reflectivity R" value={R} min={0} max={1} step={0.01} digits={2} onChange={setR} aria="Reflectivity R" />
        <Dial label="Overlap x" value={x} min={0} max={1} step={0.01} digits={2} onChange={setX} aria="Overlap x" />
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Perm (T − R)">{f3(h.perm)}</Fact>
          <Fact label="P(one in each output)">{f3(h.coincidence)}</Fact>
          <Fact label="P(both in a)">{f3(h.bothTop)}</Fact>
          <Fact label="P(both in b)">{f3(h.bothBottom)}</Fact>
          <Fact label="Distinguishable photons">{f3(h.distinguishable)}</Fact>
          <Fact label="Identical fermions">{f3(h.fermions)}</Fact>
        </dl>
        <SettledReadout text={`Reflectivity ${R.toFixed(2)}, overlap ${x.toFixed(2)}: one photon in each output with probability ${f3(h.coincidence)}.`} />
      </div>
    </>
  )
}

function SamplerBench() {
  const [kind, setKind] = useState('random')
  const [m, setM] = useState(6)
  const [n, setN] = useState(3)
  const [seed, setSeed] = useState(1)
  const [sampled, setSampled] = useState(null)
  const nn = Math.min(n, m)
  const key = JSON.stringify([kind, m, nn, seed])
  const dist = useMemo(() => {
    const U = kind === 'fourier' ? fourierUnitary(m) : haarUnitary(m, seed)
    return bosonDistribution(U, nn)
  }, [kind, m, nn, seed])
  const counts = sampled && sampled.key === key ? sampled.counts : null
  const cf = collisionFreeProbability(dist)
  const cfd = collisionFreeProbability(dist, 'pDist')
  const tvd = totalVariation(dist.map((d) => d.p), dist.map((d) => d.pDist))
  const suppressed = dist.filter((d) => d.p < 1e-9).length
  const sampledCf = counts ? dist.reduce((s, d, i) => s + (d.collisionFree ? counts[i] : 0), 0) : null
  const order = dist.map((d, i) => ({ ...d, i })).sort((a, b) => b.p - a.p).slice(0, 10)
  const top = Math.max(...order.map((d) => Math.max(d.p, d.pDist, counts ? counts[d.i] / SHOTS : 0)), 0.01)
  const W = 340
  const H = 150
  const bw = (W - 20) / 10
  const sy = (p) => H - 34 - (p / top) * (H - 50)

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Interferometer" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 110 }}>Interferometer</span>
          <button type="button" aria-pressed={kind === 'random'} onClick={() => setKind('random')} style={pill(kind === 'random')}>Random</button>
          <button type="button" aria-pressed={kind === 'fourier'} onClick={() => setKind('fourier')} style={pill(kind === 'fourier')}>Fourier</button>
        </div>
        <Dial label="Modes m" value={m} min={3} max={8} step={1} onChange={setM} aria="Modes m" />
        <Dial label="Photons n" value={n} min={1} max={4} step={1} onChange={setN} aria="Photons n" />
        {kind === 'random' && <Dial label="Seed" value={seed} min={1} max={20} step={1} onChange={setSeed} aria="Interferometer seed" />}
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}
          onClick={() => setSampled({ key, counts: samplePatterns(dist, SHOTS, seed) })}>
          Sample 1,000 runs
        </button>
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Photons in modes">{nn} in {m}</Fact>
          <Fact label="Patterns">{patternCount(nn, m)}</Fact>
          <Fact label="Collision-free patterns">{collisionFreeCount(nn, m)}</Fact>
          <Fact label="No shared mode, identical">{f3(cf)}</Fact>
          <Fact label="No shared mode, distinguishable">{f3(cfd)}</Fact>
          <Fact label="Distance between them">{f3(tvd)}</Fact>
          <Fact label="Suppressed patterns">{suppressed}</Fact>
          <Fact label="Sampled, no shared mode">{sampledCf === null ? 'not yet' : `${sampledCf} of 1,000`}</Fact>
        </dl>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '30rem', width: '100%', display: 'block', margin: '14px auto 0' }} role="img"
          aria-label="The ten likeliest output patterns: exact probability for identical photons as bars, distinguishable photons as squares, sampled frequency as ticks.">
          <line x1="10" y1={H - 34} x2={W - 10} y2={H - 34} stroke="var(--border)" />
          {order.map((d, k) => {
            const xx = 10 + k * bw
            return (
              <g key={d.pattern.join('')}>
                <rect x={xx + 3} y={sy(d.p)} width={bw - 6} height={H - 34 - sy(d.p)} fill="var(--accent)" opacity="0.75" />
                <rect x={xx + bw / 2 - 3} y={sy(d.pDist) - 3} width="6" height="6" fill="none" stroke="var(--text-primary)" />
                {counts && <line x1={xx + 2} x2={xx + bw - 2} y1={sy(counts[d.i] / SHOTS)} y2={sy(counts[d.i] / SHOTS)} stroke="var(--signal)" strokeWidth="2" />}
                <text x={xx + bw / 2} y={H - 20} fontSize="7" textAnchor="middle" fill="var(--text-muted)"
                  transform={`rotate(-35 ${xx + bw / 2} ${H - 20})`}>{d.pattern.join('')}</text>
              </g>
            )
          })}
        </svg>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '6px 0 0' }}>
          Bars: identical photons. Squares: distinguishable photons. Ticks: sampled frequency.
        </p>
        <SettledReadout text={`${nn} photons in ${m} modes: no shared mode with probability ${f3(cf)} for identical photons and ${f3(cfd)} for distinguishable ones.`} />
      </div>
    </>
  )
}

function GateBench() {
  const [t1, setT1] = useState(45)
  const [phi, setPhi] = useState(90)
  const [t2, setT2] = useState(45)
  const [input, setInput] = useState(0)
  const rad = (d) => (d * Math.PI) / 180
  const psi = applyGate(dualRailGate(rad(t1), rad(phi), rad(t2)), input === 0 ? [[1, 0], [0, 0]] : [[0, 0], [1, 0]])
  const b = blochVector(psi)
  const p0 = abs2(psi[0])
  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Input qubit" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 110 }}>Input</span>
          <button type="button" aria-pressed={input === 0} onClick={() => setInput(0)} style={pill(input === 0)}>|0⟩, mode 0</button>
          <button type="button" aria-pressed={input === 1} onClick={() => setInput(1)} style={pill(input === 1)}>|1⟩, mode 1</button>
        </div>
        <Dial label="Splitter θ1" value={t1} min={0} max={90} step={1} unit="°" onChange={setT1} aria="Splitter angle theta 1" />
        <Dial label="Phase φ" value={phi} min={0} max={360} step={5} unit="°" onChange={setPhi} aria="Phase phi" />
        <Dial label="Splitter θ2" value={t2} min={0} max={90} step={1} unit="°" onChange={setT2} aria="Splitter angle theta 2" />
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}
          onClick={() => { setT1(45); setT2(45) }}>
          Set Mach-Zehnder (45°, 45°)
        </button>
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="P(mode 0)">{f3(p0)}</Fact>
          <Fact label="P(mode 1)">{f3(1 - p0)}</Fact>
          <Fact label="Bloch x">{f3(b.x)}</Fact>
          <Fact label="Bloch y">{f3(b.y)}</Fact>
          <Fact label="Bloch z">{f3(b.z)}</Fact>
        </dl>
        <SettledReadout text={`Mode 0 fires with probability ${f3(p0)}. Bloch vector ${f3(b.x)}, ${f3(b.y)}, ${f3(b.z)}.`} />
      </div>
    </>
  )
}

export default function PhotonicLab({ lesson }) {
  const [bench, setBench] = useState('hom')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then set the dials and read the numbers." />

      <div role="group" aria-label="Bench" style={row}>
        {BENCHES.map((b) => (
          <button key={b.id} type="button" aria-pressed={bench === b.id} onClick={() => setBench(b.id)} style={pill(bench === b.id)}>
            {b.label}
          </button>
        ))}
      </div>

      {bench === 'hom' && <HomBench />}
      {bench === 'sampler' && <SamplerBench />}
      {bench === 'gate' && <GateBench />}
    </div>
  )
}
