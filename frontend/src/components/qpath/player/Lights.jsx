// A row of check lights: each one is a measured answer (on means the two
// qubits it watches disagree), so a lit light takes --signal.

export default function Lights({ lights, labels = null, label = 'Check lights' }) {
  const said = lights.map((on, i) => `${labels?.[i] ?? `light ${i + 1}`} ${on ? 'on' : 'off'}`).join(', ')
  return (
    <div className="qpc-lights" role="img" aria-label={`${label}: ${said}`}>
      {lights.map((on, i) => (
        <span key={i} className={`qpc-light${on ? ' is-on' : ''}`}>
          <span className="qpc-light-lamp" aria-hidden="true" />
          <span className="qpc-light-label">{labels?.[i] ?? `Check ${i + 1}`}</span>
        </span>
      ))}
    </div>
  )
}
