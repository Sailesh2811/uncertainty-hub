// The checks for one project's code track, one per step in order (null for a
// step with no check). The brief itself (prose, steps, starter code and
// solutions) is not in the bundle: /api/projects/deutsch-jozsa-bernstein-vazirani/brief serves it to
// accounts that have the project, and ../projectWorkspaces.js merges the two.

export default [
  ({ code, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/\.h\s*\(\s*range\s*\(\s*N\s*\)/.test(code)) return { pass: false, message: 'Add the interference step: qc.h(range(N)) before measuring.' }
    if (!/Verdict:\s*constant/.test(stdout)) return { pass: false, message: 'A constant oracle should measure all zeros. Check the final Hadamards.' }
    return { pass: true, message: 'All zeros means constant, decided in one query. Now try a balanced function.' }
  },

  ({ code, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/\.cx\s*\(/.test(code)) return { pass: false, message: 'Add CNOTs in balanced_oracle: qc.cx(i, N).' }
    if (!/Verdict:\s*balanced/.test(stdout)) return { pass: false, message: 'A balanced oracle should NOT measure all zeros. Check the CNOTs.' }
    return { pass: true, message: 'A non-zero outcome means balanced. Same one query, opposite answer.' }
  },

  ({ code, stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    if (!/\.cx\s*\(/.test(code)) return { pass: false, message: 'Add CNOTs in bv_oracle for the "1" bits of the secret.' }
    if (!/Match:\s*True/.test(stdout)) return { pass: false, message: 'The recovered string does not match the secret yet. Check the bit/qubit ordering.' }
    return { pass: true, message: 'Secret recovered in a single query. Classically this needs one query per bit.' }
  },

  ({ stdout, stderr }) => {
    if (stderr && stderr.trim()) return { pass: false, message: 'Fix the error above first.' }
    const oks = [...stdout.matchAll(/ok=(True|False)/g)].map((m) => m[1])
    if (oks.length < 2) return { pass: false, message: 'Loop over the secrets and print the result for each.' }
    if (oks.some((v) => v !== 'True')) return { pass: false, message: 'At least one secret was not recovered. Check the oracle.' }
    return { pass: true, message: 'Project done. Every secret recovered in one query, no matter how long it is.' }
  },
]
