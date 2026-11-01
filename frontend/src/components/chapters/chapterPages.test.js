import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { chapterPagesFor, chapterPageIndex, chapterPagePath, partIdsOnPage, PRACTICE_SLUG, RESEARCH_CHAPTER_IDS } from './chapterPages.js'
import { RESEARCH_LESSONS } from '../../lib/lessons.js'

/**
 * The failure this file exists to catch: a part id in the page data that no
 * longer matches the `<Part id>` in the chapter. Nothing throws when that
 * happens — the part is simply on no page at all, and disappears from the
 * lesson silently. The chapter source is read as text rather than rendered so
 * the check stays a cheap node-environment test.
 */
function partIdsInChapterSource(file) {
  const source = readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8')
  return [...source.matchAll(/<Part\s+id="([a-z0-9-]+)"/g)].map((m) => m[1])
}

/* Every chapter-backed lesson, and the file its parts are written in. A new
   chapter is added here at the same time as it is added to chapterPages.js,
   which is the point: the checks below are the ones that catch the two ways a
   chapter silently loses a part. */
const CHAPTERS = [
  { id: 'qubits_states', source: './QubitsStates.jsx' },
  { id: 'single_gates', source: './SingleGates.jsx' },
  { id: 'superposition', source: './Superposition.jsx' },
  { id: 'measurement', source: './Measurement.jsx' },
  { id: 'entanglement', source: './Entanglement.jsx' },
  { id: 'multi_qubit_system', source: './MultiQubitSystem.jsx' },
  { id: 'superdense_coding', source: './SuperdenseCodingChapter.jsx' },
  { id: 'quantum_teleportation', source: './TeleportationChapter.jsx' },
  { id: 'deutsch_jozsa', source: './DeutschJozsaChapter.jsx' },
  { id: 'qft', source: './QftChapter.jsx' },
  { id: 'phase_estimation', source: './PhaseEstimationChapter.jsx' },
  { id: 'grovers_algorithm', source: './GroversChapter.jsx' },
  { id: 'vqe', source: './VqeChapter.jsx' },
  { id: 'noise_model', source: './NoiseModelChapter.jsx' },
  { id: 'quantum_error_correction', source: './QecChapter.jsx' },
  { id: 'shors_algorithm', source: './ShorsChapter.jsx' },
  { id: 'hamiltonian_simulation', source: './HamiltonianSimulationChapter.jsx' },
  { id: 'qaoa', source: './QaoaChapter.jsx' },
  { id: 'quantum_walks', source: './QuantumWalksChapter.jsx' },
  { id: 'surface_code', source: './SurfaceCodeChapter.jsx' },
  { id: 'variational_quantum_algorithms', source: './VariationalQuantumAlgorithmsChapter.jsx' },
  { id: 'quantum_machine_learning', source: './QuantumMachineLearningChapter.jsx' },
  { id: 'topological_quantum_computing', source: './TopologicalQuantumComputingChapter.jsx' },
  { id: 'quantum_chemistry', source: './QuantumChemistryChapter.jsx' },
  { id: 'fault_tolerant_quantum_computing', source: './FaultTolerantQuantumComputingChapter.jsx' },
  { id: 'quantum_networking', source: './QuantumNetworkingChapter.jsx' },
  { id: 'qubit_modalities', source: './QubitModalities.jsx' },
  { id: 'superconducting_chip', source: './SuperconductingChip.jsx' },
  { id: 'trapped_ions_and_atoms', source: './TrappedIonsAndAtoms.jsx' },
  { id: 'diamond_and_spin_qubits', source: './DiamondAndSpinQubits.jsx' },
  { id: 'cryogenics_and_control', source: './CryogenicsAndControl.jsx' },
  { id: 'density_matrices', source: './DensityMatricesChapter.jsx' },
  { id: 'quantum_channels', source: './QuantumChannelsChapter.jsx' },
  { id: 'distance_measures', source: './DistanceMeasuresChapter.jsx' },
  { id: 'quantum_entropy', source: './QuantumEntropyChapter.jsx' },
  { id: 'bell_inequalities', source: './BellInequalitiesChapter.jsx' },
  { id: 'quantum_key_distribution', source: './QuantumKeyDistributionChapter.jsx' },
  { id: 'entanglement_based_qkd', source: './EntanglementBasedQkdChapter.jsx' },
  { id: 'qkd_in_practice', source: './QkdInPracticeChapter.jsx' },
  { id: 'quantum_repeaters', source: './QuantumRepeatersChapter.jsx' },
  { id: 'post_quantum_cryptography', source: './PostQuantumCryptographyChapter.jsx' },
  { id: 'gate_decomposition', source: './GateDecompositionChapter.jsx' },
  { id: 'transpilation_and_routing', source: './TranspilationChapter.jsx' },
  { id: 'running_on_hardware', source: './RunningOnHardwareChapter.jsx' },
  { id: 'pulse_level_control', source: './PulseLevelControlChapter.jsx' },
  { id: 'benchmarking', source: './BenchmarkingChapter.jsx' },
  { id: 'ramsey_interferometry', source: './RamseyInterferometryChapter.jsx' },
  { id: 'quantum_limits', source: './QuantumLimitsChapter.jsx' },
  { id: 'entangled_probes', source: './EntangledProbesChapter.jsx' },
  { id: 'sensors_in_the_field', source: './SensorsInTheFieldChapter.jsx' },
  { id: 'complex_numbers', source: './ComplexNumbersChapter.jsx' },
  { id: 'vectors_and_kets', source: './VectorsAndKetsChapter.jsx' },
  { id: 'matrices_and_operators', source: './MatricesAndOperatorsChapter.jsx' },
  { id: 'tensor_products', source: './TensorProductsChapter.jsx' },
  { id: 'probability_for_quantum', source: './ProbabilityChapter.jsx' },
  { id: 'differential_equations', source: './DifferentialEquationsChapter.jsx' },
  { id: 'wave_equation', source: './WaveEquationChapter.jsx' },
  { id: 'statistics_and_noise', source: './StatisticsNoiseChapter.jsx' },
  { id: 'query_complexity', source: './QueryComplexityChapter.jsx' },
  { id: 'optimality_of_grover', source: './OptimalityOfGroverChapter.jsx' },
  { id: 'complexity_classes', source: './ComplexityClassesChapter.jsx' },
  { id: 'hhl_algorithm', source: './HhlAlgorithmChapter.jsx' },
  { id: 'dequantization', source: './DequantizationChapter.jsx' },
  { id: 'measurement_based_computing', source: './MeasurementBasedChapter.jsx' },
  { id: 'adiabatic_computing', source: './AdiabaticComputingChapter.jsx' },
  { id: 'postulates_and_dirac', source: './PostulatesChapter.jsx' },
  { id: 'one_dimensional_potentials', source: './OneDimensionalPotentialsChapter.jsx' },
  { id: 'quantum_harmonic_oscillator', source: './HarmonicOscillatorChapter.jsx' },
  { id: 'approximation_methods', source: './ApproximationMethodsChapter.jsx' },
  { id: 'angular_momentum_and_spin', source: './AngularMomentumChapter.jsx' },
  { id: 'identical_particles', source: './IdenticalParticlesChapter.jsx' },
  { id: 'open_quantum_systems', source: './OpenQuantumSystemsChapter.jsx' },
  { id: 'shannon_entropy', source: './ShannonEntropyChapter.jsx' },
  { id: 'channel_coding', source: './ChannelCodingChapter.jsx' },
  { id: 'entanglement_measures', source: './EntanglementMeasuresChapter.jsx' },
  { id: 'quantum_channel_capacity', source: './ChannelCapacityChapter.jsx' },
  { id: 'python_and_algorithms', source: './PythonAlgorithmsChapter.jsx' },
  { id: 'qasm_and_qiskit', source: './QasmQiskitChapter.jsx' },
  { id: 'qutip_simulations', source: './QutipChapter.jsx' },
  { id: 'cirq_and_pennylane', source: './CirqPennylaneChapter.jsx' },
  { id: 'classical_sensing_and_noise', source: './ClassicalSensingChapter.jsx' },
  { id: 'quantum_measurement_theory', source: './MeasurementTheoryChapter.jsx' },
  { id: 'states_of_light', source: './StatesOfLightChapter.jsx' },
  { id: 'phase_space_and_tomography', source: './PhaseSpaceChapter.jsx' },
  { id: 'quantum_photodetection', source: './PhotodetectionChapter.jsx' },
  { id: 'electronics_for_quantum', source: './ElectronicsChapter.jsx' },
  { id: 'experiments_showing_quantum', source: './QuantumExperimentsChapter.jsx' },
  { id: 'optical_bench', source: './OpticalBenchChapter.jsx' },
  { id: 'field_quantisation', source: './FieldQuantisationChapter.jsx' },
  { id: 'optical_coherence', source: './OpticalCoherenceChapter.jsx' },
  { id: 'light_matter_interaction', source: './LightMatterChapter.jsx' },
  { id: 'master_equation', source: './MasterEquationChapter.jsx' },
  { id: 'classical_ml_basics', source: './StatisticalLearningChapter.jsx' },
  { id: 'neural_networks', source: './NeuralNetworksChapter.jsx' },
  { id: 'quantum_kernels_and_qsvm', source: './QuantumKernelsChapter.jsx' },
  { id: 'quantum_neural_networks', source: './QuantumNeuralNetworksChapter.jsx' },
  { id: 'rsa_and_the_quantum_threat', source: './RsaThreatChapter.jsx' },
  { id: 'lattice_cryptography', source: './LatticeCryptoChapter.jsx' },
  { id: 'code_and_hash_cryptography', source: './CodeHashCryptoChapter.jsx' },
  { id: 'isogeny_and_multivariate', source: './IsogenyMultivariateChapter.jsx' },
  { id: 'nist_standards_and_attacks', source: './NistStandardsChapter.jsx' },
  { id: 'linear_programming', source: './LinearProgrammingChapter.jsx' },
  { id: 'integer_programming', source: './IntegerProgrammingChapter.jsx' },
  { id: 'nonlinear_optimisation', source: './NonlinearOptimisationChapter.jsx' },
  { id: 'optimisation_applications', source: './OptimisationApplicationsChapter.jsx' },
  { id: 'crystal_structure', source: './CrystalStructureChapter.jsx' },
  { id: 'phonons', source: './PhononsChapter.jsx' },
  { id: 'electrons_in_solids', source: './ElectronsInSolidsChapter.jsx' },
  { id: 'optical_links', source: './OpticalLinksChapter.jsx' },
  { id: 'transmitters_and_modulation', source: './TransmittersChapter.jsx' },
  { id: 'receivers_and_noise', source: './ReceiversChapter.jsx' },
  { id: 'fibres_and_multiplexing', source: './FibresChapter.jsx' },
  { id: 'band_theory', source: './BandTheoryChapter.jsx' },
  { id: 'correlated_systems_and_magnetism', source: './MagnetismChapter.jsx' },
  { id: 'superconductivity', source: './SuperconductivityChapter.jsx' },
  { id: 'two_dimensional_materials', source: './TwoDMaterialsChapter.jsx' },
  { id: 'topological_matter', source: './TopologicalMatterChapter.jsx' },
  { id: 'material_growth', source: './MaterialGrowthChapter.jsx' },
  { id: 'turing_machines_and_reversibility', source: './TuringMachinesChapter.jsx' },
  { id: 'nisq_and_roadmap', source: './NisqRoadmapChapter.jsx' },
  { id: 'polarisation_optics_and_detectors', source: './PolarisationDetectorsChapter.jsx' },
  { id: 'more_qkd_protocols', source: './MoreQkdProtocolsChapter.jsx' },
  { id: 'quantum_memories', source: './QuantumMemoriesChapter.jsx' },
  { id: 'quantum_links', source: './QuantumLinksChapter.jsx' },
  { id: 'rf_and_noise_lab', source: './RfNoiseLabChapter.jsx' },
  { id: 'photon_experiments_lab', source: './PhotonExperimentsChapter.jsx' },
  { id: 'photonic_computing', source: './PhotonicComputingChapter.jsx' },
  { id: 'bosonic_codes', source: './BosonicCodesChapter.jsx' },
]

describe('chapter pagination', () => {
  const pages = chapterPagesFor('qubits_states')

  it('is defined for the chapter-backed lessons only', () => {
    for (const chapter of CHAPTERS) expect(chapterPagesFor(chapter.id)).toBeTruthy()
    // Every lesson in the roster has a chapter now, so an id with none stands
    // in for a lesson that must stay on the generated renderer.
    expect(chapterPagesFor('no_such_lesson')).toBeNull()
  })

  it.each(CHAPTERS)('covers every part of $id exactly once, in source order', (chapter) => {
    const inSource = partIdsInChapterSource(chapter.source)
    const inPages = chapterPagesFor(chapter.id).flatMap((page) => page.parts.map((part) => part.id))
    expect(inPages).toEqual(inSource)
  })

  it.each(CHAPTERS)('gives every page of $id a unique slug', (chapter) => {
    const slugs = chapterPagesFor(chapter.id).map((page) => page.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
  })

  it('resolves an unknown or missing slug to the first page', () => {
    expect(chapterPageIndex('qubits_states', undefined)).toBe(0)
    expect(chapterPageIndex('qubits_states', 'not-a-page')).toBe(0)
    expect(chapterPageIndex('qubits_states', pages[2].slug)).toBe(2)
    // A lesson with no chapter has no pages, and must not throw on a stray
    // segment either.
    expect(chapterPageIndex('deutsch_jozsa', 'whatever')).toBe(0)
  })

  it('builds a path that the lesson route can match', () => {
    expect(chapterPagePath('qubits_states', pages[1])).toBe(`/lesson/qubits_states/${pages[1].slug}`)
  })

  it('reports the parts of a page as a set', () => {
    const ids = partIdsOnPage(pages[0])
    expect(ids.has(pages[0].parts[0].id)).toBe(true)
    expect(ids.has(pages[1].parts[0].id)).toBe(false)
    expect(partIdsOnPage(null).size).toBe(0)
  })

  it.each(CHAPTERS)('ends $id on a practice page with no parts, and only there', (chapter) => {
    const all = chapterPagesFor(chapter.id)
    const last = all[all.length - 1]
    expect(last.slug).toBe(PRACTICE_SLUG)
    expect(last.practice).toBe(true)
    expect(last.parts).toEqual([])
    for (const page of all.slice(0, -1)) {
      expect(page.slug).not.toBe(PRACTICE_SLUG)
      expect(page.parts.length).toBeGreaterThan(0)
      // The practice page says where the lab and the check are; a reading
      // page promising them is a page that is no longer true.
      expect(page.lede).not.toMatch(/\b(lab|knowledge check|the check)\b/i)
    }
  })

  it('knows the research lessons the roster knows', () => {
    expect([...RESEARCH_CHAPTER_IDS].sort()).toEqual(RESEARCH_LESSONS.map((l) => l.id).sort())
  })
})
