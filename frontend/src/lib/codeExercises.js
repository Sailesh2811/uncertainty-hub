/**
 * Code exercises for the QTM 05 Programming lessons.
 *
 * An exercise lives in its lesson's JSON under `simulation.exercises`:
 *
 *   { id, title, task, starter, expect: [substrings], hint, solution }
 *
 * The check is deliberately simple and runs in the browser: a run passes when
 * it finished without an error and its printed output contains every string in
 * `expect`, in order. Nothing is scored or stored; the knowledge check stays
 * the only place a lesson is completed. backend/tests/test_code_exercises.py
 * runs every `solution` in the real sandbox and holds it to `expect`, and holds
 * the `starter` to *not* passing, so adding an exercise means writing its
 * solution.
 */

/** True when `stdout` contains every expected string, in the order given. */
export function outputMatches(stdout, expect = []) {
  const text = String(stdout || '')
  let from = 0
  for (const want of expect) {
    const at = text.indexOf(String(want), from)
    if (at < 0) return false
    from = at + String(want).length
  }
  return true
}

/** The verdict for one run: 'pass', 'differs' or 'error'. */
export function verdictFor(result, expect) {
  if (!result || result.failed || !result.ok) return 'error'
  return outputMatches(result.stdout, expect) ? 'pass' : 'differs'
}

/** The SDK the Compiler should open a program with, from its imports. */
export function sdkOf(code) {
  const text = String(code || '')
  if (/^\s*import\s+cirq|^\s*from\s+cirq/m.test(text)) return 'cirq'
  if (/^\s*import\s+pennylane|^\s*from\s+pennylane/m.test(text)) return 'pennylane'
  return 'qiskit'
}
