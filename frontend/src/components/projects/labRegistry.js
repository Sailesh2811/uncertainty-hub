// Maps a project slug to its interactive "lab" instrument component.
// Projects without a lab fall back to the code track only.
// Each lab is lazy-loaded so opening one project doesn't pull in all 18 labs;
// consumers must render the component inside a <Suspense> boundary.
import { lazy } from 'react'

const QRNGLab = lazy(() => import('./QRNGLab.jsx'))
const BellLab = lazy(() => import('./BellLab.jsx'))
const GroverLab = lazy(() => import('./GroverLab.jsx'))
const OracleLab = lazy(() => import('./OracleLab.jsx'))
const TeleportLab = lazy(() => import('./TeleportLab.jsx'))
const BB84Lab = lazy(() => import('./BB84Lab.jsx'))
const QAOALab = lazy(() => import('./QAOALab.jsx'))
const VQELab = lazy(() => import('./VQELab.jsx'))
const QKernelLab = lazy(() => import('./QKernelLab.jsx'))
const ShorLab = lazy(() => import('./ShorLab.jsx'))
const QPELab = lazy(() => import('./QPELab.jsx'))
const QPFinanceLab = lazy(() => import('./QPFinanceLab.jsx'))
const SurfaceCodeLab = lazy(() => import('./SurfaceCodeLab.jsx'))
const ErrorMitigationLab = lazy(() => import('./ErrorMitigationLab.jsx'))
const QGANLab = lazy(() => import('./QGANLab.jsx'))
const HHLLab = lazy(() => import('./HHLLab.jsx'))
const BarrenPlateauLab = lazy(() => import('./BarrenPlateauLab.jsx'))
const QAOALogisticsLab = lazy(() => import('./QAOALogisticsLab.jsx'))
const TomographyLab = lazy(() => import('./TomographyLab.jsx'))

export const PROJECT_LABS = {
  'quantum-random-number-generator': QRNGLab,
  'bell-state-entanglement-chsh': BellLab,
  'grovers-search-unstructured-database': GroverLab,
  'deutsch-jozsa-bernstein-vazirani': OracleLab,
  'quantum-teleportation-protocol': TeleportLab,
  'bb84-quantum-key-distribution': BB84Lab,
  'qaoa-maxcut-network-partitioning': QAOALab,
  'vqe-ground-state-chemistry': VQELab,
  'quantum-kernel-svm': QKernelLab,
  'shor-factoring-rsa': ShorLab,
  'quantum-phase-estimation-chemistry': QPELab,
  'portfolio-optimization-quantum-finance': QPFinanceLab,
  'quantum-state-tomography': TomographyLab,
  'surface-code-logical-qubit': SurfaceCodeLab,
  'error-mitigation-zne-pec': ErrorMitigationLab,
  'quantum-gan-financial-distributions': QGANLab,
  'hhl-linear-systems': HHLLab,
  'barren-plateaus-trainability': BarrenPlateauLab,
  'qaoa-logistics-scheduling': QAOALogisticsLab,
}

export function getProjectLab(slug) {
  return PROJECT_LABS[slug] || null
}
