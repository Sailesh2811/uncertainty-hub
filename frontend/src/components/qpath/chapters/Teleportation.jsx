import Choice from '../player/Choice'
import { AliceMeasures, EntangleMessage, FixIt, MakePair, TenTeleports } from './TeleportationWidgets'

// Q-Path chapter 13: teleportation. The last chapter of unit 3, for a reader
// who has done chapter 12. The arc: Alice cannot send Bob an arrow by
// measuring it or by copying it; instead they share an agreeing pair, Alice
// ties her message to her half with CNOT and H and measures her two qubits,
// which leaves Bob's qubit as one of four twisted versions of the message;
// her two ordinary bits say which, Bob undoes it with X and Z, and every
// teleport arrives. Nothing moves faster than light, because Bob's arrow is
// random until the bits arrive, and nothing is copied, because the message
// is measured away.
//
// The maths is lib/qpathTeleport.js, on lib/qpathMany.js.

const PHI = 30

/* ── The steps ───────────────────────────────────────────── */

export const STEPS = [
  {
    id: 'one-answer',
    title: 'The problem',
    body: (
      <p>
        Alice has a qubit, an arrow at an angle she does not know, and wants Bob, far away, to have the same arrow.
        She can only send him ordinary bits over the phone. The last chapter ruled out copying it.
      </p>
    ),
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Alice measures her qubit and phones Bob the answer. What does Bob learn?"
        options={['The angle of the arrow', 'One answer, 0 or 1, and not the angle', 'Nothing at all']}
        answer={1}
        hint="Chapter 1 needed many fresh copies of an arrow to estimate its angle. How many does Alice have?"
        why="One measurement gives one bit, and the arrow is left at a pole. The angle is gone, and no copies exist to measure again."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'make-pair',
    title: 'Share a pair first',
    body: (
      <p>
        Before Bob leaves, they make the agreeing pair of chapter 5: Alice keeps one half, Bob takes the other. With
        the message that is three qubits, so <b>eight bars</b>. The message is an arrow at {PHI}°.
      </p>
    ),
    task: 'Make the pair',
    render: ({ complete, done }) => <MakePair complete={complete} done={done} phi={PHI} />,
    after: (
      <p>
        Alice's and Bob's qubits now agree: only patterns where the last two bits match have a bar. The message has
        not been touched yet.
      </p>
    ),
  },
  {
    id: 'entangle-message',
    title: 'Tie the message to the pair',
    body: (
      <p>
        Alice now works only on her own two qubits. CNOT from the message to her half of the pair, then H on the
        message. Press both, in that order.
      </p>
    ),
    task: 'Apply CNOT, then H',
    render: ({ complete, done }) => <EntangleMessage complete={complete} done={done} phi={PHI} />,
    after: (
      <p>
        All eight bars are now in play. The message's angle has been spread across the whole state, Bob's qubit
        included, although nobody touched Bob's qubit.
      </p>
    ),
  },
  {
    id: 'alice-measures',
    title: 'Alice measures',
    body: (
      <p>
        Alice measures the message and her half of the pair: two answers, two ordinary bits. Watch what is left on
        Bob's side.
      </p>
    ),
    task: "Measure Alice's two qubits",
    render: ({ complete }) => <AliceMeasures complete={complete} phi={PHI} />,
    after: (
      <p>
        Bob's qubit is an arrow again, and it is the message or one of three twisted versions of it: flipped by X,
        flipped by Z, or both. Which one depends on Alice's two bits.
      </p>
    ),
  },
  {
    id: 'four-messages',
    title: 'What the bits are for',
    body: <p>Bob's arrow is one of four versions. Alice has two bits to send him.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="How many different messages can two bits carry?"
        options={['Two', 'Four: 00, 01, 10 and 11, one for each version of Bob\'s arrow', 'Eight']}
        answer={1}
        hint="List every pattern two switches can show."
        why="Two bits make four patterns, exactly enough to tell Bob which of the four versions he holds."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'fix-it',
    title: 'Bob fixes his arrow',
    body: (
      <p>
        Alice phones Bob her two bits. Bob has X and Z. Press them on his qubit until his arrow is the message. Retry
        gives a fresh run with new bits.
      </p>
    ),
    task: "Turn Bob's arrow into the message",
    render: ({ complete }) => <FixIt complete={complete} phi={PHI} />,
    after: (
      <p>
        The rule is fixed: X if the second bit is 1, Z if the first bit is 1. Bob does not need to know the angle,
        only the two bits.
      </p>
    ),
  },
  {
    id: 'ten-teleports',
    title: 'Ten in a row',
    body: (
      <p>
        Now run the whole thing ten times, each with a fresh arrow at a random angle, and Bob applying the rule to
        whatever bits arrive.
      </p>
    ),
    task: 'Teleport 10 arrows',
    render: ({ complete }) => <TenTeleports complete={complete} />,
    after: (
      <p>
        Ten of ten arrived as sent. And in every row Alice's message qubit is now a plain 0 or 1: the arrow left her
        side when she measured.
      </p>
    ),
  },
  {
    id: 'faster-than-light',
    title: 'Did anything travel faster than light?',
    body: <p>Alice's measurement changed Bob's qubit at once, however far away he was.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="Can Bob use his qubit before Alice's two bits reach him?"
        options={[
          'Yes, the arrow is already there',
          'No: without the bits his arrow is one of four versions at random, which tells him nothing',
          'Yes, if he measures it quickly',
        ]}
        answer={1}
        hint="Before the bits arrive, which of the four versions does Bob hold?"
        why="Each version is equally likely, so on its own Bob's qubit carries no information about the message. The bits travel no faster than a phone call, and so the teleport does not either."
        onCorrect={complete}
      />
    ),
  },
  {
    id: 'not-a-copy',
    title: 'Is it a copy?',
    body: <p>Chapter 12 said an unknown arrow cannot be copied.</p>,
    task: 'Answer the question',
    render: ({ complete, done }) => (
      <Choice
        done={done}
        question="After the teleport, how many qubits carry the message?"
        options={['Two, Alice\'s and Bob\'s', 'One, Bob\'s: Alice\'s was measured away to a plain 0 or 1', 'None']}
        answer={1}
        hint="Look at the last column of the ten teleports."
        why="Alice's message qubit ends as a plain bit, so the arrow exists in one place only. It was moved, not copied, and no-cloning holds."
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
            <b>A shared pair plus two bits moves an arrow.</b> Alice ties the message to her half with CNOT and H,
            measures two qubits, and phones the two bits.
          </li>
          <li>
            <b>Bob fixes it with X and Z.</b> X if the second bit is 1, Z if the first is, and his arrow is the
            message, whatever its angle.
          </li>
          <li>
            <b>Nothing is faster than light and nothing is copied.</b> Bob's arrow is random until the bits arrive,
            and Alice's message is measured away.
          </li>
        </ol>
        <p className="qpc-fineprint">
          The fine print: this is quantum teleportation (Bennett and others, 1993), first done in a laboratory with
          photons in 1997. It works for complex amplitudes too, with the same two bits and the same X and Z fixes,
          and it uses up the shared pair, so each teleport needs a fresh one. That ends the unit on many qubits; the
          next unit puts them to work on problems.
        </p>
      </div>
    ),
  },
]

export const FINALE = {
  title: 'You moved an arrow without copying it.',
  text: 'One shared pair, two gates, two measurements and two ordinary bits, and Bob holds the message while Alice holds a plain bit. Nothing outran light and nothing was cloned. Next: many qubits put to work, starting with algorithms built from interference.',
}
