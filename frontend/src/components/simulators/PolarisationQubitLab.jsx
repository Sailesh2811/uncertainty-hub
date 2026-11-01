import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  STATES, STATE_KEYS, apply, retarder, through, nameOf, bloch, pbs, deg,
  DETECTORS, DETECTOR_KEYS, darkPerGate, etaTotal, bb84Clicks, lossForQber,
} from '../../lib/qcomm/polarisation.js'
import { triple } from '../chapters/figures/poShared.js'
import { num, sci } from '../chapters/figures/nlShared.js'

/*
 * The polarisation qubit lab: Polarisation Optics and Detectors on two
 * benches.
 *
 * Polarisation: Alice's state goes through a fibre that turns the sphere
 * about S1 by a chosen angle, then one wave plate at a chosen angle, then a
 * polarising beam splitter. The readout names the state reaching the PBS
 * (or gives its Bloch vector) and the transmitted and reflected fractions.
 *
 * Detector: a BB84 link with a chosen photon counter, channel loss and μ,
 * and a 1% misalignment error. The readout is the total transmittance, the
 * dark click probability Y0 per gate, the signal clicks, the gain Q, the
 * QBER and the loss at which the QBER reaches 11%.
 *
 * Every number comes from lib/qcomm/polarisation.js.
 */

const MODES = [['polarisation', 'Polarisation'], ['detector', 'Detector']]
const TURNS = [0, 20, 90]
const PLATES = [['none', 'None'], ['hwp', 'Half wave'], ['qwp', 'Quarter wave']]
const ANGLES = [-45, 0, 22.5, 45]
const LOSSES = [0, 10, 20, 30, 40]
const MUS = [0.1, 0.5]
const ED = 0.01
const SHORT = { pmt: 'PMT', si: 'Si SPAD', ingaas: 'InGaAs SPAD', snspd: 'SNSPD' }
const signed = (a) => `${a < 0 ? '−' : ''}${Math.abs(a)}°`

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
const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }

function Choice({ label, options, value, onChange, disabled = false }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 110 }}>{label}</span>
      {options.map(([k, l]) => (
        <button key={String(k)} type="button" aria-pressed={value === k} disabled={disabled}
          onClick={() => onChange(k)} style={pill(value === k)}>{l}</button>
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

function PolarisationBench() {
  const [input, setInput] = useState('H')
  const [turn, setTurn] = useState(0)
  const [plate, setPlate] = useState('hwp')
  const [angle, setAngle] = useState(22.5)
  const afterFibre = apply(retarder(deg(turn)), STATES[input])
  const out = plate === 'none' ? afterFibre : through(afterFibre, [{ type: plate, angle }])
  const named = nameOf(out)
  const split = pbs(out)
  const state = named ? `|${named}⟩` : triple(bloch(out))
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Alice sends" options={STATE_KEYS.map((k) => [k, k])} value={input} onChange={setInput} />
      <Choice label="Fibre turn" options={TURNS.map((t) => [t, `${t}°`])} value={turn} onChange={setTurn} />
      <Choice label="Wave plate" options={PLATES} value={plate} onChange={setPlate} />
      <Choice label="Fast axis" options={ANGLES.map((a) => [a, signed(a)])} value={angle} onChange={setAngle} disabled={plate === 'none'} />
      <dl style={facts}>
        <Fact id="state" label="State at the PBS">{state}</Fact>
        <Fact id="bloch" label="Bloch (x, y, z)">{triple(bloch(out))}</Fact>
        <Fact id="transmit" label="Transmitted (H)">{num(split.transmit, 3)}</Fact>
        <Fact id="reflect" label="Reflected (V)">{num(split.reflect, 3)}</Fact>
      </dl>
      <SettledReadout text={`${input} through a ${turn}° fibre turn and ${plate === 'none' ? 'no plate' : `a ${plate === 'hwp' ? 'half' : 'quarter'} wave plate at ${angle}°`}: ${state}, transmitted ${num(split.transmit, 3)}.`} />
    </div>
  )
}

function DetectorBench() {
  const [key, setKey] = useState('ingaas')
  const [loss, setLoss] = useState(20)
  const [mu, setMu] = useState(0.5)
  const det = DETECTORS[key]
  const y0 = darkPerGate(det)
  const eta = etaTotal(loss, det.eta)
  const r = bb84Clicks({ mu, eta, y0, ed: ED, ap: det.ap })
  const limit = lossForQber(det, { mu, ed: ED })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Detector" options={DETECTOR_KEYS.map((k) => [k, SHORT[k]])} value={key} onChange={setKey} />
      <Choice label="Channel loss" options={LOSSES.map((l) => [l, `${l} dB`])} value={loss} onChange={setLoss} />
      <Choice label="Mean photons μ" options={MUS.map((m) => [m, String(m)])} value={mu} onChange={setMu} />
      <dl style={facts}>
        <Fact id="eta" label="Total transmittance η">{sci(eta, 2)}</Fact>
        <Fact id="y0" label="Dark clicks per gate">{sci(y0, 2)}</Fact>
        <Fact id="afterpulse" label="Afterpulse probability">{`${num(100 * det.ap, 0)}%`}</Fact>
        <Fact id="signal" label="Signal clicks">{sci(r.signal, 2)}</Fact>
        <Fact id="gain" label="Gain Q">{sci(r.Q, 2)}</Fact>
        <Fact id="qber" label="QBER">{`${num(100 * r.E, 2)}%`}</Fact>
        <Fact id="limit" label="QBER reaches 11% at">{`${num(limit, 1)} dB`}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Misalignment error 1%. Detector values are typical of each technology, not one datasheet.
      </p>
      <SettledReadout text={`${det.name} at ${loss} dB: QBER ${num(100 * r.E, 2)} percent.`} />
    </div>
  )
}

export default function PolarisationQubitLab({ lesson }) {
  const [mode, setMode] = useState('polarisation')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'polarisation' && <PolarisationBench />}
      {mode === 'detector' && <DetectorBench />}
    </div>
  )
}
