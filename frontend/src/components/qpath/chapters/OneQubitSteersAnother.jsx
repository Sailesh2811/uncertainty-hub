import Choice from '../player/Choice'
import GateLabN from '../player/GateLabN'
import { CnotBackwards, OneThenRest, OrderTwins, PlaceCnot } from './OneQubitSteersAnotherWidgets'

// Q-Path chapter 11: CNOT in full. For a reader who has done chapter 10.
// The arc: CNOT has a control, the qubit that decides, and a target, the
// qubit that gets flipped, and either qubit can be either; in a drawing the
// dot is the control and the plus is the target; H on the control and then
// CNOT makes the agreeing pair, and the order matters, because CNOT on a
// decided 0 does nothing; a second CNOT brings a third qubit into the
// agreement; and measuring one of the three decides the other two at once.
//
// The maths is lib/qpathMany.js; the drawing is player/CircuitDiagram.jsx.

const ZERO = <span className="qpc-ket">|0⟩</span>

const near = (x, v, tol = 0.02) => Math.abs(x - v) <= tol

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'control-second',
    title: 'Either qubit can be the control',
    body: (
      <p>
        In chapter 4 the CNOT gate flipped the second qubit when the first read 1. The qubit that decides is the
        <b> control</b>, the qubit that gets flipped is the <b>target</b>, and they can be either way round. Here
        the second qubit is the control. Set each pattern and send it through.
      </p>
    ),
    task: 'Send all 4 patterns through CNOT',
    render: ({ complete }) => <CnotBackwards complete={complete} />,
    after: (
      <p>
        Now the first qubit flips when the second reads 1, and the second never changes. Same gate, the roles
        swapped. In the drawing the dot sits on the control and the plus sits on the target.
      </p>
    ),
  },
  {
    id: 'read-backwards',
    title: 'Read it with the roles swapped',
    body: <p>Use the rule without the switches.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="The second qubit is the control. The pattern 01 goes in. What comes out?"
        options={['01', '11', '00', '10']}
        answer={1}
        hint="The control is the second bit, which reads 1, so the target, the first bit, flips."
        why="The second bit is 1, so the first bit flips from 0 to 1: the pattern 11. Flipping the target never changes the control."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'place-cnot',
    title: 'Draw it',
    body: (
      <p>
        A circuit is drawn as one wire per qubit, time running left to right. A CNOT is a dot on the control wire
        joined to a plus on the target wire. Place one by tapping the wires.
      </p>
    ),
    task: 'Put the dot and the plus on the right wires',
    render: ({ complete }) => <PlaceCnot complete={complete} want={{ control: 2, target: 0 }} />,
    after: (
      <p>
        Dot on the third wire, plus on the first. The wires do not have to be neighbours: any qubit can steer any
        other.
      </p>
    ),
  },
  {
    id: 'build-pair',
    title: 'Build the agreeing pair',
    body: (
      <p>
        Chapter 5's agreeing pair reads 00 or 11 and never 01 or 10. Build it from {ZERO}{ZERO} with as few gates
        as you can.
      </p>
    ),
    task: 'Make 00 and 11 each 50%, with 01 and 10 at 0',
    render: ({ complete }) => (
      <GateLabN
        complete={complete}
        n={2}
        goal={(p) => near(p[0], 0.5) && near(p[3], 0.5) && p[1] <= 0.01 && p[2] <= 0.01}
        goalText="00 and 11 get 50% each, 01 and 10 get 0"
        hint="Spread the control with H first, then let CNOT copy its answer onto the target."
        barsLabel="The two qubits"
      />
    ),
    after: (
      <p>
        H on the first, then CNOT from the first to the second. H makes the control a coin; CNOT then flips the
        target in exactly the half of the bars where the control reads 1.
      </p>
    ),
  },
  {
    id: 'order',
    title: 'Swap the order',
    body: <p>The same two gates, the other way round. Think about what CNOT does to a control that is still 0.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Starting from 00: CNOT first, then H on the first qubit. What do you get?"
        options={[
          'The same agreeing pair',
          '00 and 10 half each: CNOT on a 0 control did nothing, so only the H happened',
          '01 and 11 half each',
        ]}
        answer={1}
        hint="CNOT flips the target only where the control reads 1. On the pattern 00 the control reads 0."
        why="On 00 the control is 0, so CNOT changes nothing, and then H alone spreads the first qubit: 00 and 10, half each, two separate arrows. CNOT only entangles when its control is already a coin."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'twins',
    title: 'Run both orders',
    body: (
      <p>
        Program A is H then CNOT. Program B is CNOT then H. Measure a hundred pairs from each and compare which
        patterns turn up.
      </p>
    ),
    task: 'Measure 100 pairs from each program',
    render: ({ complete }) => <OrderTwins complete={complete} shots={100} />,
    after: (
      <p>
        A gives only 00 and 11. B gives only 00 and 10, which is a coin on the first qubit and a plain 0 on the
        second. The gates are the same; the order is the whole difference.
      </p>
    ),
  },
  {
    id: 'three-agree',
    title: 'Three that agree',
    body: (
      <p>
        Bring a third qubit into the agreement: a state that reads 000 or 111, half each, and never anything
        else. You have H and CNOT between any pair.
      </p>
    ),
    task: 'Make 000 and 111 each 50%, nothing else',
    render: ({ complete }) => (
      <GateLabN
        complete={complete}
        n={3}
        goal={(p) => near(p[0], 0.5) && near(p[7], 0.5) && p.slice(1, 7).every((x) => x <= 0.01)}
        goalText="000 and 111 get 50% each, the other six get 0"
        hint="Make the agreeing pair on two qubits, then let one of them steer the third with a second CNOT."
        barsLabel="The three qubits"
      />
    ),
    after: (
      <p>
        H on the first, CNOT to the second, CNOT to the third. Each CNOT copies the coin onto one more qubit, so
        all three carry the same answer. Chapter 10 had eight bars; here only two of them are not zero.
      </p>
    ),
  },
  {
    id: 'measure-one-of-three',
    title: 'Measure one of the three',
    body: <p>Think about the two bars this state has.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="You measure only the first of the three qubits and read 1. What do the other two read?"
        options={['They are still coins, each on its own', 'They both read 1', 'They read the opposite, 0 and 0']}
        answer={1}
        hint="Only two patterns have a bar, 000 and 111. Which of them has a 1 in the first place?"
        why="The only pattern with a 1 first is 111, so the bars collapse onto it and the other two qubits read 1, whether anyone has measured them yet or not."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'one-then-rest',
    title: 'One, then the rest',
    body: (
      <p>
        Measure the first qubit of the triple and watch the eight bars. Then measure the other two. Do it for a
        few fresh triples.
      </p>
    ),
    task: 'Measure first, then the rest, on 3 triples',
    render: ({ complete }) => <OneThenRest complete={complete} need={3} />,
    after: (
      <p>
        The first answer was a coin. The moment it landed, the bars collapsed to one pattern and the other two
        qubits were decided, before anyone touched them. The agreement of chapter 5 scales to as many qubits as
        you chain CNOTs through.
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
            <b>CNOT has a control and a target</b>, either qubit can be either, and in a drawing the dot is the
            control and the plus is the target.
          </li>
          <li>
            <b>H on the control, then CNOT, makes the agreeing pair.</b> The order matters: CNOT on a control that
            is still 0 does nothing at all.
          </li>
          <li>
            <b>A second CNOT brings in a third qubit.</b> Three that agree have two bars out of eight, and measuring
            any one of them decides the rest.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: the three-qubit agreeing state, 000 and 111 with equal plus bars, is the GHZ state, named
          after Greenberger, Horne and Zeilinger, and the chain of CNOTs that builds it is how a real machine spreads
          one coin over many qubits. The next chapter asks what CNOT cannot do: copy an arrow.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'One qubit can steer another.',
  text: 'A control, a target, a dot and a plus, and an order that matters. With H and a chain of CNOTs, one coin can be shared by any number of qubits. Next: the one thing CNOT looks like it can do and cannot, copy an unknown arrow.',
}
