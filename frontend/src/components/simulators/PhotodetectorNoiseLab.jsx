import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  noiseBudget, responsivity, telegraphTrace, telegraphCorner, fractionUp, switchesIn, trapRates, trapRipple,
  flickerPlusWhite, lockinGain, lockinBandwidth, si,
} from '../../lib/sensing/classicalNoise.js'

/*
 * The photodetector noise lab: the Classical Sensing and Noise lesson in
 * three benches.
 *
 * Detector: a photodiode on a load resistor. Choose the power, wavelength,
 * quantum efficiency, load, temperature and bandwidth; read the photocurrent,
 * each noise term, the total, the SNR and which term dominates.
 * Telegraph: one trap with up and down rates, a seeded 2 s trace and its
 * corner, then N traps spread in log rate and how close their sum is to 1/f.
 * Lock-in: a white floor of 10 nV/√Hz with a 1/f corner; modulate the signal
 * at fm and compare the noise with a measurement near 1 Hz.
 *
 * Every number comes from lib/sensing/classicalNoise.js.
 */

const DENSITY = 10e-9
const TRACE_DT = 1e-4
const TRACE_N = 20000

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 120 }}>{label}</span>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} style={pill(o.value === value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Dial({ label, value, min, max, step, onChange, aria, show = String }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={show(value)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 60, textAlign: 'right' }}>{show(value)}</span>
    </label>
  )
}

const POWERS = [{ value: 1e-9, label: '1 nW' }, { value: 1e-6, label: '1 µW' }, { value: 1e-3, label: '1 mW' }]
const WAVES = [{ value: 780, label: '780 nm' }, { value: 1064, label: '1064 nm' }, { value: 1550, label: '1550 nm' }]
const LOADS = [{ value: 1e3, label: '1 kΩ' }, { value: 1e5, label: '100 kΩ' }, { value: 1e6, label: '1 MΩ' }]
const TEMPS = [{ value: 300, label: '300 K' }, { value: 77, label: '77 K' }, { value: 4, label: '4 K' }]
const BANDS = [{ value: 1e3, label: '1 kHz' }, { value: 1e6, label: '1 MHz' }, { value: 1e8, label: '100 MHz' }]

function DetectorBench() {
  const [powerW, setPower] = useState(1e-6)
  const [lambdaNm, setLambda] = useState(1550)
  const [eta, setEta] = useState(0.8)
  const [ohms, setOhms] = useState(1e3)
  const [tK, setT] = useState(300)
  const [bandwidthHz, setBand] = useState(1e6)
  const b = noiseBudget({ powerW, eta, lambdaNm, ohms, tK, bandwidthHz })
  const resp = responsivity(eta, lambdaNm)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Optical power" options={POWERS} value={powerW} onChange={setPower} />
      <Choice label="Wavelength" options={WAVES} value={lambdaNm} onChange={setLambda} />
      <Dial label="Quantum efficiency η" value={eta} min={0.1} max={1} step={0.05} onChange={setEta} aria="Quantum efficiency" show={(v) => v.toFixed(2)} />
      <Choice label="Load resistance" options={LOADS} value={ohms} onChange={setOhms} />
      <Choice label="Temperature" options={TEMPS} value={tK} onChange={setT} />
      <Choice label="Bandwidth" options={BANDS} value={bandwidthHz} onChange={setBand} />
      <dl style={facts}>
        <Fact label="Responsivity">{resp.toFixed(3)} A/W</Fact>
        <Fact label="Photocurrent">{si(b.signal, 'A')}</Fact>
        <Fact label="Shot noise, rms">{si(b.shot, 'A')}</Fact>
        <Fact label="Johnson noise, rms">{si(b.johnson, 'A')}</Fact>
        <Fact label="Total noise, rms">{si(b.total, 'A')}</Fact>
        <Fact label="SNR">{b.snrDb.toFixed(1)} dB</Fact>
        <Fact label="Dominant noise">{b.dominant === 'shot' ? 'Shot' : 'Johnson'}</Fact>
        <Fact label="Crossover current">{si(b.crossover, 'A')}</Fact>
      </dl>
      <SettledReadout text={`Photocurrent ${si(b.signal, 'A')}, total noise ${si(b.total, 'A')}, SNR ${b.snrDb.toFixed(1)} decibels, ${b.dominant} noise dominates.`} />
    </div>
  )
}

const TRAPS = [1, 3, 5, 9].map((n) => ({ value: n, label: String(n) }))

function TelegraphBench() {
  const [up, setUp] = useState(100)
  const [down, setDown] = useState(300)
  const [seed, setSeed] = useState(1)
  const [n, setN] = useState(1)
  const trace = useMemo(() => telegraphTrace({ up, down }, TRACE_N, TRACE_DT, seed), [up, down, seed])
  const measured = trace.reduce((s, x) => s + x, 0) / trace.length
  const expectedSwitches = (2 * TRACE_N * TRACE_DT * up * down) / (up + down)
  const W = 300
  const show = 2000
  let d = ''
  for (let i = 0; i < show; i += 1) d += `${i ? 'L' : 'M'}${(4 + ((W - 8) * i) / (show - 1)).toFixed(1)} ${(30 - 22 * trace[i]).toFixed(1)}`

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Dial label="Up rate γu (per s)" value={up} min={10} max={1000} step={10} onChange={setUp} aria="Up rate per second" />
      <Dial label="Down rate γd (per s)" value={down} min={10} max={1000} step={10} onChange={setDown} aria="Down rate per second" />
      <div style={row}>
        <span className="section-eyebrow" style={{ minWidth: 120 }}>Seed</span>
        <span className="font-mono" aria-live="polite">seed {seed}</span>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New seed</button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
      </div>
      <svg viewBox={`0 0 ${W} 36`} style={{ maxWidth: '28rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
        aria-label="The first 0.2 seconds of the telegraph trace.">
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1" />
      </svg>
      <dl style={facts}>
        <Fact label="Corner γ/2π">{telegraphCorner({ up, down }).toFixed(1)} Hz</Fact>
        <Fact label="Fraction up, expected">{fractionUp({ up, down }).toFixed(3)}</Fact>
        <Fact label="Fraction up, in 2 s">{measured.toFixed(3)}</Fact>
        <Fact label="Switches in 2 s">{switchesIn(trace)}</Fact>
        <Fact label="Switches expected">{Math.round(expectedSwitches)}</Fact>
      </dl>
      <Choice label="Traps, 1 to 10⁴ per s" options={TRAPS} value={n} onChange={setN} />
      <dl style={facts}>
        <Fact label="Largest over smallest f·S(f)">{trapRipple(trapRates(n, 1, 1e4), 1, 1e4).toFixed(2)}</Fact>
      </dl>
      <SettledReadout text={`Up ${up}, down ${down}, seed ${seed}: corner ${telegraphCorner({ up, down }).toFixed(1)} hertz, up ${measured.toFixed(3)} of the time.`} />
    </div>
  )
}

const CORNERS = [{ value: 100, label: '100 Hz' }, { value: 1e3, label: '1 kHz' }, { value: 1e4, label: '10 kHz' }]
const TAUS = [{ value: 0.01, label: '10 ms' }, { value: 0.1, label: '100 ms' }, { value: 1, label: '1 s' }]

function LockinBench() {
  const [fc, setFc] = useState(1e3)
  const [logFm, setLogFm] = useState(4)
  const [tau, setTau] = useState(0.1)
  const fm = 10 ** logFm
  const enbw = lockinBandwidth(tau)
  const atOne = DENSITY * Math.sqrt(flickerPlusWhite(1, 1, fc) * enbw)
  const atFm = DENSITY * Math.sqrt(flickerPlusWhite(fm, 1, fc) * enbw)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="1/f corner" options={CORNERS} value={fc} onChange={setFc} />
      <Dial label="Modulation fm" value={logFm} min={0} max={5} step={0.5} onChange={setLogFm} aria="Modulation frequency as a power of ten in hertz"
        show={(v) => si(10 ** v, 'Hz')} />
      <Choice label="Time constant" options={TAUS} value={tau} onChange={setTau} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        White floor 10 nV/√Hz. A slow signal is measured near 1 Hz; a modulated one at fm. Both are read in the lock-in&apos;s bandwidth 1/(4τ).
      </p>
      <dl style={facts}>
        <Fact label="Lock-in bandwidth">{si(enbw, 'Hz')}</Fact>
        <Fact label="Noise near 1 Hz">{si(atOne, 'V')}</Fact>
        <Fact label="Noise at fm">{si(atFm, 'V')}</Fact>
        <Fact label="Noise lower by">{lockinGain(1, fm, fc).toFixed(2)}×</Fact>
      </dl>
      <SettledReadout text={`Corner ${si(fc, 'Hz')}, modulation ${si(fm, 'Hz')}: noise ${si(atFm, 'V')} against ${si(atOne, 'V')} near 1 hertz.`} />
    </div>
  )
}

const MODES = [
  { key: 'detector', label: 'Detector' },
  { key: 'telegraph', label: 'Telegraph' },
  { key: 'lockin', label: 'Lock-in' },
]

export default function PhotodetectorNoiseLab({ lesson }) {
  const [mode, setMode] = useState('detector')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        {MODES.map((m) => (
          <button key={m.key} type="button" aria-pressed={mode === m.key} onClick={() => setMode(m.key)} style={pill(mode === m.key)}>{m.label}</button>
        ))}
      </div>

      {mode === 'detector' && <DetectorBench />}
      {mode === 'telegraph' && <TelegraphBench />}
      {mode === 'lockin' && <LockinBench />}
    </div>
  )
}
