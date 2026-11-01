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
  { part: '01', claim: 'Measuring and resending scores F = 2/3 on average, and copying is impossible.', rests: 'One measurement returns one bit; the no cloning theorem from Measurement.' },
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
        lede="Alice holds a qubit in a state nobody knows, and Bob needs it. Why do both of the obvious ways of sending it fail?"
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
            Try the first route in Fig. 1 before trusting the number. It opens
            on |+⟩ with Measure it and send the result chosen. Guess the
            fidelity first, then read it: 0.500, with Bob&apos;s x bar gone.
            Press |0⟩ and it jumps to 1.000, because |0⟩ is one of the two
            answers the measurement can give. Press an odd one and it reads
            0.603. Then press Copy it and send the copy, and notice there is
            nothing to run at all.
          </p>
          <p>
            So both routes are shut, and shut by results you already have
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
          truth="She has one copy. Measurement showed that learning a state takes many identical copies and three different questions, and Alice has neither. One measurement is all she gets, and it destroys the state."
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
        title="Three qubits, and a line only bits cross"
        lede="What does the protocol actually do, step by step, and what passes between Alice and Bob while it runs?"
      >
        <Split>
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
          <p>
            Check it in Fig. 2. Press 1. Share a pair and step forward one
            stage at a time. Before each press, predict which side of the line
            the new gates will land on, and at which stage anything first
            crosses it. Nothing does until 4. Send two bits, and what crosses
            then is the dashed line, not a qubit.
          </p>
          <p>
            Every later protocol that spends a pair runs this circuit, from the
            repeaters in part 07 to the gates inside a fault tolerant computer
            in part 09.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="circuit"
            label="The whole protocol, with the boundary drawn"
            caption="Step through the five stages. Every gate sits entirely on one side of the horizontal line, and the only thing that crosses it after the pair is shared is the dashed path carrying two classical bits."
          >
            <TeleportCircuit />
          </Figure>

          <Trap
            claim="The state travels along the entanglement."
            truth="Nothing travels along it. The pair is a shared resource that was distributed earlier, and the only thing that moves during the protocol is two classical bits, at ordinary speed, over an ordinary channel."
          />

          <Takeaway>
            Share a pair, measure two qubits together, send two bits, apply one
            correction. Nothing in the list is exotic, and Superdense Coding
            supplied every piece of it.
          </Takeaway>
        </Rail>
        </Split>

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
        title="Bob gets one of four known wrong states"
        lede="If Alice cannot choose what her measurement returns, how can Bob ever end up with the right state?"
      >
        <Split>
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
            sign flip is undone by a gate you have had since <LessonLink id="single_gates" />. X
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
          <p>
            Fig. 3 opens on an odd state. Before you read the table, guess
            whether the Chance column will change when you change the state.
            Then press |0⟩, |+⟩ and |i⟩ in turn: every row stays at 0.25. Now
            press the q0=1, q1=0 row and compare Bob&apos;s bars with the faint
            target. The x and y bars have flipped and z has not, which is the
            signature of Z.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="branches"
            label="Four outcomes, four distortions"
            caption="Press any row to compare its bars against the state Alice sent. Read the chances column first: every branch is a quarter for every state on the picker, which is exactly what stops the outcome leaking anything about the state."
          >
            <FourBranches />
          </Figure>

          <Takeaway>
            Four branches, each a quarter, each a known distortion. The randomness
            is real and it is repairable, which is the whole trick.
          </Takeaway>
        </Rail>
        </Split>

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
        title="Two bits pick one of four repairs"
        lede="Why does Bob need exactly two bits from Alice, and not one or three?"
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
            Fig. 4 lets you apply the wrong repair on purpose, which is the
            fastest way to see that the bits carry real information. It opens
            on the odd state with Alice reading 11 and Bob applying the fix for
            11, so the fidelity F from part 01 reads 1.000. Predict what
            happens if Bob uses the fix for 00 instead, then press it: 0.330.
            The fix for 01 gives 0.206 and the fix for 10 gives 0.465, all
            below the two thirds that measuring and resending averages.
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
          answer="A state with the wrong signs on two axes, and for most states a fidelity well below one. The interesting part is that he has no way to notice: his qubit looks like a perfectly good state, and only comparing against the original would reveal the mistake. Getting the classical bits right matters as much as the quantum part."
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
        lede="The moment Alice measures, does anything reach Bob? His qubit's description changes at once, but he gets nothing he can use, and that difference keeps the protocol lawful."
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
            Test it in Fig. 5. Predict first: if Alice sends a state close to
            |0⟩, will Bob&apos;s z bar lean towards 0 even a little? Then drag θ
            and φ over their whole range. Alice&apos;s bars sweep across every
            state there is, while Bob&apos;s sit at zero and Length of
            Bob&apos;s arrow reads 0.000000 at every setting.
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
        lede="Bob ends up with the state. Does Alice still have it too? The no cloning theorem from Measurement says she cannot."
      >
        <Split>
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
          <p>
            Look for a trace in Fig. 6. Guess first whether Alice&apos;s bars
            will move when the state being sent changes. Then press each
            Outcome from 00 to 11, and each state under Sending. Alice&apos;s
            two bars only ever point straight up or straight down, while Bob&apos;s
            Fidelity with the original reads 1.000 every time.
          </p>
        </Prose>

        <Figure
          id="gone"
          label="Both sides, after the protocol"
          caption="Alice's two wires hold classical outcomes, and their bars do not change when you change the state being sent. Bob's wire holds the state exactly, with the original drawn behind it as a ghost. One copy before, one copy after."
        >
          <OriginalGone />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="Teleportation copies the state and then deletes the original."
          truth="There is never a moment with two copies to delete one of. Alice's measurement destroys hers before Bob's is usable, and the protocol has no step in between where a copy exists."
        />

        <Takeaway>
          The measurement that starts the protocol is the same event that
          destroys the original. That ordering is what keeps no cloning
          satisfied at every instant, not just at the end.
        </Takeaway>
        </Row>

        <SelfCheck
          question="Could Alice keep a backup by not measuring, and send the state some other way?"
          answer="No. Her measurement is what produces the two bits the protocol needs, so skipping it means Bob gets nothing to correct with. And keeping a copy was never available to her: making one is the thing Measurement ruled out."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-swap') && (
      <Part
        id="part-swap"
        index={7}
        eyebrow="The payoff"
        title="Teleport half a pair to link two strangers"
        lede="What happens if the state Alice teleports is itself half of another entangled pair?"
      >
        <Split>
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
            It matters because it is how a fibre network can build entanglement
            over long distances. Photons are lost exponentially with fibre
            length, so a pair distributed directly through a thousand
            kilometres of fibre is hopeless. A chain of short pairs, swapped
            together hop by hop, is not. That is what a quantum repeater is,
            and Fig. 7 is the whole idea on four qubits. (A satellite can
            sidestep the fibre by sending each half of a pair down to a
            different ground station, but a network on the ground needs
            repeaters.)
          </p>
          <p>
            Run it in Fig. 7. Press 1. Two separate pairs and note that
            q0 and q3 have never met. Before you go on, guess whether some
            measurement outcome in the middle leaves them unentangled. Then
            press 2. Measure the inner two and pick each row in turn: Chance
            0.25 every time, and the entanglement left between q0 and q3 reads
            1.000 on all four.
          </p>
        </Prose>

        <Figure
          id="swap"
          label="Two pairs in, one long pair out"
          caption="Start with two independent pairs and note that the outer two qubits are unrelated. Measure the inner two together, then press any outcome: the entanglement between the outer pair reads 1.000 on every branch, and none of them fail."
        >
          <EntanglementSwap />
        </Figure>
        </Split>

        <Row>
        <RealWorld title="Repeaters are the missing piece of a quantum internet">
          <p>
            Fibre attenuates single photons by roughly a factor of ten every
            fifty kilometres, so direct distribution runs out at a few hundred.
            Working repeaters need entanglement swapping plus quantum memories
            good enough to hold a half pair while the neighbouring link
            succeeds, and building those memories is where much of the
            engineering effort currently goes.
          </p>
        </RealWorld>

        <Takeaway>
          Teleporting half of an entangled pair links two qubits that never
          met. Chaining that, hop by hop, is how a fibre network reaches long
          distance entanglement.
        </Takeaway>
        </Row>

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
        lede="How do you prove a teleportation experiment did something no classical channel could? Two thirds is the line that separates a claim from a result."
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
            The curve in Fig. 8 is what a weaker pair delivers. Before you
            touch the slider, predict where the curve drops below the two
            thirds line. Then drag it from 45° down to 0° and watch two
            readouts together. How entangled the pair is falls from 1.000 to
            0.000, and Average fidelity falls from 1.000 to 0.667. In between,
            the fidelity is exactly (2 + C)/3, where C is the entanglement
            reading: at 15°, C = 0.500 and the fidelity is 0.833.
          </p>
          <p>
            So the curve never goes below the line. It only touches it at 0°,
            where the pair has no entanglement left. For a pure pair like
            these, any entanglement at all beats a classical channel. Real
            links are noisy as well as weak, and noise can drag a pair down to
            two thirds or below, which is why experiments measure the number
            rather than assume it.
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
          caption="The marked horizontal line is two thirds, which is what measuring and resending achieves. Drag the slider and watch the curve: it touches the line only at 0°, where the pair has no entanglement, and stays above it everywhere else. Only the right hand end reaches 1, and only there is the transfer exact rather than merely good."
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
          claim="Any shared pair that was entangled once will beat two thirds."
          truth="Only a pair that is still clean. Fig. 8 draws pure pairs, which beat two thirds for any entanglement at all. A real link adds noise on the way, and a pair noisy enough scores two thirds or less, which a classical channel could match. The fidelity has to be measured, not assumed."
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
        title="A component far more than a transport"
        lede="Where does teleportation actually get used? The long distance use is the famous one and the rarest."
      >
        <Split>
        <Prose>
          <p>
            The framing everyone arrives with is transport: a state sent from
            one city to another. That use is real and it is the least common
            one, and if you keep only that picture you will not recognise
            teleportation in the three places you meet it next.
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
            teleport it into the computation. Much of the machinery of a fault
            tolerant computer is a factory for those states.
          </p>
          <p>
            The common thread is the resource. Every one of these spends the
            same thing: a shared pair and two classical bits. That is what makes
            entanglement worth describing as a currency, and it is the
            accounting <LessonLink id="superdense_coding" /> introduced.
          </p>
          <p>
            Fig. 9 opens on Moving a state on a chip. Before you look,
            guess whether four such different jobs pay in different currencies.
            Then press each row and read its Spends column. Every row pays one
            pair and two bits; gate teleportation adds a specially prepared
            state on top.
          </p>
        </Prose>

        <Figure
          id="uses"
          label="Four places teleportation appears"
          caption="Read the Spends column downwards. Every row pays a shared pair and two classical bits, and the differences are entirely in what is bought. The chip row is the one most readers do not expect."
        >
          <TeleportUses />
        </Figure>
        </Split>

        <Row>
        <Trap
          claim="Teleportation is a communication technology waiting to be deployed."
          truth="Its main use is inside quantum computers, where it moves states across a chip and applies gates that are hard to protect. The long distance version needs repeaters, and repeaters need quantum memories that do not exist yet at the required quality."
        />

        <Takeaway>
          One primitive, four jobs, one price. Teleportation is a component you
          will meet inside other protocols far more often than as a protocol in
          its own right.
        </Takeaway>
        </Row>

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
        title="Four branches in one table, and every claim"
        lede="Does the correction really work on every outcome and every state? Fig. 10 follows each branch to the end: predict how many rows Bob gets right without the bits, then press If he skipped it to check. After that, each claim of the chapter in a line, with what it rests on."
      >
        <Figure
          id="catalogue"
          label="Every branch, with and without the correction"
          wide
          caption="With the correction every row reads 1.000, for every state in the picker. Press If he skipped it to see what Bob would have without the two bits: on the odd state it opens on, one branch is right by luck and three are wrong, which is what the classical message is buying."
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
            v: <>Course 3 opens with <LessonLink id="deutsch_jozsa" />, which leaves communication behind and returns to computation, with the first algorithm that provably beats every exact classical one.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
