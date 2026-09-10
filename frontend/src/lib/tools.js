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
      'Drag gates onto a register and watch the state answer back — statevector, Bloch spheres, Q-sphere and a shot histogram, all recomputed as you place.',
    detail:
      'Runs entirely in the browser on the statevector engine, so there is no queue and no round-trip. Add a noise channel to see how quickly an ideal circuit stops being one, or export the whole thing as OpenQASM, Qiskit or Cirq when you want to take it somewhere else.',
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
      'A block editor for the write-up: prose, LaTeX, runnable code and live circuits in one document, kept with the account rather than in a folder somewhere.',
    detail:
      'Circuits embed as blocks you can still edit, and code blocks execute against the same backend the compiler uses. Notes can be shared by link when you want someone else to read the result without an account of their own.',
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
      'A Monaco editor wired to a real Python and Qiskit runtime on the server — write the program properly, run it, keep it.',
    detail:
      'This is where a circuit stops being a diagram. Anything the sandbox exports can be pasted here and run as code, and saved programs follow the account so the work survives the tab. Requires an account, because it executes on our machines.',
    does: ['Python + Qiskit', 'Server-side execution', 'Saved to your account'],
  },
]
