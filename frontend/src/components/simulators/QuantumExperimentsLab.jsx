import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import ExPlot from '../chapters/figures/ExPlot.jsx'
import {
  METALS, H, photoReadings, fitPlanck,
  fhReadings, fhPeaks, fitFranckHertz, HG_EXCITATION_EV, FH_UMAX,
  balmerReadings, fitRydberg, RH,
  comptonReadings, fitCompton, LAMBDA_C_PM, MO_KALPHA_PM,
  SEMICONDUCTORS, taucReadings, fitTauc,
  zScore, zText, withError, toCsv,
} from '../../lib/lab/quantumExperiments.js'

/*
 * The quantum experiments lab: the five benches of Experiments That Show
 * Quantum Nature (QTM 06, Quantum Technology Lab 1).
 *
 * Each bench works like a lab session: choose the apparatus, take a run of
 * readings (seeded, so a run can be repeated exactly, and a new seed is a
 * new run), read the table, see the plot and the fitted line, and compare
 * the fitted constant with the accepted value in standard errors. The
 * readings can be copied as CSV for a lab record.
 *
 * Every number comes from lib/lab/quantumExperiments.js.
 */

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
    fontSize: 13,
    cursor: 'pointer',
  }
}

const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const cell = { padding: '3px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 110 }}>{label}</span>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} style={pill(o.value === value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* The readings as a table, with the same readings as CSV underneath. */
function Readings({ title, headers, rows, csvRows }) {
  const [status, setStatus] = useState('')
  const csv = toCsv(headers, csvRows ?? rows)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(csv)
      setStatus('Copied the readings as CSV.')
    } catch {
      setStatus('Copying is not allowed here. Select the CSV text below instead.')
    }
  }
  return (
    <div style={panel}>
      <div style={{ maxHeight: 260, overflow: 'auto', border: '1px solid var(--border)', borderRadius: 4 }}>
        <table aria-label={title} style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)', position: 'sticky', top: 0, background: 'var(--surface-soft)' }}>
              {headers.map((h) => <th key={h} scope="col" style={cell}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} style={{ borderTop: '1px solid var(--border)' }}>
                {r.map((v, j) => <td key={j} style={cell}>{v}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={row}>
        <button type="button" className="btn-secondary btn-sm" onClick={copy}>Copy readings as CSV</button>
        <span role="status" aria-live="polite" style={{ fontSize: 12, color: 'var(--text-muted)' }}>{status}</span>
      </div>
      <details>
        <summary style={{ fontSize: 13, cursor: 'pointer' }}>Show the CSV text</summary>
        <pre data-csv style={{ margin: '8px 0 0', padding: 8, fontSize: 12, background: 'var(--surface-soft)', border: '1px solid var(--border)', borderRadius: 4, overflowX: 'auto' }}>{csv}</pre>
      </details>
    </div>
  )
}

/* Accepted value and z, the same two facts on every bench. */
function Verdict({ accepted, value, se }) {
  const z = zScore(value, se, accepted.value)
  return (
    <>
      <Fact label="Accepted">{accepted.text}</Fact>
      <Fact label="z, in standard errors">{zText(z)}</Fact>
    </>
  )
}

const f3 = (v) => v.toFixed(3)

function PhotoBench({ seed }) {
  const [metal, setMetal] = useState('cs')
  const readings = photoReadings({ metal, seed })
  const r = fitPlanck(readings)
  const rows = readings.map((x) => [x.lambdaNm.toFixed(1), (x.fHz / 1e14).toFixed(3), x.vs == null ? 'no current' : f3(x.vs)])
  const csvRows = readings.map((x) => [x.lambdaNm, (x.fHz / 1e14).toFixed(4), x.vs])
  const pts = readings.filter((x) => x.vs != null).map((x) => ({ x: x.fHz / 1e14, y: x.vs }))
  return (
    <>
      <Choice label="Cathode" options={Object.entries(METALS).map(([value, m]) => ({ value, label: m.label }))} value={metal} onChange={setMetal} />
      <ExPlot label="Stopping voltage against frequency, with the fitted line." points={pts}
        line={r ? { slope: r.fit.slope * 1e14, intercept: r.fit.intercept } : null}
        x0={4} x1={9} y0={-0.2} y1={1.6} xTicks={[4, 5, 6, 7, 8, 9]} yTicks={[0, 0.5, 1, 1.5]}
        xLabel="f, 10¹⁴ Hz" yLabel="Vs, V" fmtY={(v) => v.toFixed(1)} rem={24} />
      <Readings title="Photoelectric readings" headers={['λ (nm)', 'f (10¹⁴ Hz)', 'Vs (V)']} rows={rows} csvRows={csvRows} />
      {r ? (
        <dl style={facts}>
          <Fact label="Lines with photocurrent">{r.points} of 5</Fact>
          <Fact label="Planck constant h">{withError(r.h, r.hSe, { exp: -34, unit: 'J s' })}</Fact>
          <Fact label="Work function φ">{withError(r.phi, r.phiSe, { unit: 'eV' })}</Fact>
          <Verdict accepted={{ value: H, text: '6.626 × 10⁻³⁴ J s' }} value={r.h} se={r.hSe} />
        </dl>
      ) : (
        <p style={{ margin: 0, fontSize: 13 }} data-no-fit>
          No line gives a photocurrent: every photon is below {METALS[metal].label.toLowerCase()}&apos;s work function of {METALS[metal].phi.toFixed(2)} eV, so there is nothing to fit.
        </p>
      )}
      <SettledReadout text={r ? `${METALS[metal].label}, seed ${seed}: h ${withError(r.h, r.hSe, { exp: -34, unit: 'J s' })}.` : `${METALS[metal].label}: no photocurrent.`} />
    </>
  )
}

function FranckHertzBench({ seed }) {
  const readings = fhReadings({ seed })
  const peaks = fhPeaks(readings)
  const r = fitFranckHertz(peaks)
  return (
    <>
      <ExPlot label="Collector current against accelerating voltage, with the maxima found." points={readings.map((p) => ({ x: p.U, y: p.I }))}
        x0={0} x1={FH_UMAX} y0={0} y1={110} xTicks={[0, 5, 10, 15, 20, 25, 30]} yTicks={[0, 50, 100]} xLabel="U, V" yLabel="I, nA" rem={24}>
        {(s) => peaks.map((p) => <path key={p} d={`M${s.sx(p).toFixed(1)} ${s.top + 6} l-3 -5 l6 0 z`} fill="var(--ch-accent)" />)}
      </ExPlot>
      <Readings title="Franck-Hertz readings" headers={['U (V)', 'I (nA)']} rows={readings.map((p) => [p.U.toFixed(1), p.I.toFixed(2)])} csvRows={readings.map((p) => [p.U, p.I])} />
      {r && (
        <dl style={facts}>
          <Fact label="Maxima found (V)">{peaks.map((p) => p.toFixed(2)).join(', ')}</Fact>
          <Fact label="Spacing E₁">{withError(r.e1, r.e1Se, { digits: 3, unit: 'eV' })}</Fact>
          <Fact label="Line the atoms emit">{r.lineNm.toFixed(1)} nm</Fact>
          <Verdict accepted={{ value: HG_EXCITATION_EV, text: '4.886 eV' }} value={r.e1} se={r.e1Se} />
        </dl>
      )}
      <SettledReadout text={r ? `Seed ${seed}: ${peaks.length} maxima, spacing ${withError(r.e1, r.e1Se, { digits: 3, unit: 'eV' })}.` : 'Too few maxima to fit.'} />
    </>
  )
}

const NAMES = { 3: 'Hα', 4: 'Hβ', 5: 'Hγ', 6: 'Hδ' }

function BalmerBench({ seed }) {
  const [lines, setLines] = useState(600)
  const readings = balmerReadings({ linesPerMm: lines, seed })
  const r = fitRydberg(readings)
  const pts = readings.map((x) => ({ x: 0.25 - 1 / (x.n * x.n), y: 1e3 / x.lambdaNm }))
  return (
    <>
      <Choice label="Grating" options={[300, 600, 1200].map((v) => ({ value: v, label: `${v} per mm` }))} value={lines} onChange={setLines} />
      <ExPlot label="One over wavelength against one quarter minus one over n squared, with the fitted line." points={pts}
        line={{ slope: r.fit.slope / 1e6, intercept: r.fit.intercept / 1e6 }} x0={0} x1={0.25} y0={0} y1={3}
        xTicks={[0, 0.05, 0.1, 0.15, 0.2, 0.25]} yTicks={[0, 1, 2, 3]} xLabel="1/4 − 1/n²" yLabel="1/λ, per µm" fmtX={(v) => v.toFixed(2)} rem={24} />
      <Readings title="Balmer readings" headers={['line', 'n', 'θ (°)', 'λ (nm)', '1/λ (per µm)']}
        rows={readings.map((x) => [NAMES[x.n], x.n, x.theta.toFixed(2), x.lambdaNm.toFixed(2), (1e3 / x.lambdaNm).toFixed(4)])}
        csvRows={readings.map((x) => [NAMES[x.n], x.n, x.theta, x.lambdaNm.toFixed(3), (1e3 / x.lambdaNm).toFixed(5)])} />
      <dl style={facts}>
        <Fact label="Rydberg constant R">{withError(r.r, r.rSe, { exp: 7, digits: 4, unit: 'per m' })}</Fact>
        <Fact label="Intercept">{(r.fit.intercept / 1e6).toFixed(3)} ± {(r.fit.interceptSe / 1e6).toFixed(3)} per µm</Fact>
        <Verdict accepted={{ value: RH, text: '1.0968 × 10⁷ per m' }} value={r.r} se={r.rSe} />
      </dl>
      <SettledReadout text={`${lines} lines per mm, seed ${seed}: R ${withError(r.r, r.rSe, { exp: 7, digits: 4, unit: 'per m' })}.`} />
    </>
  )
}

function ComptonBench({ seed }) {
  const readings = comptonReadings({ seed })
  const r = fitCompton(readings)
  const x = (deg) => 1 - Math.cos((deg * Math.PI) / 180)
  return (
    <>
      <ExPlot label="Compton shift against one minus cos theta, with the fitted line." points={readings.map((p) => ({ x: x(p.deg), y: p.lambdaPm - MO_KALPHA_PM }))}
        line={r.fit} x0={0} x1={2} y0={0} y1={5.2} xTicks={[0, 0.5, 1, 1.5, 2]} yTicks={[0, 1, 2, 3, 4, 5]}
        xLabel="1 − cos θ" yLabel="shift, pm" fmtX={(v) => v.toFixed(1)} rem={24} />
      <Readings title="Compton readings" headers={['θ (°)', 'λ′ (pm)', 'shift (pm)', '1 − cos θ']}
        rows={readings.map((p) => [p.deg, p.lambdaPm.toFixed(2), (p.lambdaPm - MO_KALPHA_PM).toFixed(2), x(p.deg).toFixed(3)])}
        csvRows={readings.map((p) => [p.deg, p.lambdaPm, (p.lambdaPm - MO_KALPHA_PM).toFixed(2), x(p.deg).toFixed(4)])} />
      <dl style={facts}>
        <Fact label="Source">Mo Kα, {MO_KALPHA_PM} pm</Fact>
        <Fact label="Compton wavelength h/mₑc">{withError(r.lambdaC, r.lambdaCSe, { digits: 3, unit: 'pm' })}</Fact>
        <Fact label="Planck constant h">{withError(r.h, r.hSe, { exp: -34, unit: 'J s' })}</Fact>
        <Verdict accepted={{ value: LAMBDA_C_PM, text: '2.426 pm' }} value={r.lambdaC} se={r.lambdaCSe} />
      </dl>
      <SettledReadout text={`Seed ${seed}: Compton wavelength ${withError(r.lambdaC, r.lambdaCSe, { digits: 3, unit: 'pm' })}.`} />
    </>
  )
}

function GapBench({ seed }) {
  const [material, setMaterial] = useState('gaas')
  const readings = taucReadings({ material, seed })
  const r = fitTauc(readings)
  const m = SEMICONDUCTORS[material]
  return (
    <>
      <Choice label="Semiconductor" options={Object.entries(SEMICONDUCTORS).map(([value, s]) => ({ value, label: s.label }))} value={material} onChange={setMaterial} />
      <ExPlot label="Tauc plot: alpha E squared against photon energy, with the fitted line extended to the axis." points={readings.map((p) => ({ x: p.ev, y: p.y }))}
        line={r.fit} extend={[r.eg, 1.8]} x0={1.2} x1={1.8} y0={0} y1={11} xTicks={[1.2, 1.4, 1.6, 1.8]} yTicks={[0, 5, 10]}
        xLabel="E, eV" yLabel="(αE)²" fmtX={(v) => v.toFixed(1)} rem={24} />
      <Readings title="Absorption readings" headers={['E (eV)', 'α (10⁴ per cm)', '(αE)²']}
        rows={readings.map((p) => [p.ev.toFixed(2), p.alpha.toFixed(3), p.y.toFixed(3)])}
        csvRows={readings.map((p) => [p.ev, p.alpha, p.y.toFixed(4)])} />
      <dl style={facts}>
        <Fact label="Readings in the fit">{r.points}</Fact>
        <Fact label="Band gap Eg">{withError(r.eg, r.egSe, { digits: 3, unit: 'eV' })}</Fact>
        <Fact label="Absorption edge">{r.edgeNm.toFixed(0)} nm</Fact>
        <Verdict accepted={{ value: m.eg, text: `${m.eg.toFixed(3)} eV` }} value={r.eg} se={r.egSe} />
      </dl>
      <SettledReadout text={`${m.label}, seed ${seed}: band gap ${withError(r.eg, r.egSe, { digits: 3, unit: 'eV' })}.`} />
    </>
  )
}

const BENCHES = [
  { key: 'photo', label: 'Photoelectric', Bench: PhotoBench },
  { key: 'fh', label: 'Franck-Hertz', Bench: FranckHertzBench },
  { key: 'balmer', label: 'Balmer', Bench: BalmerBench },
  { key: 'compton', label: 'Compton', Bench: ComptonBench },
  { key: 'gap', label: 'Band gap', Bench: GapBench },
]

export default function QuantumExperimentsLab({ lesson }) {
  const [bench, setBench] = useState('photo')
  const [seed, setSeed] = useState(1)
  const { Bench } = BENCHES.find((b) => b.key === bench)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then take the readings and read the fit." />

      <Choice label="Bench" options={BENCHES.map((b) => ({ value: b.key, label: b.label }))} value={bench} onChange={setBench} />

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <div style={row}>
          <span className="section-eyebrow" style={{ minWidth: 110 }}>Run</span>
          <span className="font-mono" aria-live="polite">seed {seed}</span>
          <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New seed</button>
          <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
        </div>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          A seed fixes the noise in a run, so the same seed gives the same readings. A new seed is a new run of the same experiment.
        </p>
        <Bench seed={seed} />
      </div>
    </div>
  )
}
