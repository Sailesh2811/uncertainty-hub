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
      'Drag gates onto qubits (or click one to add it) and watch the quantum state respond. The state vector, Bloch spheres, Q-sphere and measurement histogram all update as you build.',
    detail:
      'It runs entirely in your browser, so there is no waiting. Add noise to see how quickly a perfect circuit starts making mistakes, or export it as OpenQASM, Qiskit, Cirq or PennyLane code to use somewhere else.',
    does: ['Up to 12 qubits', 'Noise + shot sampling', 'QASM / Qiskit / Cirq / PennyLane export'],
  },
  {
    key: 'notebook',
    path: '/notebook',
    icon: Notebook,
    name: 'Research Notebook',
    tag: 'Record',
    summary:
      'Write up what you discover: text, equations, runnable code and circuits from the sandbox in one document, saved to your account.',
    detail:
      'Circuits sit in your notes as read-only blocks, with Open in Sandbox to edit one, and code blocks run on the same backend as the compiler, counted against the same daily runs. Share a note by link, and anyone can read it without an account. A free account keeps 5 notes, Pro keeps 10.',
    does: ['Math + Markdown', 'Embedded circuits', 'Share by link'],
  },
  {
    key: 'compiler',
    path: '/compiler',
    icon: Code2,
    name: 'Compiler',
    tag: 'Run',
    summary:
      'A code editor connected to real Python and Qiskit on our servers. Write a full quantum program, run it and keep it as a snippet.',
    detail:
      'This is where a circuit becomes a program. Paste in anything the sandbox exports and run it as code. The editor keeps a draft in this browser, so a reload loses nothing; save a program as a snippet to keep it in your account and open it on another device.',
    does: ['Python + Qiskit', 'Server-side execution', 'Snippets saved to your account'],
  },
]
