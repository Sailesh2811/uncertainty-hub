import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  simulateB92, simulateCOW, simulateDPS, fibre, usdThreshold, rateAt, reach, PROTOCOLS,
} from '../../lib/qcomm/protocols.js'
import {
  LAB, ANGLES, B92_DISTANCES, ATTACKS, RATE_DISTANCES, pct, whole, rateText,
} from '../chapters/figures/bcdShared.js'

/*
 * The QKD protocols lab: B92, COW and DPS on four benches.
 *
 * B92: 10,000 single photons at angle θ over a fibre of the chosen length,
 * with an ideal detector. With Eve on, she does unambiguous discrimination
 * next to Alice and resends over a lossless line; the verdict compares her
 * delivered photons with the number Bob expects from the fibre.
 *
 * COW: 300,000 slots at μ = 0.5 and total transmittance 0.2. Eve reads the
 * arrival time on a fraction of slots and resends fresh pulses; the data
 * line QBER barely moves while the monitoring visibility falls.
 *
 * DPS: 200,000 pulses at μ = 0.2 and transmittance 0.1, with intercept and
 * resend on a fraction of Bob's detections.
 *
 * Rates: the four key rates at a chosen distance on the GYS link, with the
 * attacks each bound covers.
 *
 * Every number comes from lib/qcomm/protocols.js with the settings in
 * figures/bcdShared.js.
 */

const MODES = [['b92', 'B92'], ['cow', 'COW'], ['dps', 'DPS'], ['rates', 'Rates']]
const ATTACK_LABEL = (a) => (a === 0 ? 'None' : a === 1 ? 'All' : `${a * 100}%`)
const KEYS = ['bb84', 'dps', 'cow', 'b92']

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

function B92Bench() {
  const [theta, setTheta] = useState(45)
  const [L, setL] = useState(20)
  const [eve, setEve] = useState(false)
  const { n, ed, seed } = LAB.b92
  const run = useMemo(() => simulateB92({ n, thetaDeg: theta, eta: fibre(L), ed, eve, seed }), [n, theta, L, ed, eve, seed])
  const expected = n * fibre(L)
  let verdict = 'no Eve'
  if (eve) verdict = run.received < expected ? 'caught by the count' : 'invisible'
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Angle" options={ANGLES.map((a) => [a, `${a}°`])} value={theta} onChange={setTheta} />
      <Choice label="Distance" options={B92_DISTANCES.map((d) => [d, `${d} km`])} value={L} onChange={setL} />
      <Choice label="Eve" options={[[false, 'Off'], [true, 'USD attack']]} value={eve} onChange={setEve} />
      <dl style={facts}>
        <Fact id="expected" label="Bob expects">{whole(expected)}</Fact>
        <Fact id="received" label="Received">{whole(run.received)}</Fact>
        <Fact id="conclusive" label="Conclusive">{whole(run.conclusive)}</Fact>
        <Fact id="qber" label="QBER">{pct(run.qber, 1)}</Fact>
        <Fact id="eve-knows" label="Bits Eve knows">{whole(run.eveKnows)}</Fact>
        <Fact id="threshold" label="USD hides beyond">{usdThreshold(theta).km.toFixed(1)} km</Fact>
        <Fact id="verdict" label="Verdict">{verdict}</Fact>
      </dl>
      <SettledReadout text={`B92 at ${theta} degrees over ${L} km: ${run.conclusive} conclusive results, QBER ${pct(run.qber, 1)}, ${verdict}.`} />
    </div>
  )
}

function CowBench() {
  const [attack, setAttack] = useState(0)
  const run = useMemo(() => simulateCOW({ ...LAB.cow, attack }), [attack])
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Eve reads" options={ATTACKS.map((a) => [a, ATTACK_LABEL(a)])} value={attack} onChange={setAttack} />
      <dl style={facts}>
        <Fact id="cow-clicks" label="Data clicks">{whole(run.dataClicks)}</Fact>
        <Fact id="cow-qber" label="Data QBER">{pct(run.qber, 2)}</Fact>
        <Fact id="dm1" label="DM1 clicks">{whole(run.dm1)}</Fact>
        <Fact id="dm2" label="DM2 clicks">{whole(run.dm2)}</Fact>
        <Fact id="visibility" label="Visibility">{run.visibility.toFixed(3)}</Fact>
      </dl>
      <SettledReadout text={`COW with Eve on ${ATTACK_LABEL(attack)}: data QBER ${pct(run.qber, 2)}, visibility ${run.visibility.toFixed(3)}.`} />
    </div>
  )
}

function DpsBench() {
  const [attack, setAttack] = useState(0)
  const run = useMemo(() => simulateDPS({ ...LAB.dps, attack }), [attack])
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Eve attacks" options={[0, 0.5, 1].map((a) => [a, ATTACK_LABEL(a)])} value={attack} onChange={setAttack} />
      <dl style={facts}>
        <Fact id="dps-clicks" label="Clicks, all kept">{whole(run.clicks)}</Fact>
        <Fact id="dps-errors" label="Errors">{whole(run.errors)}</Fact>
        <Fact id="dps-qber" label="QBER">{pct(run.qber, 2)}</Fact>
      </dl>
      <SettledReadout text={`DPS with Eve on ${ATTACK_LABEL(attack)}: QBER ${pct(run.qber, 2)}.`} />
    </div>
  )
}

function RatesBench() {
  const [L, setL] = useState(50)
  const reaches = useMemo(() => Object.fromEntries(KEYS.map((k) => [k, reach(k)])), [])
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Distance" options={RATE_DISTANCES.map((d) => [d, `${d} km`])} value={L} onChange={setL} />
      <dl style={facts}>
        {KEYS.map((k) => (
          <Fact key={k} id={`rate-${k}`} label={`${PROTOCOLS[k].name} (${PROTOCOLS[k].attacks})`}>{rateText(rateAt(k, L).rate)}</Fact>
        ))}
        {KEYS.map((k) => (
          <Fact key={`r-${k}`} id={`reach-${k}`} label={`${PROTOCOLS[k].name} reach`}>{reaches[k].toFixed(0)} km</Fact>
        ))}
      </dl>
      <SettledReadout text={`At ${L} km: ${KEYS.map((k) => `${PROTOCOLS[k].name} ${rateText(rateAt(k, L).rate)}`).join(', ')}.`} />
    </div>
  )
}

export default function QkdProtocolsLab({ lesson }) {
  const [mode, setMode] = useState('b92')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'b92' && <B92Bench />}
      {mode === 'cow' && <CowBench />}
      {mode === 'dps' && <DpsBench />}
      {mode === 'rates' && <RatesBench />}
    </div>
  )
}
