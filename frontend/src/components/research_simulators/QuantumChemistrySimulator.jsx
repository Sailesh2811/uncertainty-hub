import { useState } from 'react'
import { Activity, Atom, FlaskConical, GitBranch, Settings2, SlidersHorizontal } from 'lucide-react'
import MathText from '../MathText'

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

function EnergyCurve({ distance, energy, equilibrium }) {
  const width = 420
  const height = 220
  const padding = 28
  const minR = 0.3
  const maxR = 2.5
  const depth = 0.174
  const curve = Array.from({ length: 72 }, (_, index) => {
    const r = minR + (index / 71) * (maxR - minR)
    const e = depth * Math.pow(1 - Math.exp(-1.94 * (r - equilibrium)), 2) - depth
    return { r, e }
  })
  const minE = -0.19
  const maxE = 0.16
  const getX = r => padding + ((r - minR) / (maxR - minR)) * (width - padding * 2)
  const getY = e => height - padding - ((e - minE) / (maxE - minE)) * (height - padding * 2)
  const path = curve.map((point, index) => `${index === 0 ? 'M' : 'L'} ${getX(point.r)} ${getY(point.e)}`).join(' ')

  return (
    <div className="vqa-chart-frame">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Potential energy surface">
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="var(--rule)" />
        <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="var(--rule)" />
        <line x1={padding} y1={getY(-0.174)} x2={width - padding} y2={getY(-0.174)} stroke="rgba(52, 211, 153, 0.28)" strokeDasharray="5 6" />
        <path d={path} fill="none" stroke="rgba(56, 189, 248, 0.92)" strokeWidth="3" strokeLinecap="round" />
        <circle cx={getX(distance)} cy={getY(energy)} r="5" fill="var(--success)" />
        <text x={padding} y={18} fill="rgba(148, 163, 184, 0.86)" fontSize="11">Energy</text>
        <text x={width - padding} y={height - 8} textAnchor="end" fill="rgba(148, 163, 184, 0.86)" fontSize="11">Bond distance</text>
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
  const equations = lesson?.mathematical_foundation?.equations || []
  const workflowSteps = lesson?.simulation_workflow?.steps || []

  const [moleculeName, setMoleculeName] = useState(molecules[0]?.name || 'H2')
  const [mappingId, setMappingId] = useState(mappings[0]?.id || 'jordan_wigner')
  const [algorithmId, setAlgorithmId] = useState(algorithms[0]?.id || 'vqe')
  const [distance, setDistance] = useState(0.74)
  const [shots, setShots] = useState(4000)
  const [noise, setNoise] = useState(12)

  const selectedMolecule = molecules.find(molecule => molecule.name === moleculeName) || molecules[0]
  const selectedMapping = mappings.find(mapping => mapping.id === mappingId) || mappings[0]
  const selectedAlgorithm = algorithms.find(algorithm => algorithm.id === algorithmId) || algorithms[0]
  const equilibrium = selectedMolecule?.equilibrium || 0.74

  const depth = 0.174
  const idealEnergy = depth * Math.pow(1 - Math.exp(-1.94 * (distance - equilibrium)), 2) - depth
  const algorithmFactor = selectedAlgorithm?.circuitFactor || (algorithmId === 'quantum_phase_estimation' ? 1.35 : algorithmId === 'ucc' ? 1.05 : 0.7)
  const noisePenalty = (noise / 100) * 0.045 * algorithmFactor
  const shotPenalty = 0.018 / Math.sqrt(shots / 1000)
  const measuredEnergy = idealEnergy + noisePenalty + shotPenalty
  const chemicalAccuracy = Math.max(0, (1 - Math.abs(measuredEnergy - idealEnergy) / 0.06) * 100)
  const estimatedPauliTerms = Math.round((selectedMolecule?.qubits || 4) ** 2 * (mappingId === 'bravyi_kitaev' ? 0.72 : 1))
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

      <div className="vqa-lab-metrics">
        <MetricCard label="Molecule" value={selectedMolecule?.name || 'H2'} tone="quantum" />
        <MetricCard label="Qubits" value={selectedMolecule?.qubits || 4} tone="params" />
        <MetricCard label="Pauli Terms" value={estimatedPauliTerms} tone="optimizer" />
        <MetricCard label="Accuracy Window" value={`${chemicalAccuracy.toFixed(0)}%`} tone={chemicalAccuracy > 72 ? 'success' : 'warning'} />
      </div>

      <div className="vqa-lab-grid">
        <div className="vqa-lab-stack">
          <LabCard icon={FlaskConical} eyebrow="Molecular Geometry" title="Choose The Benchmark System" tone="quantum">
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Benchmark Molecule</label>
              <select
                value={moleculeName}
                className="vqa-lab-select"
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
              <select value={mappingId} className="vqa-lab-select" onChange={event => setMappingId(event.target.value)}>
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
              <select value={algorithmId} className="vqa-lab-select" onChange={event => setAlgorithmId(event.target.value)}>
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
          <LabCard icon={Activity} eyebrow="Energy Estimate" title="Potential Energy Surface" tone={chemicalAccuracy > 72 ? 'success' : 'warning'}>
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
            <EnergyCurve distance={distance} energy={measuredEnergy} equilibrium={equilibrium} />
          </LabCard>

          <LabCard icon={SlidersHorizontal} eyebrow="Hardware Reality" title="Sampling And Noise Controls">
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Measurement Shots: {shots.toLocaleString()}</label>
              <input type="range" min="1000" max="20000" step="1000" value={shots} className="vqa-lab-range" onChange={event => setShots(Number(event.target.value))} />
            </div>
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Device Noise: {noise}%</label>
              <input type="range" min="0" max="40" step="1" value={noise} className="vqa-lab-range" onChange={event => setNoise(Number(event.target.value))} />
            </div>
            <p className="vqa-lab-card-copy">
              Higher shot counts reduce statistical uncertainty, while noise pushes the estimated energy away from the
              variational target.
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
