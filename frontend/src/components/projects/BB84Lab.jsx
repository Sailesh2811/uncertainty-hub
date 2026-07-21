import { useMemo, useState } from 'react'
import { KeyRound, Play, ShieldAlert, ShieldCheck } from 'lucide-react'

// Interactive BB84 explorer for the Quantum Key Distribution project.
//
// Students toggle an eavesdropper and run the protocol over a stream of qubits.
// The lab simulates prepare/measure statistics directly (no circuit needed): a
// matching basis transfers the bit faithfully; a mismatched basis randomizes it.
// With Eve on, her wrong-basis interceptions push the sifted-key error rate
// (QBER) toward 25%, which is the eavesdropper's tell-tale signature.

const BASES = ['Z', 'X']
const THRESHOLD = 11 // % QBER above which Alice and Bob abort

function rand() {
  return Math.random() < 0.5 ? 0 : 1
}
function randBasis() {
  return BASES[rand()]
}

function runBB84(n, eve) {
  let sifted = 0
  let errors = 0
  const sample = []
  for (let i = 0; i < n; i++) {
    const aBit = rand()
    const aBase = randBasis()
    const bBase = randBasis()

    // The qubit reaching Bob: in no-Eve case it is (aBit, aBase). If Eve
    // intercepts, she measures in a random basis and re-sends what she saw.
    let carrierBit = aBit
    let carrierBase = aBase
    if (eve) {
      const eBase = randBasis()
      // Eve's result: faithful if her basis matches Alice's, else a coin flip.
      const eBit = eBase === aBase ? aBit : rand()
      carrierBit = eBit
      carrierBase = eBase
    }

    // Bob: faithful if his basis matches the carrier's basis, else random.
    const bBit = bBase === carrierBase ? carrierBit : rand()

    if (aBase === bBase) {
      sifted++
      const err = bBit !== aBit
      if (err) errors++
      if (sample.length < 12) sample.push({ aBit, bBit, err })
    }
  }
  const qber = sifted ? (errors / sifted) * 100 : 0
  return { sifted, errors, qber, sample }
}

export default function BB84Lab() {
  const [eve, setEve] = useState(false)
  const [n, setN] = useState(400)
  const [result, setResult] = useState(null)

  function run() {
    setResult(runBB84(n, eve))
  }

  const compromised = result && result.qber > THRESHOLD

  const keyString = useMemo(() => {
    if (!result) return ''
    return result.sample.map((s) => s.aBit).join('')
  }, [result])

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Alice and Bob build a shared key over an open channel. They keep only the bits where their random
        bases matched (<strong>sifting</strong>). With no spy the error rate is ~0%. Flip the eavesdropper
        on and watch the error rate climb toward <strong>25%</strong>, the unavoidable disturbance from
        measuring an unknown qubit.
      </p>

      {/* Eve toggle */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">Channel</span>
        </div>
        <div className="bell-gate-row">
          <button
            type="button"
            className={`bell-toggle${!eve ? ' is-on' : ''}`}
            onClick={() => { setEve(false); setResult(null) }}
            aria-pressed={!eve}
          >
            <span className="bell-toggle-label">Clean</span>
            <span className="bell-toggle-sub">no eavesdropper</span>
          </button>
          <button
            type="button"
            className={`bell-toggle${eve ? ' is-on' : ''}`}
            onClick={() => { setEve(true); setResult(null) }}
            aria-pressed={eve}
          >
            <span className="bell-toggle-label">Eve listening</span>
            <span className="bell-toggle-sub">intercept &amp; resend</span>
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="qrng-controls">
        <label className="qrng-shots">
          <span>Qubits sent: <strong>{n}</strong></span>
          <input type="range" min="100" max="2000" step="100" value={n}
            onChange={(e) => { setN(Number(e.target.value)); setResult(null) }} />
        </label>
        <div className="qrng-control-btns">
          <button type="button" className="qrng-btn-primary" onClick={run}>
            <Play size={16} /> Run protocol
          </button>
        </div>
      </div>

      {/* Result */}
      {result ? (
        <>
          <div className="qrng-histogram">
            <div className="qrng-hist-head">
              <span className="qrng-stream-label">
                <KeyRound size={12} style={{ verticalAlign: '-1px' }} /> Sifted key: {result.sifted} bits
              </span>
              <span className={`qrng-uniformity${compromised ? ' is-biased' : ' is-good'}`}>
                {compromised
                  ? <><ShieldAlert size={12} style={{ verticalAlign: '-1px' }} /> QBER {result.qber.toFixed(1)}% — abort!</>
                  : <><ShieldCheck size={12} style={{ verticalAlign: '-1px' }} /> QBER {result.qber.toFixed(1)}% — safe</>}
              </span>
            </div>
            {/* QBER bar vs threshold */}
            <div className="bell-amps">
              <div className="bell-amp-row">
                <span className="bell-amp-ket">QBER</span>
                <span className="bell-amp-track">
                  <span
                    className={`bell-amp-fill${compromised ? ' is-neg' : ''}`}
                    style={{ width: `${Math.min(result.qber, 100)}%` }}
                  />
                </span>
                <span className="bell-amp-val">{result.qber.toFixed(1)}%</span>
              </div>
              <div className="bell-amp-row">
                <span className="bell-amp-ket">abort</span>
                <span className="bell-amp-track">
                  <span className="bell-amp-fill" style={{ width: `${THRESHOLD}%`, background: 'var(--text-secondary)' }} />
                </span>
                <span className="bell-amp-val">~{THRESHOLD}%</span>
              </div>
            </div>
          </div>

          {/* First sifted bits, errors flagged */}
          <div className="qrng-register">
            <div className="qrng-register-head">
              <span className="qrng-register-title">First sifted bits (Alice vs Bob)</span>
            </div>
            <div className="bell-gate-row" style={{ flexWrap: 'wrap' }}>
              {result.sample.map((s, i) => (
                <div
                  key={i}
                  className={`bell-toggle${s.err ? '' : ' is-on'}`}
                  style={{ cursor: 'default', ...(s.err ? { borderColor: 'var(--danger, #EC4899)' } : {}) }}
                  title={s.err ? 'mismatch (Eve disturbed this bit)' : 'agree'}
                >
                  <span className="bell-toggle-label" style={s.err ? { color: 'var(--danger, #EC4899)' } : undefined}>
                    {s.aBit}/{s.bBit}
                  </span>
                  <span className="bell-toggle-sub">{s.err ? 'error' : 'match'}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="qrng-empty" style={{ marginTop: '0.5rem' }}>
            {compromised
              ? `An error rate this high cannot come from a clean channel. Alice and Bob discard the key, Eve is caught.`
              : `Bits agree, so the channel is trustworthy. Alice and Bob keep "${keyString}…" as the start of their secret key.`}
          </p>
        </>
      ) : (
        <p className="qrng-empty">Press <strong>Run protocol</strong> to send the qubits, sift the key, and measure the error rate.</p>
      )}
    </div>
  )
}
