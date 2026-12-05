import { useMemo, useState } from 'react'
import {
  KeyRound, Send, Dices, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check,
  Target, ShieldCheck, ShieldAlert, Eye, SlidersHorizontal, AlertTriangle,
} from 'lucide-react'
import {
  ABORT_QBER, checkKey, ketOf, predictedQber, runBB84, secretFraction, sendQubit,
} from '../../lib/quantum/bb84.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the BB84 Quantum Key Distribution project.
//
// The old lab printed one error rate and nothing else: no basis, no qubit, no
// sifting, which is the protocol the project is named after. It also checked
// every sifted bit in public and then "kept" those same bits as the secret
// key. The bench now follows the QRNG / Bell layout with three modules:
//
//   1. **Qubit by qubit**: every qubit as a row (Alice's bit and basis, what
//      Eve did, Bob's basis and result, kept or thrown away), and the circuit
//      of the selected qubit, gate for gate the code track's circuit.
//   2. **Eve and noise**: what fraction of qubits Eve intercepts, and how
//      noisy the channel is, with the error rate both predict.
//   3. **Check the key**: sacrifice a sample of the sifted key to estimate the
//      error rate (QBER), abort above 11%, and see how much of the kept key is
//      still secret after privacy amplification.
//
// Numerics live in lib/quantum/bb84.js, in the code track's convention:
// basis 'Z' is written +, basis 'X' is written ×, and an X-basis step is a
// Hadamard.

const N_MIN = 64
const N_MAX = 4096
const N_STEP = 64
const TABLE_ROWS = 12
const METER_MAX = 0.3

const STAGES = [
  { id: 'stream', label: 'Qubit by qubit' },
  { id: 'eve', label: 'Eve and noise' },
  { id: 'check', label: 'Check the key' },
]

const SYMBOL = { Z: '+', X: '×' }
const pct = (v, d = 1) => `${(v * 100).toFixed(d)}%`

/* One qubit's journey as a circuit. Gates that did not act on this qubit are
   drawn dashed, so the reader sees which ones could have. */
function QubitCircuit({ rec }) {
  const y = 44
  const box = (x, label, on, key) => (
    <g key={key} className={`bb84-gate${on ? ' is-on' : ''}`}>
      <rect x={x - 16} y={y - 16} width="32" height="32" rx="6" />
      <text x={x} y={y + 5} textAnchor="middle">{label}</text>
    </g>
  )
  const meter = (x, key) => (
    <g key={key} className="bb84-gate is-on bb84-meter">
      <rect x={x - 16} y={y - 16} width="32" height="32" rx="6" />
      <path d={`M ${x - 9} ${y + 6} A 10 10 0 0 1 ${x + 9} ${y + 6}`} />
      <line x1={x} y1={y + 6} x2={x + 6} y2={y - 7} />
    </g>
  )
  const eve = rec.eve
  return (
    <div className="bb84-circuit" tabIndex={0} role="region" aria-label="Circuit for this qubit, scrolls sideways">
      <svg viewBox="0 0 560 96" role="img" aria-label={`Circuit for this qubit: Alice ${rec.aBit} in ${rec.aBasis}, ${eve ? `Eve measures in ${eve.basis}, ` : ''}Bob measures in ${rec.bBasis}`}>
        <line className="bb84-wire" x1="20" y1={y} x2="540" y2={y} />
        <rect className={`bb84-zone${eve ? ' is-eve' : ''}`} x="200" y="6" width="180" height="76" rx="8" />
        {box(60, 'X', rec.aBit === 1, 'ax')}
        {box(110, 'H', rec.aBasis === 'X', 'ah')}
        {box(236, 'H', !!eve && eve.basis === 'X', 'eh1')}
        {eve ? meter(290, 'em') : box(290, 'M', false, 'em')}
        {box(344, 'H', !!eve && eve.basis === 'X', 'eh2')}
        {box(440, 'H', rec.bBasis === 'X', 'bh')}
        {meter(500, 'bm')}
        <text className="bb84-caption" x="85" y="90" textAnchor="middle">Alice prepares</text>
        <text className="bb84-caption" x="290" y="90" textAnchor="middle">{eve ? `Eve reads ${eve.bit}, re-sends ${ketOf(eve.bit, eve.basis)}` : 'Eve (not this qubit)'}</text>
        <text className="bb84-caption" x="470" y="90" textAnchor="middle">Bob measures</text>
      </svg>
    </div>
  )
}

export default function BB84Lab() {
  const [stage, setStage] = useState('stream')
  const [n, setN] = useState(1024)
  const [intercept, setIntercept] = useState(0)
  const [noise, setNoise] = useState(0)
  const [sampleFrac, setSampleFrac] = useState(0.25)
  const [records, setRecords] = useState([])
  const [selected, setSelected] = useState(null)
  const [sampleMoved, setSampleMoved] = useState(false)

  const check = useMemo(() => checkKey(records, sampleFrac), [records, sampleFrac])
  const predicted = predictedQber(intercept, noise)
  const decided = check.qber !== null && check.sampled >= 16
  const secret = decided && !check.abort ? secretFraction(check.qber) : 0
  const secretBits = Math.floor(check.kept * secret)

  // Any change to the link throws its qubits away: an error rate left on
  // screen beside a different Eve reads as hers.
  function changeLink(fn) { fn(); setRecords([]); setSelected(null) }
  const opts = { intercept, noise }
  function sendOne() { setRecords((r) => [...r, sendQubit(opts)]); setSelected(null) }
  function sendMany() { setRecords(runBB84(n, opts)); setSelected(null) }

  const shownFrom = records.length > TABLE_ROWS && records.length < N_MIN ? records.length - TABLE_ROWS : 0
  const rows = records.slice(shownFrom, shownFrom + TABLE_ROWS)
  const selIdx = selected ?? (records.length ? (records.length < N_MIN ? records.length - 1 : 0) : null)
  const selRec = selIdx !== null ? records[selIdx] : null

  // ── The coach: one next action, read off the current state ──────────────
  const coach = useMemo(() => {
    const last = records[records.length - 1]
    if (!records.length) {
      return {
        text: 'Press Send one qubit. Alice picks a random bit and one of two ways to send it, called bases: + or ×. Bob measures in a basis he picks at random.',
        cta: { label: 'Send one qubit', do: 'one' },
      }
    }
    if (records.length < 6) {
      const same = last.aBasis === last.bBasis
      return {
        text: `Qubit ${records.length}: Alice sent ${ketOf(last.aBit, last.aBasis)} in basis ${SYMBOL[last.aBasis]}. Bob measured in ${SYMBOL[last.bBasis]} and got ${last.bBit}. ${same
          ? `The bases match, so he got her bit${last.eve || last.flipped ? ' unless something disturbed it' : ' for sure'}. This bit is kept.`
          : 'The bases differ, so his result was a coin toss. This bit will be thrown away.'} Send a few more.`,
        cta: { label: 'Send one qubit', do: 'one' },
      }
    }
    if (records.length < N_MIN) {
      return {
        text: `Of ${records.length} qubits, ${check.sifted} had matching bases and are kept. That is about half. Keeping only these is called sifting. One at a time is slow, so send ${n.toLocaleString()} to build a real key.`,
        cta: { label: `Send ${n.toLocaleString()} qubits`, do: 'many' },
      }
    }
    if (!decided) {
      return sampleFrac < 0.25
        ? {
            text: `Only ${check.sampled} bits are checked. That is too few to measure the error rate. Check a quarter of the key.`,
            cta: { label: 'Check 25% of the key', do: 'sample' },
          }
        : {
            text: `Only ${check.sampled} bits are checked. That is too few to measure the error rate. Send more qubits.`,
            cta: { label: 'Send 1,024 qubits', do: 'many1024' },
          }
    }
    const q = pct(check.qber)
    if (intercept === 0 && noise === 0) {
      return {
        text: `Nobody is listening: the checked bits show ${q} errors. Alice and Bob keep the other ${check.kept.toLocaleString()} bits. Now let Eve listen and see whether they notice.`,
        cta: { label: 'Let Eve intercept every qubit', do: 'eveAll' },
      }
    }
    if (intercept === 0) {
      return check.abort
        ? {
            text: `Noise alone pushed the error rate to ${q}, above 11%, so they give up although nobody listened. They cannot tell noise from Eve, so they must treat every error as hers.`,
            cta: { label: 'Set noise to 2%', do: 'noise2' },
          }
        : {
            text: `With ${pct(noise, 0)} noise and no Eve the error rate is ${q}. Below 11% they keep a key, but a shorter one. Noise looks exactly like Eve, so each error costs as much as if she caused it.`,
            cta: { label: 'Let Eve intercept every qubit', do: 'eveAll' },
          }
    }
    if (check.abort) {
      return intercept >= 0.5
        ? {
            text: `Eve intercepted ${pct(intercept, 0)} of the qubits and the error rate is ${q}, above 11%. Alice and Bob throw the key away. Eve learned bits of a key nobody will use. Can a more careful Eve hide under the line?`,
            cta: { label: 'Intercept only 30%', do: 'eve30' },
          }
        : {
            text: `The error rate is ${q}, above 11%, so Alice and Bob throw the key away. Switch Eve off to compare.`,
            cta: { label: 'Switch Eve off', do: 'eveOff' },
          }
    }
    return {
      text: `Eve intercepted ${pct(intercept, 0)} and the error rate, ${q}, stayed under 11%, so the key is kept. But Eve knows ${check.eveKnows.toLocaleString()} of its ${check.kept.toLocaleString()} bits exactly. So the key is shortened to ${pct(secret, 0)} of its length, which leaves her nothing. This step is called privacy amplification.`,
      jump: 'check',
    }
  }, [records, check, n, decided, sampleFrac, intercept, noise, secret])

  function runCoach(cta) {
    if (cta.do === 'one') sendOne()
    else if (cta.do === 'many') sendMany()
    else if (cta.do === 'sample') setSampleFrac(0.25)
    else if (cta.do === 'many1024') { setN(1024); setRecords(runBB84(1024, opts)); setSelected(null) }
    else if (cta.do === 'eveAll') changeLink(() => setIntercept(1))
    else if (cta.do === 'eve30') changeLink(() => setIntercept(0.3))
    else if (cta.do === 'eveOff') changeLink(() => setIntercept(0))
    else if (cta.do === 'noise2') changeLink(() => setNoise(0.02))
  }

  const stageDone = {
    stream: records.length >= 6,
    eve: intercept > 0 && decided,
    check: decided,
  }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    sifted: records.length >= N_MIN,
    eve: intercept > 0 && records.length >= N_MIN,
    sample: sampleMoved && decided,
    line: intercept > 0 && decided && !check.abort,
  })

  const verdictLamp = !decided
    ? { tone: 'idle', label: 'Not checked' }
    : check.abort
      ? { tone: 'warn', label: 'Key thrown away' }
      : { tone: 'ok', label: 'Key kept' }
  const pos = (v) => `${Math.min(100, (v / METER_MAX) * 100)}%`
  const keyPreview = check.keyA.slice(0, 48).join('')

  return (
    <div className="qrng-lab bb84-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><KeyRound size={14} /> Secret key link</span>
          <span className="qrng-lamps">
            <span className={`qrng-lamp is-${intercept > 0 ? 'warn' : 'idle'}`}>
              <span className="qrng-lamp-dot" /> {intercept > 0 ? `Eve ${pct(intercept, 0)}` : 'No Eve'}
            </span>
            <span className={`qrng-lamp is-${verdictLamp.tone}`} role="status">
              <span className="qrng-lamp-dot" /> {verdictLamp.label}
            </span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> build a secret key that only Alice and Bob know, one qubit at a
            time. Then use the error rate to tell whether Eve was listening.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Error rate (called QBER)</span>
            <span className="qrng-readout-value">{check.qber !== null ? pct(check.qber) : '--'}</span>
            <span className="qrng-readout-meta">
              {records.length
                ? <>
                    <span className="bb84-meta-line">{check.sampleErrors} errors in {check.sampled.toLocaleString()} checked bits</span>
                    <span className="bb84-meta-line">{check.sifted.toLocaleString()} of {records.length.toLocaleString()} qubits had matching bases</span>
                  </>
                : 'No qubits sent yet'}
            </span>
          </div>

          <div className="bb84-display">
            <div className="bell-meter" aria-label="Where the error rate falls between 0% and 30%">
              <div className="bell-meter-track">
                <span className="bell-meter-zone bb84-zone-safe" style={{ width: pos(ABORT_QBER) }} />
                <span className="bell-meter-zone bb84-zone-abort" style={{ left: pos(ABORT_QBER), right: 0 }} />
                <span className="bell-meter-mark" style={{ left: pos(ABORT_QBER) }}><span>11%: give up above this</span></span>
                <span className="bell-meter-mark bb84-mark-eve" style={{ left: pos(0.25) }}><span>25%: Eve reads every qubit</span></span>
                <span className="bb84-predicted" style={{ left: pos(predicted) }} title={`Predicted ${pct(predicted)}`} />
                {check.qber !== null && <span className={`bell-meter-needle${check.abort ? ' bb84-needle-abort' : ''}`} style={{ left: pos(check.qber) }} />}
              </div>
              <div className="bell-meter-scale"><span>0%</span><span>10%</span><span>20%</span><span>30%</span></div>
            </div>
            <div className="bb84-key">
              <span className="qrng-screen-label">
                {decided
                  ? check.abort ? 'Key thrown away' : `Kept key: ${check.kept.toLocaleString()} bits. ${secretBits.toLocaleString()} are secret once it is shortened.`
                  : 'Kept key'}
              </span>
              <code className={`bb84-key-bits${decided && check.abort ? ' is-void' : ''}`}>
                {check.kept ? `${keyPreview}${check.kept > 48 ? '…' : ''}` : '·'}
              </code>
            </div>
            <span className="qrng-screen-hint">
              The dot is the error rate found in the checked bits. The small tick under the bar
              is the error rate to expect from the Eve and noise settings.
            </span>
          </div>
        </div>

        <div className="qrng-transport">
          <label className="qrng-shots">
            <span>Qubits <strong>{n.toLocaleString()}</strong></span>
            <input
              type="range" min={N_MIN} max={N_MAX} step={N_STEP} value={n}
              aria-valuetext={`${n.toLocaleString()} qubits`}
              onChange={(e) => setN(Number(e.target.value))}
            />
          </label>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-ghost" onClick={sendOne}>
              <Send size={15} /> Send one qubit
            </button>
            <button type="button" className="qrng-btn-primary" onClick={sendMany}>
              <Dices size={16} /> Send {n.toLocaleString()} qubits
            </button>
            <button
              type="button" className="qrng-btn-ghost qrng-btn-icon"
              onClick={() => { setRecords([]); setSelected(null) }} disabled={!records.length}
              aria-label="Clear results" title="Clear results"
            >
              <RotateCcw size={14} />
            </button>
          </div>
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
              {st.id === 'stream' && records.length > 0 && <span className="qrng-rail-note">{records.length.toLocaleString()} sent</span>}
              {st.id === 'eve' && <span className="qrng-rail-note">{intercept > 0 ? `Eve ${pct(intercept, 0)}` : 'no Eve'}</span>}
              {st.id === 'check' && decided && <span className="qrng-rail-note">{check.abort ? 'thrown away' : 'kept'}</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'stream' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The qubits</span>
                <span className="qrng-stage-note">
                  A basis is a way to send and read a bit. + uses the states |0⟩ and |1⟩. × uses |+⟩
                  and |−⟩. Click a row to see its circuit.
                </span>
              </header>

              {records.length ? (
                <>
                  <div className="bb84-table-wrap" tabIndex={0} role="region" aria-label="Qubit ledger, scrolls sideways">
                    <table className="bb84-table">
                      <thead>
                        <tr>
                          <th>#</th><th>Alice’s bit</th><th>She sent</th><th>Eve read</th><th>Bob read</th><th>What happens</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r, j) => {
                          const i = shownFrom + j
                          const status = !r.kept ? 'Thrown away' : r.ticket < sampleFrac ? (r.error ? 'Checked: error' : 'Checked') : r.error ? 'Kept: error' : 'Kept'
                          return (
                            <tr
                              key={i}
                              className={`${r.kept ? '' : 'is-dropped'}${r.error ? ' is-error' : ''}${i === selIdx ? ' is-selected' : ''}`}
                              onClick={() => setSelected(i)}
                              aria-selected={i === selIdx}
                            >
                              <td>{i + 1}</td>
                              <td>{r.aBit} in {SYMBOL[r.aBasis]}</td>
                              <td>{ketOf(r.aBit, r.aBasis)}</td>
                              <td>{r.eve ? `${SYMBOL[r.eve.basis]} → ${r.eve.bit}` : '·'}</td>
                              <td>{SYMBOL[r.bBasis]} → {r.bBit}{r.flipped ? '*' : ''}</td>
                              <td>{status}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  <span className="qrng-screen-hint">
                    {records.length > TABLE_ROWS
                      ? `Showing qubits ${shownFrom + 1} to ${shownFrom + rows.length} of ${records.length.toLocaleString()}. `
                      : ''}
                    {noise > 0 ? 'A * marks a result the channel noise flipped.' : ''}
                  </span>
                  {selRec && (
                    <>
                      <QubitCircuit rec={selRec} />
                      <p className="qrng-fault-hint">
                        Qubit {selIdx + 1}: Alice {selRec.aBit ? 'wrote a 1 with X' : 'wrote a 0 (no X)'}
                        {selRec.aBasis === 'X' ? ' and sent it in × with H' : ' and sent it in + (no H)'}.
                        Bob measured in {SYMBOL[selRec.bBasis]}{selRec.bBasis === 'X' ? ', so he applied H before reading' : ', so he read it directly'}.
                        {selRec.aBasis === selRec.bBasis
                          ? ' Same basis: he reads her bit for sure, unless Eve or noise got in the way.'
                          : ' Different bases: his result was a coin toss, and this bit is thrown away.'}
                        {' '}Dashed gates did not act on this qubit. Code step 1 builds this circuit.
                      </p>
                    </>
                  )}
                </>
              ) : (
                <p className="qrng-empty">Press <strong>Send one qubit</strong> to follow one qubit from Alice to Bob.</p>
              )}
            </section>
          )}

          {stage === 'eve' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The channel</span>
                <span className="qrng-stage-note">
                  Eve measures a qubit in a basis she guesses, then sends Bob a new qubit that
                  matches what she read. Changing either slider clears the qubits already sent.
                </span>
              </header>

              <div className="lab-sliders">
                <label className="qrng-shots">
                  <span>
                    <Eye size={13} /> Eve intercepts: <strong>{pct(intercept, 0)}</strong>
                    <span className="qrng-shots-sub"> of the qubits</span>
                  </span>
                  <input
                    type="range" min="0" max="1" step="0.05" value={intercept}
                    aria-valuetext={`${pct(intercept, 0)} of the qubits`}
                    onChange={(e) => { const v = Number(e.target.value); changeLink(() => setIntercept(v)) }}
                  />
                </label>
                <label className="qrng-shots">
                  <span>
                    <SlidersHorizontal size={13} /> Channel noise: <strong>{pct(noise, 0)}</strong>
                    <span className="qrng-shots-sub"> chance a bit flips on the way</span>
                  </span>
                  <input
                    type="range" min="0" max="0.15" step="0.01" value={noise}
                    aria-valuetext={`${pct(noise, 0)} chance a bit flips`}
                    onChange={(e) => { const v = Number(e.target.value); changeLink(() => setNoise(v)) }}
                  />
                </label>
              </div>

              <div className="bell-state-card">
                <span className="qrng-stream-label">Why Eve leaves errors</span>
                <p className="qrng-fault-hint">
                  Take a qubit that is kept, so Alice and Bob used the same basis. Half the time
                  Eve guesses that basis too. She reads the bit and sends on the same state, and
                  leaves no trace.
                </p>
                <p className="qrng-fault-hint">
                  The other half she uses the wrong basis. Her result is a coin toss, and the
                  qubit she sends on is in the wrong basis. Bob then reads the wrong bit half the
                  time. So each qubit Eve reads gives an error with chance ½ × ½ = ¼.
                </p>
                <p className="qrng-fault-hint">
                  Error rate to expect: {pct(intercept, 0)} × ¼{noise > 0 ? ` combined with ${pct(noise, 0)} noise` : ''} = <strong>{pct(predicted)}</strong>.
                  {predicted > ABORT_QBER ? ' That is above the 11% line, so Alice and Bob will throw the key away.' : ' That is under the 11% line, so Alice and Bob will keep a key.'}
                </p>
              </div>

              <p className="qrng-inert">
                <AlertTriangle size={14} /> Eve cannot copy the qubit and measure the copy
                later, once the bases are announced. No device can copy an unknown quantum state
                (the no-cloning theorem). She has to measure now, and guess.
              </p>
            </section>
          )}

          {stage === 'check' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Keep, check, decide</span>
                <span className="qrng-stage-note">
                  After Bob has measured, both say in public which bases they used, but never the
                  bits. They keep the bits where the bases match. This is called sifting.
                </span>
              </header>

              <label className="qrng-shots">
                <span>
                  <SlidersHorizontal size={13} /> Check <strong>{pct(sampleFrac, 0)}</strong>
                  <span className="qrng-shots-sub"> of the kept bits. They are compared in public, then thrown away.</span>
                </span>
                <input
                  type="range" min="0" max="0.6" step="0.05" value={sampleFrac}
                  aria-valuetext={`${pct(sampleFrac, 0)} of the sifted key`}
                  onChange={(e) => { setSampleFrac(Number(e.target.value)); setSampleMoved(true) }}
                />
              </label>

              {records.length ? (
                <table className="bb84-ledger">
                  <tbody>
                    <tr><th>Qubits sent</th><td>{check.sent.toLocaleString()}</td></tr>
                    <tr><th>Bases matched (sifted)</th><td>{check.sifted.toLocaleString()}</td></tr>
                    <tr><th>Compared in public</th><td>{check.sampled.toLocaleString()}, with {check.sampleErrors} errors</td></tr>
                    <tr><th>Error rate found</th><td>{check.qber !== null ? pct(check.qber) : '--'}{check.sampled > 0 && check.sampled < 16 ? ' (too few to trust)' : ''}</td></tr>
                    <tr><th>Kept</th><td>{check.kept.toLocaleString()} bits{check.keptErrors ? `, ${check.keptErrors} still wrong until they are corrected` : ''}</td></tr>
                    <tr><th>Secret after shortening</th><td>{decided ? (check.abort ? 'none: key thrown away' : `${secretBits.toLocaleString()} bits (${pct(secret, 0)})`) : '--'}</td></tr>
                  </tbody>
                </table>
              ) : (
                <p className="qrng-empty">Send some qubits first.</p>
              )}

              {decided && (
                <div className={`qrng-attack-verdict${check.abort ? ' is-broken' : ' is-safe'}`}>
                  {check.abort ? <ShieldAlert size={15} /> : <ShieldCheck size={15} />}
                  <span>
                    {check.abort
                      ? <><strong>Throw it away.</strong> {pct(check.qber)} is above 11%. At that error rate no amount of shortening leaves a secret key, so Alice and Bob start again.</>
                      : <><strong>Keep.</strong> {pct(check.qber)} is under 11%. First the wrong bits are fixed (error correction). Then the key is shortened until nothing Eve could know is left (privacy amplification).</>}
                  </span>
                </div>
              )}

              <p className="qrng-alpha-note">
                Where 11% comes from. Fixing errors at rate Q uses up a share h(Q) of every kept
                bit. Removing what Eve knows uses up another h(Q). Here h is a formula called the
                binary entropy. What is left is 1 − 2h(Q) of the key, and that reaches zero at
                Q ≈ 11.0%. One more thing: Alice and Bob must be sure the public messages really
                come from each other. BB84 needs that to be true and cannot check it by itself.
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
