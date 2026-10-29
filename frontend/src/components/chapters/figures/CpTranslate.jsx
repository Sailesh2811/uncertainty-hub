/**
 * Fig. - one circuit vocabulary in three frameworks.
 *
 * A static table: the same operation written in Qiskit, Cirq and PennyLane.
 * Every entry is a call the chapter's programs use or that the frameworks'
 * own documentation lists under that name.
 */

const TRANSLATIONS = [
  { op: 'Two qubits', qiskit: 'QuantumCircuit(2)', cirq: 'cirq.LineQubit.range(2)', pl: "qml.device('default.qubit', wires=2)" },
  { op: 'Hadamard on qubit 0', qiskit: 'qc.h(0)', cirq: 'cirq.H(q0)', pl: 'qml.Hadamard(wires=0)' },
  { op: 'CNOT, control 0', qiskit: 'qc.cx(0, 1)', cirq: 'cirq.CNOT(q0, q1)', pl: 'qml.CNOT(wires=[0, 1])' },
  { op: 'Rotation about x', qiskit: 'qc.rx(theta, 0)', cirq: 'cirq.rx(theta)(q0)', pl: 'qml.RX(theta, wires=0)' },
  { op: 'Measure in Z', qiskit: 'qc.measure_all()', cirq: "cirq.measure(q0, q1, key='m')", pl: 'qml.probs(wires=[0, 1])' },
  { op: 'Expectation of Z', qiskit: "Statevector(qc).expectation_value(SparsePauliOp('Z'))", cirq: 'cirq.Z(q0).expectation_from_state_vector(...)', pl: 'qml.expval(qml.PauliZ(0))' },
  { op: 'Shots', qiskit: 'AerSimulator().run(qc, shots=1000)', cirq: 'Simulator(seed=7).run(c, repetitions=1000)', pl: '@qml.set_shots(1000) on the QNode' },
  { op: 'Order of a printed label', qiskit: 'q0 last (little-endian)', cirq: 'q0 first (big-endian)', pl: 'q0 first (big-endian)' },
]

export default function CpTranslate() {
  return (
    <div className="fig-dm-panel" style={{ overflowX: 'auto' }}>
      <table className="fig-bell-table" style={{ maxWidth: '100%' }}>
        <caption className="sr-only">The same operation written in Qiskit, Cirq and PennyLane</caption>
        <thead>
          <tr>
            <th scope="col">Operation</th>
            <th scope="col">Qiskit</th>
            <th scope="col">Cirq</th>
            <th scope="col">PennyLane</th>
          </tr>
        </thead>
        <tbody>
          {TRANSLATIONS.map((r) => (
            <tr key={r.op}>
              <th scope="row">{r.op}</th>
              <td><code>{r.qiskit}</code></td>
              <td><code>{r.cirq}</code></td>
              <td><code>{r.pl}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
