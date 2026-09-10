// Interactive project environments.
//
// Each entry powers a dedicated, hands-on workspace at /projects/:slug: a
// guided brief on the left and a live Qiskit code editor (run server-side via
// /api/execute, the same engine behind the Compiler) on the right.
//
// To make a project on the Projects roadmap launchable, add its slug to the
// map below and drop a matching module in ./projectWorkspaces/. Projects
// without a workspace entry stay as read-only roadmap cards.
//
// The briefs are large — every one carries prose, a full guided code track and
// its validators — so they are behind dynamic imports rather than one module.
// Opening a project fetches that project's brief and nothing else.

const LOADERS = {
  'quantum-random-number-generator': () => import('./projectWorkspaces/quantum-random-number-generator.js'),
  'bell-state-entanglement-chsh': () => import('./projectWorkspaces/bell-state-entanglement-chsh.js'),
  'grovers-search-unstructured-database': () => import('./projectWorkspaces/grovers-search-unstructured-database.js'),
  'deutsch-jozsa-bernstein-vazirani': () => import('./projectWorkspaces/deutsch-jozsa-bernstein-vazirani.js'),
  'quantum-teleportation-protocol': () => import('./projectWorkspaces/quantum-teleportation-protocol.js'),
  'bb84-quantum-key-distribution': () => import('./projectWorkspaces/bb84-quantum-key-distribution.js'),
  'qaoa-maxcut-network-partitioning': () => import('./projectWorkspaces/qaoa-maxcut-network-partitioning.js'),
  'qaoa-logistics-scheduling': () => import('./projectWorkspaces/qaoa-logistics-scheduling.js'),
  'vqe-ground-state-chemistry': () => import('./projectWorkspaces/vqe-ground-state-chemistry.js'),
  'quantum-kernel-svm': () => import('./projectWorkspaces/quantum-kernel-svm.js'),
  'shor-factoring-rsa': () => import('./projectWorkspaces/shor-factoring-rsa.js'),
  'quantum-phase-estimation-chemistry': () => import('./projectWorkspaces/quantum-phase-estimation-chemistry.js'),
  'portfolio-optimization-quantum-finance': () => import('./projectWorkspaces/portfolio-optimization-quantum-finance.js'),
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
 * Load one project's workspace. Resolves to null for an unknown slug, which
 * the page renders as its not-found brief.
 */
export async function loadProjectWorkspace(slug) {
  const load = LOADERS[slug]
  if (!load) return null
  const mod = await load()
  return mod.default
}
