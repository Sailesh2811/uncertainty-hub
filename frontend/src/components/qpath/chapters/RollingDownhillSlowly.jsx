import Choice from '../player/Choice'
import { BlendDial, EasyStart, GapPlot, RunAtSpeed, TwoSchedules } from './RollingDownhillSlowlyWidgets'

// Optimisation and finance, chapter 3: rolling downhill slowly. The arc: an
// easy score whose lowest state anyone can build (H on every qubit) is
// blended, a little at a time, into the piles score; the lowest state of
// the blend slides from the even spread to 011. A theorem says a state
// that starts on the lowest level stays there if the blend changes slowly
// enough, and "enough" is set by the narrowest gap between the two lowest
// levels. Running the blend at seven speeds shows it: fast runs land
// spread over worse patterns, the slowest reaches 011 94 per cent of the
// time. Slowing down only near the narrow point buys a little more for
// the same time. Chapter 4 does the same job on a gate machine, in turns.
//
// The blend is lib/quantum/adiabatic.js on the piles game (PILES in
// lib/qpathOptimise.js), and the figures are in
// RollingDownhillSlowlyWidgets.jsx.

export const STEPS = [
  {
    id: 'easy-start',
    title: 'Start where the answer is easy',
    body: (
      <p>
        Take a second, easy score: minus one for every qubit that H has put into its even spread. Its lowest
        state is the one with every qubit spread, and you can build it in three gates.
      </p>
    ),
    task: 'Bring the easy score down to −3',
    render: ({ complete }) => <EasyStart complete={complete} />,
    after: (
      <p>
        H on all three: the even spread, easy score −3, the lowest it goes. For the easy score you can build
        the lowest state directly. For the piles score you cannot, because that is the problem.
      </p>
    ),
  },
  {
    id: 'blend',
    title: 'Blend one score into the other',
    body: (
      <p>
        Mix the two scores with a dial s: at s = 0 it is all easy score, at s = 1 all piles score, and in between
        a blend of both. Each blend has its own lowest state. The bars show its chances.
      </p>
    ),
    task: 'Turn the blend from 0 to 1',
    render: ({ complete }) => <BlendDial complete={complete} />,
    after: (
      <p>
        The lowest state slides from the even spread to 011, with no jump. If the qubits could follow it, they
        would arrive at the answer.
      </p>
    ),
  },
  {
    id: 'slowly',
    title: 'Following the lowest state',
    body: (
      <p>
        A score that acts on qubits is called a <b>Hamiltonian</b>, and its levels are the scores its states can
        have. Physics has a theorem about turning one Hamiltonian into another while the qubits evolve.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The qubits start in the lowest state of the easy score, and the blend turns to the piles score slowly. What happens?"
        options={[
          'The state stays on the lowest level all the way, and ends on 011',
          'The state picks a pattern at random at the end',
          'The state stops changing until the blend is finished',
        ]}
        answer={0}
        hint="The theorem is about a state that starts on the lowest level and a change that is slow. Slow enough, it has time to keep up."
        why="This is the adiabatic theorem: change slowly enough and the state stays on the level it started on. Start on the lowest level of the easy score, end on the lowest level of the piles score, which is the answer."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'gap',
    title: 'How slow is slow enough',
    body: (
      <p>
        Here are the two lowest levels of the blend, against s. Where the two come close, the state can easily
        jump to the upper one. The distance between them is called the <b>gap</b>.
      </p>
    ),
    task: 'Move the marker to where the gap is narrowest',
    render: ({ complete }) => <GapPlot complete={complete} />,
    after: (
      <p>
        The gap is narrowest near s = 0.77, about 0.32. The theorem says the run time must grow like one over
        the gap squared: halve the narrowest gap and the run must take four times as long.
      </p>
    ),
  },
  {
    id: 'run',
    title: 'Run it at different speeds',
    body: (
      <p>
        Now run the blend for real, from s = 0 to s = 1 at a steady speed, in a total time T. Small T is a
        quick run; large T is slow. Then read the chances off the qubits.
      </p>
    ),
    task: 'Find a run time that gives 011 a 90 per cent chance',
    render: ({ complete }) => <RunAtSpeed complete={complete} />,
    after: (
      <p>
        16 per cent at T = 0.5, 51 at T = 4, 94 at T = 32. Turning the score on slowly works, and how slowly it
        must go is set by the gap. Doing this on hardware built for it is called <b>quantum annealing</b>.
      </p>
    ),
  },
  {
    id: 'too-fast',
    title: 'Where the fast run went',
    body: <p>At T = 0.5 the chance of 011 is only 16 per cent.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Where did the rest of the chance go in the fast run?"
        options={[
          'Nowhere: the chances add up to less than 1',
          'Onto higher levels, patterns with worse scores',
          'Into a second pattern that also scores 0',
        ]}
        answer={1}
        hint="The chances always add up to 1. Is there another pattern that scores 0?"
        why="The blend changed faster than the state could follow, so the state was left spread over the higher levels: 101, 110, 111 and the rest, each close to its share of the even spread."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'schedule',
    title: 'Slow down only where it is narrow',
    body: (
      <p>
        A steady run spends as long on the wide parts of the gap as on the narrow part. A <b>schedule</b> that
        moves fast where the gap is wide and slowly near s = 0.77 uses the same time better.
      </p>
    ),
    task: 'Run both schedules with the same time, T = 16',
    render: ({ complete }) => <TwoSchedules complete={complete} T={16} />,
    after: (
      <p>
        79 per cent steady, 81 slow at the narrow point. A small gain here, because this gap is never very
        narrow. On search problems the gap shrinks fast with size, and the schedule decides everything.
      </p>
    ),
  },
  {
    id: 'recap',
    title: 'What you now know',
    body: null,
    free: true,
    task: '',
    render: () => (
      <div className="qpc-recap">
        <ol>
          <li>
            <b>Start on the lowest state of an easy score.</b> Blend the easy score into the problem's score, and
            the lowest state slides to the answer.
          </li>
          <li>
            <b>Slowly enough, the state follows.</b> That is the adiabatic theorem, and the run time grows like
            one over the narrowest gap squared.
          </li>
          <li>
            <b>Too fast lands on worse patterns.</b> A schedule that slows down near the narrow gap does better
            in the same time.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the blend is the Hamiltonian H(s) = (1 − s) H₀ + s H₁, its levels are eigenvalues, and
          the gap is the difference of the two lowest. The 1/gap² rule is a guide, not an exact law. Roland and
          Cerf (2002) showed that for search a schedule matched to the gap recovers Grover's square-root speed-up,
          while a steady one loses it. Quantum annealers run this blend in hardware, with noise and heat that
          this simulation leaves out.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You can roll downhill slowly.',
  text: 'Start in the lowest state of an easy score, blend in the real one slowly, and the state follows the lowest level to the answer. How slowly is set by the narrowest gap. Chapter 4 does the same on a gate machine, with two dials turned in alternation.',
}
