import { useMemo, useState } from 'react'
import {
  Binary, Dices, Zap, RotateCcw, ArrowLeft, ArrowRight, Check, Compass, Wand2, Target,
  EyeOff, Eye, Shuffle, ListOrdered, FastForward, Cpu,
} from 'lucide-react'
import {
  MIN_INPUTS, MAX_INPUTS, toBits, presets, randomBalanced, classify, linearForm, countOnes,
  kickback, probabilities, sampleOnce, sampleCounts, mysteryOracle, classicalPlan,
  classicalVerdict, randomGuessError, constantTable, linearTable,
} from '../../lib/quantum/oracles.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the Deutsch–Jozsa / Bernstein–Vazirani project.
//
// The old lab simulated nothing: the Deutsch–Jozsa result was hard-coded per
// preset ("we show 111 / 100 as representative"), and "Run 1 query" in
// Bernstein–Vazirani printed back the secret the student had just typed. There
// was no oracle to build, no phase kickback to see and no classical search to
// count. It is now laid out like the QRNG and Bell benches, with three modules:
//
//   1. **Oracle**: the truth table of f, every output clickable, with presets
//      and a hidden "mystery" oracle. The display shows the input amplitudes
//      right after the oracle, so the kickback of f(x) into a sign is visible.
//   2. **Quantum query**: the drawn circuit, one call to the oracle, and the
//      exact outcome distribution. All zeros means constant; for f = s·x the
//      result is s. A function that breaks the promise gives a mixed answer.
//   3. **Classical**: the same oracle asked one input at a time, until a
//      program that must be certain can stop: 2^(n−1) + 1 for a constant f,
//      n for the secret. It also says what changes if guessing is allowed.
//
// Numerics live in lib/quantum/oracles.js, in the code track's convention
// (bit i of x is qubit i, printed q(n−1) … q0).

const SHOTS = 1024

const STAGES = [
  { id: 'oracle', label: 'Oracle' },
  { id: 'query', label: 'Quantum query' },
  { id: 'classical', label: 'Classical' },
]

const pct = (v) => `${(v * 100).toFixed(1)}%`
const KIND_LABEL = { constant: 'Constant', balanced: 'Balanced', neither: 'Neither' }

export default function OracleLab() {
  const [stage, setStage] = useState('oracle')

  const [n, setN] = useState(3)
  const [table, setTable] = useState(() => presets(3)[2].table)
  const [hidden, setHidden] = useState(false)
  const [built, setBuilt] = useState({ balanced: true })

  const [lastShot, setLastShot] = useState(null)
  const [counts, setCounts] = useState(null)
  const [queried, setQueried] = useState({})
  const [mysteryShot, setMysteryShot] = useState(false)
  const [mysterySolved, setMysterySolved] = useState(false)

  const [question, setQuestion] = useState('dj')
  const [asked, setAsked] = useState(0)
  const [classicalDone, setClassicalDone] = useState({})

  const N = 2 ** n
  const kind = classify(table)
  const lin = linearForm(table, n)
  const ones = countOnes(table)
  const probs = useMemo(() => probabilities(table), [table])
  const kick = useMemo(() => kickback(table), [table])
  const plan = classicalPlan(question, n)
  const classical = classicalVerdict(question, table, n, asked)
  const bvReady = !!lin && lin.b === 0
  // A hidden oracle must not leak its kind through a disabled button.
  const bvBlocked = question === 'bv' && !bvReady && !hidden

  // Any change to the oracle throws every result it produced away.
  function setOracle(next, { secret = false } = {}) {
    setTable(next)
    setHidden(secret)
    setLastShot(null)
    setCounts(null)
    setAsked(0)
    setMysteryShot(false)
    if (!secret) {
      const k = classify(next)
      setBuilt((b) => ({ ...b, [k]: true }))
    }
  }
  function changeN(next) {
    setN(next)
    setOracle(presets(next)[2].table)
  }
  const toggleCell = (x) => setOracle(table.map((v, i) => (i === x ? 1 - v : v)))
  const pickBalanced = () => setOracle(randomBalanced(n))
  const pickMystery = () => setOracle(mysteryOracle(n), { secret: true })
  function reveal() {
    setHidden(false)
    setBuilt((b) => ({ ...b, [kind]: true }))
    if (mysteryShot) setMysterySolved(true)
  }

  function runOnce() {
    setLastShot(sampleOnce(probs))
    setQueried((q) => ({ ...q, [kind]: true }))
    if (hidden) setMysteryShot(true)
  }
  function runMany() {
    setCounts(sampleCounts(probs, SHOTS))
  }

  function queryTo(k) {
    const next = Math.min(k, plan.length)
    setAsked(next)
    const v = classicalVerdict(question, table, n, next)
    if (v.done) setClassicalDone((d) => ({ ...d, [question]: true }))
  }
  function queryAll() {
    let k = asked
    while (k < plan.length && !classicalVerdict(question, table, n, k).done) k++
    queryTo(k)
  }
  function changeQuestion(q) {
    setQuestion(q)
    setAsked(0)
  }

  const shotBits = lastShot === null ? null : toBits(lastShot, n)
  const shotVerdict = lastShot === null ? null : lastShot === 0 ? 'All zeros: constant' : 'Not all zeros: balanced'
  const half = N / 2
  const guessK = Math.min(4, half)

  // ── The coach: one next action, read off the current state ──────────────
  const coach = useMemo(() => {
    if (stage === 'oracle') {
      if (hidden) {
        return { text: 'This oracle is hidden, like a sealed box. You can only learn about it by calling it. Test it with one quantum query.', jump: 'query' }
      }
      if (kind === 'neither') {
        return {
          text: `f gives 1 for ${ones} of the ${N} inputs, so it is neither constant nor balanced. Deutsch-Jozsa only works for certain on those two kinds.`,
          cta: { label: 'Make it balanced', do: 'balanced' },
        }
      }
      const other = kind === 'constant' ? 'balanced' : 'constant'
      return {
        text: `f is ${kind}. In the chart, every input with f(x) = 1 now has a negative amplitude, and the output qubit did not change. The oracle wrote its answer into the signs. This is called phase kickback.${built[other] ? '' : ` Click some outputs in the table, or pick a preset, to build a ${other} function too.`}`,
        jump: 'query',
      }
    }

    if (stage === 'query') {
      if (lastShot === null && !counts) {
        return { text: `Press Run 1 query. The circuit calls the oracle once, then measures the ${n} input qubits.`, cta: { label: 'Run 1 query', do: 'once' } }
      }
      if (hidden) {
        return {
          text: lastShot === null
            ? 'Run one query on the hidden oracle first.'
            : `Measured ${shotBits}. ${shotVerdict}${lastShot ? `, and if f is s·x, then s = ${shotBits}` : ''}. Reveal the oracle to check.`,
          cta: lastShot === null ? { label: 'Run 1 query', do: 'once' } : { label: 'Reveal the oracle', do: 'reveal' },
        }
      }
      if (kind === 'neither') {
        return {
          text: `For this f the chance of all zeros is ${pct(probs[0])}. That is neither 100% nor 0%, so one shot cannot settle anything. The circuit gives a sure answer only when f is constant or balanced.`,
          cta: counts ? { label: 'Make it balanced', do: 'balanced' } : { label: `Run ${SHOTS.toLocaleString()} shots`, do: 'many' },
        }
      }
      if (lastShot === null) {
        return { text: 'Press Run 1 query to read an answer from one call.', cta: { label: 'Run 1 query', do: 'once' } }
      }
      const intro = kind === 'constant'
        ? `All zeros, and it would be every time: a constant f always sends the input qubits back to ${toBits(0, n)}. One call decided it.`
        : lin
          ? `Measured ${shotBits}, not all zeros, so f is balanced. This f is also s·x with s = ${shotBits}, so Bernstein-Vazirani read the whole secret from the same single call.`
          : `Measured ${shotBits}, not all zeros, so f is balanced. A balanced f can never give all zeros: at ${toBits(0, n)} the plus and minus signs cancel exactly.`
      if (!queried.constant) return { text: `${intro} Now try a constant function.`, cta: { label: 'Use constant 0', do: 'const0' } }
      if (!queried.balanced) return { text: `${intro} Now try a balanced function.`, cta: { label: 'Use a random balanced function', do: 'balanced' } }
      if (!mysterySolved) return { text: `${intro} Now test an oracle you cannot see.`, cta: { label: 'Hand me a mystery oracle', do: 'mystery' } }
      return { text: `${intro} Next, count how many calls a classical program needs for the same answers.`, jump: 'classical' }
    }

    if (bvBlocked) {
      return {
        text: 'Bernstein-Vazirani needs f(x) = s·x for some secret s. This f does not have that form, so there is no secret to find.',
        cta: { label: 'Use the parity function', do: 'parity' },
      }
    }
    if (question === 'bv') {
      if (!classical.done) {
        return { text: `To learn s, ask for f at the ${n} input${n === 1 ? '' : 's'} with a single 1 bit (${plan.map((x) => toBits(x, n)).join(', ')}). Each answer is one bit of s. Press Query next input.` }
      }
      return {
        text: `${n} queries, one per bit, found s = ${classical.answer}. The quantum circuit read all ${n} bits from one call. Guessing does not close this gap: each classical answer is one bit, and s has ${n}.`,
        ...(classicalDone.dj ? {} : { cta: { label: 'Ask constant or balanced instead', do: 'dj' } }),
      }
    }
    if (!classical.done) {
      return {
        text: `A classical program asks for f(x) one input at a time. Asking in order, it can stop at the first answer that differs from f(${toBits(0, n)}). If they keep agreeing, it needs ${half + 1} answers to be sure. Press Query next input.`,
      }
    }
    const guess = n >= 3
      ? ` A program that may be wrong now and then could ask ${guessK} random inputs and guess "constant" if they agree. For a balanced f it would be wrong ${pct(randomGuessError(n, guessK))} of the time. So the big gap in Deutsch-Jozsa is about being certain.`
      : ''
    const tail = `Certain after ${asked} ${asked === 1 ? 'query' : 'queries'}: ${classical.answer}. The quantum circuit used one.${guess}`
    if (hidden) return { text: `${tail} Reveal the oracle to check.`, cta: { label: 'Reveal the oracle', do: 'reveal' } }
    if (kind !== 'constant') return { text: `${tail} Now try the worst case, a constant function.`, cta: { label: 'Use constant 0', do: 'const0' } }
    if (!classicalDone.bv) return { text: tail, cta: { label: 'Ask for the secret s instead', do: 'bv' } }
    return { text: tail }
  }, [stage, hidden, kind, ones, N, built, lastShot, counts, n, shotBits, shotVerdict, probs, lin, queried, mysterySolved, question, classical, classicalDone, half, guessK, asked, bvBlocked, plan])

  function runCoach(cta) {
    if (cta.do === 'balanced') pickBalanced()
    else if (cta.do === 'once') runOnce()
    else if (cta.do === 'many') runMany()
    else if (cta.do === 'reveal') reveal()
    else if (cta.do === 'mystery') pickMystery()
    else if (cta.do === 'const0') setOracle(constantTable(n, 0))
    else if (cta.do === 'parity') setOracle(linearTable(n, N - 1))
    else if (cta.do === 'dj' || cta.do === 'bv') changeQuestion(cta.do)
  }

  const stageDone = {
    oracle: !!(built.constant && built.balanced),
    query: !!(queried.constant && queried.balanced && mysterySolved),
    classical: !!(classicalDone.dj && classicalDone.bv),
  }

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    kickback: stageDone.oracle,
    queried: !!(queried.constant && queried.balanced),
    classical: stageDone.classical,
  })
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  const lamp = hidden
    ? { tone: 'busy', label: 'Hidden oracle' }
    : { tone: kind === 'neither' ? 'warn' : 'ok', label: `${KIND_LABEL[kind]}${lin ? `, s = ${toBits(lin.s, n)}` : ''}` }

  const many = N > 8
  const cellValue = (x) => (hidden ? '?' : table[x])

  return (
    <div className="qrng-lab oracle-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Binary size={14} /> Hidden function</span>
          <span className="qrng-lamps">
            <span className={`qrng-lamp is-${lamp.tone}`} role="status">
              <span className="qrng-lamp-dot" /> {lamp.label}
            </span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> learn something about a hidden function f with <strong>one</strong> call
            to it. Then count how many calls a classical (ordinary) program needs for the same answer.
          </span>
        </p>

        {stage === 'oracle' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Function f</span>
              <span className="qrng-readout-value oracle-readout-word">{hidden ? 'Hidden' : KIND_LABEL[kind]}</span>
              <span className="qrng-readout-meta">
                {hidden ? 'Only calls can tell you' : `f(x) = 1 for ${ones} of ${N} inputs`}
                {!hidden && lin && <><br />f(x) = s·x{lin.b ? ' ⊕ 1' : ''}, s = {toBits(lin.s, n)}</>}
              </span>
            </div>
            <div className="oracle-display">
              <div className="qrng-hist-head">
                <span className="qrng-screen-label">Amplitude of each input after the oracle</span>
              </div>
              {hidden ? (
                <p className="oracle-hidden-note"><EyeOff size={14} /> Hidden. You cannot look at a quantum state directly. Only a measurement tells you anything.</p>
              ) : (
                <>
                  <div className="grover-plot" style={{ '--_cols': N }} role="img" aria-label="Signed amplitude of each input after the oracle">
                    <span className="grover-zero" />
                    {kick.map((a, x) => (
                      <div key={x} className="grover-col" title={`x = ${toBits(x, n)}: f(x) = ${table[x]}, amplitude ${a < 0 ? '−' : '+'}${Math.abs(a).toFixed(3)}`}>
                        <span className="grover-half is-pos"><span className="grover-bar" style={{ height: `${Math.max(0, a) * 100}%` }} /></span>
                        <span className="grover-half is-neg"><span className="grover-bar is-neg" style={{ height: `${Math.max(0, -a) * 100}%` }} /></span>
                      </div>
                    ))}
                  </div>
                  <div className={`grover-col-labels${many ? ' is-many' : ''}`} style={{ '--_cols': N }}>
                    {kick.map((_, x) => <span key={x}>{toBits(x, n)}</span>)}
                  </div>
                </>
              )}
              <span className="qrng-screen-hint">
                Every input starts at +1/√{N}. Where f(x) = 1, the oracle flips the bar below the
                line (a minus sign). The output qubit, set to |−⟩ beforehand, ends as it started.
              </span>
            </div>
          </div>
        )}

        {stage === 'query' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Measured inputs</span>
              <span className="qrng-readout-value">{shotBits ?? '--'}</span>
              <span className="qrng-readout-meta">
                {shotVerdict ?? 'No query yet'}
                <br />P(all zeros) = {hidden ? '?' : pct(probs[0])}
              </span>
            </div>
            <div className="oracle-display">
              <div className="qrng-hist-head">
                <span className="qrng-screen-label">{hidden ? 'Results so far (the chances are hidden)' : 'Chance of each result'}</span>
              </div>
              <div className={`qrng-bars oracle-outcomes${many ? ' is-many' : ''}`} style={{ '--_bars': N }}>
                {probs.map((p, y) => {
                  const c = counts?.[y]
                  const shown = hidden ? (counts ? c / SHOTS : 0) : p
                  return (
                    <div
                      key={y}
                      className={`qrng-bar-col${y === lastShot ? ' is-hit' : ''}${shown === 0 ? ' is-empty' : ''}`}
                      title={`${toBits(y, n)}: ${hidden ? '?' : pct(p)}${counts ? `, ${c} of ${SHOTS} shots` : ''}`}
                    >
                      <div className="qrng-bar-track">
                        {!many && shown > 0 && <span className="qrng-bar-count">{(shown * 100).toFixed(shown === 1 ? 0 : 1)}%</span>}
                        <div className="qrng-bar-fill" style={{ height: `${(shown / 1.2) * 100}%` }} />
                      </div>
                      <span className="qrng-bar-label">{toBits(y, n)}</span>
                    </div>
                  )
                })}
              </div>
              <span className="qrng-screen-hint">
                {counts ? `${SHOTS.toLocaleString()} shots: ${counts[0]} gave all zeros. ` : ''}
                The outlined label marks your last single query. A constant f gives all zeros every time. A balanced f never does.
              </span>
            </div>
          </div>
        )}

        {stage === 'classical' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Classical queries</span>
              <span className="qrng-readout-value">{asked}</span>
              <span className="qrng-readout-meta">
                {classical.done ? <>Certain: {question === 'bv' ? `s = ${classical.answer}` : classical.answer}</> : 'Not certain yet'}
                <br />Quantum: 1 query
              </span>
            </div>
            <div className="oracle-display">
              <div className="qrng-hist-head">
                <span className="qrng-screen-label">What the classical program has seen</span>
              </div>
              <div className={`oracle-table is-compact${many ? ' is-many' : ''}`}>
                {table.map((_, x) => {
                  const order = classical.asked.indexOf(x)
                  const seen = order >= 0
                  return (
                    <span key={x} className={`oracle-cell${seen ? ' is-seen' : ''}${seen && table[x] ? ' is-one' : ''}`}>
                      <span className="oracle-cell-x">{toBits(x, n)}</span>
                      <span className="oracle-cell-f">{seen ? table[x] : '?'}</span>
                      {seen && <span className="oracle-cell-order">#{order + 1}</span>}
                    </span>
                  )
                })}
              </div>
              <span className="qrng-screen-hint">
                {question === 'bv'
                  ? `Plan: ask the ${n} inputs with a single 1 bit. Each answer is one bit of s.`
                  : `Plan: ask inputs in order until one differs from the first, or ${half + 1} agree.`}
              </span>
            </div>
          </div>
        )}

        <div className="qrng-transport">
          {stage === 'oracle' && (
            <>
              <label className="qrng-shots">
                <span>Input qubits <strong>{n}</strong> <span className="qrng-shots-sub">· {N} inputs</span></span>
                <input type="range" min={MIN_INPUTS} max={MAX_INPUTS} step={1} value={n} aria-valuetext={`${n} input qubits, ${N} inputs`} onChange={(e) => changeN(Number(e.target.value))} />
              </label>
              <div className="qrng-control-btns">
                <button type="button" className="qrng-btn-ghost" onClick={pickBalanced}><Shuffle size={15} /> Random balanced</button>
                <button type="button" className="qrng-btn-primary" onClick={pickMystery}><EyeOff size={15} /> Mystery oracle</button>
              </div>
            </>
          )}
          {stage === 'query' && (
            <div className="qrng-control-btns">
              <button type="button" className="qrng-btn-primary" onClick={runOnce}><Zap size={16} /> Run 1 query</button>
              <button type="button" className="qrng-btn-ghost" onClick={runMany}><Dices size={15} /> Run {SHOTS.toLocaleString()} shots</button>
              {hidden
                ? <button type="button" className="qrng-btn-ghost" onClick={reveal}><Eye size={15} /> Reveal the oracle</button>
                : <button type="button" className="qrng-btn-ghost" onClick={pickMystery}><EyeOff size={15} /> Mystery oracle</button>}
              <button
                type="button" className="qrng-btn-ghost qrng-btn-icon"
                onClick={() => { setLastShot(null); setCounts(null) }} disabled={lastShot === null && !counts}
                aria-label="Clear results" title="Clear results"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          )}
          {stage === 'classical' && (
            <div className="qrng-control-btns">
              <button type="button" className="qrng-btn-primary" onClick={() => queryTo(asked + 1)} disabled={classical.done || bvBlocked}>
                <ListOrdered size={16} /> Query next input
              </button>
              <button type="button" className="qrng-btn-ghost" onClick={queryAll} disabled={classical.done || bvBlocked}>
                <FastForward size={15} /> Query until certain
              </button>
              <button
                type="button" className="qrng-btn-ghost qrng-btn-icon"
                onClick={() => setAsked(0)} disabled={asked === 0}
                aria-label="Start over" title="Start over"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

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
              {st.id === 'query' && shotBits && <span className="qrng-rail-note">{shotBits}</span>}
              {st.id === 'classical' && asked > 0 && <span className="qrng-rail-note">{asked} asked</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'oracle' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Truth table of f</span>
                <span className="qrng-stage-note">
                  f takes {n} input bit{n === 1 ? '' : 's'} and returns one bit. Click an output to flip it.
                </span>
              </header>
              <div className="oracle-presets">
                {presets(n).map((p) => (
                  <button
                    key={p.id} type="button"
                    className={`oracle-preset${!hidden && p.table.every((v, i) => v === table[i]) ? ' is-on' : ''}`}
                    onClick={() => setOracle(p.table)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className={`oracle-table${many ? ' is-many' : ''}`} role="group" aria-label="Truth table">
                {table.map((_, x) => (
                  <button
                    key={x}
                    type="button"
                    className={`oracle-cell is-seen${!hidden && table[x] ? ' is-one' : ''}`}
                    onClick={() => toggleCell(x)}
                    disabled={hidden}
                  >
                    <span className="sr-only">f(</span>
                    <span className="oracle-cell-x">{toBits(x, n)}</span>
                    <span className="sr-only">) =</span>{' '}
                    <span className="oracle-cell-f">{cellValue(x)}</span>
                  </button>
                ))}
              </div>
              {hidden && (
                <button type="button" className="qrng-inline-fix" onClick={reveal}><Eye size={13} /> Reveal the oracle</button>
              )}
              <p className="qrng-fault-hint">
                <strong>Constant:</strong> the same output for every input. <strong>Balanced:</strong> 1 for
                exactly half the inputs. Deutsch-Jozsa is told in advance that f is one of these two.
              </p>
              <p className="qrng-fault-hint">
                <strong>Bernstein-Vazirani</strong> is told that f(x) = s·x. To work that out, multiply
                the bits of x and a secret string s in pairs and add them up. f is 1 if the total is
                odd and 0 if it is even. Such an f is balanced unless s is all zeros.
              </p>
            </section>
          )}

          {stage === 'query' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The circuit</span>
                <span className="qrng-stage-note">The same circuit answers both questions. Only how you read the result changes.</span>
              </header>
              <div className="oracle-circuit-scroll">
                <div className="oracle-circuit" style={{ '--_rows': n + 1 }} role="img" aria-label={`Circuit on ${n} input qubits and one output qubit`}>
                  {Array.from({ length: n + 1 }, (_, r) => {
                    const out = r === n
                    const row = r + 1
                    return (
                      <span key={r} className="oracle-row" style={{ gridRow: row }}>
                        <span className="oracle-wire" style={{ gridRow: row }} aria-hidden="true" />
                        <span className="oracle-qlabel" style={{ gridRow: row }}>{out ? 'out' : `q${r}`}</span>
                        {out && <span className="grover-gate oracle-gate" style={{ gridRow: row, gridColumn: 2 }}>X</span>}
                        <span className="grover-gate oracle-gate" style={{ gridRow: row, gridColumn: 3 }}>H</span>
                        {!out && <span className="grover-gate oracle-gate" style={{ gridRow: row, gridColumn: 5 }}>H</span>}
                        {!out && <span className="qrng-meter oracle-gate" style={{ gridRow: row, gridColumn: 6 }}>M</span>}
                      </span>
                    )
                  })}
                  <span className="oracle-box" style={{ gridRow: `1 / span ${n + 1}` }}>
                    Oracle<small>{hidden ? 'hidden' : 'f'}</small>
                  </span>
                </div>
              </div>
              <ol className="oracle-steps">
                <li><strong>X then H on the output qubit</strong> puts it in |−⟩ = (|0⟩ − |1⟩)/√2.</li>
                <li><strong>H on every input</strong> gives all {N} inputs the same amplitude, 1/√{N}.</li>
                <li><strong>One call to the oracle</strong> flips the sign of each input where f(x) = 1 (phase kickback).</li>
                <li>
                  <strong>H on every input again</strong> makes the signs add up or cancel
                  (interference). The amplitude of all zeros becomes the average of the {N} signs:
                  1 or −1 if f is constant, 0 if it is balanced. For f = s·x, every amplitude
                  cancels except the one at s.
                </li>
              </ol>
              <p className="qrng-alpha-note">
                The oracle is called once, on a superposition. That is not the same as reading all {N}{' '}
                values of f. A measurement returns just {n} bits, and here those bits answer one
                question about f, not its whole table.
              </p>
            </section>
          )}

          {stage === 'classical' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The question</span>
                <span className="qrng-stage-note">A classical program can only ask for f(x), one input per query.</span>
              </header>
              <div className="qrng-source-grid">
                <button type="button" className={`qrng-source${question === 'dj' ? ' is-on' : ''}`} aria-pressed={question === 'dj'} onClick={() => changeQuestion('dj')}>
                  <span className="qrng-source-title"><Cpu size={14} /> Constant or balanced?</span>
                  <span className="qrng-source-blurb">Deutsch-Jozsa. Up to {half + 1} queries to be certain. The quantum circuit needs 1.</span>
                </button>
                <button type="button" className={`qrng-source${question === 'bv' ? ' is-on' : ''}`} aria-pressed={question === 'bv'} onClick={() => changeQuestion('bv')}>
                  <span className="qrng-source-title"><Cpu size={14} /> What is s?</span>
                  <span className="qrng-source-blurb">Bernstein-Vazirani. Always {n} queries, one per bit. The quantum circuit needs 1.</span>
                </button>
              </div>
              <div className="grover-table-wrap" tabIndex={0} role="region" aria-label="Queries needed by input size, scrolls sideways">
                <table className="grover-table">
                  <thead>
                    <tr><th scope="col">Input bits n</th><th scope="col">To be certain</th><th scope="col">Guessing from {guessK}</th><th scope="col">To find s</th><th scope="col">Quantum</th></tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: MAX_INPUTS - MIN_INPUTS + 1 }, (_, i) => MIN_INPUTS + i).map((m) => (
                      <tr key={m} className={m === n ? 'is-current' : undefined}>
                        <td>{m}</td>
                        <td>{2 ** (m - 1) + 1}</td>
                        <td>{m >= 3 ? `wrong ≤ ${pct(randomGuessError(m, Math.min(4, 2 ** (m - 1))))}` : '·'}</td>
                        <td>{m}</td>
                        <td>1</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="qrng-alpha-note">
                For n = 50 a classical program that must be certain can need over 10¹⁴ queries for
                Deutsch-Jozsa, and the quantum circuit still needs one. But a few random queries
                give the right answer almost always. So the famous gap only holds against programs
                that must be certain. The gap in Bernstein-Vazirani, n queries against 1, holds
                even with guessing.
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
