import { Code2, Notebook, Sparkles } from 'lucide-react'

/**
 * The workbench roster — one entry per tool, shared by the /tools index and
 * the tools sidebar so the two can never disagree about what exists.
 *
 * There used to be a `requiresAuth` flag here that drew a padlock on the
 * Compiler for signed-out readers. Since 2026-10 /tools and every tool route
 * sit under one RequireAuth in App.jsx, so nobody signed out can see this
 * roster at all and the padlock could never be drawn. It was removed rather
 * than left as chrome that looks like a gate.
 */
export const TOOLS = [
  {
    key: 'sandbox',
    path: '/sandbox',
    icon: Sparkles,
    name: 'Circuit Sandbox',
    tag: 'Build',
    summary:
      'Drag gates onto qubits (or click one to add it) and watch the quantum state respond. The state vector, Bloch spheres, Q-sphere, measurement histogram and the circuit matrix all update as you build.',
    detail:
      'It runs entirely in your browser, so there is no waiting. Step through a circuit one column at a time to see what each gate does, select a group of gates to move or copy it as one, add noise to see how quickly a perfect circuit starts making mistakes, or export it as OpenQASM, Qiskit, Cirq or PennyLane code.',
    does: ['Up to 12 qubits', 'Step through gate by gate', 'Noise + shot sampling', 'QASM / Qiskit / Cirq / PennyLane export'],
  },
  {
    key: 'notebook',
    path: '/notebook',
    icon: Notebook,
    name: 'Research Notebook',
    tag: 'Record',
    summary:
      'Write up what you discover: text, equations, runnable code, data plots and circuits from the sandbox in one document, saved to your account.',
    detail:
      'Send a circuit, a program or a hardware run here from the other tools with Add to notebook. Circuits can be simulated in place, code cells run on the same backend as the compiler (one at a time or all in order), and a plot can carry several series and error bars. Share a note by link, and anyone can read it without an account. A free account keeps 5 notes, Pro keeps 10.',
    does: ['Math + Markdown', 'Embedded circuits', 'Plots with error bars', 'Share by link'],
  },
  {
    key: 'compiler',
    path: '/compiler',
    icon: Code2,
    name: 'Compiler',
    tag: 'Run',
    summary:
      'A code editor connected to real Python and Qiskit on our servers. Write a full quantum program, run it, see its counts as a histogram and keep it as a snippet.',
    detail:
      'This is where a circuit becomes a program. Paste in anything the sandbox exports and run it as code, then open the circuit it built back in the sandbox. Stop a long run and keep what it printed, share a program by link, and save it as a snippet in your account to open on another device.',
    does: ['Python + Qiskit', 'Counts histograms', 'Stop, history, share by link', 'Snippets saved to your account'],
  },
]
