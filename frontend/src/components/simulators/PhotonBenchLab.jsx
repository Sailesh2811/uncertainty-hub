import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  heraldingCounts, grangierCounts, homScan, dipWidthUm, bellTest, tomographyRun, qrngRun, bb84Run,
} from '../../lib/lab/photons.js'
import { PUMPS, FILTERS_NM, MISMATCH, VISIBILITIES, ACCIDENTALS, num, sci, whole, pct, pm } from '../chapters/figures/pbxShared.js'

/*
 * The photon bench: Single and Entangled Photon Experiments on six benches.
 *
 * Source: pump power; singles, coincidences, the accidental estimate, CAR,
 * the Klyshko efficiencies and pair rate (1 s of counts), and the Grangier
 * gate on a beam splitter (10 s): heralded singles, the three heralded
 * coincidences and α with its error.
 *
 * HOM: filter width and polarisation mismatch; the scan's baseline,
 * minimum, visibility and width against the expected width.
 *
 * Bell: source visibility and accidental rate; S raw and with the
 * accidentals subtracted, each with its error and its distance from 2 in
 * standard errors.
 *
 * Tomography: coincidences per setting and source visibility; fidelity with
 * |Φ+⟩ and the smallest eigenvalue for linear inversion, the closest state
 * and maximum likelihood.
 *
 * QRNG: beam splitter and detector B; P(1), the measured fraction, the
 * min-entropy, the von Neumann output and the Toeplitz length.
 *
 * BB84: Bob's wave plate offset and an intercept and resend attacker;
 * clicks, sifted bits, errors, QBER and the secret bits.
 *
 * A Run choice reseeds every bench, so a second run shows the scatter.
 * Every number comes from lib/lab/photons.js.
 */

const MODES = [['source', 'Source'], ['hom', 'HOM'], ['bell', 'Bell'], ['tomo', 'Tomography'], ['qrng', 'QRNG'], ['bb84', 'BB84']]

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

function SourceBench({ seed }) {
  const [pump, setPump] = useState(10)
  const c = heraldingCounts(pump, { seed })
  const g = grangierCounts(pump, { seed })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={note}>Pairs at 810 nm from a 405 nm pump; window τ = 2 ns; 1 s of counts.</p>
      <Choice label="Pump" options={PUMPS.map((v) => [v, `${v} mW`])} value={pump} onChange={setPump} />
      <dl style={facts}>
        <Fact id="n1" label="Herald singles N1">{whole(c.n1)}</Fact>
        <Fact id="n2" label="Idler singles N2">{whole(c.n2)}</Fact>
        <Fact id="nc" label="Coincidences Nc">{whole(c.nc)}</Fact>
        <Fact id="acc" label="Accidentals N1 N2 τ">{num(c.acc, 1)}</Fact>
        <Fact id="car" label="CAR">{whole(c.car)}</Fact>
        <Fact id="etaH" label="Herald arm efficiency">{num(c.etaH, 3)}</Fact>
        <Fact id="etaI" label="Idler arm efficiency">{num(c.etaI, 3)}</Fact>
        <Fact id="rest" label="Pair rate N1 N2 / Nc">{sci(c.Rest, 2)} /s</Fact>
      </dl>
      <p style={note}>Grangier gate: the idler goes to a 50:50 beam splitter with detectors A and B; 10 s of counts.</p>
      <dl style={facts}>
        <Fact id="nh" label="Heralds">{whole(g.nh)}</Fact>
        <Fact id="nha" label="Herald and A">{whole(g.nha)}</Fact>
        <Fact id="nhb" label="Herald and B">{whole(g.nhb)}</Fact>
        <Fact id="nhab" label="Herald, A and B">{whole(g.nhab)}</Fact>
        <Fact id="alpha" label="α">{g.sigma ? pm(g.alpha, g.sigma, 4) : num(g.alpha, 4)}</Fact>
      </dl>
      <SettledReadout text={`${pump} mW: CAR ${whole(c.car)}, alpha ${num(g.alpha, 4)}.`} />
    </div>
  )
}

function HomBench({ seed }) {
  const [nm, setNm] = useState(3)
  const [theta, setTheta] = useState(0)
  const s = homScan({ dLambda: nm * 1e-9, thetaDeg: theta, seed })
  const dip = s.width && s.visibility > 0.1
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={note}>Two photons from one pair meet on a 50:50 beam splitter; 10 s of coincidences at each of 25 delays.</p>
      <Choice label="Filter" options={FILTERS_NM.map((v) => [v, `${v} nm`])} value={nm} onChange={setNm} />
      <Choice label="Mismatch" options={MISMATCH.map((v) => [v, `${v}°`])} value={theta} onChange={setTheta} />
      <dl style={facts}>
        <Fact id="base" label="Far from the dip">{whole(s.base)}</Fact>
        <Fact id="min" label="At the bottom">{whole(s.min)}</Fact>
        <Fact id="vis" label="Visibility">{num(s.visibility, 3)}</Fact>
        <Fact id="width" label="Measured width">{dip ? `${num(s.width, 1)} µm` : 'no dip'}</Fact>
        <Fact id="expected" label="Expected width">{num(dipWidthUm(nm * 1e-9), 1)} µm</Fact>
      </dl>
      <SettledReadout text={`${nm} nm, ${theta} degrees: visibility ${num(s.visibility, 3)}.`} />
    </div>
  )
}

function BellBench({ seed }) {
  const [V, setV] = useState(0.95)
  const [acc, setAcc] = useState(0)
  const b = bellTest({ V, acc, seed })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={note}>Polarisation-entangled pairs, polarisers at 0°, 45° and 22.5°, 67.5°; 10 s per setting, 16 settings.</p>
      <Choice label="Visibility" options={VISIBILITIES.map((v) => [v, num(v, 2)])} value={V} onChange={setV} />
      <Choice label="Accidentals" options={ACCIDENTALS.map((v) => [v, `${v} /s`])} value={acc} onChange={setAcc} />
      <dl style={facts}>
        <Fact id="sraw" label="S, raw">{pm(b.raw.value, b.raw.sigma)}</Fact>
        <Fact id="nraw" label="Raw S above 2">{num(b.raw.sigmas, 1)} σ</Fact>
        <Fact id="scor" label="S, accidentals subtracted">{pm(b.corrected.value, b.corrected.sigma)}</Fact>
        <Fact id="ncor" label="Subtracted S above 2">{num(b.corrected.sigmas, 1)} σ</Fact>
        <Fact id="e1" label="E(0°, 22.5°), raw">{num(b.raw.E[0], 3)}</Fact>
      </dl>
      <SettledReadout text={`V ${num(V, 2)}, ${acc} accidentals: S ${num(b.raw.value, 3)} raw, ${num(b.corrected.value, 3)} subtracted.`} />
    </div>
  )
}

function TomoBench({ seed }) {
  const [shots, setShots] = useState(200)
  const [V, setV] = useState(0.95)
  const t = tomographyRun({ V, shots, seed })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={note}>Nine settings, from HV and DA and RL on each photon; coincidences in four outcomes per setting.</p>
      <Choice label="Per setting" options={[[50, '50'], [200, '200'], [1000, '1000']]} value={shots} onChange={setShots} />
      <Choice label="Visibility" options={[[0.95, '0.95'], [1, '1.00']]} value={V} onChange={setV} />
      <dl style={facts}>
        <Fact id="ftrue" label="Source fidelity">{num(t.truth.fidelity, 4)}</Fact>
        <Fact id="flin" label="Linear inversion">{num(t.linear.fidelity, 4)}</Fact>
        <Fact id="minlin" label="Its smallest eigenvalue">{num(t.linear.minEigen, 4)}</Fact>
        <Fact id="fclose" label="Closest state">{num(t.closest.fidelity, 4)}</Fact>
        <Fact id="fmle" label="Maximum likelihood">{num(t.mle.fidelity, 4)}</Fact>
      </dl>
      <SettledReadout text={`${shots} per setting: linear ${num(t.linear.fidelity, 4)}, maximum likelihood ${num(t.mle.fidelity, 4)}.`} />
    </div>
  )
}

function QrngBench({ seed }) {
  const [t, setT] = useState(0.5)
  const [etaB, setEtaB] = useState(0.6)
  const q = qrngRun({ t, etaA: 0.6, etaB, seed })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={note}>Single photons on a beam splitter: transmitted is 0, reflected is 1. Detector A has efficiency 0.60; 20,000 raw bits.</p>
      <Choice label="Splitter" options={[[0.5, 't = 0.50'], [0.55, 't = 0.55']]} value={t} onChange={setT} />
      <Choice label="Detector B" options={[[0.6, '0.60'], [0.5, '0.50']]} value={etaB} onChange={setEtaB} />
      <dl style={facts}>
        <Fact id="p" label="P(1)">{num(q.p, 4)}</Fact>
        <Fact id="frac" label="Ones measured">{num(q.fraction, 4)}</Fact>
        <Fact id="hmin" label="Min-entropy per bit">{num(q.hmin, 4)}</Fact>
        <Fact id="vn" label="Von Neumann bits">{whole(q.vnLength)}</Fact>
        <Fact id="vnfrac" label="Their ones">{num(q.vnFraction, 4)}</Fact>
        <Fact id="toep" label="Toeplitz output">{whole(q.toeplitz)}</Fact>
      </dl>
      <SettledReadout text={`P(1) ${num(q.p, 4)}: Toeplitz keeps ${whole(q.toeplitz)} bits.`} />
    </div>
  )
}

function Bb84Bench({ seed }) {
  const [theta, setTheta] = useState(0)
  const [f, setF] = useState(0)
  const r = bb84Run({ thetaDeg: theta, f, seed })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={note}>μ = 0.5, transmittance 0.2 with the detectors, 200,000 pulses, a passive basis choice at Bob.</p>
      <Choice label="Plate offset" options={[0, 2, 5, 10].map((v) => [v, `${v}°`])} value={theta} onChange={setTheta} />
      <Choice label="Attacker" options={[[0, 'None'], [1, 'Intercept and resend']]} value={f} onChange={setF} />
      <dl style={facts}>
        <Fact id="clicks" label="Clicks">{whole(r.clicks)}</Fact>
        <Fact id="sifted" label="Sifted bits">{whole(r.sifted)}</Fact>
        <Fact id="errors" label="Errors">{whole(r.errors)}</Fact>
        <Fact id="qber" label="QBER">{pct(r.qber)}</Fact>
        <Fact id="secret" label="Secret bits">{r.secret > 0 ? whole(r.secret) : 'none'}</Fact>
      </dl>
      <SettledReadout text={`Offset ${theta} degrees: QBER ${pct(r.qber)}.`} />
    </div>
  )
}

export default function PhotonBenchLab({ lesson }) {
  const [mode, setMode] = useState('source')
  const [seed, setSeed] = useState(1)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the counts on the bench." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      <Choice label="Run" options={[[1, 'Run 1'], [2, 'Run 2'], [3, 'Run 3']]} value={seed} onChange={setSeed} />
      {mode === 'source' && <SourceBench seed={seed} />}
      {mode === 'hom' && <HomBench seed={seed} />}
      {mode === 'bell' && <BellBench seed={seed} />}
      {mode === 'tomo' && <TomoBench seed={seed} />}
      {mode === 'qrng' && <QrngBench seed={seed} />}
      {mode === 'bb84' && <Bb84Bench seed={seed} />}
    </div>
  )
}
