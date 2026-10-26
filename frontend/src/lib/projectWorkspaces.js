// Interactive project environments.
//
// Each entry powers a dedicated, hands-on workspace at /projects/:slug: a
// guided brief on the left and a live Qiskit code editor (run server-side via
// /api/execute, the same engine behind the Compiler) on the right.
//
// A project is two halves since the brief left the bundle:
//
//   * the brief (prose, steps, starter code, solutions, the expected result)
//     is backend/content/projects/<slug>.json, served by
//     GET /api/projects/<slug>/brief only to an account that has the project
//     (402 {code: 'locked', kind, item} otherwise, the lesson route's shape);
//   * each code step's validator is a function, so it stays here, in
//     ./projectWorkspaces/<slug>.js, one per step in order, and is merged
//     back in by index.
//
// When the brief shipped in the bundle the paywall was a check on the page
// and every brief could be read out of the JavaScript. A validator gives away
// only what a passing run prints, which the brief already tells an owner.
//
// To make a project launchable, add its JSON brief, a matching validators
// module and a line below. Projects without one stay read-only roadmap cards.

import axios from 'axios'
import { authHeaders } from './auth.js'

const LOADERS = {
  'quantum-random-number-generator': () => import('./projectWorkspaces/quantum-random-number-generator.js'),
  'bell-state-entanglement-chsh': () => import('./projectWorkspaces/bell-state-entanglement-chsh.js'),
  'grovers-search-unstructured-database': () => import('./projectWorkspaces/grovers-search-unstructured-database.js'),
  'deutsch-jozsa-bernstein-vazirani': () => import('./projectWorkspaces/deutsch-jozsa-bernstein-vazirani.js'),
  'quantum-teleportation-protocol': () => import('./projectWorkspaces/quantum-teleportation-protocol.js'),
  'bb84-quantum-key-distribution': () => import('./projectWorkspaces/bb84-quantum-key-distribution.js'),
  'statevector-simulator-from-scratch': () => import('./projectWorkspaces/statevector-simulator-from-scratch.js'),
  'qaoa-maxcut-network-partitioning': () => import('./projectWorkspaces/qaoa-maxcut-network-partitioning.js'),
  'qaoa-logistics-scheduling': () => import('./projectWorkspaces/qaoa-logistics-scheduling.js'),
  'transpile-and-run-on-ibm': () => import('./projectWorkspaces/transpile-and-run-on-ibm.js'),
  'cluster-state-mbqc': () => import('./projectWorkspaces/cluster-state-mbqc.js'),
  'vqe-ground-state-chemistry': () => import('./projectWorkspaces/vqe-ground-state-chemistry.js'),
  'quantum-kernel-svm': () => import('./projectWorkspaces/quantum-kernel-svm.js'),
  'shor-factoring-rsa': () => import('./projectWorkspaces/shor-factoring-rsa.js'),
  'quantum-phase-estimation-chemistry': () => import('./projectWorkspaces/quantum-phase-estimation-chemistry.js'),
  'portfolio-optimization-quantum-finance': () => import('./projectWorkspaces/portfolio-optimization-quantum-finance.js'),
  'quantum-state-tomography': () => import('./projectWorkspaces/quantum-state-tomography.js'),
  'ramsey-magnetometer': () => import('./projectWorkspaces/ramsey-magnetometer.js'),
  'surface-code-logical-qubit': () => import('./projectWorkspaces/surface-code-logical-qubit.js'),
  'hhl-linear-systems': () => import('./projectWorkspaces/hhl-linear-systems.js'),
  'barren-plateaus-trainability': () => import('./projectWorkspaces/barren-plateaus-trainability.js'),
  'error-mitigation-zne-pec': () => import('./projectWorkspaces/error-mitigation-zne-pec.js'),
  'quantum-gan-financial-distributions': () => import('./projectWorkspaces/quantum-gan-financial-distributions.js'),
}

/** Slugs that have a workspace. Cheap: no brief is loaded to answer this. */
export const PROJECT_WORKSPACE_SLUGS = Object.keys(LOADERS)

/** True when a slug has a launchable workspace, without loading its brief. */
export function hasProjectWorkspace(slug) {
  return Object.prototype.hasOwnProperty.call(LOADERS, slug)
}

/**
 * Load one project's workspace: the brief from the API with each code step's
 * `validate` put back. Resolves to null for an unknown slug, which the page
 * renders as its not-found brief. A locked project rejects with the API's 402,
 * which `lockOf()` in entitlements.js recognises.
 */
export async function loadProjectWorkspace(slug) {
  const load = LOADERS[slug]
  if (!load) return null
  const [brief, checks] = await Promise.all([
    fetchBrief(slug),
    load().then((mod) => mod.default),
  ])
  return brief && mergeChecks(brief, checks)
}

async function fetchBrief(slug) {
  try {
    const res = await axios.get(`/api/projects/${encodeURIComponent(slug)}/brief`, {
      headers: await authHeaders(),
    })
    return res.data
  } catch (err) {
    // A slug the server does not know is the not-found brief, not an error.
    if (err?.response?.status === 404) return null
    throw err
  }
}

/** The brief with `checks[i]` as `codeTrack[i].validate`. A step whose check
 * is missing fails closed rather than unlocking the next step. */
export function mergeChecks(brief, checks) {
  const codeTrack = (brief.codeTrack ?? []).map((step, i) => ({
    ...step,
    validate: checks[i] ?? (() => ({ pass: false, message: 'This step cannot be checked right now. Reload the page and try again.' })),
  }))
  return { ...brief, codeTrack }
}
