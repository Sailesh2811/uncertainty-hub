import { Code2, Notebook, Sparkles } from 'lucide-react'

/**
 * The workbench roster — one entry per tool, shared by the /tools index and
 * the tools sidebar so the two can never disagree about what exists or which
 * of them needs an account.
 *
 * `requiresAuth` mirrors `canAccessCompiler` in lib/access.js rather than
 * replacing it: this flag decides what the *chrome* shows (a padlock, a
 * detour to /login), while access.js stays the one place that decides whether
 * the tool actually opens. Duplicating the rule here would be a second
 * gate to keep in step; naming the fact that a gate exists is not.
 */
export const TOOLS = [
  {
    key: 'sandbox',
    path: '/sandbox',
    icon: Sparkles,
    name: 'Circuit Sandbox',
    tag: 'Build',
    requiresAuth: false,
    summary:
      'Drag gates onto qubits (or click one to add it) and watch the quantum state respond. The state vector, Bloch spheres, Q-sphere and measurement histogram all update as you build.',
    detail:
      'It runs entirely in your browser, so there is no waiting. Add noise to see how quickly a perfect circuit starts making mistakes, or export it as OpenQASM, Qiskit or Cirq code to use somewhere else.',
    does: ['Up to 12 qubits', 'Noise + shot sampling', 'QASM / Qiskit / Cirq export'],
  },
  {
    key: 'notebook',
    path: '/notebook',
    icon: Notebook,
    name: 'Research Notebook',
    tag: 'Record',
    requiresAuth: false,
    summary:
      'Write up what you discover: text, equations, runnable code and live circuits in one document, saved to your account.',
    detail:
      'Circuits sit in your notes as blocks you can still edit, and code blocks run on the same backend as the compiler, counted against the same daily runs. Share a note by link, and anyone can read it without an account. A free account keeps 5 notes, Pro keeps 10.',
    does: ['Math + Markdown', 'Embedded circuits', 'Share by link'],
  },
  {
    key: 'compiler',
    path: '/compiler',
    icon: Code2,
    name: 'Compiler',
    tag: 'Run',
    requiresAuth: true,
    summary:
      'A code editor connected to real Python and Qiskit on our servers. Write a full quantum program, run it and save it.',
    detail:
      'This is where a circuit becomes a program. Paste in anything the sandbox exports and run it as code. Your programs are saved to your account, so closing the tab loses nothing. It needs a free account, because your code runs on our machines.',
    does: ['Python + Qiskit', 'Server-side execution', 'Saved to your account'],
  },
]
