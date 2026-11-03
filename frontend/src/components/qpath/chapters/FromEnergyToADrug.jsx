import Choice from '../player/Choice'
import { CHEMICAL_ACCURACY, KT_ROOM, bondCurve, curveAt, curveMinimum, foldFactorKcal, kcal } from '../../../lib/qpathMolecules'
import { ContactCurve, FoldFactor, OrderPipeline, TwoShapes } from './FromEnergyToADrugWidgets'

// Q-Path track "Molecules and drugs", chapter 4: why an energy decides
// whether a drug works. The arc: binding is an energy difference, together
// minus apart, and the H2 bond stands in for a drug touching its target;
// the more negative the binding, the stronger, because energy is a score
// and lower wins; two shapes of one molecule are two points on one curve;
// warmth means the lower state does not win every time, only more often,
// by a factor that grows a hundredfold over a gap of about 2.7 kcal/mol; so
// an energy method with a 3 kcal/mol error cannot rank two drugs 2 apart;
// the hard part of a real target is usually a metal site, which is where a
// quantum computer would be used; and a drug search is a funnel, cheap and
// wide first, accurate and narrow next, the lab last.
//
// The numbers are lib/qpathMolecules.js over lib/quantum/h2Vqe.js.

const KT_KCAL = kcal(KT_ROOM)
const ACC_KCAL = kcal(CHEMICAL_ACCURACY)
const CURVE = bondCurve()
const MIN = curveMinimum(CURVE)
const BIND = kcal(MIN.binding)
const SHAPE_GAP = kcal(curveAt(CURVE, 1.1).exact - MIN.exact)
const round = (v) => Math.round(v).toLocaleString('en-GB')

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'contact',
    title: 'Binding is a difference',
    body: (
      <p>
        A drug works by sticking to a target, a protein in the body. How well it sticks is its <b>binding
        energy</b>: the energy together minus the energy apart. Energy is a score, lower is better, so a negative
        binding means together wins. The two hydrogen atoms stand in here for a drug and its target.
      </p>
    ),
    task: 'Find the strongest binding',
    render: ({ complete }) => <ContactCurve complete={complete} />,
    after: (
      <p>
        At {MIN.R.toFixed(2)} Å the binding is about −{Math.abs(Math.round(BIND))} kcal/mol. A kcal/mol, a kilocalorie per mole, is the unit chemists rank
        drugs in. Too close, the binding turns positive: the atoms push apart.
      </p>
    ),
  },
  {
    id: 'which-sticks',
    title: 'Which one sticks',
    body: <p>Two candidate drugs have been scored against the same target.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Drug A binds at −8 kcal/mol and drug B at −3 kcal/mol. Which sticks better?"
        options={['A, because −8 is lower', 'B, because 3 is smaller than 8', 'Neither: both are negative']}
        answer={0}
        hint="The binding is a score, and a lower score wins. Which number is lower, −8 or −3?"
        why="−8 is lower than −3, so A holds on more strongly. Real drugs bind at a few to around fifteen kcal/mol, far weaker than a chemical bond, which is why small errors matter so much."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'two-shapes',
    title: 'Two shapes of one molecule',
    body: (
      <p>
        The same molecule can take different shapes, and each shape has its own score. Put shape A at the bottom
        of the curve and shape B stretched to 1.10 Å, and compare them.
      </p>
    ),
    task: 'Set A to 0.75 Å and B to 1.10 Å',
    render: ({ complete }) => <TwoShapes complete={complete} wantA={0.75} wantB={1.1} />,
    after: (
      <p>
        B sits about {Math.round(SHAPE_GAP)} kcal/mol above A, so A is the shape you will find. Drug shapes usually differ by a few
        kcal/mol, not dozens, and the next step shows why that is a hard contest to call.
      </p>
    ),
  },
  {
    id: 'fold',
    title: 'Lower wins, but not every time',
    body: (
      <p>
        Warmth jostles molecules, so the lower state does not win every time, only more often. At room
        temperature the jostle is worth about {KT_KCAL.toFixed(3)} kcal/mol, and each gap of that size makes the
        lower state nearly three times more likely. Find the gap that makes it a hundred to one.
      </p>
    ),
    task: 'Find the gap for about 100 to 1',
    render: ({ complete }) => <FoldFactor complete={complete} />,
    after: (
      <p>
        About 2.7 kcal/mol. A small gap in energy is a large gap in how often each state is found, which is why
        chemists care about every kcal/mol.
      </p>
    ),
  },
  {
    id: 'error-ranks',
    title: 'How good must the score be',
    body: (
      <p>
        A fast scoring method is often off by 3 kcal/mol. Chemical accuracy, the target of the last chapter, is
        1 kcal/mol.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Two drugs are truly 2 kcal/mol apart. Can a method with a 3 kcal/mol error tell you which is better?"
        options={[
          'Yes, 3 is close to 2',
          'No. The error is larger than the gap, so the method may rank them the wrong way round',
          'Yes, if you run it twice',
        ]}
        answer={1}
        hint="If each score can be off by 3, can a true difference of 2 be swamped?"
        why={`An error of 3 kcal/mol can flip a gap of 2, and a gap of 2 is a factor of about ${round(foldFactorKcal(2))} in how often each binds. Chemical accuracy, about ${ACC_KCAL.toFixed(0)} kcal/mol, is roughly what ranking needs.`}
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'iron-site',
    title: 'Where the quantum part is',
    body: (
      <p>
        A target protein has thousands of atoms. Most are carbon, hydrogen, oxygen and nitrogen in ordinary bonds,
        which classical methods score well. Some targets also hold a metal atom, such as iron, at their working
        heart.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Which part would you hand to a quantum computer?"
        options={[
          'The whole protein, every atom',
          'The water around it',
          'The iron site, where many fillings mix and the one-filling guess fails',
        ]}
        answer={2}
        hint="Chapter 1: which molecules break the one-filling guess?"
        why="Metal sites are strongly correlated, the case chapter 1 showed one filling cannot handle. The plan is to cut that small region out, solve it on the quantum machine, and leave the rest to classical methods."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'pipeline',
    title: 'The search, in order',
    body: (
      <p>
        A drug search starts with millions of candidates and ends with a few in a test tube. Accurate scores are
        expensive, so they are spent where they count. Put the three stages in order.
      </p>
    ),
    task: 'Tap the stages in order',
    render: ({ complete }) => <OrderPipeline complete={complete} />,
    after: (
      <p>
        A quantum computer would sit in the middle stage, scoring a few dozen hard cases accurately. It does not
        replace the screen or the lab.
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
            <b>Binding is an energy difference.</b> Together minus apart, and the more negative, the stronger.
          </li>
          <li>
            <b>Small gaps are large odds.</b> About 2.7 kcal/mol makes one state a hundred times more likely at
            room temperature, so scores must be right to about 1 kcal/mol to rank drugs.
          </li>
          <li>
            <b>The quantum part is small and hard.</b> A metal site inside a large target, scored accurately in the
            middle of a funnel that starts wide and ends in the lab.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the odds are the Boltzmann factor, e to the minus gap over kT, with kT ={' '}
          {KT_KCAL.toFixed(3)} kcal/mol at 298 K. Real binding is a free energy, which adds the jostling of water and
          the protein to the energy of the contact, and it is a few to about fifteen kcal/mol, not a hundred. The
          H2 bond is a stand-in that shows the shape of the argument, not a drug.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'A score decides the drug.',
  text: 'Binding is together minus apart, a few kcal/mol separate a good drug from a poor one, and the hard part is a small metal site. Last in this track: how big a quantum computer that site would need, against what exists today.',
}
