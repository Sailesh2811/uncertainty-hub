import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  curieX, curieM, meanFieldM, CURIE_T, hallVoltage, hallCoefficient, volts, MR_PRESETS, magnetoresistance,
  VERDET, isolatorLength, isolator, hubbardDimer, HALL_SAMPLES,
} from '../../lib/materials/magnetism.js'
import { num, sci, whole } from '../chapters/figures/nlShared.js'

/*
 * The magnetotransport lab: Correlated Systems and Magnetism on five benches.
 *
 * Magnetisation: free spins one half, M/Ms = tanh(μB B/kT), or a mean-field
 * ferromagnet (iron, cobalt, nickel, gadolinium) at a chosen temperature.
 * Hall bar: a copper film or a silicon plate, electrons or holes, VH.
 * Magnetoresistance: one band, compensated, or half as many holes.
 * Faraday isolator: TGG at two wavelengths, rod length for 45°, isolation.
 * Hubbard dimer: two electrons on two sites, t = 1 eV, J against 4t²/U.
 *
 * Every number comes from lib/materials/magnetism.js.
 */

const BENCHES = [['mag', 'Magnetisation'], ['hall', 'Hall bar'], ['mr', 'Magnetoresistance'], ['faraday', 'Faraday isolator'], ['hubbard', 'Hubbard dimer']]
const PARA_T = [[1, '1 K'], [2, '2 K'], [4, '4 K'], [300, '300 K']]
const FERRO_T = [[4, '4 K'], [300, '300 K'], [600, '600 K'], [1000, '1,000 K']]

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
      <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere', color: 'var(--signal)' }} data-fact={id}>{children}</dd>
    </div>
  )
}

function Slider({ label, value, min, max, step, onChange, digits = 1, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 96 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={`${num(value, digits)}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 60, textAlign: 'right' }}>{num(value, digits)}{unit}</span>
    </label>
  )
}

function MagBench() {
  const [kind, setKind] = useState('para')
  const [B, setB] = useState(1)
  const [T, setT] = useState(300)
  const [metal, setMetal] = useState('Fe')
  const [Tf, setTf] = useState(300)
  const Tc = CURIE_T[metal].Tc
  const m = meanFieldM(Tf, Tc)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Magnet" options={[['para', 'Paramagnet'], ['ferro', 'Ferromagnet']]} value={kind} onChange={setKind} />
      {kind === 'para' ? (
        <>
          <Slider label="Field B" value={B} min={0} max={10} step={0.5} onChange={setB} unit=" T" />
          <Choice label="Temperature" options={PARA_T} value={T} onChange={setT} />
          <dl style={facts}>
            <Fact id="x" label="μB B / kT">{num(curieX(B, T), 4)}</Fact>
            <Fact id="m" label="M / Ms">{num(curieM(B, T), 4)}</Fact>
          </dl>
          <SettledReadout text={`${B} tesla at ${T} kelvin: M over Ms is ${num(curieM(B, T), 4)}.`} />
        </>
      ) : (
        <>
          <Choice label="Material" options={Object.keys(CURIE_T).map((k) => [k, CURIE_T[k].name])} value={metal} onChange={setMetal} />
          <Choice label="Temperature" options={FERRO_T} value={Tf} onChange={setTf} />
          <dl style={facts}>
            <Fact id="tc" label="Curie temperature (K)">{whole(Tc)}</Fact>
            <Fact id="ratio" label="T / Tc">{num(Tf / Tc, 3)}</Fact>
            <Fact id="mf" label="Spontaneous m">{num(m, 4)}</Fact>
          </dl>
          <SettledReadout text={`${CURIE_T[metal].name} at ${Tf} kelvin: m is ${num(m, 4)}.`} />
        </>
      )}
    </div>
  )
}

function HallBench() {
  const [key, setKey] = useState('cu')
  const [sign, setSign] = useState(-1)
  const [B, setB] = useState(1)
  const smp = HALL_SAMPLES[key]
  const V = hallVoltage({ I: smp.I, B, n: smp.n, t: smp.t, sign })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Sample" options={Object.entries(HALL_SAMPLES).map(([k, v]) => [k, v.label])} value={key} onChange={setKey} />
      <Choice label="Carriers" options={[[-1, 'Electrons'], [1, 'Holes']]} value={sign} onChange={setSign} />
      <Slider label="Field B" value={B} min={0} max={1} step={0.1} onChange={setB} unit=" T" />
      <dl style={facts}>
        <Fact id="sample" label="Sample">{smp.note}</Fact>
        <Fact id="rh" label="Hall coefficient (m³/C)">{sci(hallCoefficient(smp.n, sign), 2)}</Fact>
        <Fact id="vh" label="Hall voltage VH">{volts(V)}</Fact>
      </dl>
      <SettledReadout text={`${smp.label} at ${num(B, 1)} tesla: Hall voltage ${volts(V)}.`} />
    </div>
  )
}

function MrBench() {
  const [key, setKey] = useState('single')
  const [B, setB] = useState(1)
  const mr = magnetoresistance(MR_PRESETS[key].bands, B)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Carriers" options={Object.entries(MR_PRESETS).map(([k, v]) => [k, v.label])} value={key} onChange={setKey} />
      <Slider label="Field B" value={B} min={0} max={5} step={0.5} onChange={setB} unit=" T" />
      <dl style={facts}>
        <Fact id="mr" label="Magnetoresistance">{`${num(mr * 100, 1)}%`}</Fact>
        <Fact id="mu" label="Mobility (m²/(V s))">1</Fact>
      </dl>
      <SettledReadout text={`${MR_PRESETS[key].label} at ${num(B, 1)} tesla: magnetoresistance ${num(mr * 100, 1)} percent.`} />
    </div>
  )
}

function FaradayBench() {
  const [key, setKey] = useState('tgg1064')
  const [B, setB] = useState(1)
  const [delta, setDelta] = useState(1)
  const V = VERDET[key].V
  const iso = isolator(delta)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Rotator" options={Object.entries(VERDET).map(([k, v]) => [k, v.label])} value={key} onChange={setKey} />
      <Choice label="Field" options={[[0.5, '0.5 T'], [1, '1 T']]} value={B} onChange={setB} />
      <Slider label="Error δ" value={delta} min={0} max={5} step={0.5} onChange={setDelta} unit="°" />
      <dl style={facts}>
        <Fact id="verdet" label="Verdet |V| (rad/(T m))">{V}</Fact>
        <Fact id="length" label="Length for 45° (mm)">{num(isolatorLength(V, B) * 1e3, 1)}</Fact>
        <Fact id="forward" label="Forward through">{`${num(iso.forward * 100, 2)}%`}</Fact>
        <Fact id="isolation" label="Isolation">{Number.isFinite(iso.isolationDb) ? `${num(iso.isolationDb, 1)} dB` : 'unlimited'}</Fact>
      </dl>
      <SettledReadout text={`${VERDET[key].label} in ${B} tesla: ${num(isolatorLength(V, B) * 1e3, 1)} millimetres for 45 degrees.`} />
    </div>
  )
}

function HubbardBench() {
  const [U, setU] = useState(0)
  const d = hubbardDimer(1, U)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="U / t" value={U} min={0} max={20} step={1} onChange={setU} digits={0} />
      <dl style={facts}>
        <Fact id="singlet" label="Lowest singlet (eV)">{num(d.singlet, 3)}</Fact>
        <Fact id="j" label="Exchange J (eV)">{num(d.J, 3)}</Fact>
        <Fact id="jlimit" label="4t²/U (eV)">{U === 0 ? 'no limit' : num(d.Jlimit, 3)}</Fact>
        <Fact id="double" label="Both on one site">{num(d.double, 3)}</Fact>
      </dl>
      <SettledReadout text={`U over t of ${U}: exchange ${num(d.J, 3)} electronvolts.`} />
    </div>
  )
}

export default function MagnetotransportLab({ lesson }) {
  const [bench, setBench] = useState('mag')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={BENCHES} value={bench} onChange={setBench} />
      {bench === 'mag' && <MagBench />}
      {bench === 'hall' && <HallBench />}
      {bench === 'mr' && <MrBench />}
      {bench === 'faraday' && <FaradayBench />}
      {bench === 'hubbard' && <HubbardBench />}
    </div>
  )
}
