import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  PLAN, sidebands, corrected, gainFromDb, calibrate,
  iqPoints, sigmaAt, assignment, bestIntegration, shots,
  benchTrace, welch, lowBandExcess, spectrumSlope, thermalDbmPerHz, johnsonDensityNv,
  driftTrace, allanCurve, crossCorrelate,
} from '../../lib/lab/rf.js'
import { bestAveraging } from '../../lib/toolkit/statisticsNoise.js'
import { num, db, pct } from '../chapters/figures/rfShared.js'

/*
 * The RF bench lab: RF, IQ and Noise Measurements on four benches.
 *
 * Mixer: gain imbalance and phase skew of the mixer, and the gain and phase
 * correction the AWG applies to Q; the wanted tone, the image, and the image
 * rejection. Calibrate jumps to the best point of a 0.01 and 0.5° grid.
 *
 * Readout: integration time and T1 for the bench resonator; the dispersive
 * shift, the separation of the two IQ points, the blob width, the predicted
 * fidelity, 1000 seeded shots of each state and their errors, and the best
 * integration time.
 *
 * Noise: Welch segments, white or white and 1/f noise, and the temperature
 * of a 50 Ω line; the white floor, its scatter, the low band and slope, the
 * thermal floor in dBm/Hz and the Johnson density. Below them the Allan
 * deviation of the drifting frequency trace.
 *
 * Correlation: number of samples; auto-correlation, cross-correlation and its
 * standard error for a signal 20 dB under the noise.
 *
 * Every number comes from lib/lab/rf.js.
 */

const MODES = [['mixer', 'Mixer'], ['readout', 'Readout'], ['noise', 'Noise'], ['corr', 'Correlation']]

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

const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const note = { margin: 0, fontSize: 13, color: 'var(--text-secondary)' }

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 96 }}>{label}</span>
      {options.map(([k, l]) => (
        <button key={String(k)} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={pill(value === k)}>{l}</button>
      ))}
    </div>
  )
}

function Fact({ id, label, children }) {
  return (
    <div>
      <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
      <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere' }} data-fact={id}>{children}</dd>
    </div>
  )
}

function Slider({ label, value, min, max, step, onChange, show }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 120 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={show(value)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 64, textAlign: 'right' }}>{show(value)}</span>
    </label>
  )
}

function MixerBench() {
  const [gDb, setGDb] = useState(0.5)
  const [skew, setSkew] = useState(4)
  const [cg, setCg] = useState(1)
  const [cPhi, setCPhi] = useState(0)
  const g = gainFromDb(gDb)
  const r = corrected(g, skew, cg, cPhi)
  const sb = sidebands(PLAN)
  const calibrateNow = () => {
    const best = calibrate(g, skew)
    setCg(Math.round(best.cg * 100) / 100)
    setCPhi(best.cPhi)
  }
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={note}>LO 5.9 GHz, IF 100 MHz on I and Q, upper sideband wanted. The mixer&apos;s Q path has a gain imbalance and a phase skew; the AWG can scale and shift Q to correct them.</p>
      <Slider label="Gain imbalance" value={gDb} min={0} max={1} step={0.1} onChange={setGDb} show={(v) => `${num(v, 1)} dB`} />
      <Slider label="Phase skew" value={skew} min={0} max={8} step={0.5} onChange={setSkew} show={(v) => `${num(v, 1)}°`} />
      <Slider label="Correction gain" value={cg} min={0.9} max={1.1} step={0.01} onChange={setCg} show={(v) => num(v, 2)} />
      <Slider label="Correction phase" value={cPhi} min={-8} max={8} step={0.5} onChange={setCPhi} show={(v) => `${num(v, 1)}°`} />
      <div style={row}>
        <button type="button" onClick={calibrateNow} style={pill(false)}>Calibrate</button>
        <button type="button" onClick={() => { setCg(1); setCPhi(0) }} style={pill(false)}>No correction</button>
      </div>
      <dl style={facts}>
        <Fact id="wanted" label="Wanted tone">{num(sb.wanted, 3)} GHz</Fact>
        <Fact id="image" label="Image tone">{num(sb.image, 3)} GHz</Fact>
        <Fact id="irr" label="Image rejection">{db(r.irrDb)}</Fact>
        <Fact id="dbc" label="Image level">{Number.isFinite(r.irrDb) ? `${num(-r.irrDb, 1)} dBc` : 'none'}</Fact>
      </dl>
      <SettledReadout text={`Image rejection ${db(r.irrDb)}.`} />
    </div>
  )
}

function ReadoutBench() {
  const [tau, setTau] = useState(1)
  const [t1, setT1] = useState(50)
  const p = iqPoints()
  const a = assignment(tau, { t1Us: t1 })
  const s = shots(tau, { t1Us: t1 })
  const best = bestIntegration({ t1Us: t1 })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={note}>The bench transmon: g = 70 MHz, detuning 1500 MHz, anharmonicity −250 MHz, resonator linewidth κ = 1 MHz. Blob width 0.25 per quadrature after 1 µs. 1000 seeded shots of each state.</p>
      <Slider label="Integration time" value={tau} min={0.25} max={8} step={0.25} onChange={setTau} show={(v) => `${num(v, 2)} µs`} />
      <Choice label="T1" options={[[50, '50 µs'], [200, '200 µs']]} value={t1} onChange={setT1} />
      <dl style={facts}>
        <Fact id="chi" label="Dispersive shift χ">{num(p.chi, 3)} MHz</Fact>
        <Fact id="sep" label="Separation of the points">{num(p.separation, 3)}</Fact>
        <Fact id="sigma" label="Blob width σ">{num(sigmaAt(tau), 3)}</Fact>
        <Fact id="predicted" label="Predicted fidelity">{pct(a.fidelity)}</Fact>
        <Fact id="wrong0" label="State 0 called 1">{s.wrong0} of 1000</Fact>
        <Fact id="wrong1" label="State 1 called 0">{s.wrong1} of 1000</Fact>
        <Fact id="measured" label="Measured fidelity">{pct(s.fidelity)}</Fact>
        <Fact id="best" label="Best integration time">{num(best.tauUs, 2)} µs, {pct(best.fidelity)}</Fact>
      </dl>
      <SettledReadout text={`${num(tau, 2)} microseconds: predicted ${pct(a.fidelity)}, measured ${pct(s.fidelity)}.`} />
    </div>
  )
}

function NoiseBench() {
  const [segs, setSegs] = useState(1)
  const [flick, setFlick] = useState(0)
  const [tK, setTK] = useState(300)
  const w = useMemo(() => welch(benchTrace({ flicker: flick }), segs), [segs, flick])
  const allan = useMemo(() => allanCurve(driftTrace()), [])
  const min = allan.reduce((x, y) => (y.adev < x.adev ? y : x))
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={note}>16,384 seeded samples, one a microsecond, white noise of σ = 1 (expected floor 2), with or without 1/f noise. The spectrum is averaged over the chosen number of segments.</p>
      <Choice label="Segments" options={[[1, '1'], [4, '4'], [16, '16'], [64, '64']]} value={segs} onChange={setSegs} />
      <Choice label="Noise" options={[[0, 'White'], [1, 'White and 1/f']]} value={flick} onChange={setFlick} />
      <dl style={facts}>
        <Fact id="floor" label="White floor">{num(w.mean, 2)}</Fact>
        <Fact id="scatter" label="Scatter of the floor">{num(w.scatter, 2)}</Fact>
        <Fact id="low" label="Below 10 kHz, times the floor">{num(lowBandExcess(w), 2)}</Fact>
        <Fact id="slope" label="Slope, 1 to 10 kHz">{num(spectrumSlope(w, 0.001, 0.01), 2)}</Fact>
      </dl>
      <Choice label="50 Ω line at" options={[[300, '300 K'], [4, '4 K']]} value={tK} onChange={setTK} />
      <dl style={facts}>
        <Fact id="thermal" label="Thermal floor kT">{num(thermalDbmPerHz(tK), 1)} dBm/Hz</Fact>
        <Fact id="johnson" label="Johnson density">{num(johnsonDensityNv(tK), 3)} nV/√Hz</Fact>
      </dl>
      <p style={note}>A frequency read once a second for 4096 s: 1 Hz of white noise on a random walk of 0.02 Hz per second.</p>
      <dl style={facts}>
        <Fact id="adev1" label="Allan deviation at 1 s">{num(allan[0].adev, 3)} Hz</Fact>
        <Fact id="adevmin" label="Smallest Allan deviation">{num(min.adev, 3)} Hz at {min.tau} s</Fact>
        <Fact id="adevlast" label="At 512 s">{num(allan.find((c) => c.tau === 512).adev, 3)} Hz</Fact>
        <Fact id="model" label="Model best averaging time">{num(bestAveraging(1, 0.02), 1)} s</Fact>
      </dl>
      <SettledReadout text={`${segs} segments: floor ${num(w.mean, 2)}, scatter ${num(w.scatter, 2)}.`} />
    </div>
  )
}

function CorrelationBench() {
  const [n, setN] = useState(1000)
  const r = useMemo(() => crossCorrelate({ n }), [n])
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={note}>Two channels share a signal of variance 0.01 under independent noise of variance 1 each: the signal is 20 dB below either channel&apos;s noise.</p>
      <Choice label="Samples" options={[[1000, '1,000'], [10000, '10,000'], [100000, '100,000'], [1000000, '1,000,000']]} value={n} onChange={setN} />
      <dl style={facts}>
        <Fact id="auto" label="Auto-correlation of channel 1">{num(r.auto, 4)}</Fact>
        <Fact id="cross" label="Cross-correlation">{num(r.cross, 4)}</Fact>
        <Fact id="stderr" label="Standard error">{num(r.stderr, 4)}</Fact>
        <Fact id="ratio" label="Cross over its error">{num(r.cross / r.stderr, 1)}</Fact>
      </dl>
      <SettledReadout text={`${n} samples: cross-correlation ${num(r.cross, 4)} plus or minus ${num(r.stderr, 4)}.`} />
    </div>
  )
}

export default function RfBenchLab({ lesson }) {
  const [mode, setMode] = useState('mixer')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers on the bench." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'mixer' && <MixerBench />}
      {mode === 'readout' && <ReadoutBench />}
      {mode === 'noise' && <NoiseBench />}
      {mode === 'corr' && <CorrelationBench />}
    </div>
  )
}
