import { useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import CircuitRenderer from '../CircuitRenderer'
import MathText from '../MathText.jsx'
import { stateLatex } from '../../lib/quantum/stateLatex.js'
import { fidelity, normalizeGlobalPhase, sourceState, teleportOnce, teleportOps } from '../../lib/quantum/teleportation.js'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

// A generic state on purpose: |+i> is an eigenstate of XZ, so with it as the
// default the correction would appear to do nothing on half the outcomes.
const DEFAULT_THETA = 1.25
const DEFAULT_PHI = 1.05

// Teleportation, run the way the lesson describes it.
//
// The old lab used the deferred-measurement form: CNOT and CZ standing in for
// Bob's correction, with no measurement anywhere. That circuit is correct, but
// it deletes the protocol — there are no classical bits, nothing is random,
// and Bob's state is buried inside an eight-term register with no way to read
// it out. Here Alice really measures, the two bits she sends are on screen,
// and Bob's qubit is shown before and after the correction those bits select.
//
// Register: q0 carries |psi>, q1 and q2 are the shared EPR pair (Alice keeps
// q1, Bob holds q2).

const PRESETS = [
  { label: '|0⟩', theta: 0, phi: 0 },
  { label: '|1⟩', theta: Math.PI, phi: 0 },
  { label: '|+⟩', theta: Math.PI / 2, phi: 0 },
  { label: '|+i⟩', theta: Math.PI / 2, phi: Math.PI / 2 },
]

function pairLatex(pair) {
  // Global phase is not physical, and leaving it in made the three rows below
  // look like three different states when two of them are identical.
  const fixed = normalizeGlobalPhase(pair)
  return stateLatex({ 0: { real: fixed[0].re, imag: fixed[0].im }, 1: { real: fixed[1].re, imag: fixed[1].im } })
}

function StateRow({ label, pair, tone = 'normal', note }) {
  const latex = pairLatex(pair)

  return (
    <div className="soft-panel p-3">
      <span className="value-label">{label}</span>
      <div className="lab-strip" style={{ marginTop: 6 }}>
        <div style={{
          fontSize: 15, minWidth: 'max-content',
          color: tone === 'muted' ? 'var(--text-secondary)' : 'var(--text-primary)',
        }}>
          {latex ? <MathText raw value={latex} /> : '·'}
        </div>
      </div>
      {note && <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>{note}</p>}
    </div>
  )
}

export default function TeleportationLab({ lesson }) {
  const [theta, setTheta] = useState(DEFAULT_THETA)
  const [phi, setPhi] = useState(DEFAULT_PHI)
  const [runSeed, setRunSeed] = useState(0)

  const source = useMemo(() => sourceState(theta, phi), [theta, phi])

  const shot = useMemo(() => {
    void runSeed
    return teleportOnce(theta, phi)
  }, [theta, phi, runSeed])

  const rawFidelity = fidelity(source, shot.raw)
  const finalFidelity = fidelity(source, shot.corrected)
  const correction = [shot.m1 === 1 ? 'X' : null, shot.m0 === 1 ? 'Z' : null].filter(Boolean).join(' then ') || 'nothing (I)'

  const circuit = teleportOps(theta, phi)
  const degrees = value => Math.round((value * 180) / Math.PI)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* The experiments sit above the lab rather than between the state
          controls and the measurement they change. */}
      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Re-run a few times: the two bits change every time, the final state never does."
      />

      <div className="soft-panel p-4">
        <div className="section-heading" style={{ marginBottom: 14 }}>
          <p className="section-eyebrow">Teleportation</p>
          <h3 className="section-title">The state moves, the qubit doesn&rsquo;t</h3>
          <p className="section-subtitle" style={{ marginTop: 4 }}>
            Alice measures, sends two bits, Bob corrects.
          </p>
        </div>

        <p className="section-eyebrow" style={{ marginBottom: 8 }}>State to teleport</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {PRESETS.map(preset => {
            const active = Math.abs(theta - preset.theta) < 0.02 && Math.abs(phi - preset.phi) < 0.02
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => { setTheta(preset.theta); setPhi(preset.phi) }}
                aria-pressed={active}
                style={{
                  padding: '6px 14px', borderRadius: 9, cursor: 'pointer',
                  fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13,
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                  background: active ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
                  color: active ? 'var(--accent-strong)' : 'var(--text-secondary)',
                }}
              >{preset.label}</button>
            )
          })}
        </div>

        {[
          { id: 'theta', symbol: '\\theta', value: theta, max: Math.PI, set: setTheta },
          { id: 'phi', symbol: '\\varphi', value: phi, max: Math.PI * 2, set: setPhi },
        ].map(control => (
          <div key={control.id} style={{ marginBottom: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
              <label htmlFor={control.id} style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                <MathText raw value={control.symbol} />
              </label>
              <span className="font-mono" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{degrees(control.value)}°</span>
            </div>
            <input
              id={control.id}
              type="range"
              min={0}
              max={control.max}
              step={0.01}
              value={control.value}
              onChange={event => control.set(Number(event.target.value))}
              // The visible label is KaTeX only, which gives Chrome no name.
              aria-label={control.id === 'theta' ? 'θ theta' : 'φ phi'}
              aria-valuetext={`${control.id} ${degrees(control.value)} degrees`}
              style={{ width: '100%', accentColor: 'var(--accent)' }}
            />
          </div>
        ))}

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginTop: 6 }}>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Try: pick any state, press Run again several times, and check that the fidelity after correction stays 1.000.
          </p>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => { setTheta(DEFAULT_THETA); setPhi(DEFAULT_PHI) }}
            disabled={theta === DEFAULT_THETA && phi === DEFAULT_PHI}
          >
            Reset
          </button>
        </div>
      </div>

      {/* ── Alice's outcome and the correction it selects ── */}
      <div className="soft-panel p-4">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
          <p className="section-eyebrow" style={{ margin: 0 }}>Alice&rsquo;s Bell measurement</p>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setRunSeed(seed => seed + 1)}
          >
            <RefreshCw size={12} aria-hidden="true" />
            Run again
          </button>
        </div>
        {/* The run number is in the sentence, so a re-run that happens to
            give the same two bits is still a change and still announced. */}
        <SettledReadout
          text={`Run ${runSeed + 1}: Alice measured ${shot.m0}${shot.m1}, Bob applies ${correction}. Fidelity before correction ${rawFidelity.toFixed(3)}, after ${finalFidelity.toFixed(3)}.`}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: 24, letterSpacing: '0.12em',
            padding: '8px 16px', borderRadius: 10,
            background: 'rgba(var(--accent-rgb),0.1)', border: '1px solid rgba(var(--accent-rgb),0.28)',
            color: 'var(--accent-strong)',
          }}>
            {shot.m0}{shot.m1}
          </span>
          <div>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-primary)', fontWeight: 600 }}>
              Two classical bits, sent over an ordinary channel
            </p>
            <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              Bob applies <strong style={{ color: 'var(--text-secondary)' }}>{correction}</strong>. Each outcome is equally likely, and none of them says anything about <MathText raw value="\ket{\psi}" />.
            </p>
          </div>
        </div>
      </div>

      {/* ── The three states that matter ── */}
      <div className="lab-grid">
        <StateRow label="Alice was given" pair={source} note="Destroyed by her measurement, no-cloning holds." />
        <StateRow
          label="Bob's qubit, before correction"
          pair={shot.raw}
          tone="muted"
          note={rawFidelity > 0.999
            ? 'Already a match, this particular state is unchanged by the flip Alice’s outcome names.'
            : `Fidelity ${rawFidelity.toFixed(3)}, off by exactly the bit and phase flip Alice’s outcome names.`}
        />
        <StateRow
          label="Bob's qubit, after correction"
          pair={shot.corrected}
          note={`Fidelity ${finalFidelity.toFixed(3)}.`}
        />
      </div>

      <div style={{
        padding: '12px 16px', borderRadius: 12,
        background: 'rgba(var(--accent-rgb),0.06)', border: '1px solid rgba(var(--accent-rgb),0.2)',
        fontSize: 12.5, color: 'var(--text-primary)',
      }}>
        {finalFidelity > 0.999
          ? 'Bob now holds exactly the state Alice was handed, and nothing but two classical bits ever crossed the gap.'
          : `Correction left a fidelity of ${finalFidelity.toFixed(3)}.`}
      </div>

      <div className="soft-panel p-4">
        <p className="section-eyebrow" style={{ marginBottom: 10 }}>Circuit, prepare, entangle, Bell-measure</p>
        <div className="lab-strip">
          <CircuitRenderer operations={circuit} initialState="|000>" />
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>
          Bob&rsquo;s correction is not a gate in this circuit: it is chosen after the fact, from the bits Alice sends.
        </p>
      </div>
    </div>
  )
}
