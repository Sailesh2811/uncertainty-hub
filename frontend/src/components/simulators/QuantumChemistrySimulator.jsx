import { useState } from 'react'
import { Activity, Atom, FlaskConical, GitBranch, Settings2, SlidersHorizontal } from 'lucide-react'
import MathText from '../MathText'
import { CHEMICAL_ACCURACY, h2Molecule, h2QubitHamiltonian, shotsForAccuracy } from '../chapters/figures/quantumChemistry.js'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import GuidedExperiments from './GuidedExperiments.jsx'

const DEFAULT_MOLECULES = [
  { name: 'H2', title: 'Hydrogen Molecule', importance: 'Smallest VQE chemistry benchmark.', qubits: 4, electrons: 2, equilibrium: 0.74, depth: 8 },
  { name: 'LiH', title: 'Lithium Hydride', importance: 'Common Hamiltonian mapping benchmark.', qubits: 12, electrons: 4, equilibrium: 1.6, depth: 18 },
  { name: 'BeH2', title: 'Beryllium Hydride', importance: 'Larger molecular simulation benchmark.', qubits: 14, electrons: 6, equilibrium: 1.33, depth: 24 },
]

const DEFAULT_MAPPINGS = [
  {
    id: 'jordan_wigner',
    title: 'Jordan-Wigner Transformation',
    description: 'Maps fermionic operators into Pauli strings with a direct occupation-number interpretation.',
    advantages: ['Simple implementation', 'Easy conceptual understanding'],
    limitations: ['Long operator strings', 'Poor scalability for large systems'],
  },
  {
    id: 'bravyi_kitaev',
    title: 'Bravyi-Kitaev Transformation',
    description: 'Balances parity and locality information to reduce some operator overhead.',
    advantages: ['Improved locality', 'Better scalability'],
    limitations: ['More mathematically complex'],
  },
]

const DEFAULT_ALGORITHMS = [
  {
    id: 'vqe',
    title: 'Variational Quantum Eigensolver (VQE)',
    overview: 'A hybrid algorithm that optimizes a parameterized trial wavefunction to estimate ground-state energy.',
    best_use_case: 'Near-term molecular simulation on noisy quantum hardware.',
    noiseTolerance: 0.78,
    circuitFactor: 0.7,
  },
  {
    id: 'quantum_phase_estimation',
    title: 'Quantum Phase Estimation (QPE)',
    overview: 'A high-precision eigenvalue estimation method intended for future fault-tolerant devices.',
    best_use_case: 'Future fault-tolerant quantum chemistry.',
    noiseTolerance: 0.32,
    circuitFactor: 1.35,
  },
  {
    id: 'ucc',
    title: 'Unitary Coupled Cluster (UCC)',
    overview: 'A chemically motivated ansatz that models electronic excitations with parameterized operators.',
    best_use_case: 'Physically interpretable VQE chemistry ansatz design.',
    noiseTolerance: 0.62,
    circuitFactor: 1.05,
  },
]

const DEFAULT_DISTANCE = 0.74
// Shot counts on a ladder rather than a linear slider: chemical accuracy for
// H2 sits near a million shots, and a linear range that reaches it would leave
// the first few thousand, where most real runs live, as one pixel.
const SHOT_LADDER = [1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5, 5e5, 1e6, 2e6, 5e6, 1e7]
const DEFAULT_SHOTS = 5000
const DEFAULT_NOISE = 12

/** A multiple of chemical accuracy: one decimal while it is small enough to matter. */
function formatMultiple(value) {
  return value < 10 ? value.toFixed(1) : value.toFixed(0)
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function normalizeMolecule(molecule, index) {
  return {
    ...DEFAULT_MOLECULES[index % DEFAULT_MOLECULES.length],
    ...molecule,
    name: molecule.name?.replace('₂', '2') || molecule.title || DEFAULT_MOLECULES[index % DEFAULT_MOLECULES.length].name,
  }
}

function MetricCard({ label, value, tone = 'default' }) {
  return (
    <div className="vqa-lab-metric" data-tone={tone}>
      <span className="vqa-lab-metric-label">{label}</span>
      <strong className="vqa-lab-metric-value">{value}</strong>
    </div>
  )
}

function LabCard({ icon, eyebrow, title, tone = 'default', action, children }) {
  const IconComponent = icon

  return (
    <section className="vqa-lab-card" data-tone={tone}>
      <div className="vqa-lab-card-header">
        <div className="vqa-lab-card-heading">
          <div className="vqa-lab-card-icon">
            <IconComponent size={18} />
          </div>
          <div>
            {eyebrow && <p className="vqa-lab-card-eyebrow">{eyebrow}</p>}
            <h4 className="vqa-lab-card-title">{title}</h4>
          </div>
        </div>
        {action}
      </div>
      <div className="vqa-lab-card-body">{children}</div>
    </section>
  )
}

/** One bohr, in angstrom. The chapter's calculation works in bohr and the
 *  slider in this lab is in angstrom, so every crossing needs this. */
const BOHR = 0.529177

/**
 * The potential energy curve, in Hartree relative to the separated atoms.
 *
 * For H2 this is the real thing: the same minimal-basis calculation the
 * chapter runs, exact in that basis, evaluated at the requested bond length.
 * A lab that showed a made-up curve next to a chapter that computes the true
 * one would be teaching the reader to distrust whichever they read second.
 *
 * For the larger molecules there is no calculation in this project to call,
 * so the curve is a Morse potential fitted to the right well depth and
 * position. That is a model of the shape rather than a computed energy, and
 * the panel says so rather than letting the two look alike.
 */
function potentialEnergy(molecule, angstrom) {
  if (molecule?.name === 'H2') {
    const bohr = Math.max(angstrom, 0.2) / BOHR
    // Two separated STO-3G hydrogen atoms, so the well bottoms out below zero
    // and the curve is comparable with the model curves used for the others.
    return h2Molecule(bohr).exact - h2Molecule(20).exact
  }
  const depth = 0.174
  const equilibrium = molecule?.equilibrium || 0.74
  return depth * Math.pow(1 - Math.exp(-1.94 * (angstrom - equilibrium)), 2) - depth
}

/** Whether the curve above came from a calculation or from a fitted shape. */
const isComputed = molecule => molecule?.name === 'H2'

const DEFAULT_EQUATIONS = [
  {
    id: 'second_quantized',
    title: 'The electronic Hamiltonian',
    latex: '\\hat{H} = \\sum_{pq} h_{pq} a_p^\\dagger a_q + \\tfrac{1}{2}\\sum_{pqrs} h_{pqrs} a_p^\\dagger a_r^\\dagger a_s a_q',
  },
  {
    id: 'shot_budget',
    title: 'The measurement budget',
    latex: 'N_{\\text{shots}} \\approx \\left(\\frac{\\sum_i |c_i|}{\\varepsilon}\\right)^{2}',
  },
]

const DEFAULT_WORKFLOW = [
  { step: 1, title: 'Choose a basis', description: 'Pick the orbitals. Everything after this is exact only within that choice.' },
  { step: 2, title: 'Compute the integrals', description: 'One- and two-electron integrals over those orbitals. Cheap, and classical.' },
  { step: 3, title: 'Map to qubits', description: 'Jordan-Wigner or Bravyi-Kitaev, turning fermionic operators into Pauli strings.' },
  { step: 4, title: 'Prepare a trial state', description: 'An ansatz circuit with parameters the optimizer will move.' },
  { step: 5, title: 'Measure the energy', description: 'One Pauli term at a time, many shots each. This is where the budget goes.' },
  { step: 6, title: 'Update and repeat', description: 'A classical optimizer proposes new parameters, and the loop runs again.' },
]

function EnergyCurve({ distance, energy, molecule }) {
  const width = 420
  const height = 220
  const padding = 28
  const minR = 0.3
  const maxR = 2.5
  const curve = Array.from({ length: 72 }, (_, index) => {
    const r = minR + (index / 71) * (maxR - minR)
    return { r, e: potentialEnergy(molecule, r) }
  })
  const minE = -0.19
  const maxE = 0.16
  const getX = r => padding + ((r - minR) / (maxR - minR)) * (width - padding * 2)
  const getY = e => height - padding - ((e - minE) / (maxE - minE)) * (height - padding * 2)
  const path = curve.map((point, index) => `${index === 0 ? 'M' : 'L'} ${getX(point.r)} ${getY(point.e)}`).join(' ')

  return (
    <div className="vqa-chart-frame">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        style={{ maxWidth: width * 1.5, display: 'block', margin: '0 auto' }}
        role="img"
        aria-label={`Potential energy surface. At a bond distance of ${distance.toFixed(2)} angstrom the energy is ${energy.toFixed(3)}.`}
      >
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="var(--rule)" />
        <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="var(--rule)" />
        <line x1={padding} y1={getY(-0.174)} x2={width - padding} y2={getY(-0.174)} stroke="var(--text-muted)" strokeOpacity="0.5" strokeDasharray="5 6" />
        <path d={path} fill="none" stroke="var(--viz-1)" strokeWidth="3" strokeLinecap="round" />
        <circle cx={getX(distance)} cy={getY(energy)} r="5" fill="var(--success)" />
        <text x={padding} y={18} fill="var(--text-muted)" fontSize="11">Energy</text>
        <text x={width - padding} y={height - 8} textAnchor="end" fill="var(--text-muted)" fontSize="11">Bond distance</text>
      </svg>
    </div>
  )
}

export default function QuantumChemistrySimulator({ simulation, lesson }) {
  const molecules = (lesson?.benchmark_molecules?.molecules?.length
    ? lesson.benchmark_molecules.molecules
    : DEFAULT_MOLECULES).map(normalizeMolecule)
  const mappings = lesson?.molecular_encoding?.methods?.length ? lesson.molecular_encoding.methods : DEFAULT_MAPPINGS
  const algorithms = lesson?.quantum_algorithms?.algorithms?.length ? lesson.quantum_algorithms.algorithms : DEFAULT_ALGORITHMS
  const equations = lesson?.mathematical_foundation?.equations?.length
    ? lesson.mathematical_foundation.equations
    : DEFAULT_EQUATIONS
  const workflowSteps = lesson?.simulation_workflow?.steps?.length
    ? lesson.simulation_workflow.steps
    : DEFAULT_WORKFLOW

  const [moleculeName, setMoleculeName] = useState(molecules[0]?.name || 'H2')
  const [mappingId, setMappingId] = useState(mappings[0]?.id || 'jordan_wigner')
  const [algorithmId, setAlgorithmId] = useState(algorithms[0]?.id || 'vqe')
  const [distance, setDistance] = useState(DEFAULT_DISTANCE)
  const [shots, setShots] = useState(DEFAULT_SHOTS)
  const [noise, setNoise] = useState(DEFAULT_NOISE)

  const selectedMolecule = molecules.find(molecule => molecule.name === moleculeName) || molecules[0]
  const selectedMapping = mappings.find(mapping => mapping.id === mappingId) || mappings[0]
  const selectedAlgorithm = algorithms.find(algorithm => algorithm.id === algorithmId) || algorithms[0]
  const equilibrium = selectedMolecule?.equilibrium || 0.74

  const idealEnergy = potentialEnergy(selectedMolecule, distance)
  const algorithmFactor = selectedAlgorithm?.circuitFactor || (algorithmId === 'quantum_phase_estimation' ? 1.35 : algorithmId === 'ucc' ? 1.05 : 0.7)
  const noisePenalty = (noise / 100) * 0.045 * algorithmFactor
  // The sampling error is the chapter's own budget read backwards: one
  // standard error is the coefficients' one-norm over the square root of the
  // shot count (shotsForAccuracy inverted). It used to be a made-up 18 mHa at
  // a thousand shots, which no slider setting could bring to chemical
  // accuracy. The one-norm is H2's, computed at this bond length; the larger
  // molecules have no Hamiltonian here, so they borrow H2's, which makes their
  // sampling error a lower bound, and the panel says so.
  const oneNorm = h2QubitHamiltonian((isComputed(selectedMolecule) ? distance : DEFAULT_DISTANCE) / BOHR).oneNorm
  const shotPenalty = oneNorm / Math.sqrt(shots)
  const shotsNeeded = shotsForAccuracy(oneNorm)
  const measuredEnergy = idealEnergy + noisePenalty + shotPenalty
  // How far off chemical accuracy the run is. Reported as a multiple rather
  // than as a percentage of nothing in particular: 1.6 millihartree is the
  // number that decides whether a predicted rate is usable.
  const accuracyMultiple = Math.abs(measuredEnergy - idealEnergy) / CHEMICAL_ACCURACY
  const withinChemicalAccuracy = accuracyMultiple <= 1
  // For H2 this is the real Pauli term count, read off the same four-qubit
  // Hamiltonian the chapter builds. For the others it is an O(N^4) estimate,
  // and the mapping does not change it: Bravyi-Kitaev changes how many qubits
  // each term touches, not how many terms there are.
  const estimatedPauliTerms = selectedMolecule?.name === 'H2'
    ? h2QubitHamiltonian(distance / BOHR).termCount
    : Math.round(((selectedMolecule?.qubits || 4) / 2) ** 4 / 2)
  const workflowActiveIndex = workflowSteps.length
    ? clamp(Math.floor(((2.5 - Math.abs(distance - equilibrium)) / 2.5) * workflowSteps.length), 0, workflowSteps.length - 1)
    : -1

  const moleculeGap = clamp(1.1 - Math.abs(distance - equilibrium) * 0.32, 0.28, 1.1)

  return (
    <div className="vqa-lab-shell">
      <div className="section-heading">
        <p className="section-eyebrow">Molecular Simulation Workspace</p>
        <h3 className="section-title">{simulation?.section_title || 'Quantum Chemistry Research Lab'}</h3>
        <p className="section-subtitle text-sm md:text-base">
          Build a small molecular simulation setup, compare fermion-to-qubit mappings, and watch how bond geometry, noise,
          and sampling affect the estimated ground-state energy.
        </p>
      </div>

      <GuidedExperiments experiments={lesson?.guided_experiments} />

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
          Try: set Device Noise to 0, then raise Measurement Shots until the error falls inside chemical accuracy, and note how many shots that took.
        </p>
        <button
          type="button"
          className="btn-secondary btn-sm"
          onClick={() => {
            setMoleculeName(molecules[0]?.name || 'H2')
            setMappingId(mappings[0]?.id || 'jordan_wigner')
            setAlgorithmId(algorithms[0]?.id || 'vqe')
            setDistance(molecules[0]?.equilibrium || DEFAULT_DISTANCE)
            setShots(DEFAULT_SHOTS)
            setNoise(DEFAULT_NOISE)
          }}
        >
          Reset
        </button>
      </div>

      <div className="vqa-lab-metrics">
        <MetricCard label="Molecule" value={selectedMolecule?.name || 'H2'} tone="quantum" />
        <MetricCard label="Qubits" value={selectedMolecule?.qubits || 4} tone="params" />
        <MetricCard label="Pauli Terms" value={estimatedPauliTerms} tone="optimizer" />
        <MetricCard
          label="Error vs chemical accuracy"
          value={withinChemicalAccuracy ? 'within 1.6 mHa' : `${formatMultiple(accuracyMultiple)}x too large`}
          tone={withinChemicalAccuracy ? 'success' : 'warning'}
        />
      </div>

      <div className="vqa-lab-grid">
        <div className="vqa-lab-stack">
          <LabCard icon={FlaskConical} eyebrow="Molecular Geometry" title="Choose The Benchmark System" tone="quantum">
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Benchmark Molecule</label>
              <select
                value={moleculeName}
                className="vqa-lab-select"
                aria-label="Benchmark Molecule"
                onChange={event => {
                  const next = molecules.find(molecule => molecule.name === event.target.value)
                  setMoleculeName(event.target.value)
                  setDistance(next?.equilibrium || 0.74)
                }}
              >
                {molecules.map(molecule => (
                  <option key={molecule.name} value={molecule.name}>{molecule.name} - {molecule.title}</option>
                ))}
              </select>
            </div>

            <p className="vqa-lab-card-copy">{selectedMolecule?.importance}</p>

            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Bond Distance: {distance.toFixed(2)} Angstrom</label>
              <input
                type="range"
                min="0.3"
                max="2.5"
                step="0.02"
                value={distance}
                className="vqa-lab-range"
                aria-label="Bond distance"
                aria-valuetext={`${distance.toFixed(2)} angstrom`}
                onChange={event => setDistance(Number(event.target.value))}
              />
            </div>

            <div className="qc-molecule-stage">
              <span className="qc-atom" style={{ transform: `translateX(-${Math.max(18, distance * 34)}px)` }}>H</span>
              <span className="qc-bond" style={{ width: `${Math.max(20, distance * 68)}px`, opacity: distance < 1.9 ? 1 : 0.3 }} />
              <span className="qc-atom" style={{ transform: `translateX(${Math.max(18, distance * 34)}px)` }}>H</span>
            </div>
          </LabCard>

          <LabCard icon={GitBranch} eyebrow="Qubit Encoding" title="Map Fermions To Pauli Operators" tone="params">
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Fermion-to-Qubit Mapping</label>
              <select value={mappingId} className="vqa-lab-select" aria-label="Fermion-to-Qubit Mapping" onChange={event => setMappingId(event.target.value)}>
                {mappings.map(mapping => (
                  <option key={mapping.id} value={mapping.id}>{mapping.title}</option>
                ))}
              </select>
            </div>
            <p className="vqa-lab-card-copy">{selectedMapping?.description}</p>
            <div className="qml-split-grid">
              <div className="qml-split-card">
                <span className="qml-split-label">Strengths</span>
                <div className="qml-chip-list">
                  {(selectedMapping?.advantages || []).slice(0, 3).map(item => <div key={item} className="qml-chip"><span>{item}</span></div>)}
                </div>
              </div>
              <div className="qml-split-card">
                <span className="qml-split-label">Tradeoffs</span>
                <div className="qml-chip-list">
                  {(selectedMapping?.limitations || []).slice(0, 3).map(item => <div key={item} className="qml-chip" data-tone="warning"><span>{item}</span></div>)}
                </div>
              </div>
            </div>
          </LabCard>

          <LabCard icon={Settings2} eyebrow="Algorithm Setup" title="Select The Energy Estimator" tone="optimizer">
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Chemistry Algorithm</label>
              <select value={algorithmId} className="vqa-lab-select" aria-label="Chemistry Algorithm" onChange={event => setAlgorithmId(event.target.value)}>
                {algorithms.map(algorithm => (
                  <option key={algorithm.id} value={algorithm.id}>{algorithm.title}</option>
                ))}
              </select>
            </div>
            <p className="vqa-lab-card-copy">{selectedAlgorithm?.overview || selectedAlgorithm?.description}</p>
            <p className="vqa-lab-card-copy"><strong>Best use case:</strong> {selectedAlgorithm?.best_use_case}</p>
          </LabCard>
        </div>

        <div className="vqa-lab-stack">
          <LabCard icon={Activity} eyebrow="Energy Estimate" title="Potential Energy Surface" tone={withinChemicalAccuracy ? 'success' : 'warning'}>
            <div className="vqa-lab-status-grid">
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Ideal Energy</span>
                <strong className="vqa-lab-status-value font-mono">{idealEnergy.toFixed(5)} Ha</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Measured Energy</span>
                <strong className="vqa-lab-status-value font-mono">{measuredEnergy.toFixed(5)} Ha</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Orbital Gap</span>
                <strong className="vqa-lab-status-value">{moleculeGap.toFixed(2)} a.u.</strong>
              </div>
            </div>
            <EnergyCurve distance={distance} energy={measuredEnergy} molecule={selectedMolecule} />
            <SettledReadout
              text={`${selectedMolecule?.name || 'H2'} at ${distance.toFixed(2)} angstrom, ${shots.toLocaleString()} shots, ${noise} percent noise: measured energy ${measuredEnergy.toFixed(5)} hartree, ideal ${idealEnergy.toFixed(5)}, ${withinChemicalAccuracy ? 'within chemical accuracy' : `error ${formatMultiple(accuracyMultiple)} times chemical accuracy`}.`}
            />
            <p className="vqa-lab-card-copy">
              {isComputed(selectedMolecule)
                ? 'This curve is computed, not drawn: it is the exact minimal-basis energy of H2 at each bond length, the same calculation the chapter runs.'
                : 'This curve is a Morse potential fitted to the right well depth and position, not a computed energy. Only H2 has a real calculation behind it here.'}
            </p>
          </LabCard>

          <LabCard icon={SlidersHorizontal} eyebrow="Hardware Reality" title="Sampling And Noise Controls">
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Measurement Shots: {shots.toLocaleString()}</label>
              <input type="range" min="0" max={SHOT_LADDER.length - 1} step="1" value={Math.max(0, SHOT_LADDER.indexOf(shots))} className="vqa-lab-range" aria-label="Measurement shots" aria-valuetext={`${shots.toLocaleString()} shots`} onChange={event => setShots(SHOT_LADDER[Number(event.target.value)])} />
            </div>
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Device Noise: {noise}%</label>
              <input type="range" min="0" max="40" step="1" value={noise} className="vqa-lab-range" aria-label="Device noise" aria-valuetext={`${noise} percent`} onChange={event => setNoise(Number(event.target.value))} />
            </div>
            <p className="vqa-lab-card-copy">
              Sampling error falls as one over the square root of the shot count: {(shotPenalty * 1000).toFixed(2)} mHa
              here. Reaching chemical accuracy from sampling alone takes about {Math.round(shotsNeeded).toLocaleString()} shots
              {isComputed(selectedMolecule) ? '' : " (using H2's coefficients, so a lower bound for this molecule)"}, before
              the optimizer repeats it at every step. Noise pushes the estimate away from the variational target.
            </p>
          </LabCard>

          <LabCard icon={Atom} eyebrow="Lesson Anchors" title="Equations And Workflow">
            {equations.slice(0, 2).map(equation => (
              <div key={equation.id || equation.title} className="lesson-formula-card">
                <span className="lesson-formula-label">{equation.title}</span>
                <MathText value={equation.equation_latex || equation.latex} block />
              </div>
            ))}

            <div className="qml-pipeline-grid">
              {workflowSteps.slice(0, 6).map((step, index) => (
                <div key={step.title} className={`qml-pipeline-step${index <= workflowActiveIndex ? ' is-active' : ''}`}>
                  <div className="qml-pipeline-step-number">{step.step ?? index + 1}</div>
                  <div className="qml-pipeline-step-copy">
                    <strong>{step.title}</strong>
                    <span>{step.description}</span>
                  </div>
                </div>
              ))}
            </div>
          </LabCard>
        </div>
      </div>
    </div>
  )
}
