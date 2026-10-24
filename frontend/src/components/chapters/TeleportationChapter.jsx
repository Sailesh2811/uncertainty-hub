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
import ClosedDoors from './figures/ClosedDoors.jsx'
import TeleportCircuit from './figures/TeleportCircuit.jsx'
import FourBranches from './figures/FourBranches.jsx'
import CorrectionStep from './figures/CorrectionStep.jsx'
import BeforeTheBits from './figures/BeforeTheBits.jsx'
import OriginalGone from './figures/OriginalGone.jsx'
import EntanglementSwap from './figures/EntanglementSwap.jsx'
import FidelityBenchmark from './figures/FidelityBenchmark.jsx'
import TeleportUses from './figures/TeleportUses.jsx'
import TeleportTable from './figures/TeleportTable.jsx'
import ProtocolRecap from './figures/ProtocolRecap.jsx'
import './chapters.css'

/**
 * Quantum Teleportation, the third intermediate chapter, and the other half of
 * the trade chapter 7 ended on.
 *
 * Chapter 7 laid out the duality in a table: superdense coding spends a pair
 * and a qubit to move two classical bits, teleportation spends a pair and two
 * classical bits to move a qubit. So the reader arrives knowing what the
 * protocol costs and what it delivers. What they do not have is any idea how
 * it works, and in particular why a random measurement outcome does not ruin
 * everything.
 *
 * The chapter is arranged around that:
 *
 *  - Part 01 makes the problem felt before the solution arrives. Both obvious
 *    approaches are closed by results the reader already owns, and the
 *    measure-and-resend one is worth running rather than describing because
 *    its fidelity is the benchmark part 08 comes back to.
 *  - Part 03 is the heart. Alice's outcome is genuinely random, so Bob does
 *    not receive the state; he receives one of four known distortions of it,
 *    each with probability exactly a quarter. Seeing that the probabilities do
 *    not depend on the state is what makes part 05 inevitable rather than
 *    surprising.
 *  - Part 05 is the no faster than light argument, and it is the same argument
 *    chapter 7 part 06 made about a qubit in transit. Reusing it deliberately:
 *    a reader who meets the maximally mixed marginal three times stops
 *    treating it as a trick and starts treating it as the reason.
 *  - Part 07 is the payoff that justifies the whole protocol existing.
 *    Teleporting half of another pair links two qubits that have never met,
 *    and that is the only known way to build entanglement over long distances.
 *  - Part 08 gives the number an experiment has to beat. Two thirds is not a
 *    detail: without it, "we teleported a state" is an unfalsifiable claim.
 *  - Part 09 corrects the framing the reader most likely arrived with.
 *    Teleportation is mostly a component inside computers, not a transport
 *    protocol between cities.
 *
 * Figures run on lib/quantum/simulator.js through registerMath.js, with the
 * protocol constants in figures/teleport.js. States are compared as three
 * signed Bloch bars rather than on a drawn sphere, because the recurring
 * question is "is this the same state as that one" and a projected sphere
 * answers it badly.
 *
 * Voice: as the rest of the course. Short sentences, plain words, and no em
 * dashes anywhere a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'doors', 'circuit', 'branches', 'correction', 'before', 'gone', 'swap',
  'benchmark', 'uses', 'catalogue',
]

const RECORD = [
  { k: 'Assumes', v: <>Course 1, <LessonLink id="multi_qubit_system" /> and <LessonLink id="superdense_coding" />: Bell states, no cloning, partial measurement, and the resource table.</> },
  { k: 'Figures', v: '10, all of them live, all run on the sandbox engine' },
  { k: 'Practice', v: 'One worked example, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

/* The closing recap: one row per claim, with the part that argued it. The
   misconceptions stay where they were corrected, as Trap boxes. */
const RECAP = [
  { part: '01', claim: 'Measuring and resending scores F = 2/3 on average, and copying is impossible.', rests: 'One measurement returns one bit; the no cloning theorem from the measurement lesson.' },
  { part: '02', claim: 'After the pair is shared, only two classical bits cross between Alice and Bob.', rests: 'Every gate in the circuit acts on one side of the boundary or the other.' },
  { part: '03', claim: 'Bob holds one of four known distortions of the state, each with probability a quarter.', rests: 'Unequal probabilities would let Alice signal faster than light.' },
  { part: '04', claim: 'Alice’s two bits pick the repair: q1 decides X and q0 decides Z.', rests: 'Each bit answers one independent yes or no question, so two are exactly enough.' },
  { part: '05', claim: 'Before the bits arrive, Bob’s qubit is a fair coin in every basis.', rests: 'Half of an entangled pair has a Bloch vector of length zero.' },
  { part: '06', claim: 'Alice’s original is destroyed by her measurement.', rests: 'At no moment do two copies exist, as the no cloning theorem requires.' },
  { part: '07', claim: 'Teleporting half of a pair entangles two qubits that never met.', rests: 'The protocol works on any input, including half of another pair.' },
  { part: '08', claim: 'An experiment must beat an average fidelity of 2/3 to show anything quantum.', rests: 'Measure and resend reaches 2/3, so only a higher average needs entanglement.' },
  { part: '09', claim: 'Teleportation is mostly a component inside computers.', rests: 'Routing across a chip, repeaters, and injecting the states fault tolerant gates need.' },
]

export default function TeleportationChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_teleportation', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_teleportation"
        title="Quantum Teleportation"
        lede="Move a quantum state you are not allowed to look at and cannot copy. The protocol does it with a shared pair and two classical bits, and the interesting part is what happens in between: Alice's measurement is genuinely random, so Bob receives one of four wrong states and needs to be told which one."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say why measuring or copying the state are both closed routes.</li>
            <li>Name the four branches and the correction each one needs.</li>
            <li>Explain why nothing arrives until two classical bits do.</li>
            <li>State the fidelity an experiment must beat, and why.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-problem') && (
      <Part
        id="part-problem"
        index={1}
        eyebrow="Two closed doors"
        title="Moving a state you cannot look at"
        lede="Alice has a qubit in an unknown state and wants Bob to have it. The two obvious approaches are both ruled out by results you already have."
      >
        <Split>
        <Prose>
          <p>
            Here is the task. Alice holds a qubit in some state, she does not
            know what it is, and she wants Bob to end up holding that same
            state. Sending the physical qubit is not allowed: perhaps it is a
            trapped ion that cannot be posted, or the channel between them is
            too lossy for anything fragile.
          </p>
          <p>
            The first thing anyone tries is to measure it and send the answer.
            <LessonLink id="measurement" /> already said what that costs. A measurement returns one
            bit and replaces the state with the answer, so almost everything
            the state knew is gone before Alice has anything to send.
          </p>
          <p>
            You can put a number on how bad that is, and the number is called
            fidelity. Fidelity measures how close the state that arrives is to
            the state that was sent. If Alice sent |ψ⟩ and Bob holds |φ⟩, the
            fidelity is the squared overlap of the two.
          </p>
          <MathText value="F = |\langle \psi | \phi \rangle|^2" display />
          <p>
            F = 1 means Bob holds exactly the state Alice sent. F = 0 means he
            holds the opposite point of the Bloch sphere. Averaged over all the
            states Alice might have been holding, the best that measuring and
            resending can do is F = 2/3. That number comes back in part 08,
            where it becomes the bar an experiment has to clear.
          </p>
          <p>
            The second thing anyone tries is to copy the qubit and send the
            copy. That route is closed by the no cloning theorem, which{' '}
            <LessonLink id="measurement" /> proved: no machine can copy an unknown state.
          </p>
          <p>
            So both routes are shut, and shut by things the reader already has
            rather than by anything new. Teleportation gets through anyway.
          </p>
        </Prose>

        <Figure
          id="doors"
          label="The two obvious routes"
          caption="Pick a state and watch measure-and-resend try to carry it. The x and y bars vanish entirely and only what the measurement could see survives. The second strategy has nothing to measure, because it is ruled out by a theorem rather than by an error rate."
        >
          <ClosedDoors />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          You cannot read the state, and you cannot copy it. Anything that works
          has to move it without anyone ever finding out what it was.
        </Takeaway>

        <Trap
          claim="Alice could measure the state very carefully, or many times, to learn it accurately."
          truth="She has one copy. The measurement lesson showed that learning a state takes many identical copies and three different questions, and Alice has neither. One measurement is all she gets, and it destroys the state."
        />
        </Row>

        <SelfCheck
          question="Why is two thirds the score for measure-and-resend, rather than a half?"
          answer="Because a random guess would be a half, and measuring does better than guessing. The measurement learns which side of the chosen axis the state was on, which is genuine information, just not enough. Two thirds is what that one bit is worth when averaged over every state on the sphere."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-circuit') && (
      <Part
        id="part-circuit"
        index={2}
        eyebrow="The protocol"
        title="Three qubits, and a line nothing quantum crosses"
        lede="A shared pair, a joint measurement, two ordinary bits, and one correction."
      >
        <Split lean>
        <Prose>
          <p>
            Three qubits are involved. The first, q0, carries the unknown state
            and belongs to Alice. The other two are a Bell pair shared in
            advance: q1 is Alice's half and q2 is Bob's.
          </p>
          <MathText
            value="|\psi\rangle_{q_0} \otimes \tfrac{1}{\sqrt{2}}(|00\rangle + |11\rangle)_{q_1 q_2}"
            display
          />
          <p>
            Alice performs a Bell measurement on q0 and q1. It is Bob's
            decoder from <LessonLink id="superdense_coding" />, pointed at a pair that was never built:
            a CNOT from q0 to q1, then an H on q0, then read both wires. She gets two
            classical bits.
          </p>
          <p>
            She sends those two bits to Bob by any ordinary means. Bob applies
            a correction to q2 chosen by them, and his qubit is now in the state
            Alice started with.
          </p>
          <p>
            The figure draws one thing a plain circuit diagram leaves out, and
            it is the most useful line on the page. Alice can touch q0 and q1.
            Bob can touch q2. After the pair is distributed the only thing that
            ever crosses between them is two classical bits.
          </p>
          <p>
            With that boundary drawn, several of the chapter's claims stop
            needing an argument. Bob's correction cannot happen early, because
            it is conditioned on bits that have not arrived. Nothing quantum
            travels at the moment Alice measures. And every gate in the protocol
            acts on one side or the other, never across.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="The state travels along the entanglement."
            truth="Nothing travels along it. The pair is a shared resource that was distributed earlier, and the only thing that moves during the protocol is two classical bits, at ordinary speed, over an ordinary channel."
          />

          <Takeaway>
            Share a pair, measure two qubits together, send two bits, apply one
            correction. Nothing in the list is exotic, and the superdense coding lesson supplied
            every piece of it.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="circuit"
          label="The whole protocol, with the boundary drawn"
          wide
          caption="Step through the five stages. Every gate sits entirely on one side of the horizontal line, and the only thing that crosses it after the pair is shared is the dashed path carrying two classical bits."
        >
          <TeleportCircuit />
        </Figure>

        <SelfCheck
          question="Which qubit ends up holding the state, and which qubits are consumed?"
          answer="Bob's q2 ends up holding it. Alice's q0 and q1 are both consumed by her measurement and end as ordinary classical outcomes. The shared pair is spent, exactly as in superdense coding, so sending a second state needs a second pair."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-branches') && (
      <Part
        id="part-branches"
        index={3}
        eyebrow="The heart of it"
        title="Alice's measurement is random, so Bob gets one of four wrong states"
        lede="This is the step people expect to fail, and the reason it does not is that all four wrong states are wrong in known ways."
      >
        <Split lean>
        <Prose>
          <p>
            Alice cannot choose what her measurement returns. She gets 00, 01,
            10 or 11, at random, and she has no more control over it than over
            any other measurement in this course.
          </p>
          <p>
            So Bob does not receive the state. He receives one of four states,
            and which one depends on a coin flip in another laboratory.
          </p>
          <p>
            Here is why that is survivable. Each of the four is the original
            with a known set of sign flips applied to its Bloch vector, and a
            sign flip is undone by a gate the reader has had since <LessonLink id="single_gates" />. X
            flips y and z. Z flips x and y. Both together flip x and z.
          </p>
          <MathText
            value="|\psi\rangle,\quad X|\psi\rangle,\quad Z|\psi\rangle,\quad XZ|\psi\rangle"
            display
          />
          <p>
            Now the fact that makes the rest of the chapter work. Every branch
            has probability exactly a quarter, for every state Alice could have
            been sending. Not approximately, and not on average.
          </p>
          <p>
            That is not a convenience, it is a requirement. If some branch were
            more likely for some states than for others, then Alice's outcome
            would carry information about the state, and Bob would be able to
            learn something about it from his own qubit before hearing from her.
            Part 05 is that argument written out.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Four branches, each a quarter, each a known distortion. The randomness
            is real and it is repairable, which is the whole trick.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="branches"
          label="Four outcomes, four distortions"
          wide
          caption="Press any row to compare its bars against the state Alice sent. Read the chances column first: every branch is a quarter for every state on the picker, which is exactly what stops the outcome leaking anything about the state."
        >
          <FourBranches />
        </Figure>

        <Worked
          title="Why the outcome cannot depend on the state"
          question={<span>Suppose branch 00 were more likely when Alice sends |0⟩. What would follow?</span>}
          steps={[
            {
              do: 'Bob measures his own qubit many times, over many runs of the protocol.',
              why: 'He is allowed to do this. Nothing stops him measuring the half he already holds.',
            },
            {
              do: 'If the branch probabilities depended on the state, his statistics would too.',
              why: 'His qubit is in a different state on each branch, so a shift in which branches occur would shift what he sees.',
            },
            {
              do: 'Then he would learn something about the state without receiving any bits.',
              why: 'And Alice chooses the state. So she could signal to him by choosing what to send, with nothing crossing between them.',
            },
            {
              do: 'That would be a faster than light channel, so it cannot happen.',
              why: 'Which is why the four probabilities are all exactly a quarter, whatever the state. The figure shows it; this is why it has to be true.',
            },
          ]}
          answer={
            <span>
              The equal probabilities are not a happy accident of the maths.
              Anything else would let Alice signal instantly, so relativity and
              the protocol agree in advance.
            </span>
          }
        />

        <SelfCheck
          question="Alice runs the protocol and gets 10. What does Bob have at that moment?"
          answer="Z applied to the state Alice sent, so the x and y components of its Bloch vector are flipped and z is untouched. He does not know that yet, because he has not been told the outcome, and until he is his qubit is useless to him."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-correction') && (
      <Part
        id="part-correction"
        index={4}
        eyebrow="Two bits, four repairs"
        title="The correction, and why two bits is exactly the right number"
        lede="Four possibilities take two bits to name. That is the whole accounting, and the fit is exact rather than convenient."
      >
        <Split>
        <Prose>
          <p>
            Bob's repair is chosen by Alice's two bits, and the rule is simpler
            than a lookup table. Her q1 outcome decides whether he needs an X.
            Her q0 outcome decides whether he needs a Z. The two decisions are
            independent.
          </p>
          <p>
            So the two bits are not an index into a list of four repairs. They
            are two separate yes or no questions, one per gate, which is why
            the protocol needs exactly two and not three.
          </p>
          <p>
            Count it the other way and the fit is just as tight. One bit could
            distinguish only two of the four branches, leaving Bob guessing on
            the rest. A third bit would have nothing left to say.
          </p>
          <p>
            The correction is exact. It is not a best effort or an
            approximation: Bob undoes a specific sign flip, and what he is left
            with is the state Alice started with, to the last digit.
          </p>
          <p>
            The figure lets you apply the wrong repair on purpose, which is the
            fastest way to see that the bits are carrying real information.
            Choose the fix for a branch that did not happen and the fidelity F
            from part 01 falls to a value that a classical message could have
            achieved.
          </p>
        </Prose>

        <Figure
          id="correction"
          label="Applying the repair, and applying the wrong one"
          caption="The upper bars are what Bob holds before the correction and the lower ones after, with the target as a faint ghost behind both. Set the applied fix to a branch that did not happen and watch the fidelity fall."
        >
          <CorrectionStep />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          Two bits, two independent questions, four repairs. Bob ends with the
          state exactly, on every branch, for every state.
        </Takeaway>

        <Trap
          claim="Bob's correction fixes an error."
          truth="Nothing went wrong. The distortion is not noise and not a fault, it is a consequence of which branch the measurement fell into, and it is known exactly once the bits arrive. Calling it an error suggests it might sometimes be unrepairable, and it never is."
        />
        </Row>

        <SelfCheck
          question="Bob receives the bits but applies X where he should have applied Z. What does he end up with?"
          answer="A state with the wrong signs on two axes, and a fidelity well below one. The interesting part is that he has no way to notice: his qubit looks like a perfectly good state, and only comparing against the original would reveal the mistake. Getting the classical bits right matters as much as the quantum part."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-before') && (
      <Part
        id="part-before"
        index={5}
        eyebrow="The word teleportation"
        title="Before the bits arrive, Bob has nothing"
        lede="Alice's measurement affects the description of Bob's qubit immediately. It gives him nothing he can use, and the difference is what keeps the protocol lawful."
      >
        <Split>
        <Prose>
          <p>
            The moment Alice measures, the state of Bob's qubit is settled: it
            is one of the four branches. It is fair to say that something about
            his qubit changed instantly, and this is where the popular accounts
            reach for the word spooky.
          </p>
          <p>
            So ask the only question that can be tested. What can Bob see?
          </p>
          <p>
            Nothing that depends on what Alice was sending. His reduced state is
            maximally mixed, exactly, for every state she could have chosen. Its
            Bloch vector has length zero, so every measurement he makes in every
            basis is a fair coin.
          </p>
          <p>
            Drag both dials in the figure. Alice's bars sweep across every state
            there is; Bob's sit at zero and do not move.
          </p>
          <p>
            This is the same fact <LessonLink id="superdense_coding" /> used about a qubit in transit, and
            the same fact <LessonLink id="entanglement" /> used about half a Bell pair. Meeting it a
            third time is the point: it is not a special defence built for this
            protocol, it is the ordinary behaviour of half of an entangled pair,
            and it rules out faster than light signalling every time.
          </p>
          <p>
            The state does not arrive when Alice measures. It arrives when two
            classical bits do, at ordinary speed.
          </p>
        </Prose>

        <Figure
          id="before"
          label="Bob's qubit, while he waits"
          caption="Move either dial over its whole range. The upper bars are the state Alice is sending and they sweep through everything. The lower bars are Bob's qubit before the bits arrive, and they stay at zero to six decimal places."
        >
          <BeforeTheBits />
        </Figure>
        </Split>

        <Row>
        <RealWorld title="The classical channel is the slow part">
          <p>
            In a laboratory demonstration the quantum steps take microseconds
            and the classical message takes as long as light needs to cross the
            apparatus, plus whatever the electronics add. Over the longest
            links attempted, between a ground station and a satellite, the
            classical leg is the dominant delay by a wide margin.
          </p>
        </RealWorld>

        <Takeaway>
          Something changes instantly and nothing usable arrives instantly.
          Holding both halves of that sentence at once is what understanding
          this protocol means.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Alice measures but never sends the bits. What does Bob have?"
          answer="A qubit that is a fair coin in every basis, and no way to tell that the protocol was ever run. Without the two bits his half is worthless, which is exactly why the protocol cannot be used to signal."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-gone') && (
      <Part
        id="part-gone"
        index={6}
        eyebrow="No cloning, enforced"
        title="The original is destroyed, and it has to be"
        lede="At the end Bob has the state. Check what Alice has, and the no cloning theorem from the measurement lesson is doing its work."
      >
        <Split lean>
        <Prose>
          <p>
            <LessonLink id="measurement" /> proved that no machine can produce two copies of an
            unknown state. Teleportation ends with Bob holding the state, so
            something must have happened to Alice's.
          </p>
          <p>
            It was destroyed, and specifically it was destroyed by her
            measurement, which happens before Bob has anything usable. After it,
            her two wires hold definite classical outcomes and nothing else.
          </p>
          <p>
            The figure checks this rather than asserting it. Alice's two qubits
            afterwards are basis states, and their Bloch bars are the same
            whichever state she was sending. There is no residue, no faint
            copy, and nothing that a later measurement could recover.
          </p>
          <p>
            Count the copies through the whole protocol. One before, one after,
            and at no moment in between are there two. The theorem is not being
            evaded by a clever route around it. It is being obeyed, and the
            destruction of the original is the price of obedience.
          </p>
          <p>
            This is also the honest answer to the science fiction question. If
            you teleported a person by this protocol, the original would not
            walk away. The protocol has no setting in which it does.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Teleportation copies the state and then deletes the original."
            truth="There is never a moment with two copies to delete one of. Alice's measurement destroys hers before Bob's is usable, and the protocol has no step in between where a copy exists."
          />

          <Takeaway>
            The measurement that starts the protocol is the same event that
            destroys the original. That ordering is what keeps no cloning
            satisfied at every instant, not just at the end.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="gone"
          label="Both sides, after the protocol"
          wide
          caption="Alice's two wires hold classical outcomes, and their bars do not change when you change the state being sent. Bob's wire holds the state exactly, with the original drawn behind it as a ghost. One copy before, one copy after."
        >
          <OriginalGone />
        </Figure>

        <SelfCheck
          question="Could Alice keep a backup by not measuring, and send the state some other way?"
          answer="No. Her measurement is what produces the two bits the protocol needs, so skipping it means Bob gets nothing to correct with. And keeping a copy was never available to her: making one is the thing the measurement lesson ruled out."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-swap') && (
      <Part
        id="part-swap"
        index={7}
        eyebrow="The payoff"
        title="Teleport half of a pair and two strangers become entangled"
        lede="The protocol never needed the state to be one Alice could describe. Feed it half of another entangled pair and something genuinely new comes out."
      >
        <Split lean>
        <Prose>
          <p>
            Everything so far teleported a state that Alice could in principle
            have written down. The protocol never required that. It works on
            any state at all, including one that has no description of its own
            because it is half of something bigger.
          </p>
          <p>
            So try this. Alice and the middle share a pair. The middle and
            Charlie share a second, independent pair. Now run a Bell
            measurement on the middle's two qubits, which is exactly Alice's
            step from the main protocol.
          </p>
          <p>
            What comes out is that Alice's qubit and Charlie's are entangled,
            at full strength. They have never interacted. They have never been
            in the same building. A moment earlier they had nothing to do with
            each other.
          </p>
          <p>
            This is entanglement swapping, and it is teleportation with a
            different input rather than a new protocol.
          </p>
          <p>
            It matters because it is the only known way to build entanglement
            over long distances. Photons are lost exponentially with fibre
            length, so a pair distributed directly over a thousand kilometres
            is hopeless. A chain of short pairs, swapped together hop by hop, is
            not. That is what a quantum repeater is, and this figure is the
            whole idea on four qubits.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Repeaters are the missing piece of a quantum internet">
            <p>
              Fibre attenuates single photons by roughly a factor of ten every
              fifty kilometres, so direct distribution runs out at a few hundred.
              Working repeaters need entanglement swapping plus quantum memories
              good enough to hold a half pair while the neighbouring link
              succeeds, and building those memories is where most of the
              engineering effort currently goes.
            </p>
          </RealWorld>

          <Takeaway>
            Teleporting half of an entangled pair links two qubits that never
            met. Chaining that is the only known route to long distance
            entanglement.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="swap"
          label="Two pairs in, one long pair out"
          wide
          caption="Start with two independent pairs and note that the outer two qubits are unrelated. Measure the inner two together, then press any outcome: the entanglement between the outer pair reads 1.000 on every branch, and none of them fail."
        >
          <EntanglementSwap />
        </Figure>

        <SelfCheck
          question="The middle measures and gets 11 rather than 00. Are Alice and Charlie still entangled?"
          answer="Yes, maximally, and this is what the figure's last column shows: every branch gives 1.000. What differs between branches is which of the four Bell states they end up sharing, and a correction on either end fixes that in exactly the way part 04 described."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-benchmark') && (
      <Part
        id="part-benchmark"
        index={8}
        eyebrow="Proving it happened"
        title="The number an experiment has to beat"
        lede="Anyone can claim to have teleported a state. Two thirds is the line that separates a claim from a result."
      >
        <Split>
        <Prose>
          <p>
            Part 01 measured how well the classical strategy does: measure the
            state, send the result, prepare it at the far end. Averaged over
            every state on the sphere that scores exactly two thirds.
          </p>
          <MathText value="F_{\text{classical}} = \tfrac{2}{3}" display />
          <p>
            So two thirds is the bar. Fidelity here is the squared overlap F
            from part 01, averaged over the states sent. An experiment that
            reports an average fidelity above it has done something no classical channel could,
            and one that reports less has not, whatever else was in the
            apparatus.
          </p>
          <p>
            The word average is load bearing. Fidelity on one convenient state
            proves nothing: a protocol that only handles |0⟩ and |1⟩ is a wire
            with extra steps. Teleportation papers quote an average over states
            spread across the sphere, and so does the figure.
          </p>
          <p>
            The curve is what an imperfect pair delivers, and the interesting
            feature is where it crosses the line. Having some entanglement is
            not enough. A weak pair delivers a fidelity that measure and resend
            could match, and the protocol only beats the classical bar partway
            along.
          </p>
          <p>
            This is also where part 04's exactness goes. With a perfect pair
            the fidelity is 1, not 0.99: Bob has the state, rather than a good
            copy of it. Every point to the left of that is a real channel with
            a real error rate.
          </p>
        </Prose>

        <Figure
          id="benchmark"
          label="Average fidelity against pair quality"
          caption="The marked horizontal line is two thirds, which is what measuring and resending achieves. Drag the slider and watch where the curve crosses it. Only the right hand end reaches 1, and only there is the transfer exact rather than merely good."
        >
          <FidelityBenchmark />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          Beat two thirds, averaged over the sphere, or you have not
          demonstrated anything quantum. Reaching 1 exactly needs a perfect
          pair.
        </Takeaway>

        <Trap
          claim="Any entanglement at all makes teleportation work."
          truth="It makes it work better than nothing, and for a while not better than a classical channel. The curve crosses two thirds partway along, and links below that point are doing something real but not something useful."
        />
        </Row>

        <SelfCheck
          question="A group reports teleporting |0⟩ with fidelity 0.95. Is that impressive?"
          answer="Not on its own. |0⟩ is one of the states a plain measurement handles perfectly, so a classical strategy would score 1.00 on it. The claim needs an average over the whole sphere, which is the only number that can be compared against two thirds."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-uses') && (
      <Part
        id="part-uses"
        index={9}
        eyebrow="Where it actually turns up"
        title="Mostly a component, rarely a transport protocol"
        lede="The long distance use is the famous one and the rarest. Teleportation is mainly something that happens inside a computer."
      >
        <Split lean>
        <Prose>
          <p>
            The framing everyone arrives with is transport: a state sent from
            one city to another. That use is real and it is the least common
            one, and a reader who keeps only that picture will not recognise
            teleportation in the three places they meet it next.
          </p>
          <p>
            Inside a single processor it is a routing tool. <LessonLink id="multi_qubit_system" /> showed
            what moving a state across a chip costs when the qubits are not
            neighbours: a chain of SWAP gates, three CNOTs each, every one
            carrying the worst error rate on the device. Teleporting the state
            instead can be shallower and cheaper, and fault tolerant
            architectures use it constantly for exactly this.
          </p>
          <p>
            Along a fibre it is a repeater, which is part 07 applied hop after
            hop.
          </p>
          <p>
            And in a fault tolerant computer it is how the expensive gates get
            applied at all. T gates dominate the cost of a
            protected algorithm, as <LessonLink id="fault_tolerant_quantum_computing" /> explains later. The standard answer is to prepare a special
            state offline, where mistakes can be checked and thrown away, then
            teleport it into the computation. Most of the machinery of a fault
            tolerant computer is a factory for those states.
          </p>
          <p>
            The common thread is the resource. Every one of these spends the
            same thing: a shared pair and two classical bits. That is what makes
            entanglement worth describing as a currency, and it is the
            accounting <LessonLink id="superdense_coding" /> introduced.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Teleportation is a communication technology waiting to be deployed."
            truth="Its main use is inside quantum computers, where it moves states across a chip and applies gates that are hard to protect. The long distance version needs repeaters, and repeaters need quantum memories that do not exist yet at the required quality."
          />

          <Takeaway>
            One primitive, four jobs, one price. Teleportation is a component you
            will meet inside other protocols far more often than as a protocol in
            its own right.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="uses"
          label="Four places teleportation appears"
          wide
          caption="Read the Spends column downwards. Every row pays a shared pair and two classical bits, and the differences are entirely in what is bought. The chip row is the one most readers do not expect."
        >
          <TeleportUses />
        </Figure>

        <SelfCheck
          question="Why would a chip designer teleport a state across a processor rather than move it with SWAP gates?"
          answer="Because the SWAP chain costs three CNOTs per hop and the two qubit error rate applies to each one, while teleportation costs one pair, a Bell measurement and one correction regardless of distance. If the pair can be prepared in advance or in parallel, the teleported route can be both shallower and more accurate."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={10}
        eyebrow="The chapter on one page"
        title="The four branches in one table, and the claims the chapter made"
        lede="Every outcome followed to the end, then each claim in a line with what it rests on."
      >
        <Figure
          id="catalogue"
          label="Every branch, with and without the correction"
          wide
          caption="With the correction every row reads 1.000, for every state in the picker. Press the second button to see what Bob would have without the two bits: one branch right by luck and three wrong, which is what the classical message is buying."
        >
          <TeleportTable />
        </Figure>

        <Split>
        <ProtocolRecap
          caption="The claims of this chapter, in part order."
          rows={RECAP}
        />

        <Rail>
          <Takeaway>
            A pair shared in advance, a joint measurement with four random
            outcomes, two classical bits, and one correction. The original is
            destroyed, nothing outruns light, and what arrives is the state
            itself.
          </Takeaway>

          <SelfCheck
            question="Which single fact explains the equal branch probabilities, the no signalling result, and why Bob must wait?"
            answer="That half of an entangled pair is maximally mixed and no local operation changes that. It forces the four branches to be equally likely whatever the state, it leaves Bob's qubit carrying nothing before the bits arrive, and it is why the classical message is not optional."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>Both directions of the entanglement trade are now done. What follows uses them as parts rather than as subjects, starting with the next lesson, <LessonLink id="quantum_networking" />.</>}
        settled={[
          'Say why measuring and copying are both closed routes.',
          'Name the four branches, their probabilities, and the correction each needs.',
          'Explain why nothing usable arrives before the two classical bits do.',
          'Show that the original is destroyed, and why it must be.',
          'State the classical fidelity bound and why an average over the sphere is required.',
        ]}
        deferred={[
          {
            k: 'Entanglement swapping and repeaters',
            v: <>Part 07 is one swap on four qubits, shown in its figure. The lab below teleports a single state and does not swap. Chaining swaps needs quantum memories and entanglement purification; the lab in <LessonLink id="quantum_networking" /> runs swaps along a chain and shows the fidelity each one costs.</>,
          },
          {
            k: 'Measurement based computing',
            v: 'A whole model of computation built from measurements on a prepared entangled state, with teleportation as its basic move.',
          },
          {
            k: 'Magic state distillation',
            v: 'The factory that makes the special states part 09 mentioned, and the dominant cost of most fault tolerant algorithms.',
          },
          {
            k: 'Deutsch and Jozsa',
            v: <>Course 3 opens with <LessonLink id="deutsch_jozsa" />, which leaves communication behind and returns to computation, with the first algorithm that is provably faster than any classical one.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
