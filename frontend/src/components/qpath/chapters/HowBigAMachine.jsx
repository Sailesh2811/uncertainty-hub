import { Link } from 'react-router-dom'
import Choice from '../player/Choice'
import { COURSES } from '../../../lib/courses'
import { patchQubits } from '../../../lib/quantum/ftScaling'
import { ESTIMATES, halfLifeGates, logicalQubits, machineBill, runSeconds, sayCount, sayDuration } from '../../../lib/qpathMolecules'
import { CleanRun, MachineLadder, OrbitalsToQubits, PatchPicker } from './HowBigAMachineWidgets'

// Q-Path track "Molecules and drugs", chapter 5: how big a quantum computer
// a real catalyst needs. The arc: FeMoco's iron site, as one 2021 plan
// frames it, is 76 orbitals, two logical qubits each, plus a workspace,
// about 2,200 logical qubits; its program is about ten billion gates, hours
// at a microsecond a gate, where the 2017 plan's was years; each logical
// qubit is a surface code patch of about a thousand physical qubits at
// today's error rates, so the machine is millions of qubits; today's chips
// are a few hundred to a thousand, about one logical qubit; without error
// correction a run of under a thousand gates is already a coin toss; so the
// molecule results reported today are hydrogen-sized, done with the dial
// and mitigation of chapter 3.
//
// The numbers are lib/qpathMolecules.js over lib/quantum/ftScaling.js, and
// the published estimates are orders of magnitude, named in the fine print.

const LEE = logicalQubits(ESTIMATES.lee2021.orbitals)
const BILL = machineBill(LEE.total, 1e-3, 1e-12)
const HOURS = sayDuration(runSeconds(ESTIMATES.lee2021.gates))
const YEARS = sayDuration(runSeconds(ESTIMATES.reiher2017.gates))
const TODAY_PATCH = patchQubits(ESTIMATES.today.distance)
const HALF = Math.round(halfLifeGates(1e-3))
const APPLIED = COURSES.find((c) => c.key === 'applied')

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'orbitals-to-qubits',
    title: 'Count the qubits',
    body: (
      <p>
        A machine that corrects its own errors works with <b>logical qubits</b>: each one a qubit kept reliable
        by many physical ones. A 2021 plan for FeMoco's iron site uses {ESTIMATES.lee2021.orbitals} orbitals, two
        logical qubits per orbital, plus a workspace for the arithmetic. Slide up to it.
      </p>
    ),
    task: `Slide up to ${ESTIMATES.lee2021.orbitals} orbitals`,
    render: ({ complete }) => <OrbitalsToQubits complete={complete} />,
    after: (
      <p>
        {sayCount(LEE.register)} qubits for the molecule and {sayCount(LEE.workspace)} for the workspace:{' '}
        {sayCount(LEE.total)} logical qubits. The workspace is larger than the molecule.
      </p>
    ),
  },
  {
    id: 'how-long',
    title: 'How long it runs',
    body: (
      <p>
        The 2021 program is about ten billion gates. Fast hardware does a logical gate in about a millionth of a
        second.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="About how long would ten billion gates take at a microsecond each?"
        options={['A few seconds', `About ${HOURS}`, 'About a month', 'Longer than a lifetime']}
        answer={1}
        hint="Ten billion millionths of a second is ten thousand seconds. How many hours is that?"
        why={`Ten thousand seconds is ${HOURS}. The 2017 plan needed about ten thousand times more gates, ${YEARS} at the same speed: better methods cut the bill more than better hardware did.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'patch',
    title: 'The price of a good qubit',
    body: (
      <p>
        A logical qubit is a patch of the surface code. The patch must be larger the more often physical parts go
        wrong and the more reliable the logical qubit must be. Choose today's typical error and the target a
        long program needs.
      </p>
    ),
    task: 'Choose 1 in 1,000 and 1 in a trillion',
    render: ({ complete }) => <PatchPicker complete={complete} />,
    after: (
      <p>
        A patch of size {BILL.d}, {sayCount(BILL.each)} physical qubits for each logical one, and{' '}
        {sayCount(BILL.total)} for the whole machine. Better hardware shrinks the patch a lot: try 1 in 10,000.
      </p>
    ),
  },
  {
    id: 'ladder',
    title: 'Against what exists',
    body: <p>Now put the plans next to the chips that exist. Each step on this scale is ten times more.</p>,
    task: 'Reveal all three',
    render: ({ complete }) => <MachineLadder complete={complete} />,
    after: (
      <p>
        More than three steps of ten between today and the 2021 plan, over a thousandfold. The 2017 plan was larger again.
      </p>
    ),
  },
  {
    id: 'one-logical',
    title: 'What a chip is today',
    body: (
      <p>
        A surface code patch of size 7 takes {TODAY_PATCH} physical qubits. In 2024 such a patch was shown making
        fewer errors than the smaller ones, the first time a code got better as it grew.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="In logical qubits, how big is a chip of about a hundred physical qubits?"
        options={['About a hundred', 'About ten', 'About one']}
        answer={2}
        hint={`One patch of size 7 takes ${TODAY_PATCH} physical qubits.`}
        why="About one good logical qubit, and not yet as good as the trillion target. The step from one logical qubit to two thousand is the work of the next decade or more."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'clean-run',
    title: 'Without correction',
    body: (
      <p>
        Without error correction every gate fails about 1 time in 1,000, and one failure spoils the run. Lengthen
        the program and watch the chance that no gate fails.
      </p>
    ),
    task: 'Find where a clean run is a coin toss',
    render: ({ complete }) => <CleanRun complete={complete} />,
    after: (
      <p>
        About {HALF} gates. A program of ten billion is out of reach without correction, which is why the bill
        above is in millions of qubits.
      </p>
    ),
  },
  {
    id: 'hundred-qubits',
    title: 'Reading the news',
    body: <p>A headline says a hundred-qubit machine has simulated a molecule.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="What has it most likely done?"
        options={[
          'Solved FeMoco',
          'A small molecule such as hydrogen or lithium hydride, with the dial method and error mitigation, on a few qubits',
          'A drug from start to finish',
        ]}
        answer={1}
        hint="Compare a hundred physical qubits with the bill you just computed."
        why="Short programs with the dial of chapter 3, a few qubits each, with mitigation to undo the wrong readings. Real and useful practice, and a long way from a catalyst."
        onCorrect={complete}
      />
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
            <b>A catalyst needs thousands of logical qubits.</b> Two per orbital plus a workspace, about{' '}
            {sayCount(LEE.total)} for FeMoco in the 2021 plan, running for hours.
          </li>
          <li>
            <b>Each logical qubit costs about a thousand physical ones.</b> At today's error rates that makes
            millions of physical qubits, against hundreds to a thousand today.
          </li>
          <li>
            <b>Today's molecule results are small and honest.</b> Hydrogen-sized problems with the dial and
            mitigation, while error correction is being built.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: all counts are orders of magnitude. FeMoco's 54-orbital estimate of about 10¹⁴ gates and
          10⁶ to 10⁷ physical qubits is Reiher, Wiebe, Svore, Wecker and Troyer, PNAS 2017; the 76-orbital plan with
          about 2,200 logical qubits and 10¹⁰ gates is Lee, Berry, Gidney, Motta, McClean and Babbush, PRX Quantum
          2021; the size 7 patch below threshold is Google Quantum AI, Nature 2024. Those programs use phase
          estimation, which reads the energy directly instead of turning a dial, and needs error correction to run.
          The bill here is the surface code rule of thumb, not either paper's own layout. The algorithms continue
          in the course{' '}
          <Link to={`/learn?course=${APPLIED.key}`}>{APPLIED.short}</Link>.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You know the size of the prize.',
  text: 'A molecule is a list that doubles with every orbital, a qubit per orbital holds it, the lowest energy is found by turning a dial, a few kcal/mol decide a drug, and a catalyst needs millions of physical qubits. The Molecules and drugs track is complete.',
}
