import Choice from '../player/Choice'
import { NumberToArrow, SameShadow, ScalePicker, ThreeFeatures, TwoNumbers } from './DataAsArrowsWidgets'

// Q-Path, machine-learning track, chapter 1: putting data on a qubit. The
// arc: a number becomes an arrow by turning it a fixed number of degrees per
// unit (angle encoding); two numbers become two arrows and four bars; the
// half circle wraps, so two numbers can land on the same arrow or the same
// shadow; the scale is a choice, and only some scales keep two classes
// apart; and three numbers become eight bars, which is the room a quantum
// model has to work in.
//
// The maths is lib/qpathLearn.js (encode, encodeSeparate, encode3,
// probZeroAt, scaleSeparates).

const ZERO = <span className="qpc-ket">|0⟩</span>
const ONE = <span className="qpc-ket">|1⟩</span>

export const STEPS = [
  {
    id: 'number-to-arrow',
    title: 'A number becomes an arrow',
    body: (
      <p>
        A quantum model cannot read a number. It reads a qubit, so the number has to become one. The simplest way
        is to turn the arrow from {ZERO} by a fixed amount per unit: here, 9 degrees per unit. Load six numbers,
        0 and 10 among them.
      </p>
    ),
    task: 'Load six numbers, including 0 and 10',
    render: ({ complete }) => <NumberToArrow complete={complete} />,
    after: (
      <p>
        Each number now has an arrow, and so a chance of 0. This is <b>angle encoding</b>: the data is written into
        the angle of the qubit, one number per qubit.
      </p>
    ),
  },
  {
    id: 'two-numbers',
    title: 'Two numbers, two arrows',
    body: (
      <p>
        A data point usually has more than one number, called its <b>features</b>. Two features go on two qubits,
        one arrow each, and the pair makes the four bars of chapter 4. Make the bar for 11 reach 60 per cent.
      </p>
    ),
    task: 'Make the pattern 11 at least 60 per cent',
    render: ({ complete }) => <TwoNumbers complete={complete} />,
    after: (
      <p>
        Both numbers had to be large, so both arrows lean towards {ONE}. A rule that turns data into a state is
        called a <b>feature map</b>, and this one is the plainest there is.
      </p>
    ),
  },
  {
    id: 'wrap',
    title: 'Round the half circle',
    body: <p>At 9 degrees per unit, the number 20 is turned 180 degrees.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="At 9 degrees per unit, what arrow do 0 and 20 give?"
        options={['Opposite arrows', 'The same arrow', 'Arrows at right angles']}
        answer={1}
        hint="Turning an arrow by 180 degrees flips both of its shadows. Does a flipped sign change any chance?"
        why="A turn of 180 degrees only flips the sign of the whole arrow, which no measurement can see. So the encoding repeats: every 20 units, the numbers start again."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'same-shadow',
    title: 'Two numbers, one shadow',
    body: (
      <p>
        The wrap is not the only clash. At 18 degrees per unit, the number 3 sits at 54 degrees. Find another
        number from 0 to 10 with exactly the same chance of 0.
      </p>
    ),
    task: 'Find another number with the same chance of 0',
    render: ({ complete }) => <SameShadow complete={complete} />,
    after: (
      <p>
        7, at 126 degrees: the mirror of 54 across straight up. The arrows differ, but a measurement only sees the
        chance, so the model would read 3 and 7 as the same. The encoding is <b>periodic</b>, and that costs room.
      </p>
    ),
  },
  {
    id: 'scale',
    title: 'Choosing the scale',
    body: (
      <p>
        So the degrees per unit is a choice, not a law. Class A is the numbers 1 to 4, class B is 6 to 9. Pick a
        scale that puts every A on the {ZERO} side and every B on the {ONE} side.
      </p>
    ),
    task: 'Find a scale that keeps the two classes apart',
    render: ({ complete }) => <ScalePicker complete={complete} />,
    after: (
      <p>
        Only 8, 9 or 10 degrees per unit work. Too few and every arrow stays near {ZERO}; too many and B wraps
        round to look like A. Choosing the map is half of the model.
      </p>
    ),
  },
  {
    id: 'thirty',
    title: 'A scale that is too big',
    body: <p>Use the same picture with 30 degrees per unit.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="At 30 degrees per unit, what does a measurement say about the numbers 2 and 4?"
        options={['2 is more likely to give 0', '4 is more likely to give 0', 'Nothing: both give 0 a quarter of the time']}
        answer={2}
        hint="2 sits at 60 degrees and 4 at 120 degrees. What is cos squared of each?"
        why="60 and 120 degrees are mirror images across straight up, and cos squared of both is 0.25. The two numbers look identical to every measurement."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'three-features',
    title: 'Three numbers, eight bars',
    body: (
      <p>
        Three features go on three qubits, and the three arrows make eight bars, one per pattern. Each bar is the
        product of three shadows. Make 101 the most likely pattern, at 30 per cent or more.
      </p>
    ),
    task: 'Make 101 the most likely pattern, at 30 per cent or more',
    render: ({ complete }) => <ThreeFeatures complete={complete} />,
    after: (
      <p>
        First and third large, second small. Three numbers filled eight bars; thirty numbers would fill about a
        billion. That room is what a quantum model hopes to use, and the next chapters ask whether it does.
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
            <b>Data goes in as angles.</b> Each feature turns one qubit by a fixed number of degrees per unit, which
            is angle encoding, the simplest feature map.
          </li>
          <li>
            <b>The encoding wraps.</b> A turn of 180 degrees changes nothing a measurement can see, and mirror angles
            share a shadow, so the scale has to fit the data.
          </li>
          <li>
            <b>n features fill 2 to the n bars.</b> Each bar is a product of shadows while the arrows stay
            separate.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: real models also use amplitude encoding, which writes 2 to the n numbers straight into
          the bars of n qubits but costs a long circuit to prepare, and feature maps such as the ZZ map, which link
          the qubits so the bars are no longer products. Chapter 3 meets a linked map.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'Your data is on the qubits.',
  text: 'A number is an angle, a data point is a row of arrows, and the scale decides what the model can tell apart. Next, a dial after the encoding, and a circuit that turns it until its answers fit the data.',
}
