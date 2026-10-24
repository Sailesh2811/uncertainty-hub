import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Globe, Sparkles, Grid3x3, BarChart3, ListTree, RotateCw, Table2 } from 'lucide-react'
import {
  SHOT_PRESETS, NOISE_PRESETS, NOISE_CHANNELS, isNoisy,
} from '../../lib/quantum/simulator.js'
import { requestSample } from '../../lib/quantum/sampleClient.js'
import BlochSphere from '../BlochSphere.jsx'
import ProbabilityGraph from './ProbabilityGraph.jsx'
import QSphere from './QSphere.jsx'
import StatevectorPanel from './StatevectorPanel.jsx'
import HardwareWeather from '../HardwareWeather.jsx'
import HardwareRun from '../HardwareRun.jsx'
import UnitaryPanel from './UnitaryPanel.jsx'
import { MAX_UNITARY_QUBITS } from '../../lib/quantum/unitary.js'

function blochInfo(v) {
  const length = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)
  return {
    length,
    mixed: length < 0.97,
    purity: (1 + length * length) / 2,
  }
}

// Per-qubit Bloch figures. Each sphere is a numbered figure with its vector
// components printed underneath, the way a reduced state would be reported.
function BlochNavigator({ circuit, reducedStates }) {
  const n = circuit.numQubits
  const [sel, setSel] = useState(0)

  const tabs = [
    ...Array.from({ length: n }, (_, q) => ({ key: q, label: `q${q}` })),
    { key: 'all', label: 'All' },
  ]

  const Components = ({ v, digits }) => (
    <div className="cs-figure-data">
      <span>x {v.x.toFixed(digits)}</span>
      <span>y {v.y.toFixed(digits)}</span>
      <span>z {v.z.toFixed(digits)}</span>
    </div>
  )

  return (
    <div>
      <div className="cs-tabs" style={{ marginBottom: 14 }} role="group" aria-label="Qubit to show">
        {tabs.map(t => (
          <button
            key={t.key}
            type="button"
            className={`cs-tab${t.key === sel ? ' is-active' : ''}`}
            aria-pressed={t.key === sel}
            onClick={() => setSel(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sel === 'all' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Array.from({ length: n }).map((_, q) => {
            const v = reducedStates?.[q] || { x: 0, y: 0, z: 1 }
            const { mixed } = blochInfo(v)

            return (
              <div key={q} className="cs-figure">
                <div className="cs-figure-caption">
                  <span>Qubit {q}</span>
                  {mixed && <span className="cs-flag">mixed</span>}
                </div>

                <BlochSphere state={{ vector: v }} sourceLabel={`Qubit ${q}`} showDetails={false} />

                <Components v={v} digits={2} />
              </div>
            )
          })}
        </div>
      ) : (
        (() => {
          const v = reducedStates?.[sel] || { x: 0, y: 0, z: 1 }
          const { mixed, purity } = blochInfo(v)

          return (
            <div className="cs-figure" style={{ maxWidth: 380, margin: '0 auto' }}>
              <div className="cs-figure-caption">
                <span>Qubit {sel}, reduced state</span>
                {mixed && <span className="cs-flag">mixed · purity {purity.toFixed(2)}</span>}
              </div>

              <BlochSphere state={{ vector: v }} sourceLabel={`Qubit ${sel}`} showDetails={false} />

              <Components v={v} digits={3} />
            </div>
          )
        })()
      )}
    </div>
  )
}

// A sticky rail beside the composer on wide screens (see .cs-viz-rail), so the
// result of an edit is visible without scrolling away from the canvas.
//
// showHardwareRun: the sandbox passes false because its toolbar already has
// the Real hardware launcher, and two ways to submit the same job confused
// which one was showing the queued run. Contests and assessment keep it.
// stepNote: the sandbox's step-through cursor. When set, `circuit` and `sim`
// are the prefix up to the cursor, and the head says so, because a chart that
// silently describes half the circuit reads as a wrong answer.
export default function VizDock({ circuit, sim, showHardwareRun = true, stepNote = null }) {
  const isMulti = circuit.numQubits > 1
  const hasData = sim && Object.keys(sim.probs || {}).length > 0

  // Probabilities is the landing view for every register size. It used to be
  // the Q-sphere for anything multi-qubit, which meant the first thing a
  // learner saw after building a Bell pair was an abstract 3D dot cloud rather
  // than the two 50% bars that actually answer "what did I just build".
  const [pref, setPref] = useState(null)
  const uid = useId()
  // A preference for a tab this register no longer offers (Matrix past four
  // qubits) falls back to the landing view rather than a blank panel.
  const tab = pref === 'matrix' && circuit.numQubits > MAX_UNITARY_QUBITS ? 'probs' : (pref || 'probs')

  // 0 = show the exact distribution; anything else = run that many shots.
  const [shots, setShots] = useState(0)
  const [runTick, setRunTick] = useState(0)
  const [noiseId, setNoiseId] = useState('off')
  const [channel, setChannel] = useState('depolarizing')

  // Hardware Weather: a real device's calibration, mapped onto this register.
  // When set it replaces the preset — a device *is* a noise level.
  const [deviceNoise, setDeviceNoise] = useState(null)
  const preset = NOISE_PRESETS.find(n => n.id === noiseId) || NOISE_PRESETS[0]
  const noise = useMemo(() => deviceNoise || { ...preset, channel }, [deviceNoise, preset, channel])
  const noisy = isNoisy(noise)
  const hasMeasure = circuit.gates.some(g => g.type === 'MEASURE')

  // runTick is not part of the circuit — it exists only to force a fresh draw
  // when the user asks to re-run the same circuit, which is the whole point of
  // a shot count. Deliberately not keyed on `tab`: every panel reads the same
  // run, so switching tabs must not resample and show a different one.
  // Sampling runs in a worker, so this is state fed by an effect rather than a
  // useMemo. The previous run stays on screen while a new one is in flight —
  // blanking the chart on every keystroke reads as breakage, not as progress.
  const [latestRun, setLatestRun] = useState(null)
  const [sampling, setSampling] = useState(false)
  const liveRequest = useRef(0)

  // Derived rather than cleared in the effect: with no shots there is nothing
  // to show, and writing that as state would be a synchronous setState inside
  // an effect for a value the render already knows.
  const shotRun = shots > 0 ? latestRun : null

  useEffect(() => {
    if (shots <= 0) return undefined

    const token = ++liveRequest.current
    let cancelled = false

    // Most samples land in a few milliseconds; flashing a spinner for those
    // reads as thrashing. Only say we are working once it is worth saying.
    const slow = setTimeout(() => { if (!cancelled) setSampling(true) }, 120)
    const settle = () => {
      clearTimeout(slow)
      if (!cancelled && token === liveRequest.current) setSampling(false)
    }

    requestSample(circuit, shots, noisy ? noise : null)
      .then(run => {
        if (cancelled || token !== liveRequest.current) return
        setLatestRun(run)
        settle()
      })
      .catch(settle)

    return () => { cancelled = true; clearTimeout(slow) }
    // runTick is not part of the circuit — it exists only to force a fresh draw
    // when the user asks to re-run the same circuit.
  }, [shots, circuit, runTick, noisy, noise])

  // A noisy circuit read once is one error history, not a distribution — the
  // number on screen would move every edit and mean nothing. Turning noise on
  // from the exact view therefore lands the user somewhere the reading is real.
  const enableNoise = useCallback((id) => {
    setNoiseId(id)
    setDeviceNoise(null)
    if (id !== 'off') setShots(sh => (sh === 0 ? 1024 : sh))
  }, [])

  const enableDevice = useCallback((next) => {
    setDeviceNoise(next)
    if (next) { setNoiseId('off'); setShots(sh => (sh === 0 ? 1024 : sh)) }
  }, [])

  // In trajectory mode the register is genuinely mixed: no statevector
  // describes it, so the views built on amplitudes have nothing honest to draw.
  // The Bloch view survives because a mixed reduced state is still a Bloch
  // vector — it just sits inside the sphere rather than on it.
  const mixed = shotRun?.mode === 'trajectory'
  const amplitudes = shotRun ? (shotRun.amplitudes || {}) : (sim?.amplitudes || {})
  const reducedStates = shotRun ? shotRun.reducedStates : sim?.reducedStates
  const mixedNotice = (
    <div className="cs-empty">
      This circuit does something different depending on what a measurement returned, so
      across {shotRun?.shots.toLocaleString()} runs the register ends in a mixture of
      outcomes, and a mixture has no single statevector to show. Switch Shots back to
      Exact for one run, or read the Probabilities and Bloch tabs, which describe a
      mixture correctly.
    </div>
  )

  const TABS = [
    { key: 'probs', label: 'Probabilities', icon: BarChart3 },
    { key: 'statevector', label: 'Statevector', icon: ListTree },
    { key: 'bloch', label: isMulti ? `Bloch ×${circuit.numQubits}` : 'Bloch', icon: isMulti ? Grid3x3 : Globe },
    { key: 'qsphere', label: 'Q-Sphere', icon: Sparkles },
    // The matrix is a table of 4^n cells, so it is offered only where that is
    // still readable; past it the tab would only ever say "too many qubits".
    ...(circuit.numQubits <= MAX_UNITARY_QUBITS ? [{ key: 'matrix', label: 'Matrix', icon: Table2 }] : []),
  ]

  const subtitle = {
    probs: shotRun
      ? `Outcomes of ${shotRun.shots.toLocaleString()} runs, against the exact distribution.`
      : 'Measurement outcome distribution over the basis states.',
    statevector: mixed
      ? 'A mixed register has no statevector.'
      : 'Every populated basis state with amplitude, probability, or phase.',
    bloch: mixed
      ? `Per-qubit reduced states, averaged over ${shotRun.shots.toLocaleString()} runs.`
      : (isMulti ? 'Per-qubit reduced states on the Bloch sphere.' : 'Single-qubit state on the Bloch sphere.'),
    qsphere: mixed
      ? 'A mixed register has no statevector.'
      : 'Amplitude magnitude and phase across basis states.',
    matrix: 'The unitary the gates apply, input states across, output states down.',
  }[tab]

  return (
    <section className="cs-panel cs-viz-rail cs-numbered-panel">
      <div className="cs-panel-head">
        <div className="cs-panel-heading">
          <h2 className="cs-panel-title">
            State Analysis
            {stepNote && <span className="cs-flag cs-step-flag">{stepNote}</span>}
          </h2>
          <p className="cs-panel-sub">{subtitle}</p>
        </div>
      </div>

        <div className="cs-toolbar">
          <div className="cs-tabs" role="group" aria-label="State view">
            {TABS.map(t => {
              const Icon = t.icon
              return (
                <button
                  key={t.key}
                  type="button"
                  className={`cs-tab${t.key === tab ? ' is-active' : ''}`}
                  aria-pressed={t.key === tab}
                  onClick={() => setPref(t.key)}
                >
                  <Icon size={13} aria-hidden="true" /> {t.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="cs-viz-body">
          {/* The shot count governs every tab, not just the chart, so it sits
              above the panel body rather than inside one view. */}
          <div className="cs-shotbar">
            <span className="cs-stepper-label" id={`${uid}-shots`}>Shots</span>
            <div className="cs-tabs" role="group" aria-labelledby={`${uid}-shots`}>
              <button
                type="button"
                className={`cs-tab${shots === 0 ? ' is-active' : ''}`}
                aria-pressed={shots === 0}
                onClick={() => setShots(0)}
                title={noisy
                  ? 'A single noisy run, one sampled error history'
                  : 'One run of the circuit, with no sampling noise'}
              >
                {noisy ? '1 run' : 'Exact'}
              </button>
              {SHOT_PRESETS.map(n => (
                <button
                  key={n}
                  type="button"
                  className={`cs-tab${shots === n ? ' is-active' : ''}`}
                  aria-pressed={shots === n}
                  onClick={() => setShots(n)}
                  title={`Run the circuit ${n.toLocaleString()} times and tally the outcomes`}
                >
                  {n.toLocaleString()}
                </button>
              ))}
            </div>

            {shots > 0 && (
              <button
                type="button"
                className="cs-btn is-icon"
                onClick={() => setRunTick(t => t + 1)}
                title="Run again, a fresh set of shots from the same circuit"
                aria-label="Run again"
              >
                <RotateCw size={13} className={sampling ? 'cs-spin' : undefined} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Noise sits on its own row: it changes what the circuit does, where
              the shot count only changes how often you look. */}
          <div className="cs-shotbar">
            <span className="cs-stepper-label" id={`${uid}-noise`}>Noise</span>
            <div className="cs-tabs" role="group" aria-labelledby={`${uid}-noise`}>
              {NOISE_PRESETS.map(n => (
                <button
                  key={n.id}
                  type="button"
                  className={`cs-tab${noiseId === n.id && !deviceNoise ? ' is-active' : ''}`}
                  aria-pressed={noiseId === n.id && !deviceNoise}
                  onClick={() => enableNoise(n.id)}
                  title={n.id === 'off'
                    ? 'A perfect device'
                    : `1-qubit gate ${(n.p1 * 100).toFixed(1)}% · 2-qubit gate ${(n.p2 * 100).toFixed(0)}% · readout ${(n.readout * 100).toFixed(0)}%`}
                >
                  {n.label}
                </button>
              ))}
            </div>

            {noisy && (
              <select
                aria-label="Noise channel"
                value={channel}
                onChange={e => setChannel(e.target.value)}
                title={NOISE_CHANNELS.find(c => c.id === channel)?.blurb}
              >
                {NOISE_CHANNELS.map(c => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            )}
          </div>

          <div className="cs-shotbar" style={{ alignItems: 'flex-start' }}>
            <HardwareWeather numQubits={circuit.numQubits} value={deviceNoise} onChange={enableDevice} />
          </div>
          {showHardwareRun && <HardwareRun circuit={circuit} deviceNoise={deviceNoise} />}

          {/* min-w-0: a flex/grid child defaults to min-width:auto, so the
              chart's intrinsic width pushed the whole analysis rail wider than
              its column instead of scrolling inside its own box. */}
          {tab === 'probs' && (
            <div style={{ minWidth: 0 }}>
              <ProbabilityGraph
                probs={shotRun ? shotRun.exact : (sim?.probs || {})}
                amplitudes={amplitudes}
                numQubits={circuit.numQubits}
                counts={shotRun?.counts || null}
                shots={shotRun?.shots || 0}
              />

              {/* A single run collapses at the Measure gate, so the exact view
                  shows one outcome at 100% and superposition looks like it
                  vanished. Say where the distribution went rather than leaving
                  the learner to conclude the tool is broken. */}
              {!shotRun && hasMeasure && (
                <p className="cs-caption">
                  This circuit measures, so the chart above is the <em>one</em> outcome this
                  run collapsed to.{' '}
                  <button type="button" className="cs-linkbtn" onClick={() => setShots(1024)}>
                    Run 1,024 shots
                  </button>{' '}
                  to see the distribution it was drawn from.
                </p>
              )}

              {noisy && shotRun && (
                <p className="cs-caption">
                  {deviceNoise
                    ? `Every gate now carries ${deviceNoise.device}'s calibrated error for the qubit it runs on (on average `
                    : 'Every gate now carries a chance of error ('}
                  {(noise.p1 * 100).toFixed(deviceNoise ? 2 : 1)}% per 1-qubit gate,{' '}
                  {(noise.p2 * 100).toFixed(0)}% per 2-qubit gate,{' '}
                  {(noise.readout * 100).toFixed(0)}% per readout), sampled fresh for each of
                  the {shotRun.shots.toLocaleString()} runs. Deepen the circuit and watch the
                  distribution flatten, that is the reason a real machine cannot just run
                  a longer algorithm. Exports stay exact; noise is a reading, not part of
                  the circuit.
                </p>
              )}

              {shotRun?.mode === 'trajectory' && !noisy && (
                <p className="cs-caption">
                  This circuit does something different depending on what a measurement
                  returned, a conditional gate, or a gate acting on an already-measured
                  wire, so the register ends up mixed and no single statevector describes
                  it. Each shot is a full re-run
                  {shotRun.truncated
                    ? `, and this circuit is costly enough that it stopped at ${shotRun.shots.toLocaleString()}`
                    : ''}, so the dashed reference is estimated from those runs rather than
                  computed exactly.
                </p>
              )}
            </div>
          )}

          {tab === 'statevector' && (
            mixed ? mixedNotice : <StatevectorPanel amplitudes={amplitudes} sim={sim} circuit={circuit} />
          )}

          {tab === 'bloch' && (
            isMulti ? (
              <BlochNavigator circuit={circuit} reducedStates={reducedStates} />
            ) : (
              <div className="cs-figure" style={{ maxWidth: 360, margin: '0 auto' }}>
                <div className="cs-figure-caption"><span>Qubit 0</span></div>
                <BlochSphere state={{ vector: reducedStates?.[0] || { x: 0, y: 0, z: 1 } }} sourceLabel="Qubit 0" showDetails={false} />
              </div>
            )
          )}

          {tab === 'matrix' && <UnitaryPanel circuit={circuit} />}

          {tab === 'qsphere' && (
            mixed ? mixedNotice : hasData ? (
              <div className="cs-figure" style={{ maxWidth: 380, margin: '0 auto' }}>
                <div className="cs-figure-caption"><span>Q-sphere, {circuit.numQubits} qubits</span></div>
                <QSphere amplitudes={amplitudes} numQubits={circuit.numQubits} />
              </div>
            ) : (
              <div className="cs-empty">Add gates to populate the Q-sphere.</div>
            )
          )}
        </div>
    </section>
  )
}
