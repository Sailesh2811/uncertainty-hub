// Maps a project slug to its interactive "lab" instrument component.
// Projects without a lab fall back to the code track only.
import QRNGLab from './QRNGLab.jsx'
import BellLab from './BellLab.jsx'
import GroverLab from './GroverLab.jsx'
import OracleLab from './OracleLab.jsx'
import TeleportLab from './TeleportLab.jsx'
import BB84Lab from './BB84Lab.jsx'
import QAOALab from './QAOALab.jsx'
import VQELab from './VQELab.jsx'
import QKernelLab from './QKernelLab.jsx'
import ShorLab from './ShorLab.jsx'
import QPELab from './QPELab.jsx'
import QPFinanceLab from './QPFinanceLab.jsx'
import SurfaceCodeLab from './SurfaceCodeLab.jsx'
import ErrorMitigationLab from './ErrorMitigationLab.jsx'
import QGANLab from './QGANLab.jsx'
import HHLLab from './HHLLab.jsx'
import BarrenPlateauLab from './BarrenPlateauLab.jsx'
import QAOALogisticsLab from './QAOALogisticsLab.jsx'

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
