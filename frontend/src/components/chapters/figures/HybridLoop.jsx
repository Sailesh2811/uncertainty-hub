import { useState } from 'react'

/**
 * Fig. — the loop, with a line drawn through it saying which side does what.
 *
 * The hybrid loop is usually drawn as a circle with a quantum box and a
 * classical box, which shows the shape and hides the two things that matter.
 * The first is how lopsided it is: the quantum side does one job, preparing a
 * state and reading one axis of it, and everything else in the algorithm is
 * ordinary classical computing. The second is what crosses between them, which
 * is a handful of real numbers each way and nothing quantum at all.
 *
 * So the figure steps through the loop one stage at a time and reports, for
 * each, who does it, what crosses the boundary, and what it costs. The costs
 * accumulate, because the honest unit of VQE is circuits executed and the
 * count grows faster than a reader expects from the diagram.
 */

const STAGES = [
  {
    id: 'guess',
    side: 'classical',
    title: 'Choose the angles',
    body: 'The optimiser proposes a value for every parameter in the ansatz. On the first pass this is a guess, often from classical chemistry rather than from random numbers.',
    crosses: 'A list of angles, from the classical side to the device.',
    cost: 'Free.',
  },
  {
    id: 'prepare',
    side: 'quantum',
    title: 'Prepare the trial state',
    body: 'The device runs the ansatz circuit with those angles. This is the only place a quantum state exists, and it exists for microseconds.',
    crosses: 'Nothing. The state never leaves the device.',
    cost: 'One circuit execution, per shot.',
  },
  {
    id: 'measure',
    side: 'quantum',
    title: 'Measure one Pauli term',
    body: 'A basis change, then a readout. Each shot returns one bit per qubit. The whole circuit is repeated for every shot and again for every term of the Hamiltonian.',
    crosses: 'Counts of zeros and ones.',
    cost: 'Terms multiplied by shots, for a single energy.',
  },
  {
    id: 'assemble',
    side: 'classical',
    title: 'Add the terms up',
    body: 'Each term becomes an expectation value, gets multiplied by its coefficient, and the results are summed. The energy is a classical number that no quantum system ever held.',
    crosses: 'One number: the energy estimate, with its error bar.',
    cost: 'Microseconds.',
  },
  {
    id: 'update',
    side: 'classical',
    title: 'Update the angles',
    body: 'The optimiser uses the energy, and usually the gradient, to propose the next set of angles. This is ordinary numerical optimisation and it knows nothing about quantum mechanics.',
    crosses: 'A new list of angles, back to the device.',
    cost: 'Two more energies per parameter, if gradients are used.',
  },
  {
    id: 'stop',
    side: 'classical',
    title: 'Stop, and report',
    body: 'When the energy stops falling by more than the noise, the run ends. The answer is the lowest energy seen, and the angles that produced it.',
    crosses: 'The final energy and the final angles.',
    cost: 'Nothing, and this is where the honest error bar has to be quoted.',
  },
]

export default function HybridLoop() {
  const [open, setOpen] = useState(1)

  const stage = STAGES[open]
  const quantumSteps = STAGES.filter((s) => s.side === 'quantum').length

  return (
    <div className="fig12-panel fig-vqe-loop">
      <ol className="fig-vqe-loop-track">
        {STAGES.map((s, i) => (
          <li key={s.id} className={`fig-vqe-loop-node is-${s.side}${i === open ? ' is-current' : ''}`}>
            <button type="button" onClick={() => setOpen(i)}>
              <span className="fig-vqe-loop-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="fig-vqe-loop-title">{s.title}</span>
              <span className="fig-vqe-loop-side">{s.side}</span>
            </button>
          </li>
        ))}
      </ol>

      <p className="fig12-label">
        Select a stage. Stages marked quantum run on the device; the rest run on
        an ordinary computer.
      </p>

      <div className="fig-vqe-loop-detail">
        <p className="fig12-verdict is-on">{stage.body}</p>
        <dl className="fig12-readout">
          <div>
            <dt>Crosses the boundary</dt>
            <dd>{stage.crosses}</dd>
          </div>
          <div>
            <dt>Costs</dt>
            <dd>{stage.cost}</dd>
          </div>
        </dl>
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Stages on the device</dt>
          <dd className="is-key">{quantumSteps} of {STAGES.length}</dd>
        </div>
        <div>
          <dt>What crosses, ever</dt>
          <dd>real numbers, both ways</dd>
        </div>
        <div>
          <dt>Coherence needed</dt>
          <dd>one circuit, not the whole run</dd>
        </div>
        <div>
          <dt>Loops in a typical run</dt>
          <dd>hundreds to thousands</dd>
        </div>
      </dl>

      <p className="fig12-note">
        The last row of that readout is the whole reason VQE exists. A quantum
        state only has to survive one short circuit, not the entire
        optimisation, because the loop returns to classical numbers every time
        round. That is what makes it runnable on hardware with no error
        correction, and it is also why the run is slow: the device is idle
        between circuits, and every round trip pays the latency again.
      </p>
    </div>
  )
}
