/**
 * The programs the Cirq and PennyLane chapter shows, with what each printed
 * when run through the sandboxed worker (backend/app/services/executor_worker.py)
 * with cirq 1.6.1, pennylane 0.45.0 and qiskit 2.4.1. Generated from the
 * programs themselves, not typed: re-run them if a framework version changes.
 * Data only, so a test can read it without rendering the chapter.
 */

export const LISTINGS = {
  "cirqBell": {
    "code": "import cirq\n\nq0, q1 = cirq.LineQubit.range(2)\ncircuit = cirq.Circuit(\n    cirq.H(q0),\n    cirq.CNOT(q0, q1),\n    cirq.measure(q0, q1, key='m'),\n)\nprint(circuit)\n\nresult = cirq.Simulator(seed=7).run(circuit, repetitions=1000)\nas_bits = lambda b: ''.join(str(x) for x in b)\nprint(result.histogram(key='m', fold_func=as_bits))",
    "output": "0: ───H───@───M('m')───\n          │   │\n1: ───────X───M────────\nCounter({'00': 512, '11': 488})"
  },
  "cirqState": {
    "code": "import cirq\n\nq0, q1 = cirq.LineQubit.range(2)\nbell = cirq.Circuit(cirq.H(q0), cirq.CNOT(q0, q1))\nstate = cirq.Simulator().simulate(bell).final_state_vector\nprint(state.round(3))\nprint(len(bell.moments), 'moments')",
    "output": "[0.707+0.j 0.   +0.j 0.   +0.j 0.707+0.j]\n2 moments"
  },
  "order": {
    "code": "import cirq\nfrom qiskit import QuantumCircuit\nfrom qiskit.quantum_info import Statevector\n\n# Flip qubit 0 only, in both frameworks.\nq0, q1 = cirq.LineQubit.range(2)\nc = cirq.Circuit(cirq.X(q0), cirq.measure(q0, q1, key='m'))\nbits = cirq.Simulator(seed=1).run(c).measurements['m'][0]\nprint('Cirq  :', ''.join(str(b) for b in bits))\n\nqc = QuantumCircuit(2)\nqc.x(0)\nprobs = Statevector(qc).probabilities_dict()\nprint('Qiskit:', {str(k): float(v) for k, v in probs.items()})",
    "output": "Cirq  : 10\nQiskit: {'01': 1.0}"
  },
  "qasm": {
    "code": "import cirq\n\nq0, q1 = cirq.LineQubit.range(2)\nbell = cirq.Circuit(cirq.H(q0), cirq.CNOT(q0, q1))\nprint(cirq.qasm(bell))",
    "output": "// Generated from Cirq v1.6.1\n\nOPENQASM 2.0;\ninclude \"qelib1.inc\";\n\n\n// Qubits: [q(0), q(1)]\nqreg q[2];\n\n\nh q[0];\ncx q[0],q[1];"
  },
  "plBell": {
    "code": "import pennylane as qml\n\ndev = qml.device('default.qubit', wires=2)\n\n@qml.qnode(dev)\ndef bell_probs():\n    qml.Hadamard(wires=0)\n    qml.CNOT(wires=[0, 1])\n    return qml.probs(wires=[0, 1])\n\n@qml.qnode(dev)\ndef bell_zz():\n    qml.Hadamard(wires=0)\n    qml.CNOT(wires=[0, 1])\n    return qml.expval(qml.PauliZ(0) @ qml.PauliZ(1))\n\nprint([round(float(p), 3) for p in bell_probs()])\nprint(round(float(bell_zz()), 3))",
    "output": "[0.5, 0.0, 0.0, 0.5]\n1.0"
  },
  "shift": {
    "code": "import numpy as np\nimport pennylane as qml\nfrom pennylane import numpy as pnp\n\ndev = qml.device('default.qubit', wires=1)\n\n@qml.qnode(dev)\ndef f(theta):\n    qml.RX(theta, wires=0)\n    return qml.expval(qml.PauliZ(0))\n\ntheta = pnp.array(0.8, requires_grad=True)\nshift = (f(theta + np.pi / 2) - f(theta - np.pi / 2)) / 2\nprint('f(0.8)          =', round(float(f(theta)), 4))\nprint('parameter shift =', round(float(shift), 4))\nprint('qml.grad        =', round(float(qml.grad(f)(theta)), 4))\nprint('-sin(0.8)       =', round(-np.sin(0.8), 4))",
    "output": "f(0.8)          = 0.6967\nparameter shift = -0.7174\nqml.grad        = -0.7174\n-sin(0.8)       = -0.7174"
  },
  "train": {
    "code": "import pennylane as qml\nfrom pennylane import numpy as pnp\n\ndev = qml.device('default.qubit', wires=1)\n\n@qml.qnode(dev)\ndef cost(theta):\n    qml.RX(theta, wires=0)\n    return qml.expval(qml.PauliZ(0))\n\nopt = qml.GradientDescentOptimizer(stepsize=0.5)\ntheta = pnp.array(0.5, requires_grad=True)\nfor step in range(1, 11):\n    theta = opt.step(cost, theta)\n    if step in (1, 2, 5, 10):\n        print(step, round(float(theta), 4), round(float(cost(theta)), 4))",
    "output": "1 0.7397 0.7387\n2 1.0768 0.4742\n5 2.4674 -0.7812\n10 3.1183 -0.9997"
  },
  "noise": {
    "code": "import cirq\nimport pennylane as qml\n\np = 0.1\n\nq = cirq.LineQubit(0)\nc = cirq.Circuit(cirq.depolarize(p).on(q))\nrho = cirq.DensityMatrixSimulator().simulate(c).final_density_matrix\nprint('Cirq       <Z> =', round(float((rho[0, 0] - rho[1, 1]).real), 4))\n\ndev = qml.device('default.mixed', wires=1)\n\n@qml.qnode(dev)\ndef z():\n    qml.DepolarizingChannel(p, wires=0)\n    return qml.expval(qml.PauliZ(0))\n\nprint('PennyLane  <Z> =', round(float(z()), 4))\nprint('1 - 4p/3       =', round(1 - 4 * p / 3, 4))",
    "output": "Cirq       <Z> = 0.8667\nPennyLane  <Z> = 0.8667\n1 - 4p/3       = 0.8667"
  }
}
