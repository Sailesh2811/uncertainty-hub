import MathText from '../MathText.jsx'
import SectionRail from '../SectionRail.jsx'
import LessonLink from '../LessonLink.jsx'
import {
  ChapterRoot,
  ChapterPageOpen,
  ChapterCover,
  Part,
  Prose,
  Figure,
  RealWorld,
  Trap,
  Takeaway,
  Worked,
  SelfCheck,
  ChapterExit,
  Split,
  Rail,
  Row,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import Timeline from './figures/Timeline.jsx'
import EncodeGates from './figures/EncodeGates.jsx'
import BellDecoder from './figures/BellDecoder.jsx'
import FullProtocol from './figures/FullProtocol.jsx'
import NeedsEntanglement from './figures/NeedsEntanglement.jsx'
import TravellingQubit from './figures/TravellingQubit.jsx'
import CapacityBars from './figures/CapacityBars.jsx'
import PairQuality from './figures/PairQuality.jsx'
import ResourceDuality from './figures/ResourceDuality.jsx'
import SuperdenseTable from './figures/SuperdenseTable.jsx'
import ProtocolRecap from './figures/ProtocolRecap.jsx'
import './chapters.css'

/**
 * Superdense Coding, the second intermediate chapter.
 *
 * This one has the same problem chapter 6 had, in a sharper form: chapter 5
 * already ran the entire protocol as its closing figure. Alice applies one of
 * four gates, the pair moves between the four Bell states, she sends her half,
 * Bob distinguishes them. A chapter that presents that again is a lesson the
 * reader has already had.
 *
 * So this chapter is built from what chapter 5 asserted without showing, and
 * from the questions a working protocol raises once you believe it:
 *
 *  - Chapter 5 said the four Bell states are orthogonal so Bob can tell them
 *    apart. That is an existence claim. Part 03 is the procedure, and it is
 *    the best idea in the protocol: Bob runs the circuit that made the pair
 *    backwards, which turns the four Bell states into four basis states that
 *    an ordinary readout separates. No exotic joint measurement anywhere.
 *  - Part 01 is a clock rather than a circuit, because nearly every wrong
 *    intuition here is a timing mistake. People collapse three moments into
 *    one and conclude that two bits were crammed into a qubit.
 *  - Part 05 removes the entanglement and runs everything else unchanged. It
 *    fails in two different ways depending on how it is removed, and the more
 *    interesting failure delivers exactly one bit, which is the classical
 *    limit arriving on its own.
 *  - Part 06 asks what an eavesdropper gets from the only thing that travels.
 *    Nothing, exactly and in every basis, and that closes the "the bits are
 *    inside the qubit somewhere" reading for good.
 *  - Part 07 is the ceiling. The protocol saturates Holevo's bound rather than
 *    beating it, and there is no three bit version. Readers want that to be
 *    untrue and deserve to be told plainly.
 *  - Part 09 puts superdense coding next to teleportation, which converts two
 *    protocols into one piece of bookkeeping and hands the reader straight to
 *    the next lesson.
 *
 * Figures run on lib/quantum/simulator.js through figures/registerMath.js, as
 * in chapter 6, and the protocol constants live in figures/superdense.js so
 * that nine figures cannot disagree about which gate encodes which message.
 *
 * Voice: as the beginner chapters. Short sentences, plain words, and no em
 * dashes anywhere a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'timeline', 'encode', 'decode', 'full', 'control', 'travelling', 'capacity',
  'quality', 'duality', 'catalogue',
]

const RECORD = [
  { k: 'Assumes', v: <>Course 1, especially <LessonLink id="entanglement" />, and <LessonLink id="multi_qubit_system" />: Bell states, partial measurement, and reading a circuit.</> },
  { k: 'Figures', v: '10, all of them live, all run on the sandbox engine' },
  { k: 'Practice', v: 'Two worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

/* The closing recap: one row per claim, with the part that argued it. The
   misconceptions stay where they were corrected, as Trap boxes. */
const RECAP = [
  { part: '01', claim: 'Two qubits cross the room in total, and one of them is sent before the message exists.', rests: 'The timeline: share the pair, encode locally, then send one qubit.' },
  { part: '02', claim: 'One local gate on Alice’s half moves the pair between four Bell states.', rests: 'I, X, Z and ZX applied to Φ+, with her own qubit maximally mixed throughout.' },
  { part: '03', claim: 'Bob decodes with CNOT then H, the preparation circuit reversed.', rests: 'Both gates are their own inverse, so they turn the Bell states back into basis states.' },
  { part: '04', claim: 'With a perfect pair every shot returns the message.', rests: 'The decoded state is a single basis state, so the readout has one outcome.' },
  { part: '05', claim: 'With no pair one bit survives, and with an unentangled pair none does.', rests: 'X is visible on a lone qubit and Z is not.' },
  { part: '06', claim: 'The travelling qubit carries no trace of the message in any basis.', rests: 'Its Bloch vector has length zero for all four messages.' },
  { part: '07', claim: 'Two bits per qubit sent is a ceiling, and the protocol sits on it.', rests: 'Holevo’s bound: one bit per qubit, two with a shared pair.' },
  { part: '08', claim: 'Bob is right with probability (1 + C) / 2 for a pair of entanglement C.', rests: 'The measured rate in the figure agrees with the formula everywhere.' },
  { part: '09', claim: 'Superdense coding and teleportation are the same trade in opposite directions.', rests: 'One pair plus one qubit gives two bits; one pair plus two bits gives one qubit.' },
]

export default function SuperdenseCodingChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('superdense_coding', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="superdense_coding"
        title="Superdense Coding"
        lede="Send one qubit, deliver two classical bits. Entanglement showed that this works. This chapter shows how the receiver actually reads it, what happens when the entanglement is missing or imperfect, why two bits is a ceiling rather than a starting point, and what an eavesdropper gets from the one thing that travels."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Build the decoder, and say why it is the entangling circuit reversed.</li>
            <li>Say what is shared, what travels, and when, without collapsing the three.</li>
            <li>Explain why removing the entanglement leaves exactly one bit.</li>
            <li>State the ceiling on what a qubit can carry, with and without a pair.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-timeline') && (
      <Part
        id="part-timeline"
        index={1}
        eyebrow="Three moments, not one"
        title="What is shared, what travels, and when"
        lede="If one qubit can only ever give one bit, how does one qubit deliver two? Almost every wrong answer to that is a timing mistake, so start with the order of events."
      >
        <Split>
        <Prose>
          <p>
            The headline is that one qubit carries two classical bits. Taken
            literally that is false, and <LessonLink id="measurement" /> has already ruled it out: a
            lone qubit hands back one measurement outcome, and no amount of
            cleverness gets two bits out of it.
          </p>
          <p>
            What makes the protocol work is that the headline compresses three
            separate moments into one. Pull them apart and nothing strange is
            left.
          </p>
          <p>
            First, long before anything is sent, a Bell pair is made and split
            up. Alice takes one half and Bob takes the other. No message exists
            yet, and there is nothing to send.
          </p>
          <p>
            Second, Alice decides on two bits and applies one gate to the half
            she is holding. She touches nothing of Bob's.
          </p>
          <p>
            Third, she sends her qubit. Bob now holds both halves in one place,
            and only then can he read anything.
          </p>
          <p>
            Check the order in Fig. 1 before reading on. Predict how many
            qubits Bob holds at the very first step, then click Long before:
            Bob holds already shows one, and In transit shows nothing. Click
            The transmission and one qubit is in transit, once. Click Finally
            and Bob holds two.
          </p>
          <p>
            Count what crossed the room across the whole story and it is two
            qubits, not one. The useful part is that the first one was sent
            before the message existed, at a quiet moment when bandwidth was
            cheap. That is a real advantage, and it is a different claim from
            the headline. Every later part of this lesson leans on keeping
            these three moments apart.
          </p>
        </Prose>

        <Figure
          id="timeline"
          label="Who holds what, and when"
          caption="Step through the phases and watch the three holding counters. Bob has a qubit from the very first moment, which is the fact the one line summary leaves out. The transmission itself is one qubit, once, and it happens after the message exists."
        >
          <Timeline />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="Superdense coding puts two classical bits inside one qubit."
          truth="It does not, and part 06 tests that directly: the qubit that travels carries no trace of the message in any basis. Two qubits cross the room in total, and the trick is that one of them can be sent before the message exists."
        />

        <Takeaway>
          Shared in advance, encoded locally, then one qubit travels. Keeping
          those three moments apart is what makes the protocol ordinary rather
          than paradoxical.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Alice and Bob share a pair. She then decides she wants to send four bits instead of two. What does she need?"
          answer="A second shared pair, and a second qubit to send. Each pair carries two bits and is used up doing it. There is no way to get four bits out of one pair, which is what part 07 is about."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-encode') && (
      <Part
        id="part-encode"
        index={2}
        eyebrow="Alice's half of the work"
        title="One local gate, four different pair states"
        lede="Alice touches one wire. How can that move the pair as a whole to a completely different state, while her own qubit shows nothing?"
      >
        <Split>
        <Prose>
          <p>
            The pair starts in the Bell state <LessonLink id="entanglement" /> called Φ+.
          </p>
          <MathText
            value="|\Phi^+\rangle = \tfrac{1}{\sqrt{2}}(|00\rangle + |11\rangle)"
            display
          />
          <p>
            Alice picks one of four gates for her wire: nothing for 00, X for
            01, Z for 10, or Z followed by X for 11. Each one moves the pair to
            a different Bell state, and <LessonLink id="entanglement" /> showed
            that these four are orthogonal, so one measurement can tell them
            apart with certainty.
          </p>
          <p>
            Try it in Fig. 2. Pick 10 and find its row: Alice applies Z, and
            the pair becomes Φ−, with amplitudes +0.71 |00⟩ and −0.71 |11⟩.
            Now guess what the two bars under the table will do when you press
            Take the gate back off. Press it, and press it again: both bars
            read no state of its own, with the gate and without it.
          </p>
          <p>
            Two things about that are worth saying slowly.
          </p>
          <p>
            The first is that a local gate moved a global state. Alice acted on
            one qubit and the pair as a whole is now a different object. That is
            only possible because the pair was never two separate states: there
            was nothing local for her gate to be confined to.
          </p>
          <p>
            The second is what her own qubit looks like afterwards. Nothing
            happened to it that anyone could detect. Its reduced state, the
            description of that one qubit on its own, was maximally mixed before
            her gate and is maximally mixed after it, for all four choices.
            Maximally mixed means its Bloch vector has length zero, so it reads
            as a fair coin in every basis.
          </p>
          <p>
            The information she encoded is in the relationship between the two
            halves, which is precisely why one of them still has to make the
            journey.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="encode"
            label="One gate, four destinations"
            caption="Pick a message and watch the amplitudes. The two bars underneath are how much of a state each qubit has on its own, and they stay empty for every choice, before and after Alice acts. Nothing she does is visible where she does it."
          >
            <EncodeGates />
          </Figure>

          <Takeaway>
            A local gate on half of an entangled pair can move the pair between
            globally distinguishable states while changing nothing locally
            observable. That sentence is the entire encoding step.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Why Z on one qubit changes the pair"
          question={<span>Z leaves probabilities alone, so how can it encode anything?</span>}
          steps={[
            {
              do: 'Write Φ+ out: 0.71 |00⟩ + 0.71 |11⟩.',
              why: 'Two terms, both positive. The terms are what Z is going to act on.',
            },
            {
              do: 'Z flips the sign of any amplitude where its qubit is 1. Here that is the |11⟩ term only.',
              why: 'From Single Qubit Gates: Z leaves the |0⟩ amplitude alone and negates the |1⟩ one. On the pair it reaches the terms where Alice\'s wire is 1.',
            },
            {
              do: 'The pair becomes 0.71 |00⟩ − 0.71 |11⟩, which is Φ−.',
              why: 'A different Bell state, and one that a joint measurement separates from Φ+ with certainty.',
            },
            {
              do: 'Check Alice\'s own qubit: both terms still have squared amplitude 0.5, so it is a fair coin exactly as before.',
              why: 'This is the point. The sign is a relationship between the two halves and is invisible in either half alone: the same kind of hidden sign Qubits and Quantum States showed for one qubit, now spread across two.',
            },
          ]}
          answer={
            <span>
              Z changes no probability anywhere and still moves the pair to a
              perfectly distinguishable state. <LessonLink id="superposition" /> called
              this invisible now and decisive later; here the later step is Bob's decoder.
            </span>
          }
        />

        <SelfCheck
          question="Could Alice encode her two bits with gates on Bob's qubit instead?"
          answer="Yes, by symmetry, and it would be equally useless: she does not have Bob's qubit. The whole design is that she is limited to the half she holds, and the surprise is that this limitation costs her nothing."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-decode') && (
      <Part
        id="part-decode"
        index={3}
        eyebrow="The step Entanglement only asserted"
        title="Bob runs the entangling circuit backwards"
        lede="How does Bob tell four Bell states apart? Not with new machinery: a CNOT, a Hadamard, and two ordinary readouts."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="entanglement" /> said Bob can distinguish the four Bell states because they
            are orthogonal: the overlap between any two of them is zero, which
            means some measurement tells them apart with certainty. That is
            true, and it is a statement that such a measurement exists rather than an instruction for performing one.
          </p>
          <p>
            Here is the instruction, and it is the nicest idea in the protocol.
            The pair was made by a Hadamard and a CNOT. Both of those gates are
            their own inverse, so applying them again in the opposite order
            unbuilds the pair.
          </p>
          <p>
            Unbuilt, the four Bell states become the four ordinary basis states,
            and those are what a plain readout was always able to separate. So
            Bob applies CNOT from q0 to q1, then H on q0, then measures both
            wires in the usual way.
          </p>
          <p>
            The pair is maximally entangled right up to the CNOT, which is where
            it comes apart. After the CNOT, q1 is already a definite bit; after
            the H, q0 is too, and the final measurement has no randomness left
            in it at all.
          </p>
          <p>
            Watch that happen in Fig. 3. Pick 11 and click Bob receives: two
            bars are live, because the pair is still a Bell state. Predict how
            many will be live after the CNOT, then click CNOT q0 to q1. Still
            two, but both labels now start with the same digit, which is q1.
            Click H on q0 and a single bar stands at 1.00; Read both wires
            shows q0 = 1 and q1 = 1.
          </p>
          <p>
            One warning that will save you an hour of debugging. Read Bob's two
            wires in order, q0 then q1, to get the message. Do not read the ket
            label: <LessonLink id="multi_qubit_system" /> fixed the convention that a label writes the higher
            numbered qubit first, so message 01 produces the label |10⟩. Nothing
            is scrambled, the printing order just runs the other way.
          </p>
          <p>
            These same two gates, CNOT then H, are the sender&apos;s Bell
            measurement in <LessonLink id="quantum_teleportation" />, so this
            decoder is one you will use again.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="decode"
            label="Unbuilding the pair, one gate at a time"
            caption="Choose what Alice sent and step through Bob's three actions. Two bars are live while the state is a Bell state, and the CNOT is where the pair separates. By the last step one bar stands at 1.00 and both wires are certain."
          >
            <BellDecoder />
          </Figure>

          <RealWorld title="This is the hard step in a real experiment">
            <p>
              With photons, a complete Bell measurement cannot be done with beam
              splitters and detectors alone. Linear optics can tell only two of
              the four Bell states apart reliably, which caps the achievable rate
              below two bits per qubit. Experiments have reported around 1.66
              bits, and reaching the full two needs either nonlinear optics or a
              different physical platform such as trapped ions.
            </p>
          </RealWorld>

          <Takeaway>
            The decoder is the preparation circuit reversed. That is why it works,
            why it needs no new gates, and why it has to happen where both halves
            are.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Why can Bob not start decoding before Alice's qubit arrives?"
          answer="Because the first gate of the decoder is a CNOT between the two halves, and he only holds one of them. Every step of the decoder acts on both wires at once, which is the formal version of the statement that the message lives in the relationship rather than in either qubit."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-full') && (
      <Part
        id="part-full"
        index={4}
        eyebrow="End to end"
        title="The whole protocol, run for real"
        lede="Does a superdense channel need many shots, like every measurement so far? Four stages, one qubit in transit, and a result that is certain rather than likely."
      >
        <Split lean>
        <Prose>
          <p>
            Putting the pieces together gives a circuit short enough to hold in
            your head. Distribute the pair, encode with one gate, send one
            qubit, decode by reversing the distribution.
          </p>
          <p>
            The figure runs it on the same engine the sandbox uses, so the
            circuit is one you can rebuild there and get identical numbers from.
          </p>
          <p>
            Before you press anything in Fig. 4, predict how many of 200 shots
            return the message 10. Then press Run 200 more a few times, and try
            the other three messages. Shots that returned the message reads 200
            of 200 every time, and the three wrong bars stay at 0.
          </p>
          <p>
            One feature is worth calling out because it goes against the habit
            the first course built. <LessonLink id="measurement" /> spent a part insisting that
            quantum results are frequencies and that one shot is noise. This
            protocol is the exception: the four Bell states are perfectly
            distinguishable, so every single shot returns the message exactly,
            and the histogram is one bar at 100%.
          </p>
          <p>
            That is what makes this a communication protocol rather than a
            sampling procedure. Nobody would use a channel that delivered the
            right two bits most of the time and needed a thousand repetitions to
            find out which.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Like everything quantum, this needs many repetitions to be reliable."
            truth="Not this one. Perfect entanglement gives a perfect channel, shot by shot. Repetitions become necessary only once the pair is imperfect, which is part 08."
          />

          <Takeaway>
            Four stages, one qubit sent, two bits delivered with certainty. If
            your implementation is right some of the time, it is wrong.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="full"
          label="Distribute, encode, send, decode"
          wide
          caption="Pick a message and run two hundred shots. Every one of them returns the message, so the counter reads 200 of 200 and running more changes nothing. The only randomness anywhere in this protocol is in the outcomes Bob would have seen if he had measured too early."
        >
          <FullProtocol />
        </Figure>

        <SelfCheck
          question="Bob's decoder ends in an ordinary measurement. Where did the randomness go?"
          answer="There was never any, given the pair. The state arriving at his readout is exactly one basis state, so the measurement has a single outcome with probability 1. Measurement is only random when the state is spread across the answers, and the decoder's job is to make sure it is not."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-control') && (
      <Part
        id="part-control"
        index={5}
        eyebrow="The control experiment"
        title="Remove the pair and count what is left"
        lede="What does the shared pair actually contribute? Take it away and the protocol fails in two different ways, and the more interesting failure still delivers exactly one bit."
      >
        <Split>
        <Prose>
          <p>
            Every claim in this chapter rests on the shared pair doing the work.
            The way to test that is to remove it and run everything else
            unchanged.
          </p>
          <p>
            Take away the pair entirely, so Alice simply prepares a qubit from
            |0⟩, encodes on it, and sends it. Bob still learns something: her X
            gate flips the qubit, and a flip is visible on a lone qubit, so the
            bit she encoded with X arrives. Her Z gate acts on a qubit that is
            |0⟩ or |1⟩, so all it adds is an overall sign, a global phase, and{' '}
            <LessonLink id="qubits_states" /> showed that no measurement can
            see a global phase. That bit is gone.
          </p>
          <p>
            One bit out of two. That number is not an accident of this
            arrangement, and part 07 names it.
          </p>
          <p>
            Break it the other way, by preparing two qubits but skipping the
            entangling gate, and the failure is total. Bob's decoder tries to
            unbuild a pair that was never built and returns a uniform spread
            over all four answers for every message. He gets zero bits, and
            nothing in his data tells him anything went wrong.
          </p>
          <p>
            That second failure mode is worth remembering as a debugging story.
            A superdense implementation with a broken entangling step does not
            crash and does not warn. It quietly returns noise that looks exactly
            like a working protocol on a bad day.
          </p>
          <p>
            Fig. 5 opens on No pair at all. Before you read the readout, look
            down the table: the rows for 00 and 10 are the same, 0.50 under 00
            and 0.50 under 10, and Bits that actually arrive reads 1.00 of 2.
            Now predict what Two qubits, not entangled will do, then click it.
            Every row spreads 0.25 across all four answers, and the readout
            falls to 0.00 of 2. Click A shared Bell pair last, for the diagonal.
          </p>
        </Prose>

        <Figure
          id="control"
          label="The same circuit, with the pair removed"
          caption="The table shows what Bob reads for each of Alice's four messages. With A shared Bell pair it is diagonal, which is a working channel. No pair at all delivers a single bit, and Two qubits, not entangled delivers a uniform spread that carries nothing at all."
        >
          <NeedsEntanglement />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          No pair, one bit. Broken pair, no bits and no warning. The
          entanglement is not an optimisation, it is the thing that makes the
          second bit exist.
        </Takeaway>

        <Trap
          claim="A protocol that returns plausible looking data is probably working."
          truth="The unentangled case here returns a perfectly plausible uniform distribution for every message. Testing a quantum protocol means checking that the right answer arrives for each input, not that the output looks reasonable."
        />
        </Row>

        <SelfCheck
          question="With no shared pair, which of Alice's four messages does Bob confuse with which?"
          answer="He confuses 00 with 10, and 01 with 11. Those pairs differ only in the bit encoded by Z, which adds nothing but a global phase to a lone qubit in |0⟩ or |1⟩. The bit encoded by X survives, so he can always tell the first pair from the second."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-travelling') && (
      <Part
        id="part-travelling"
        index={6}
        eyebrow="What an eavesdropper gets"
        title="The qubit that travels carries nothing"
        lede="The travelling qubit is the only thing crossing the room. What does an eavesdropper who steals it learn? Exactly zero bits, in every basis."
      >
        <Split>
        <Prose>
          <p>
            Suppose Eve intercepts Alice's qubit in transit. She has the whole
            physical carrier of the message and unlimited time to measure it.
            What can she learn?
          </p>
          <p>
            Nothing at all, and not for want of trying. Alice's half of a Bell
            pair is maximally mixed: its Bloch vector has length zero, so it
            reads a fair coin in every basis. A local gate cannot change that,
            because there is no local state for the gate to rotate.
          </p>
          <p>
            So the four messages produce four identical descriptions of the
            travelling qubit. This is not a claim that decoding is hard. It is a
            claim that the four cases are the same object, and no measurement
            distinguishes identical objects.
          </p>
          <p>
            Play Eve in Fig. 6. Pick the question you think will leak the most,
            Is it + or −? or Anything in between, and compare the four rows.
            Every entry reads 0.500, every arrow length reads 0.000, and the
            line under the bars says all four rows are identical.
          </p>
          <p>
            Two consequences follow. The practical one is a security property
            that comes free: an intercepted superdense transmission leaks
            nothing without Bob's half, which is one of the ideas quantum
            networking is built on.
          </p>
          <p>
            The conceptual one closes the reading part 01 warned about. If the
            two bits were somehow inside the travelling qubit, some measurement
            on it would depend on them. None does. The bits are in the
            relationship between two qubits, and Eve is holding one.
          </p>
        </Prose>

        <Figure
          id="travelling"
          label="Every message looks the same on the wire"
          caption="Choose any basis for Eve to measure in. The four rows never separate, because the arrow length in the last column is zero for all of them. There is no better basis and no cleverer measurement: the four cases are genuinely the same state."
        >
          <TravellingQubit />
        </Figure>
        </Split>

        <Row>
        <RealWorld title="Half a message is not a weak message">
          <p>
            The same principle protects a key split between two parties: each
            share on its own is uniformly random and carries nothing. Quantum
            versions are stronger still, because an eavesdropper cannot even
            copy the share she holds to try again later, which is the no
            cloning result from <LessonLink id="measurement" /> doing security work.
          </p>
        </RealWorld>

        <Takeaway>
          The travelling qubit is maximally mixed for all four messages. That
          single fact gives the security property and rules out the idea that
          the bits are stored in the qubit.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Eve intercepts the qubit, measures it, and passes it on. Does Bob notice?"
          answer="Yes, on average. Her measurement collapses the pair, so the state reaching Bob is no longer one of the four Bell states and his decoder starts making mistakes. She learns nothing and damages the channel, which is the same pattern that makes quantum key distribution work."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-capacity') && (
      <Part
        id="part-capacity"
        index={7}
        eyebrow="The ceiling"
        title="Two bits is the limit, not the beginning"
        lede="If a shared pair doubles what one qubit carries, does more entanglement double it again? No: doubling is the last step, not the first."
      >
        <Split>
        <Prose>
          <p>
            A qubit takes two complex numbers to describe and can be prepared in
            a continuum of states, so it is natural to expect it to carry a lot
            of classical information. It carries one bit.
          </p>
          <p>
            That is Holevo's bound, and part 05 showed it in one case: with no
            shared pair, one qubit delivered exactly one of Alice's two bits. The
            reason is the one <LessonLink id="measurement" /> gave. The extra description is real, and a
            measurement returns one outcome, and there is a hard limit on how
            much a distribution over outcomes can tell you about which state was
            prepared.
          </p>
          <p>
            With a shared entangled pair, the same qubit carries two bits. That
            is what this chapter has been about.
          </p>
          <p>
            The question a reader should now ask is whether more entanglement
            buys more bits. It does not. Two is a ceiling, for any protocol and
            any amount of shared entanglement, and superdense coding sits exactly
            on it.
          </p>
          <p>
            Before you look at Fig. 7, decide where the bar for One qubit, three
            bits ought to stop. Then click the three choices in turn: the first
            bar ends at 1 bit, the second at 2 bits on the dashed line, and the
            third is marked never.
          </p>
          <p>
            Saturating a bound is a stronger result than beating one. It means
            the protocol is optimal, that no cleverer encoding is waiting to be
            found, and that "entanglement doubles the capacity of a qubit" is the
            complete statement rather than the first term of a series.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="capacity"
            label="What one qubit can carry"
            caption="Three situations against the same scale. The dashed line is the ceiling and it does not move. The third bar is drawn past it to make clear what is being ruled out: no protocol reaches there, however much entanglement is shared beforehand."
          >
            <CapacityBars />
          </Figure>

          <Takeaway>
            One qubit alone carries one bit. One qubit plus half a shared pair
            carries two. There is no third rung on that ladder.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Counting the resources honestly"
          question={<span>Two bits arrived and one qubit was sent. Where did the second bit come from?</span>}
          steps={[
            {
              do: 'Count everything that crossed the room: Bob\'s half of the pair, and later Alice\'s half. Two qubits.',
              why: 'The pair had to be distributed somehow, and that distribution is a physical transmission even if it happened months earlier.',
            },
            {
              do: 'Two qubits carried two bits, which is one bit per qubit and no better than the classical case.',
              why: 'So nothing was created from nothing, and Holevo is not violated by the protocol taken as a whole.',
            },
            {
              do: 'Now count what crossed after the message existed: one qubit.',
              why: 'This is the real advantage. Half the cost was paid in advance, before there was anything to say.',
            },
            {
              do: 'Ask when that is worth doing.',
              why: 'When bandwidth is cheap now and expensive later, or when the pair can be distributed at leisure and the message is urgent. That is a scheduling advantage, and it is a genuine one.',
            },
          ]}
          answer={
            <span>
              From the pair, which was itself transmitted. The protocol does not
              beat the classical cost in total; it moves half of that cost to a
              moment before the message exists.
            </span>
          }
        />

        <SelfCheck
          question="Alice and Bob share ten Bell pairs. How many classical bits can Alice send using one qubit?"
          answer="Two. The extra pairs do not help, because each pair is consumed by one transmission and can only be spent alongside a qubit that travels. Ten pairs plus ten qubits sent gives twenty bits, which is two bits per qubit sent and still on the ceiling."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-quality') && (
      <Part
        id="part-quality"
        index={8}
        eyebrow="With a real pair"
        title="An imperfect pair degrades smoothly"
        lede="No laboratory has a perfect Bell pair. How much is a degraded one worth? The failure is gradual, and the formula is one line."
      >
        <Split>
        <Prose>
          <p>
            Entanglement is distributed over lossy fibre and held in imperfect
            memories, so a real pair is never quite the Φ+ every figure so far
            has assumed. The practical question is what a degraded pair is worth.
          </p>
          <p>
            The answer is unusually clean. If the pair has entanglement C, on
            the scale <LessonLink id="entanglement" /> used where 1 is a perfect
            Bell pair, Bob reads the correct message with probability
          </p>
          <MathText value="P(\text{correct}) = \frac{1 + C}{2}" display />
          <p>
            Nothing falls off a cliff and there is no threshold to cross. A pair
            at half strength delivers three quarters of the messages. Losing
            entanglement costs you accuracy in exact proportion.
          </p>
          <p>
            Test the formula in Fig. 8. Click 15° and predict Bob&apos;s chance
            before you read it: How entangled the pair is reads 0.500, and
            Chance Bob reads the message reads 75.0%, the same as (1 + C) / 2.
            Then click useless and read 0.000 and 50.0%.
          </p>
          <p>
            The lower end is where the chapter joins up. At C = 0 the success
            rate is 0.5 rather than the 0.25 that pure guessing over four
            messages would give, because a useless pair still leaves Alice's X
            gate visible on the qubit that travels. One bit of two arriving is
            part 05's result and part 07's bound turning up again from a third
            direction.
          </p>
          <p>
            This is also where the certainty from part 04 goes. With an
            imperfect pair the protocol does become statistical, and repetition
            and error correction start to be worth their cost.
          </p>
        </Prose>

        <Figure
          id="quality"
          label="Success against pair quality"
          caption="Drag the slider and compare the two readouts: the measured success rate and the one line formula agree everywhere. The curve is a straight line in the entanglement, running from a half at no entanglement to certainty at a perfect pair."
        >
          <PairQuality />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          Success is (1 + C) / 2. Perfect pairs give a perfect channel, useless
          pairs give one bit, and everything between is a straight line.
        </Takeaway>

        <Trap
          claim="Below some entanglement threshold the protocol stops working."
          truth="There is no threshold. It degrades continuously, and even at zero entanglement it beats guessing, because one of the two bits never depended on the pair in the first place."
        />
        </Row>

        <SelfCheck
          question="A link delivers pairs with C = 0.8. What fraction of two bit messages arrive intact?"
          answer="Ninety per cent, from (1 + 0.8) / 2. Note what that means in practice: one message in ten is wrong and nothing flags which one, so a real system would add classical error detection on top."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-duality') && (
      <Part
        id="part-duality"
        index={9}
        eyebrow="The other direction"
        title="Teleportation is the same trade, reversed"
        lede="Superdense coding spends a qubit to move two classical bits. What does the trade look like run the other way? It is teleportation, and both spend a pair."
      >
        <Split lean>
        <Prose>
          <p>
            Superdense coding takes one shared pair and one qubit sent, and
            delivers two classical bits.
          </p>
          <p>
            <LessonLink id="quantum_teleportation">Teleportation</LessonLink>, which is the next lesson, takes one shared pair and
            two classical bits sent, and delivers one qubit in an unknown state.
          </p>
          <p>
            Those two sentences are each other read backwards, and noticing that
            turns a growing pile of protocols into one small piece of
            bookkeeping. Entanglement is a currency. Qubits and classical bits
            are goods. These are the two exchange rates, and both consume the
            pair.
          </p>
          <p>
            The symmetry is not perfect and the difference is instructive. In
            superdense coding Alice keeps her two bits: she knew them, and
            knowing something does not destroy it. In teleportation the original
            qubit is destroyed, and it has to be, because <LessonLink id="measurement" /> proved
            that an unknown state cannot be copied. A protocol that left the original
            behind would be a cloner.
          </p>
          <p>
            The rows the two protocols share are worth as much as the rows they
            swap. Both need a pair distributed in advance, both consume it, and
            neither sends anything faster than light, because in each case
            something has to physically travel after the message exists.
          </p>
          <p>
            Use Fig. 9 to check that claim. Click Superdense coding, then
            Teleportation, and compare rows one and three: they swap. The
            shaded rows, Shared in advance, The pair afterwards and Faster than
            light?, read the same on both sides.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Both are needed in a quantum network">
            <p>
              A quantum internet would distribute entanglement as its basic
              service, then spend it in whichever direction a task needs.
              Teleportation moves fragile quantum states between nodes without
              sending them down a fibre, and superdense coding raises the
              classical throughput of a link that is already carrying qubits.
            </p>
          </RealWorld>

          <Takeaway>
            A shared pair converts one qubit into two classical bits, or two
            classical bits into one qubit. Which direction you want depends on
            which resource is scarce.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="duality"
          label="The same trade, both ways round"
          wide
          caption="The shaded rows are the ones the two protocols agree on: what is shared, what is left of it, and the answer about light speed. Rows one and three swap over, which is the trade itself; the other unshaded rows are how each side carries it out."
        >
          <ResourceDuality />
        </Figure>

        <SelfCheck
          question="Why is the original qubit destroyed in teleportation but Alice keeps her bits in superdense coding?"
          answer="Because no cloning applies to unknown quantum states and not to classical information you already possess. Alice chose her two bits, so knowing them costs nothing and she still knows them afterwards. Teleportation moves a state nobody has read, and leaving a copy behind would violate the no cloning theorem from the measurement lesson."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={10}
        eyebrow="The chapter on one page"
        title="Four messages end to end, and every claim"
        lede="Which column of Fig. 10 should match the message, and how can a correct table look broken? Follow all four messages end to end, then each claim in a line with what it rests on."
      >
        <Figure
          id="catalogue"
          label="Four messages, end to end"
          wide
          caption="The last column is the first column, on every row. Then press The same result as a ket label and watch the table appear to break: a ket writes q1 before q0, so message 01 prints as |10⟩. That is the single most likely way to convince yourself a correct implementation is broken."
        >
          <SuperdenseTable />
        </Figure>

        <Split>
        <ProtocolRecap
          caption="The claims of this chapter, in part order."
          rows={RECAP}
        />

        <Rail>
          <Takeaway>
            A pair shared in advance, one local gate, one qubit sent, and a
            decoder that unbuilds the pair. Two bits arrive with certainty, and
            the resource accounting is honest at every step.
          </Takeaway>

          <SelfCheck
            question="Which single fact explains the security property, the no faster than light result, and why Bob needs both halves?"
            answer="That each half on its own is maximally mixed, so nothing local depends on the message. Eve learns nothing from the half she steals, Bob learns nothing until the second half arrives, and there is no moment at which information appears anywhere without something having travelled."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>One direction of the entanglement trade, done properly. The next lesson, <LessonLink id="quantum_teleportation" />, runs it the other way.</>}
        settled={[
          'Separate what is shared, what is encoded and what travels, and when.',
          'Build Bob\'s decoder and say why it is the entangling circuit reversed.',
          'Explain what happens to the protocol when the entanglement is removed.',
          'State the capacity of a qubit with and without a shared pair.',
          'Predict the success rate from the quality of the pair.',
        ]}
        deferred={[
          {
            k: 'Teleportation',
            v: <>The same trade in the other direction, and the next lesson, <LessonLink id="quantum_teleportation" />. Part 09 is the whole of the preparation it needs.</>,
          },
          {
            k: 'Entanglement distribution',
            v: 'This chapter assumed the pair arrived somehow. Getting good pairs over long distances, with repeaters and purification, is the hard engineering problem underneath every protocol here.',
          },
          {
            k: 'Quantum key distribution',
            v: 'Part 06 gave the security property for free. Turning it into a protocol that detects an eavesdropper rather than merely starving her is a topic of its own.',
          },
          {
            k: 'Channel capacity',
            v: 'Holevo is one bound among several. How much classical or quantum information a noisy channel can carry is a field, and part 08 is its first question.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
