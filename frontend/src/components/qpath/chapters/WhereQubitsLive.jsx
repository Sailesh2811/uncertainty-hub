import Choice from '../player/Choice'
import { COMPARE_ROWS } from '../../../lib/platformCompare'
import { CompareTable, LabDoors, Platforms } from './WhereQubitsLiveWidgets'

// Q-Path chapter 21: where qubits live. The last chapter of unit 5, short on
// purpose. The arc: a qubit is a physical thing, and three kinds lead today:
// a tiny superconducting circuit on a chip in a refrigerator, a charged
// atom held by electric fields and worked by lasers, and a neutral atom
// held by a focused beam and gated by swelling it; the three trade speed
// for memory, as the table shows; and each has a 3D lab the reader can walk
// into. Every figure is the site's own platform table (lib/platformCompare.js
// and components/chapters/figures/modalities.js), never a number typed here.

const ROW = Object.fromEntries(COMPARE_ROWS.map((r) => [r.id, r]))
const COLD = ROW.temperature.sc.value

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'three-pictures',
    title: 'Three kinds of qubit',
    body: (
      <p>
        Every chapter so far drew a qubit as an arrow or a point. Built, it is a physical thing with two states the
        machine can tell apart. Three kinds lead today. Open each picture.
      </p>
    ),
    task: 'Look at all three',
    render: ({ complete }) => <Platforms complete={complete} />,
    after: (
      <p>
        One is a made circuit, two are atoms nature made identical. All three are controlled by pulses, of microwaves
        or of light, and the pulses are the gates.
      </p>
    ),
  },
  {
    id: 'cold-chip',
    title: 'The chip in the refrigerator',
    body: (
      <p>
        A superconducting qubit is a loop of metal a fraction of a millimetre across, kept at {COLD}. A millikelvin is
        a thousandth of a degree above absolute zero, the coldest anything can be.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question={`Why does the chip have to sit at ${COLD}?`}
        options={['To make the gates faster', 'So the metal superconducts and stray heat does not shake the qubit out of |0⟩', 'To stop the chip from melting under the microwaves']}
        answer={1}
        hint="The qubit's two states are separated by a very small energy. What does warmth bring?"
        why="Cold makes the metal carry current with no resistance, which is what makes the circuit a clean qubit, and it starves the circuit of heat: at a few kelvin, warmth alone would flip the qubit far faster than any program. A large refrigerator, with wiring through each of its stages, is the price of a chip."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'ion-held',
    title: 'An atom with a charge',
    body: (
      <p>
        An <b>ion</b> is an atom with an electron missing, so it carries an electric charge. Its qubit is two energy
        levels of that one atom.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="What holds a trapped ion in place, and what does its gates?"
        options={['A tiny glue spot holds it, and magnets do the gates', 'Electric fields from the electrodes hold it, and laser light does the gates', 'Nothing holds it: it floats, and its own heat does the gates']}
        answer={1}
        hint="It has a charge, and the picture showed a beam."
        why="A charge feels electric fields, so electrodes shaped and driven just right hold a row of ions in empty space, a few micrometres apart. Laser pulses aimed at one ion turn its arrow, and pulses on two ions use their shared wobble to make a CNOT. The ions are identical by nature, so no two qubits differ."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'rydberg',
    title: 'An atom that swells',
    body: (
      <p>
        A neutral atom has no charge, so a focused beam of light, a <b>tweezer</b>, holds it instead. For a two-qubit
        gate a laser kicks its outer electron far out: a <b>Rydberg atom</b>, hundreds of times its normal size.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Two neighbouring atoms are both pushed toward the swollen state. What happens?"
        options={['Both swell and touch, and stick together', 'The first one to swell blocks its neighbour from swelling, and that blocking is the gate', 'Nothing: atoms without charge cannot affect each other']}
        answer={1}
        hint="A swollen atom pushes on everything near it. Can its neighbour follow?"
        why="A swollen atom shifts the energy of its neighbour so that the same laser no longer reaches it: the blockade. Whether the second atom swells depends on the first, which is the if-this-then-that of a CNOT. The atoms can also be moved, so any two can be brought together for a gate."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'compare',
    title: 'Side by side',
    body: (
      <p>
        The three are compared on the site's one platform table, the same one the 3D labs use. These are typical
        figures for published devices, not any product.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <div className="qpc-stack">
        <CompareTable />
        <Choice
          done={done}
          question="Which platform has the fastest gates, and which keeps its memory longest?"
          options={['Neutral atoms are fastest; superconducting chips remember longest', 'Superconducting chips are fastest; trapped ions remember longest', 'Trapped ions are fastest; neutral atoms remember longest']}
          answer={1}
          hint="Read the gate time row for the smallest value and the coherence row for the largest."
          why={`A chip's two-qubit gate takes ${ROW['gate-time'].sc.value} and an ion's memory lasts ${ROW.coherence.ion.value}. The trade runs the other way too: the chip remembers for only ${ROW.coherence.sc.value} and the ion's gates take ${ROW['gate-time'].ion.value}. What matters is how many gates fit in one memory, chapter 18's budget, and there they are much closer.`}
          onCorrect={complete}
        />
      </div>
    ),
  },
  {
    id: 'doors',
    title: 'Walk into the lab',
    body: (
      <p>
        Each machine has a 3D lab on the site: the room, the instrument, and the parts inside, down to the qubits. The
        3D labs open with Pro or an unlock.
      </p>
    ),
    free: true,
    task: '',
    render: () => <LabDoors />,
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
            <b>A qubit is a physical thing.</b> A tiny circuit on a cold chip, a charged atom held by electric fields,
            or a neutral atom held by light.
          </li>
          <li>
            <b>Pulses are the gates.</b> Microwaves on a chip, laser light on ions and atoms; the swollen Rydberg atom
            makes a gate by blocking its neighbour.
          </li>
          <li>
            <b>Speed trades against memory.</b> Chips are fastest, ions remember longest, atoms come in the largest
            numbers.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the chip's qubit is a transmon, kept in a dilution refrigerator; ions sit in a Paul trap and
          gate through their shared motion; atoms sit in optical tweezers and gate by Rydberg blockade. The figures
          are typical of devices published from 2023 on and change every year. Next: running a circuit of your own.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'Now you know where they live.',
  text: 'Chips, ions and atoms, each with its own way to hold a qubit, turn it and read it, and each trading speed for memory differently. The last unit puts it in your hands: a circuit of your own, then a program that runs it.',
}
