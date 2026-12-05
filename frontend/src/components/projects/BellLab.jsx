import { useMemo, useState } from 'react'
import {
  Dices, Zap, RotateCcw, Link2, Compass, Wand2, ArrowLeft, ArrowRight, Check,
  Cpu, Users, ShieldCheck, AlertTriangle, SlidersHorizontal, Target, Trophy,
} from 'lucide-react'
import {
  BASIS, CLASSICAL_LIMIT, TSIRELSON, CHSH_SOURCES, STANDARD_ANGLES,
  buildState, probabilities, concurrence, bellStateOf, exactS, bestAngles,
  sampleCounts, sampleOnce, playChsh, winRateFromS,
} from '../../lib/quantum/bell.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the Bell State / CHSH project.
//
// The project is named after the CHSH game, and the lab used to have no CHSH
// game in it: four gate toggles and a histogram. It is now laid out like the
// QRNG bench, as an instrument with two modules:
//
//   1. **Build the pair**: a drawn two-qubit circuit whose gates switch on and
//      off, the amplitudes it makes, and a standard-basis measurement.
//   2. **CHSH game**: measurement angles for Alice and Bob, a choice of what
//      the players share (the pair you built, a pre-agreed plan, or nothing),
//      and rounds played with the referee's questions drawn at random.
//
// The console on top (status lamps, display, transport) follows the open
// module, so the display always shows what the controls under it measure. The
// CHSH module plays whatever state module 1 built, which is the point: switch
// the CNOT off and S falls back under 2.
//
// Numerics live in lib/quantum/bell.js, in the same convention as the code
// track (RY(−2θ) then measure), so an angle set here gives the same S there.

const SHOT_MIN = 64
const SHOT_MAX = 4096
const SHOT_STEP = 64
const ANGLE_MIN = -90
const ANGLE_MAX = 90

const STAGES = [
  { id: 'pair', label: 'Build the pair' },
  { id: 'chsh', label: 'CHSH game' },
]

const GATES = [
  { key: 'h', label: 'H', title: 'Hadamard on q0' },
  { key: 'phase', label: 'Z', title: 'Phase flip on q0' },
  { key: 'cnot', label: 'CNOT', title: 'CNOT: control q0, target q1' },
  { key: 'flip', label: 'X', title: 'Bit flip on q1' },
]

const ANGLE_FIELDS = [
  { key: 'a', who: 'Alice', label: 'a', when: 'when asked x = 0' },
  { key: 'ap', who: 'Alice', label: 'a′', when: 'when asked x = 1' },
  { key: 'b', who: 'Bob', label: 'b', when: 'when asked y = 0' },
  { key: 'bp', who: 'Bob', label: 'b′', when: 'when asked y = 1' },
]

const fmtAmp = (a) => `${a < 0 ? '−' : '+'}${Math.abs(a).toFixed(3)}`
const fmtSigned = (v, d = 3) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`
const pct = (v) => `${(v * 100).toFixed(1)}%`

export default function BellLab() {
  const [stage, setStage] = useState('pair')

  const [gates, setGates] = useState({ h: true, phase: false, cnot: true, flip: false })
  const [shots, setShots] = useState(1024)
  const [counts, setCounts] = useState(null)
  const [lastPair, setLastPair] = useState(null)

  const [source, setSource] = useState('quantum')
  const [angles, setAngles] = useState({ a: 0, ap: 0, b: 0, bp: 0 })
  const [flipBob, setFlipBob] = useState(false)
  const [rounds, setRounds] = useState(2048)
  const [game, setGame] = useState(null)

  const state = useMemo(() => buildState(gates), [gates])
  const info = useMemo(() => {
    const probs = probabilities(state)
    return {
      probs,
      conc: concurrence(state),
      agree: probs[0] + probs[3],
      bell: bellStateOf(state),
    }
  }, [state])
  const entangled = info.conc > 0.01
  const predictedS = useMemo(() => exactS(state, angles) * (flipBob ? -1 : 1), [state, angles, flipBob])
  const optimal = useMemo(() => bestAngles(state), [state])
  const atOptimal = ANGLE_FIELDS.every(({ key }) => angles[key] === optimal[key])

  // Any change to what is measured throws the old data away: a histogram or a
  // score left on screen next to a different device reads as that device's.
  function changeGates(fn) {
    setGates(fn)
    setCounts(null)
    setLastPair(null)
    setGame(null)
  }
  const toggle = (key) => changeGates((g) => ({ ...g, [key]: !g[key] }))
  const changeGame = (fn) => { fn(); setGame(null) }

  function measure() {
    setCounts(sampleCounts(state, shots))
    setLastPair(null)
  }
  function measureOnce() {
    const pair = sampleOnce(state)
    setLastPair(pair)
    setCounts((prev) => {
      const next = prev ? prev.slice() : [0, 0, 0, 0]
      next[pair[0] * 2 + pair[1]]++
      return next
    })
  }
  function play() {
    setGame(playChsh({ state, angles, rounds, source, flipBob }))
  }

  const total = counts ? counts.reduce((a, b) => a + b, 0) : 0
  // The tallest bar stops short of the top, so its count fits above it.
  const chartTop = (counts ? Math.max(1, ...counts) : 1) * 1.2
  const measuredAgree = total ? (counts[0] + counts[3]) / total : null

  const beatClassical = game && Math.abs(game.S) - 2 * game.sigma > CLASSICAL_LIMIT

  // ── The coach: one next action, read off the current state ──────────────
  const coach = useMemo(() => {
    if (stage === 'pair') {
      if (!gates.h) {
        return {
          text: 'q0 has no H gate, so each qubit is simply 0 or 1. There is no superposition to share. Switch on H.',
          cta: { label: 'Switch on H', do: 'h' },
        }
      }
      if (!gates.cnot) {
        return {
          text: 'The qubits are separable: each one has a state of its own, so measuring one tells you nothing about the other. Switch on the CNOT to entangle them.',
          cta: { label: 'Switch on CNOT', do: 'cnot' },
        }
      }
      if (!counts) {
        return { text: `Press Measure to read both qubits ${shots.toLocaleString()} times. Watch which pairs of results appear.` }
      }
      return {
        text: info.agree > 0.99
          ? 'Only 00 and 11 appear. The two results always agree, although each one alone is a fair coin. Next, test whether this could have been planned in advance.'
          : 'Only 01 and 10 appear. The two results always disagree, although each one alone is a fair coin. Next, test whether this could have been planned in advance.',
        jump: 'chsh',
      }
    }

    if (source === 'quantum' && !entangled) {
      return {
        text: 'The pair you built is not entangled, so no angles can push S above 2. Go back and switch on H and the CNOT.',
        jump: 'pair',
      }
    }
    if (source === 'quantum' && !atOptimal && (!game || Math.abs(game.S) <= CLASSICAL_LIMIT)) {
      return {
        text: game
          ? `S = ${fmtSigned(game.S)}, not above 2. These angles do not show the effect. Try the angles that give the highest score.`
          : ANGLE_FIELDS.every(({ key }) => angles[key] === 0)
            ? 'Set the four angles, then press Play. With every angle at 0° the players measure the same way whatever they are asked, so S cannot pass 2.'
            : `Press Play to test these angles. The predicted score is S = ${fmtSigned(predictedS)}.`,
        cta: { label: 'Use the best angles', do: 'best' },
      }
    }
    if (source === 'quantum' && predictedS < 0 && !flipBob) {
      return {
        text: 'This pair tends to disagree, so S comes out negative and the players lose most rounds. Bob can simply swap his answer (0 for 1). That is allowed, and it only changes the sign of S.',
        cta: { label: 'Let Bob flip his answer', do: 'flip' },
      }
    }
    if (!game) return { text: `Press Play to run ${rounds.toLocaleString()} rounds. The referee picks each question at random.` }
    if (source === 'quantum' && beatClassical) {
      return {
        text: `S = ${fmtSigned(game.S)} ± ${game.sigma.toFixed(3)}. That is above 2 by more than chance can explain. Now give the players a plan agreed in advance instead of qubits, and see if they can match it.`,
        cta: { label: 'Try pre-agreed answers', do: 'classical' },
      }
    }
    if (source === 'quantum') {
      return { text: 'S is above 2, but the gap is small enough to be chance. Play more rounds to make the result convincing.', cta: { label: 'Play 4,096 rounds', do: 'more' } }
    }
    if (source === 'classical') {
      return {
        text: 'The plan agreed in advance scores exactly S = 2 and wins 75% of rounds. No fixed plan does better. That is the classical limit, and only the entangled pair passed it.',
        cta: { label: 'Back to the entangled pair', do: 'quantum' },
      }
    }
    return {
      text: 'With two separate coins the answers have nothing to do with each other, so S is near 0 and the players win about half the rounds.',
      cta: { label: 'Back to the entangled pair', do: 'quantum' },
    }
  }, [stage, gates, counts, shots, info.agree, source, entangled, atOptimal, angles, game, predictedS, flipBob, rounds, beatClassical])

  function runCoach(cta) {
    if (cta.do === 'h' || cta.do === 'cnot') toggle(cta.do)
    else if (cta.do === 'best') changeGame(() => setAngles(optimal))
    else if (cta.do === 'flip') changeGame(() => setFlipBob(true))
    else if (cta.do === 'more') { setRounds(4096); setGame(playChsh({ state, angles, rounds: 4096, source, flipBob })) }
    else if (cta.do === 'classical' || cta.do === 'quantum') changeGame(() => setSource(cta.do))
  }

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    separable: !entangled,
    measured: entangled && !!counts,
    'classical-played': !!game && source === 'classical',
    'beat-classical': !!game && source === 'quantum' && beatClassical,
  })

  const stageDone = {
    pair: entangled && !!counts,
    chsh: !!game && source === 'quantum' && beatClassical,
  }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  const stateLamp = entangled
    ? { tone: 'ok', label: info.bell ? `Bell state ${info.bell.name}` : 'Entangled' }
    : { tone: 'idle', label: 'Separable' }

  // The result of the last action, for a screen reader. It exists from the
  // first render (empty) so the first result is announced too.
  const announcement = stage === 'chsh'
    ? (game ? `S = ${fmtSigned(game.S, 3)}, plus or minus ${game.sigma.toFixed(3)}. Won ${pct(game.winRate)} of ${game.rounds.toLocaleString()} rounds.` : '')
    : (total ? `${total.toLocaleString()} shots: 00 ${counts[0]}, 01 ${counts[1]}, 10 ${counts[2]}, 11 ${counts[3]}. Outcomes agree in ${pct(measuredAgree)}.` : '')

  // S on a 0…4 scale with the two limits marked.
  const meterPos = (v) => `${Math.min(100, Math.max(0, (Math.abs(v) / 4) * 100))}%`

  return (
    <div className="qrng-lab bell-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Link2 size={14} /> Entangled pair</span>
          <span className="qrng-lamps">
            <span className={`qrng-lamp is-${stateLamp.tone}`} role="status">
              <span className="qrng-lamp-dot" /> {stateLamp.label}
            </span>
            <span className="sr-only" role="status">{announcement}</span>
            {game && (
              <span className={`qrng-lamp is-${beatClassical ? 'ok' : 'idle'}`}>
                <span className="qrng-lamp-dot" /> S = {fmtSigned(game.S, 2)}
              </span>
            )}
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> entangle two qubits, then score above <strong>S = 2</strong> in
            the CHSH game. No plan agreed in advance can score more than 2.
          </span>
        </p>

        {stage === 'pair' ? (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Last pair</span>
              <span className="bell-pair-readout">
                <span className="bell-party">
                  <span className="bell-party-name">Alice q0</span>
                  <span className={`qrng-bit bell-bit${lastPair?.[0] ? ' is-one' : ''}`}>{lastPair ? lastPair[0] : '·'}</span>
                </span>
                <span className="bell-party">
                  <span className="bell-party-name">Bob q1</span>
                  <span className={`qrng-bit bell-bit${lastPair?.[1] ? ' is-one' : ''}`}>{lastPair ? lastPair[1] : '·'}</span>
                </span>
              </span>
              <span className="qrng-readout-meta">
                {total
                  ? <>{total.toLocaleString()} shots · same bit in {pct(measuredAgree)}</>
                  : 'No shots yet'}
              </span>
            </div>

            <div className="qrng-histogram">
              <div className="qrng-hist-head">
                <span className="qrng-screen-label">How often each pair came up (Alice, Bob)</span>
              </div>
              <div className="qrng-bars" style={{ '--_bars': 4 }}>
                {BASIS.map((label, i) => {
                  const c = counts?.[i] || 0
                  return (
                    <div key={label} className={`qrng-bar-col${c === 0 ? ' is-empty' : ''}`} title={`${label}: ${c} shots`}>
                      <div className="qrng-bar-track">
                        {c > 0 && <span className="qrng-bar-count">{c.toLocaleString()}</span>}
                        <div className="qrng-bar-fill" style={{ height: `${(c / chartTop) * 100}%` }} />
                      </div>
                      <span className="qrng-bar-label">{label}</span>
                    </div>
                  )
                })}
              </div>
              <span className="qrng-screen-hint">
                {counts
                  ? 'Each bar counts one pair of results: Alice’s bit, then Bob’s. On a Bell state, two of the four bars stay empty.'
                  : 'Press Measure to fill this chart.'}
              </span>
            </div>
          </div>
        ) : (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">CHSH score</span>
              <span className="qrng-readout-value">{game ? fmtSigned(game.S, 2) : '--'}</span>
              <span className="qrng-readout-meta">
                {game
                  ? <>± {game.sigma.toFixed(3)} · won {pct(game.winRate)} of {game.rounds.toLocaleString()} rounds</>
                  : 'No rounds yet'}
              </span>
            </div>

            <div className="bell-chsh-screen">
              <div className="bell-meter" aria-label="Where |S| falls between 0 and 4">
                <div className="bell-meter-track">
                  <span className="bell-meter-zone is-classical" style={{ width: '50%' }} />
                  <span className="bell-meter-zone is-quantum" style={{ left: '50%', width: `${(TSIRELSON / 4) * 100 - 50}%` }} />
                  <span className="bell-meter-mark" style={{ left: '50%' }}><span>2 classical limit</span></span>
                  <span className="bell-meter-mark is-top" style={{ left: `${(TSIRELSON / 4) * 100}%` }}><span>2.83 quantum limit</span></span>
                  {game && <span className="bell-meter-needle" style={{ left: meterPos(game.S) }} />}
                </div>
                <div className="bell-meter-scale"><span>0</span><span>1</span><span>2</span><span>3</span><span>4</span></div>
              </div>

              <ul className="bell-corr">
                {(game ? game.pairs : []).map((p) => (
                  <li key={p.key}>
                    <span className="bell-corr-label">
                      {p.sign < 0 ? '−' : '+'} E({p.label})
                    </span>
                    <span className="bell-corr-track">
                      <span
                        className={`bell-corr-fill${p.E < 0 ? ' is-neg' : ''}`}
                        style={{ width: `${Math.abs(p.E) * 50}%`, [p.E < 0 ? 'right' : 'left']: '50%' }}
                      />
                    </span>
                    <span className="bell-corr-val">{fmtSigned(p.E, 3)}</span>
                  </li>
                ))}
                {!game && <li className="bell-corr-empty">Press Play to fill in the four E values, one for each pair of questions.</li>}
              </ul>
              <span className="qrng-screen-hint">
                S = E(a, b) + E(a, b′) + E(a′, b) − E(a′, b′). Each E is how often the two answers match minus how often they differ, from −1 to +1.
              </span>
            </div>
          </div>
        )}

        <div className="qrng-transport">
          {stage === 'pair' ? (
            <>
              <label className="qrng-shots">
                <span>Shots <strong>{shots.toLocaleString()}</strong></span>
                <input
                  type="range" min={SHOT_MIN} max={SHOT_MAX} step={SHOT_STEP} value={shots}
                  aria-valuetext={`${shots.toLocaleString()} shots`}
                  onChange={(e) => setShots(Number(e.target.value))}
                />
              </label>
              <div className="qrng-control-btns">
                <button type="button" className="qrng-btn-ghost" onClick={measureOnce}>
                  <Zap size={15} /> Measure once
                </button>
                <button type="button" className="qrng-btn-primary" onClick={measure}>
                  <Dices size={16} /> Measure {shots.toLocaleString()}×
                </button>
                <button
                  type="button" className="qrng-btn-ghost qrng-btn-icon"
                  onClick={() => { setCounts(null); setLastPair(null) }}
                  disabled={!counts} aria-label="Clear results" title="Clear results"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </>
          ) : (
            <>
              <label className="qrng-shots">
                <span>Rounds <strong>{rounds.toLocaleString()}</strong></span>
                <input
                  type="range" min={SHOT_MIN} max={SHOT_MAX} step={SHOT_STEP} value={rounds}
                  aria-valuetext={`${rounds.toLocaleString()} rounds`}
                  onChange={(e) => setRounds(Number(e.target.value))}
                />
              </label>
              <div className="qrng-control-btns">
                <button type="button" className="qrng-btn-primary" onClick={play}>
                  <Trophy size={16} /> Play {rounds.toLocaleString()} rounds
                </button>
                <button
                  type="button" className="qrng-btn-ghost qrng-btn-icon"
                  onClick={() => setGame(null)} disabled={!game}
                  aria-label="Clear results" title="Clear results"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {coach && (
        <div className="qrng-coach">
          <span className="qrng-coach-icon"><Compass size={15} /></span>
          <p className="qrng-coach-text">
            <span className="qrng-coach-label">Next step</span>
            {coach.text}
          </p>
          <div className="qrng-coach-actions">
            {coach.cta && (
              <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}>
                <Wand2 size={13} /> {coach.cta.label}
              </button>
            )}
            {coach.jump && coach.jump !== stage && (
              <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setStage(coach.jump)}>
                Open {STAGES.find((s) => s.id === coach.jump).label} <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Modules ── */}
      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Lab modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={stage === st.id}
              tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}
            >
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'pair' && <span className="qrng-rail-note">{info.bell ? info.bell.name : entangled ? 'entangled' : 'separable'}</span>}
              {st.id === 'chsh' && game && <span className="qrng-rail-note">S {fmtSigned(game.S, 2)}</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'pair' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Circuit</span>
                <span className="qrng-stage-note">Click a gate to switch it on or off. Both qubits start in |0⟩.</span>
              </header>

              <div className="bell-circuit" role="group" aria-label="Two-qubit circuit">
                {[0, 1].map((q) => (
                  <div key={q} className="bell-wire-row">
                    <span className="bell-wire-label">q{q}<small>{q === 0 ? 'Alice' : 'Bob'}</small></span>
                    {GATES.map((g) => {
                      const onThisWire = g.key === 'cnot' || (q === 0 ? ['h', 'phase'] : ['flip']).includes(g.key)
                      if (!onThisWire) return <span key={g.key} className="bell-slot is-blank" aria-hidden="true" />
                      const on = gates[g.key]
                      const isCnot = g.key === 'cnot'
                      return (
                        <span key={g.key} className={`bell-slot${isCnot ? (q === 0 ? ' is-control' : ' is-target') : ''}${on ? ' is-on' : ''}`}>
                          <button
                            type="button"
                            className={`bell-gate${isCnot ? ' is-cnot' : ''}${on ? ' is-on' : ''}`}
                            onClick={() => toggle(g.key)}
                            aria-pressed={on}
                            aria-label={`${g.title}${isCnot ? (q === 0 ? ' (control)' : ' (target)') : ''}`}
                            title={`${g.title}: ${on ? 'on' : 'off'}`}
                          >
                            {isCnot ? (q === 0 ? '●' : '⊕') : g.label}
                          </button>
                        </span>
                      )
                    })}
                    <span className="qrng-meter" aria-hidden="true">M</span>
                  </div>
                ))}
              </div>

              <div className="bell-state-card">
                <div className="bell-state-head">
                  <span className="qrng-stream-label">State before measurement</span>
                  <span className={`bell-state-tag${entangled ? ' is-ent' : ''}`}>
                    {entangled ? <Link2 size={12} /> : <Users size={12} />}
                    {entangled
                      ? `${info.bell ? `${info.bell.name} = ${info.bell.ket}` : 'Entangled'}`
                      : 'Separable'}
                  </span>
                </div>
                <div className="bell-amps">
                  {BASIS.map((label, i) => (
                    <div key={label} className="bell-amp-row">
                      <span className="bell-amp-ket">|{label}⟩</span>
                      <span className="bell-amp-track">
                        <span className={`bell-amp-fill${state[i] < 0 ? ' is-neg' : ''}`} style={{ width: `${Math.abs(state[i]) * 100}%` }} />
                      </span>
                      <span className="bell-amp-val">{fmtAmp(state[i])}</span>
                      <span className="bell-amp-prob">P = {info.probs[i].toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <p className="qrng-fault-hint">
                  Each bar is an amplitude. Its square is the probability of that result. The
                  entanglement score (called concurrence, from 0 to 1) is <strong>{info.conc.toFixed(2)}</strong>:
                  {entangled
                    ? ' neither qubit has a state of its own, only the pair does.'
                    : ' each qubit has its own state, so the pair is just two separate qubits.'}
                </p>
              </div>
            </section>
          )}

          {stage === 'chsh' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The game</span>
                <span className="qrng-stage-note">
                  Each round a referee sends Alice a random bit x and Bob a random bit y. They cannot
                  talk. Each answers with one bit. To win, their answers must differ when x and y
                  are both 1, and match in every other case.
                </span>
              </header>

              <div className="qrng-source-grid">
                {CHSH_SOURCES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`qrng-source${source === s.id ? ' is-on' : ''}`}
                    onClick={() => changeGame(() => setSource(s.id))}
                    aria-pressed={source === s.id}
                  >
                    <span className="qrng-source-title">
                      {s.id === 'quantum' ? <Link2 size={14} /> : <Cpu size={14} />} {s.label}
                    </span>
                    <span className="qrng-source-blurb">{s.blurb}</span>
                  </button>
                ))}
              </div>

              {source === 'quantum' ? (
                <>
                  <div className="bell-angles">
                    {ANGLE_FIELDS.map((f) => (
                      <label key={f.key} className="qrng-shots">
                        <span>
                          <SlidersHorizontal size={13} /> {f.who}’s angle {f.label}: <strong>{angles[f.key]}°</strong>
                          <span className="qrng-shots-sub"> {f.when}</span>
                        </span>
                        <input
                          type="range" min={ANGLE_MIN} max={ANGLE_MAX} step={0.5} value={angles[f.key]}
                          aria-valuetext={`${angles[f.key]} degrees`}
                          onChange={(e) => { const v = Number(e.target.value); changeGame(() => setAngles((p) => ({ ...p, [f.key]: v }))) }}
                        />
                      </label>
                    ))}
                  </div>
                  <div className="bell-angle-actions">
                    <button type="button" className="qrng-inline-fix" onClick={() => changeGame(() => setAngles(optimal))} disabled={atOptimal}>
                      Use the best angles ({optimal.a}°, {optimal.ap}°, {optimal.b}°, {optimal.bp}°)
                    </button>
                    <button type="button" className="qrng-inline-fix" onClick={() => changeGame(() => setAngles({ a: 0, ap: 0, b: 0, bp: 0 }))}>
                      Reset to 0°
                    </button>
                    <label className="bell-flip">
                      <input type="checkbox" checked={flipBob} onChange={(e) => { const v = e.target.checked; changeGame(() => setFlipBob(v)) }} />
                      Bob swaps his answer
                    </label>
                  </div>
                  <p className="qrng-fault-hint">
                    An angle θ means: rotate the qubit by RY(−2θ), then measure 0 or 1. With these
                    angles the expected score is <strong>S = {fmtSigned(predictedS)}</strong>, which wins{' '}
                    {pct(Math.max(0, Math.min(1, winRateFromS(predictedS))))} of rounds.
                    {!entangled && ' The state is not entangled, so no angles can pass 2.'}
                  </p>
                </>
              ) : (
                <p className="qrng-inert">
                  <AlertTriangle size={14} /> These players share no qubits, so the angles do
                  nothing. Their answers can depend only on their own question and on anything
                  they agreed before the game.
                </p>
              )}

              {game && source === 'quantum' && game.bobOnesGivenA !== null && game.bobOnesGivenAp !== null && (
                <div className={`qrng-attack-verdict${beatClassical ? ' is-safe' : ''}`}>
                  {beatClassical ? <ShieldCheck size={15} /> : <Users size={15} />}
                  <span>
                    <strong>No message was sent.</strong> Bob saw 1 in {pct(game.bobOnesGivenA)} of rounds when
                    Alice used a, and in {pct(game.bobOnesGivenAp)} when she used a′. Bob’s results
                    alone look the same whatever Alice does. The link shows only when the two lists
                    of results are put side by side.
                  </span>
                </div>
              )}

              <p className="qrng-alpha-note">
                A plan agreed in advance fixes every answer, so it can win at most 3 of the 4
                question pairs: 75% of rounds, S ≤ 2. The entangled pair can reach S = 2√2 ≈ 2.83
                and win about {pct(winRateFromS(TSIRELSON))}. The {STANDARD_ANGLES.a}°, {STANDARD_ANGLES.ap}°,{' '}
                {STANDARD_ANGLES.b}°, {STANDARD_ANGLES.bp}° angles match code step 3.
              </p>
            </section>
          )}

          <footer className="qrng-module-nav">
            <button
              type="button" className="qrng-btn-ghost qrng-btn-sm"
              onClick={() => stageIdx > 0 && setStage(STAGES[stageIdx - 1].id)}
              disabled={stageIdx === 0}
            >
              <ArrowLeft size={13} /> {stageIdx > 0 ? STAGES[stageIdx - 1].label : 'Back'}
            </button>
            <span className="qrng-module-count">{stageIdx + 1} / {STAGES.length}</span>
            <button
              type="button" className="qrng-btn-ghost qrng-btn-sm"
              onClick={() => stageIdx < STAGES.length - 1 && setStage(STAGES[stageIdx + 1].id)}
              disabled={stageIdx === STAGES.length - 1}
            >
              {stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1].label : 'Next'} <ArrowRight size={13} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
