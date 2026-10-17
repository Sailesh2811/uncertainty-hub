import { useMemo, useState } from 'react'
import CircuitRenderer from '../CircuitRenderer'
import MathText from '../MathText.jsx'
import RichMathText from '../RichMathText.jsx'
import { runLocalSimulation } from '../../lib/quantum/lessonCircuit.js'
import { prepareBasisState, qftGateCount, qftOps } from '../../lib/quantum/qft.js'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

// QFT of a computational basis state |x⟩ on n qubits:
//   QFT|x⟩ = (1/√N) Σ_k e^{2πi·x·k/N} |k⟩
// Every output amplitude has equal magnitude 1/√N; the information lives
// entirely in the phases, which wind around x times across the register.
//
// The dials below are read out of a real simulation of the H + controlled-
// rotation + swap circuit rather than from that formula, so the circuit shown
// and the phases shown cannot drift apart.

const DEFAULT_N = 3
const DEFAULT_X = 1

/** The amplitude's phase in whole degrees, 0 to 359, as each dial prints it. */
function phaseDegrees(amplitude) {
  const degrees = Math.round((Math.atan2(amplitude.imag, amplitude.real) * 180) / Math.PI)
  return degrees < 0 ? degrees + 360 : degrees
}

function PhaseCell({ label, amplitude, magnitude }) {
  const angle = Math.atan2(amplitude.imag, amplitude.real)
  const degrees = phaseDegrees(amplitude)

  const ax = Math.cos(angle - Math.PI / 2) * 13
  const ay = Math.sin(angle - Math.PI / 2) * 13

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5,
      padding: '9px 4px', borderRadius: 10,
      background: 'var(--surface-soft)', border: '1px solid var(--border)',
      minWidth: 0,
    }}>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-muted)' }}>
        <MathText raw value={`\\ket{${label}}`} />
      </span>
      <svg width="32" height="32" viewBox="-17 -17 34 34" aria-hidden="true" style={{ flexShrink: 0 }}>
        <circle cx="0" cy="0" r="15" fill="none" stroke="var(--border)" strokeWidth="1" />
        <line
          x1="0" y1="0" x2={ax.toFixed(1)} y2={ay.toFixed(1)}
          stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round"
          style={{ opacity: magnitude < 0.01 ? 0.15 : 1 }}
        />
        <circle cx="0" cy="0" r="2" fill="var(--text-primary)" />
      </svg>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)' }}>
        {degrees}°
      </span>
    </div>
  )
}

export default function QftLab({ lesson }) {
  const [n, setN] = useState(DEFAULT_N)
  const N = 2 ** n
  const [xRaw, setXraw] = useState(DEFAULT_X)
  const x = Math.min(Math.max(0, xRaw), N - 1)

  function setX(value) { setXraw(Math.max(0, Math.min(value, N - 1))) }

  const circuit = useMemo(() => [...prepareBasisState(x, n), ...qftOps(n)], [x, n])

  const amplitudes = useMemo(
    () => runLocalSimulation(circuit, { shots: 1, minQubits: n })?.result?.amplitudes || {},
    [circuit, n],
  )

  const outputs = useMemo(
    () => Object.entries(amplitudes)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, amplitude]) => ({
        label,
        amplitude,
        magnitude: Math.hypot(amplitude.real, amplitude.imag),
      })),
    [amplitudes],
  )

  const counts = qftGateCount(n)
  const magnitude = 1 / Math.sqrt(N)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="soft-panel p-4 md:p-5">
        <div className="section-heading" style={{ marginBottom: 10 }}>
          <p className="section-eyebrow">Fourier Lab</p>
          <h3 className="section-title">Amplitude becomes phase</h3>
        </div>
        <RichMathText
          as="p"
          style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.7 }}
        >
          The QFT turns a basis state |x⟩ into a uniform superposition where every amplitude shares the
          magnitude 1/√N but carries a different phase. The phases wind around exactly <strong>x</strong> times , 
          encoding x as a frequency. Change x and watch the arrows rotate.
        </RichMathText>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Count the turns the arrows make across the register, then compare that number to x."
      />

      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginBottom: 14 }}>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Try: set x to 2, then count how many full turns the output arrows make across the register.
          </p>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => { setN(DEFAULT_N); setXraw(DEFAULT_X) }}
            disabled={n === DEFAULT_N && x === DEFAULT_X}
          >
            Reset
          </button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center' }}>
          <div>
            <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>Qubits</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {[2, 3, 4].map(value => (
                <button
                  key={value}
                  type="button"
                  onClick={() => { setN(value); setXraw(1) }}
                  aria-pressed={n === value}
                  style={{
                    padding: '6px 14px', borderRadius: 8, cursor: 'pointer',
                    fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 14,
                    border: `2px solid ${n === value ? 'var(--accent)' : 'var(--border)'}`,
                    background: n === value ? 'rgba(var(--accent-rgb),0.12)' : 'var(--surface-soft)',
                    color: n === value ? 'var(--accent-strong)' : 'var(--text-secondary)',
                  }}
                >{value}</button>
              ))}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, gap: 8 }}>
              <span className="section-eyebrow">Input <MathText raw value="\ket{x}" /></span>
              <span className="font-mono" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                <MathText raw value={`x = ${x} = \\ket{${x.toString(2).padStart(n, '0')}}`} />
              </span>
            </div>
            <input
              type="range" min={0} max={N - 1} step={1} value={x}
              onChange={event => setX(Number(event.target.value))}
              aria-label="Input x"
              aria-valuetext={`x ${x}, binary ${x.toString(2).padStart(n, '0')}`}
              style={{ width: '100%', accentColor: 'var(--accent)' }}
            />
          </div>
        </div>
      </div>

      {/* ── Output phases ──
          Directly under the controls that change them; the circuit that
          produces them follows. The grid wraps instead of holding a fixed
          eight columns of fixed-width cells, which used to overflow the panel
          and put a horizontal scrollbar across the whole lab whenever the rail
          was dragged narrow. */}
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>
          Output <MathText raw value="\mathrm{QFT}\ket{x}" />, phase per basis state
        </p>
        <p style={{ margin: '0 0 14px', fontSize: 12.5, color: 'var(--text-secondary)' }}>
          Every magnitude equals <MathText raw value={`\\tfrac{1}{\\sqrt{${N}}} \\approx ${magnitude.toFixed(3)}`} />. Only the angles differ.
        </p>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 62px), 1fr))',
          gap: 8,
        }}>
          {outputs.map(output => (
            <PhaseCell key={output.label} label={output.label} amplitude={output.amplitude} magnitude={output.magnitude} />
          ))}
        </div>
        <SettledReadout
          text={`x ${x} on ${n} qubits: output phases ${outputs.map(output => phaseDegrees(output.amplitude)).join(', ')} degrees, every magnitude ${magnitude.toFixed(3)}.`}
        />
      </div>

      {/* ── The circuit that produces it ── */}
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 4 }}>The circuit</p>
        <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-muted)' }}>
          One Hadamard per qubit, one controlled rotation per pair, then swaps to undo the bit reversal.
          <MathText raw value={`\\;R_k = \\pi/2^{k-1}`} />
        </p>
        <div className="lab-strip">
          <CircuitRenderer operations={circuit} initialState={`|${'0'.repeat(n)}>`} />
        </div>
        <div className="section-grid" data-columns="4" style={{ marginTop: 14 }}>
          <div className="value-card">
            <span className="value-label">Hadamards</span>
            <p style={{ margin: 0, fontSize: 17, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{counts.hadamards}</p>
          </div>
          <div className="value-card">
            <span className="value-label">Rotations</span>
            <p style={{ margin: 0, fontSize: 17, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{counts.rotations}</p>
          </div>
          <div className="value-card">
            <span className="value-label">Total gates</span>
            <p style={{ margin: 0, fontSize: 17, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent-strong)' }}>{counts.total}</p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              <MathText raw value="O(n^2)" />
            </p>
          </div>
          <div className="value-card">
            <span className="value-label">Classical FFT</span>
            <p style={{ margin: 0, fontSize: 17, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
              {(N * Math.log2(N)).toLocaleString()}
            </p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              <MathText raw value="N\log N" />
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
