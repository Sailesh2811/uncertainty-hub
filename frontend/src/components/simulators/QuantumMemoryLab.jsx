import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  eitTransmission, groupDelayIdeal, windowFwhm, groupVelocity, EIT_EXAMPLE, TAU,
  afcForward, afcBackward, afcEchoTime,
  roundTime, linkSuccess, pairWait, expDecay,
} from '../../lib/qcomm/memories.js'
import { time, micro, num, sci, speed } from '../chapters/figures/qmShared.js'

/*
 * The quantum memory lab: Quantum Memories on three benches.
 *
 * EIT: a rubidium cloud with optical depth 20 in 1 cm. Choose the control
 * Rabi frequency and the ground coherence decay γ21; read the window
 * width, the group delay, the group velocity and the peak transmission.
 *
 * Frequency comb: choose the finesse, the peak optical depth and the tooth
 * spacing; read the forward and backward recall efficiencies and the echo
 * time.
 *
 * Repeater link: choose the elementary link length, the number of modes
 * and the memory lifetime; read the round time, the success probability,
 * the expected wait for two neighbouring links and the share a memory with
 * that lifetime keeps over the wait. η0 = 0.5 and 0.2 dB/km throughout.
 *
 * Every number comes from lib/qcomm/memories.js.
 */

const MODES = [['eit', 'EIT cloud'], ['afc', 'Frequency comb'], ['link', 'Repeater link']]
const X = EIT_EXAMPLE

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

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 120 }}>{label}</span>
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

function EitBench() {
  const [mhz, setMhz] = useState(5)
  const [g21, setG21] = useState(0)
  const omegaC = TAU * mhz * 1e6
  const tg = groupDelayIdeal(X.d, X.gamma, omegaC)
  const peak = eitTransmission(0, X.d, { gamma: X.gamma, gamma21: TAU * g21 * 1e3, omegaC })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Control Ωc / 2π" options={[2, 5, 10].map((v) => [v, `${v} MHz`])} value={mhz} onChange={setMhz} />
      <Choice label="γ21 / 2π" options={[[0, '0'], [10, '10 kHz']]} value={g21} onChange={setG21} />
      <dl style={facts}>
        <Fact id="window" label="Window width">{sci(windowFwhm(X.d, X.gamma, omegaC) / TAU / 1e6, 2)} MHz</Fact>
        <Fact id="delay" label="Group delay">{micro(tg)}</Fact>
        <Fact id="speed" label="Group velocity">{speed(groupVelocity(X.L, tg))}</Fact>
        <Fact id="peak" label="Peak transmission">{num(peak, 2)}</Fact>
      </dl>
      <SettledReadout text={`Control 2π × ${mhz} MHz: delay ${micro(tg)}, peak transmission ${num(peak, 2)}.`} />
    </div>
  )
}

function AfcBench() {
  const [F, setF] = useState(4)
  const [d, setD] = useState(8)
  const [spacing, setSpacing] = useState(1000)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Finesse" options={[2, 4, 10].map((v) => [v, `F = ${v}`])} value={F} onChange={setF} />
      <Choice label="Optical depth" options={[4, 8, 20].map((v) => [v, `d = ${v}`])} value={d} onChange={setD} />
      <Choice label="Tooth spacing" options={[[1000, '1 MHz'], [200, '200 kHz']]} value={spacing} onChange={setSpacing} />
      <dl style={facts}>
        <Fact id="forward" label="Forward recall">{num(afcForward(d, F), 3)}</Fact>
        <Fact id="backward" label="Backward recall">{num(afcBackward(d, F), 3)}</Fact>
        <Fact id="echo" label="Echo time">{time(afcEchoTime(spacing * 1e3))}</Fact>
      </dl>
      <SettledReadout text={`F = ${F}, d = ${d}: forward ${num(afcForward(d, F), 3)}, backward ${num(afcBackward(d, F), 3)}.`} />
    </div>
  )
}

function LinkBench() {
  const [L, setL] = useState(100)
  const [M, setM] = useState(1)
  const [tau, setTau] = useState(100)
  const wait = pairWait(L, 0.5, M)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Link length" options={[50, 100, 200].map((v) => [v, `${v} km`])} value={L} onChange={setL} />
      <Choice label="Modes" options={[1, 10, 100].map((v) => [v, String(v)])} value={M} onChange={setM} />
      <Choice label="Memory lifetime" options={[1, 10, 100].map((v) => [v, `${v} ms`])} value={tau} onChange={setTau} />
      <dl style={facts}>
        <Fact id="round" label="One round L0/c">{time(roundTime(L))}</Fact>
        <Fact id="p" label="Success per mode p">{num(linkSuccess(L, 0.5), 4)}</Fact>
        <Fact id="wait" label="Both links herald">{time(wait)}</Fact>
        <Fact id="kept" label="Kept by the memory">{num(expDecay(wait, tau * 1e-3), 2)}</Fact>
      </dl>
      <SettledReadout text={`${L} km, ${M} modes: wait ${time(wait)}, memory keeps ${num(expDecay(wait, tau * 1e-3), 2)}.`} />
    </div>
  )
}

export default function QuantumMemoryLab({ lesson }) {
  const [mode, setMode] = useState('eit')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'eit' && <EitBench />}
      {mode === 'afc' && <AfcBench />}
      {mode === 'link' && <LinkBench />}
    </div>
  )
}
