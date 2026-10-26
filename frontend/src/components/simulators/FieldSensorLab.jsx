import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  NV_SINGLE_CONTRAST, nvSensitivity, cwSensitivity, t2StarS, t2EchoS, bestTau, SENSOR_RANGES, fmtSens,
  CS_FOUNTAIN, SR_LATTICE, clockStability, clockRecord, allanCurve, logSlope,
  G0, MICROGAL, interferometerPhase, phasePerAccel, deltaGPerShot, sci,
} from '../../lib/quantum/fieldSensors.js'
import { logScale, decades, tenTo, pathOf } from '../chapters/figures/fieldAxes.js'

/*
 * The field sensor lab: the three instruments of the Sensors in the Field
 * chapter, each with the dials its formula has.
 *
 *  - Magnetometer: NV count, readout contrast, wait τ, T2* (set by the
 *    carbon 13 fraction), Ramsey or echo. η against the CW figure of the
 *    diamond chapter and the SQUID and SERF ranges.
 *  - Clock: caesium or strontium, atoms, Ramsey time, dead time, local
 *    oscillator flicker floor. A seeded 4,096-cycle frequency record and its
 *    Allan deviation.
 *  - Gravimeter: T, atoms per shot, contrast, cycle time. Phase, δg per shot
 *    and after an hour.
 *
 * Every number comes from lib/quantum/fieldSensors.js.
 */

const MODES = [
  { id: 'mag', label: 'Magnetometer' },
  { id: 'clock', label: 'Clock' },
  { id: 'grav', label: 'Gravimeter' },
]

const PURITY = [
  { c13: 1.1, label: '2 µs (1.1 % ¹³C)' },
  { c13: 0.11, label: '20 µs (0.11 %)' },
  { c13: 0.011, label: '200 µs (0.011 %)' },
]

const ATOMS = {
  cs: { label: 'Caesium', preset: CS_FOUNTAIN, logN: 6, dead: 1 },
  sr: { label: 'Strontium', preset: SR_LATTICE, logN: 3, dead: 0.5 },
}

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

function Dial({ label, value, min, max, step, onChange, aria, shown }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={shown} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 70, textAlign: 'right' }}>{shown}</span>
    </label>
  )
}

const fmtTau = (s) => (s >= 1e-3 ? `${(s * 1e3).toPrecision(3)} ms` : `${(s * 1e6).toPrecision(3)} µs`)

function rangeOf(eta) {
  const hit = SENSOR_RANGES.filter((r) => eta >= r.lo * 0.999 && eta <= r.hi * 1.001).map((r) => r.label)
  if (hit.length) return hit.join(', ')
  return eta > SENSOR_RANGES[0].hi ? 'worse than a typical single NV' : 'between the listed ranges'
}

// ── magnetometer ────────────────────────────────────────────────────────────

function Magnetometer() {
  const [sequence, setSequence] = useState('ramsey')
  const [c13, setC13] = useState(1.1)
  const [logN, setLogN] = useState(0)
  const [C, setC] = useState(NV_SINGLE_CONTRAST)
  const [logTau, setLogTau] = useState(-6)
  const tau = 10 ** logTau
  const n = 10 ** logN
  const { eta, eta1, T } = nvSensitivity({ sequence, C, tau, c13, n })
  const best = bestTau(sequence === 'echo' ? t2EchoS(t2StarS(c13)) : t2StarS(c13))
  const cw = cwSensitivity()
  const label = sequence === 'echo' ? 'Echo (AC)' : 'Ramsey (DC)'

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Sequence" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 90 }}>Sequence</span>
          {[['ramsey', 'Ramsey'], ['echo', 'Echo']].map(([id, l]) => (
            <button key={id} type="button" aria-pressed={sequence === id} style={pill(sequence === id)} onClick={() => setSequence(id)}>{l}</button>
          ))}
        </div>
        <div role="group" aria-label="T2 star" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 90 }}>T2*</span>
          {PURITY.map((p) => (
            <button key={p.c13} type="button" aria-pressed={c13 === p.c13} style={pill(c13 === p.c13)} onClick={() => setC13(p.c13)}>{p.label}</button>
          ))}
        </div>
        <Dial label="NV centres n" value={logN} min={0} max={12} step={1} onChange={setLogN} aria="Number of NV centres, power of ten" shown={tenTo(logN)} />
        <Dial label="Readout contrast C" value={C} min={0.01} max={0.3} step={0.01} onChange={setC} aria="Readout contrast C" shown={C.toFixed(2)} />
        <Dial label="Wait τ" value={logTau} min={-7} max={-2} step={0.05} onChange={setLogTau} aria="Wait time tau" shown={fmtTau(tau)} />
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setLogTau(Math.log10(best))}>
          Best τ
        </button>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Sensitivity η">{fmtSens(eta)}</Fact>
          <Fact label="Per NV">{fmtSens(eta1)}</Fact>
          <Fact label="Decay time used">{fmtTau(T)}</Fact>
          <Fact label="Best τ">{fmtTau(best)}</Fact>
          <Fact label="CW ODMR figure">{fmtSens(cw)}</Fact>
          <Fact label="Falls in">{rangeOf(eta)}</Fact>
        </dl>
        <p style={{ margin: '12px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
          {label}. Typical ranges: SQUID 1 to 10 fT/√Hz, SERF below 1 fT/√Hz. Orders of magnitude, not records.
          {sequence === 'echo' && ' The echo figure is for an AC field of period τ.'}
        </p>
        <SettledReadout text={`${label}, ${n === 1 ? 'one NV' : `10 to the ${logN} NVs`}, wait ${fmtTau(tau)}: η ${fmtSens(eta)}.`} />
      </div>
    </>
  )
}

// ── clock ───────────────────────────────────────────────────────────────────

const AW = 320
const AH = 180
const AL = 46
const AR = 10
const AT = 10
const AB = 30

function AllanPlot({ curve }) {
  const taus = [curve[0].tau, curve[curve.length - 1].tau]
  const sig = curve.map((p) => p.sigma)
  const lo = 10 ** Math.floor(Math.log10(Math.min(...sig)))
  const hi = 10 ** Math.ceil(Math.log10(Math.max(...sig)))
  const sx = logScale(taus[0], taus[1], AL, AW - AR)
  const sy = logScale(lo, hi, AH - AB, AT)
  return (
    <svg viewBox={`0 0 ${AW} ${AH}`} style={{ maxWidth: '26rem', width: '100%', display: 'block', marginInline: 'auto' }} role="img"
      aria-label="Allan deviation of the simulated record against averaging time, on log axes.">
      <line x1={AL} y1={AH - AB} x2={AW - AR} y2={AH - AB} stroke="var(--border)" />
      <line x1={AL} y1={AT} x2={AL} y2={AH - AB} stroke="var(--border)" />
      {decades(...taus).map((e) => (
        <text key={`x${e}`} x={sx(10 ** e)} y={AH - AB + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{tenTo(e)}</text>
      ))}
      {decades(lo, hi).map((e) => (
        <text key={`y${e}`} x={AL - 4} y={sy(10 ** e) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{tenTo(e)}</text>
      ))}
      <text x={(AL + AW - AR) / 2} y={AH - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">averaging time τ (s)</text>
      <path d={pathOf(curve.map((p) => [sx(p.tau), sy(p.sigma)]))} fill="none" stroke="var(--accent)" strokeWidth="2" />
      {curve.map((p) => <circle key={p.tau} cx={sx(p.tau)} cy={sy(p.sigma)} r="2.5" fill="var(--accent)" />)}
    </svg>
  )
}

function Clock() {
  const [atom, setAtom] = useState('cs')
  const [logN, setLogN] = useState(ATOMS.cs.logN)
  const [TR, setTR] = useState(0.5)
  const [dead, setDead] = useState(ATOMS.cs.dead)
  const [logFloor, setLogFloor] = useState(-20)
  const [seed, setSeed] = useState(1)
  const nu = ATOMS[atom].preset.nu
  const N = 10 ** logN
  const Tc = TR + dead
  const floor = logFloor <= -20 ? 0 : 10 ** logFloor
  const limit = clockStability({ nu, N, TR, Tc })
  const { curve, white } = useMemo(() => {
    const r = clockRecord({ nu, N, TR, Tc, floor, seed })
    return { curve: allanCurve(r.y, r.tau0), white: r.white }
  }, [nu, N, TR, Tc, floor, seed])
  const lowest = curve.reduce((a, b) => (b.sigma < a.sigma ? b : a))
  const slope = logSlope(curve.slice(0, 6))

  const choose = (id) => {
    setAtom(id)
    setLogN(ATOMS[id].logN)
    setTR(0.5)
    setDead(ATOMS[id].dead)
  }

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Clock atom" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 90 }}>Atom</span>
          {Object.entries(ATOMS).map(([id, a]) => (
            <button key={id} type="button" aria-pressed={atom === id} style={pill(atom === id)} onClick={() => choose(id)}>{a.label}</button>
          ))}
        </div>
        <Dial label="Atoms N" value={logN} min={2} max={7} step={1} onChange={setLogN} aria="Atoms per cycle, power of ten" shown={tenTo(logN)} />
        <Dial label="Ramsey time T" value={TR} min={0.05} max={1} step={0.05} onChange={setTR} aria="Ramsey time T" shown={`${TR.toFixed(2)} s`} />
        <Dial label="Dead time" value={dead} min={0} max={2} step={0.1} onChange={setDead} aria="Dead time per cycle" shown={`${dead.toFixed(1)} s`} />
        <Dial label="LO flicker floor" value={logFloor} min={-20} max={-13} step={0.5} onChange={setLogFloor}
          aria="Local oscillator flicker floor, power of ten" shown={floor ? tenTo(logFloor) : 'off'} />
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setSeed((s) => s + 1)}>
          New record
        </button>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <AllanPlot curve={curve} />
        <dl style={{ ...facts, marginTop: 12 }}>
          <Fact label="Frequency ν">{nu.toLocaleString('en-US')} Hz</Fact>
          <Fact label={<>Cycle time T<sub>c</sub></>}>{Tc.toFixed(1)} s</Fact>
          <Fact label="Projection limit at 1 s">{sci(limit)}</Fact>
          <Fact label="Per cycle (record)">{sci(white)}</Fact>
          <Fact label="Short-τ slope">{slope.toFixed(2)}</Fact>
          <Fact label={<>Lowest σ<sub>y</sub></>}>{`${sci(lowest.sigma)} at ${lowest.tau.toFixed(0)} s`}</Fact>
        </dl>
        <p style={{ margin: '12px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
          Projection noise only, with contrast C = 1 and T<sub>c</sub> = Ramsey time + dead time. The 1 s figure is the τ<sup>−½</sup> line read at 1 s. The record adds the oscillator floor when it is on.
        </p>
        <SettledReadout text={`${ATOMS[atom].label}: projection limit ${sci(limit)} at one second, lowest ${sci(lowest.sigma)} at ${lowest.tau.toFixed(0)} seconds.`} />
      </div>
    </>
  )
}

// ── gravimeter ──────────────────────────────────────────────────────────────

function Gravimeter() {
  const [T, setT] = useState(0.1)
  const [logN, setLogN] = useState(6)
  const [C, setC] = useState(0.5)
  const [cycle, setCycle] = useState(1)
  const phi = interferometerPhase(G0, T)
  const shot = deltaGPerShot({ C, N: 10 ** logN, T }) / MICROGAL
  const shots = Math.floor(3600 / cycle)
  const hour = shot / Math.sqrt(shots)

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Pulse gap T" value={T} min={0.01} max={0.3} step={0.01} onChange={setT} aria="Pulse separation T" shown={`${T.toFixed(2)} s`} />
        <Dial label="Atoms per shot N" value={logN} min={3} max={7} step={1} onChange={setLogN} aria="Atoms per shot, power of ten" shown={tenTo(logN)} />
        <Dial label="Contrast C" value={C} min={0.1} max={1} step={0.05} onChange={setC} aria="Fringe contrast C" shown={C.toFixed(2)} />
        <Dial label="Cycle time" value={cycle} min={0.5} max={5} step={0.5} onChange={setCycle} aria="Cycle time per shot" shown={`${cycle.toFixed(1)} s`} />
      </div>

      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Phase φ">{sci(phi)} rad</Fact>
          <Fact label="Phase per µGal">{sci(phasePerAccel(T) * MICROGAL)} rad</Fact>
          <Fact label="δg per shot">{shot.toPrecision(3)} µGal</Fact>
          <Fact label="Shots in an hour">{shots.toLocaleString('en-US')}</Fact>
          <Fact label="δg after an hour">{hour.toPrecision(3)} µGal</Fact>
        </dl>
        <p style={{ margin: '12px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
          Shot noise limit for rubidium, k<sub>eff</sub> = 4π/780 nm. Real instruments are limited by vibration well above it.
        </p>
        <SettledReadout text={`T ${T.toFixed(2)} seconds: phase ${sci(phi)} radians, ${shot.toPrecision(3)} microgal per shot, ${hour.toPrecision(3)} after an hour.`} />
      </div>
    </>
  )
}

export default function FieldSensorLab({ lesson }) {
  const [mode, setMode] = useState('mag')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the number before you move a dial, then read it." />
      <div role="group" aria-label="Instrument" style={row}>
        {MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} style={pill(mode === m.id)} onClick={() => setMode(m.id)}>{m.label}</button>
        ))}
      </div>
      {mode === 'mag' && <Magnetometer />}
      {mode === 'clock' && <Clock />}
      {mode === 'grav' && <Gravimeter />}
    </div>
  )
}

