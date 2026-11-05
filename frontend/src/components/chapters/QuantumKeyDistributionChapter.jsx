import { Link } from 'react-router-dom'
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
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import QkdPad from './figures/QkdPad.jsx'
import QkdStates from './figures/QkdStates.jsx'
import QkdSift from './figures/QkdSift.jsx'
import QkdTree from './figures/QkdTree.jsx'
import QkdSample from './figures/QkdSample.jsx'
import QkdTradeoff from './figures/QkdTradeoff.jsx'
import QkdThreshold from './figures/QkdThreshold.jsx'
import './chapters.css'

/**
 * BB84 and catching an eavesdropper, the first chapter of the Quantum
 * Cryptography and Communication course.
 *
 * Eight parts on four pages:
 *
 *  - 01 the one-time pad: perfect secrecy needs a fresh uniform key, so the
 *       problem is sharing the key.
 *  - 02 the four BB84 states; same basis reads the bit, the other a coin.
 *  - 03 sifting: n/2 ± √n/2 rounds survive.
 *  - 04 intercept and resend as a probability tree: f/4.
 *  - 05 the sample check: (1 − f/4)^k, and how many bits to reveal.
 *  - 06 information against disturbance: every x-z axis leaves 25%, the
 *       intermediate axis guesses 0.854, the optimal individual attack
 *       1/2 + √(D(1 − D)), and the 14.6% crossing.
 *  - 07 noise looks like Eve: Q, 1 − 2h(Q) and the 11.0% threshold.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/qkdAttacks.js, built on bb84.js (the
 * protocol code the BB84 project shares); the chapter test pins the worked
 * examples against it.
 */

const FIGURES = ['pad', 'states', 'sift', 'tree', 'sample', 'tradeoff', 'threshold']

const PROJECT = <Link to="/projects/bb84-quantum-key-distribution" className="lesson-link">BB84 project</Link>

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="superposition" />, <LessonLink id="measurement" /> and <LessonLink id="entanglement" />: the states |+⟩ and |−⟩, the Born rule and measuring in a basis.</> },
  { k: 'Figures', v: '7, each computed from the protocol it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A one-time pad is perfectly secret when the key is uniform, as long as the message, and used once.', rests: 'c = m ⊕ k; every message is equally likely given c. A reused key cancels: c1 ⊕ c2 = m1 ⊕ m2 (Fig. 1).' },
  { claim: 'BB84 sends one of |0⟩, |1⟩, |+⟩, |−⟩. The matching basis reads the bit for certain; the other basis gives a fair coin.', rests: 'The Born rule: |⟨0|+⟩|² = 1/2 (Fig. 2).' },
  { claim: 'Sifting keeps about n/2 of n rounds, with spread √n/2.', rests: 'Each basis guess matches with probability 1/2, independently (Fig. 3).' },
  { claim: 'Intercept and resend on a fraction f leaves an error rate f/4 on the sifted key, 25% at f = 1.', rests: 'The tree: touched f, wrong basis 1/2, Bob wrong 1/2 (Fig. 4).' },
  { claim: <>A full attack survives k sampled bits with probability (3/4)<sup>k</sup>; 73 bits bring it below one in a billion. BB84 does not stop Eve; it makes her visible.</>, rests: 'Each sampled bit agrees with probability 1 − f/4, independently (Fig. 5).' },
  { claim: 'No attack learns without disturbing. The best individual attack guesses 1/2 + √(D(1 − D)) at disturbance D.', rests: 'Fuchs, Gisin, Griffiths, Niu and Peres (1997). Every x-z axis leaves 25%; the intermediate axis guesses 0.854 (Fig. 6).' },
  { claim: 'Every error is blamed on Eve. The key survives up to Q ≈ 11.0%, where 1 − 2h(Q) reaches zero.', rests: 'Shor and Preskill (2000), covering every attack, not just individual ones (Fig. 7).' },
]

export default function QuantumKeyDistributionChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_key_distribution', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_key_distribution"
        title="BB84 and Catching an Eavesdropper"
        lede="A key that is random, as long as the message and used once makes a message unreadable to anyone without it. The hard part is getting that key to both ends. This chapter shares it with single qubits, and shows why anyone who listens in leaves errors behind."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Encrypt with a one-time pad, and say what a reused key leaks.</li>
            <li>Run BB84 by hand: prepare, measure, sift.</li>
            <li>Derive the 25% error rate of intercept and resend from a probability tree.</li>
            <li>Choose how many sifted bits to reveal to catch an attack.</li>
            <li>Explain why every attack that learns something also causes errors.</li>
            <li>Say why noise is blamed on Eve, and where the 11% threshold comes from.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-pad') && (
      <Part
        id="part-pad"
        index={1}
        eyebrow="The one-time pad"
        title="A perfect cipher, if both sides hold the key"
        lede="Is there a cipher that no amount of computing can break? There is one, and it needs a key that is random, as long as the message, and used only once."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Write the message as bits, m. XOR, written ⊕, adds two bits and
            drops the carry: 0 ⊕ 0 = 0, 0 ⊕ 1 = 1, 1 ⊕ 0 = 1 and 1 ⊕ 1 = 0. The
            one-time pad combines the message with a key k of the same length,
            bit by bit:
          </p>
          <MathText value="c \;=\; m \oplus k, \qquad m \;=\; c \oplus k" display />
          <p>
            Decrypting is the same operation, because k ⊕ k = 0. The receiver
            XORs the ciphertext c with the same key and gets m back.
          </p>
          <p>
            Claude Shannon proved in 1949 that this cipher is perfectly
            secret. Perfect secrecy means that the ciphertext tells an
            eavesdropper nothing about the message. It holds when each key bit
            is uniformly random (0 or 1 with probability 1/2, independent of
            the others). Then every key is equally likely, so for a given c
            every message of that length is equally likely too. Shannon also
            proved that no cipher is perfectly secret with a shorter key.
          </p>
          <p>
            The key must also be used once. If the same k encrypts two
            messages, XOR the two ciphertexts and the key cancels:
            c1 ⊕ c2 = m1 ⊕ m2. That shows exactly where the two messages differ,
            and with ordinary text it is often enough to read both.
          </p>
          <p>
            So the cipher is solved. What is left is getting a fresh random key
            to both ends, with nobody else learning it. That is the key
            distribution problem, and the rest of this chapter solves it with
            qubits.
          </p>
          <p>
            Try it in Fig. 1. It opens on an 8 bit message and key, and the
            ciphertext reads 11010101. Before you click, predict which
            ciphertext bits change when you flip the first bit of the key.
            Click it: only the first one does. Now press Key used twice. The
            figure XORs the two ciphertexts and gets 11011110, which is
            m1 ⊕ m2. Flip any key bit you like; that row does not move,
            because the key is no longer in it.
          </p>
        </Prose>

        <Worked
          title="Encrypt, decrypt, and reuse"
          question="Encrypt m1 = 1011 with k = 0110. Then encrypt m2 = 0011 with the same key and XOR the two ciphertexts."
          steps={[
            { do: 'c1 = 1011 ⊕ 0110 = 1101.', why: 'XOR each pair of bits: 1⊕0, 0⊕1, 1⊕1, 1⊕0.' },
            { do: 'c1 ⊕ k = 1101 ⊕ 0110 = 1011 = m1.', why: 'Decryption is the same XOR.' },
            { do: 'c2 = 0011 ⊕ 0110 = 0101.', why: 'Same key, second message.' },
            { do: 'c1 ⊕ c2 = 1101 ⊕ 0101 = 1000 = m1 ⊕ m2.', why: 'The key appears twice and cancels.' },
          ]}
          answer={<p>The eavesdropper never sees k, yet learns 1000: the two messages differ in the first bit and agree in the other three.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="pad"
            label="The one-time pad"
            caption="Click any bit of the message m1 or the key k. The ciphertext c1 is their XOR, bit by bit. Choose Key used twice: a second message is sent with the same key, and c1 ⊕ c2 equals m1 ⊕ m2. The key has cancelled, so anyone holding both ciphertexts learns where the messages differ."
          >
            <QkdPad />
          </Figure>

          <Takeaway>
            c = m ⊕ k is perfectly secret when k is uniform, as long as m,
            and used only once. The cipher is easy. Sharing the key is the problem.
          </Takeaway>

          <Trap
            claim="A key can be reused if the messages are different."
            truth="Different messages are exactly what leaks: c1 ⊕ c2 = m1 ⊕ m2 whatever the messages are. The pad is secure only for one message per key."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A key of 128 random bits is used once to encrypt a message of 1,000 bits, by repeating it. Is this a one-time pad?"
          answer="No. Repeating the key means each key bit encrypts about eight message bits, which is key reuse within one message. XORing two blocks of the ciphertext cancels the key. A one-time pad needs as many fresh key bits as message bits."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-states') && (
      <Part
        id="part-states"
        index={2}
        eyebrow="Four states"
        title="Two bases, four states, a coin if you miss"
        lede="How can a qubit carry a bit that Bob can read and Eve cannot? Alice writes it in one of two bases, picked at random, and only a measurement in the same basis reads it."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A basis is a pair of states that a measurement can tell apart with
            certainty. BB84, proposed by Charles Bennett and Gilles Brassard in
            1984, uses two bases. The Z basis is |0⟩ and |1⟩. The X basis is
          </p>
          <MathText value="\begin{gathered} |+\rangle = \tfrac{1}{\sqrt 2}\big(|0\rangle + |1\rangle\big), \\ |-\rangle = \tfrac{1}{\sqrt 2}\big(|0\rangle - |1\rangle\big) \end{gathered}" display />
          <p>
            In each basis the first state means bit 0 and the second means
            bit 1. So Alice has four states to choose from: |0⟩ and |+⟩ for 0,
            |1⟩ and |−⟩ for 1. She prepares |0⟩ or |1⟩, then applies H if she
            chose the X basis.
          </p>
          <p>
            Bob measures in Z, or applies H and then measures in Z, which is a
            measurement in X. If his basis matches Alice's, he gets her bit
            with certainty. If it does not, the Born rule gives each outcome
            with probability |1/√2|² = 1/2. He gets a fair coin, with no link
            to Alice's bit.
          </p>
          <p>
            An eavesdropper, called Eve, does not know the basis either. She
            cannot copy the qubit and measure the copies in both bases: the
            no-cloning theorem says no process copies an unknown quantum
            state. It is proved in <LessonLink id="quantum_channels" />. Eve
            must measure the one qubit she has, and parts 04 to 06 show what
            that costs her.
          </p>
          <p>
            Fig. 2 opens with Alice sending |+⟩ and Bob measuring in Z: both
            bars read 0.50. Predict the bars before you press Bob measures X,
            then press it. P(0) jumps to 1.00, because the axis now runs
            through the state. Pick |1⟩ and switch between the two bases: the
            matching basis always gives one bar of 1.00, the other always two
            of 0.50.
          </p>
          <p>
            These four states are the polarisations H, V, D and A that the
            wave plates and beam splitters of{' '}
            <LessonLink id="polarisation_optics_and_detectors" /> prepare and
            measure, so everything in this chapter runs on that hardware.
          </p>
        </Prose>

        <Worked
          title="Reading |−⟩ both ways"
          question="Alice sends |−⟩. Find Bob's outcome probabilities when he measures in X and when he measures in Z."
          steps={[
            { do: 'In X: H|−⟩ = |1⟩, so the Z measurement after H gives 1 with probability 1.', why: 'H swaps the X basis with the Z basis.' },
            { do: 'In Z: |−⟩ = (|0⟩ − |1⟩)/√2. P(0) = |1/√2|² = 0.5 and P(1) = |−1/√2|² = 0.5.', why: 'The Born rule; the minus sign does not change a squared magnitude.' },
          ]}
          answer={<p>In the matching basis Bob reads Alice&apos;s bit 1 for certain. In the other basis he gets 0 or 1 with probability 0.5 each, whatever bit Alice meant.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="states"
            label="Four states, two bases"
            caption="The circle is a slice through the Bloch sphere: |0⟩ at the top, |1⟩ at the bottom, |+⟩ on the right and |−⟩ on the left. Pick the state Alice sends and the basis Bob uses; his measurement axis is the dashed line. When the axis passes through the state, one bar is 1. When it is at right angles, both bars are 0.5."
          >
            <QkdStates />
          </Figure>

          <Takeaway>
            Bit 0 is |0⟩ or |+⟩, bit 1 is |1⟩ or |−⟩. Same basis: the bit for
            certain. Other basis: a fair coin.
          </Takeaway>

          <Trap
            claim="Measuring |+⟩ in Z gives 0 because |+⟩ means bit 0."
            truth="|+⟩ is bit 0 only in the X basis. In Z it is an equal superposition of |0⟩ and |1⟩, and the outcome is 0 or 1 with probability 1/2 each."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does BB84 need two bases? Would the Z basis alone do?"
          answer="With one basis Eve could measure in Z, learn every bit for certain, and resend the same state without changing anything. Two bases that she cannot tell apart in advance are what force her to guess, and a wrong guess is what leaves errors."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-sift') && (
      <Part
        id="part-sift"
        index={3}
        eyebrow="Sifting"
        title="Compare bases in public, keep the matches"
        lede="Bob guessed a basis for every qubit, so how do the two ends find the bits they share? They say which basis they used for each one, never which bit, and keep the rounds where the bases agree."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Bob does not know Alice&apos;s basis, so he picks his own at random
            for each qubit. After the transmission, Alice and Bob talk over a
            public classical channel, which anyone may read but nobody can
            alter. They announce their bases, round by round. Where the bases
            match, Bob&apos;s bit equals Alice&apos;s. Where they differ, Bob
            holds a coin flip, and both drop the round. This step is called
            sifting, and the bits that survive are the sifted key.
          </p>
          <p>
            &ldquo;Nobody can alter&rdquo; is an assumption, and it has a
            price. It is met by authentication: each message carries a tag
            computed from a short secret that Alice and Bob already share, so
            a forged message is rejected. Without it, Eve could cut the line
            and play Bob to Alice and Alice to Bob, and no error rate would
            ever show it.
          </p>
          <p>
            Announcing the bases gives nothing away, because each basis carries
            both bit values. Knowing that round 7 used X tells Eve only that
            the bit was sent as |+⟩ or |−⟩.
          </p>
          <p>
            Each round is kept with probability 1/2, independently of the
            others. So the sifted length from n rounds is a binomial count with
            mean and spread
          </p>
          <MathText value="\begin{gathered} \text{mean} = \tfrac{n}{2}, \\ \text{spread} = \sqrt{n \cdot \tfrac12 \cdot \tfrac12} = \tfrac{\sqrt n}{2} \end{gathered}" display />
          <p>
            The spread is the standard deviation: about two runs in three land
            within one spread of the mean.
          </p>
          <p>
            Fig. 3 runs 400 simulated links at once. At its opening n = 1000
            it reads a mean of 500, a spread of 15.8, and 285 of 400 links
            within one spread. Before you move the n slider to 2000, guess
            whether the band doubles in width. It does not: the mean doubles
            to 1000 but the spread grows only to 22.4, a factor of √2. A
            longer run makes the sifted length more predictable, relative to
            its size. The factor of one half returns in the BB84 key rates
            later in the course.
          </p>
        </Prose>

        <Worked
          title="A thousand rounds"
          question="Alice sends n = 1,000 qubits. Estimate the sifted length and its spread."
          steps={[
            { do: 'Mean = n/2 = 500.', why: 'Each basis guess matches with probability 1/2.' },
            { do: 'Spread = √1000/2 = 31.62/2 = 15.8.', why: 'The binomial standard deviation √(n p (1 − p)) with p = 1/2.' },
          ]}
          answer={<p>About 500 ± 16 bits survive. A run that keeps 502, as the lab&apos;s first run does, is well inside one spread.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="sift"
            label="How many rounds survive"
            caption="Choose the number of rounds n. The bars are the sifted lengths of 400 simulated links of n rounds each. The shaded band is n/2 plus or minus √n/2, and about two thirds of the links fall inside it. For 1,000 rounds the band is 500 ± 15.8."
          >
            <QkdSift />
          </Figure>

          <Takeaway>
            Sifting keeps the rounds where the bases match: about n/2, give or
            take √n/2. Announcing bases reveals no bits.
          </Takeaway>

          <Trap
            claim="Sifting keeps exactly half the rounds."
            truth="Half on average. Each match is a coin flip, so the sifted length varies from run to run by about √n/2."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Alice sends 400 qubits. What sifted length would you expect, and what spread?"
          answer="Mean 400/2 = 200, spread √400/2 = 20/2 = 10. A run between 190 and 210 is ordinary."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-intercept') && (
      <Part
        id="part-intercept"
        index={4}
        eyebrow="Intercept and resend"
        title="Eve guesses a basis, and a wrong guess shows"
        lede="What does it cost Eve to read a qubit in transit? The simplest attack, catch it, measure it and send Bob a fresh qubit in the state the result names, leaves one sifted bit in four wrong."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Eve intercepts a fraction f of the qubits. For each one she picks
            Z or X at random, measures, and resends the state her outcome names
            in her basis. Follow one round that survives sifting, so Alice and
            Bob used the same basis. Read the tree from the left:
          </p>
          <ul>
            <li>With probability 1 − f Eve leaves the qubit alone. Bob reads Alice&apos;s bit.</li>
            <li>With probability f/2 Eve touches it and picks Alice&apos;s basis. She reads the bit, resends the same state, and Bob reads Alice&apos;s bit.</li>
            <li>With probability f/2 Eve picks the other basis. Her outcome is a coin, and she resends a state of the wrong basis. Bob, measuring in Alice&apos;s basis, now gets a coin: right with probability 1/2, wrong with 1/2.</li>
          </ul>
          <p>
            Only the last branch is an error. Multiplying along it,
          </p>
          <MathText value="P(\text{error}) \;=\; f \cdot \tfrac12 \cdot \tfrac12 \;=\; \tfrac{f}{4}" display />
          <p>
            The error rate on the sifted key is called the QBER, the quantum bit
            error rate. A full attack, f = 1, gives a QBER of 25%. In exchange,
            Eve knows the bit on the f/2 branch, and guesses right half the time
            on the rest.
          </p>
          <p>
            Fig. 4 opens at f = 1.00. The untouched leaf reads 0.000, the
            right basis leaf 0.500, and the two wrong basis leaves 0.250 each,
            one of them marked wrong. Before you move the f slider to 0.50,
            predict the wrong leaf. It reads 0.125, and the untouched leaf
            takes the 0.500 that Eve gave up. Whatever f you pick, the four
            leaves still add to 1.000.
          </p>
        </Prose>

        <Worked
          title="A full attack and a half attack"
          question="Find the sifted error rate and Eve's chance of guessing a sifted bit when she intercepts every qubit, then half of them."
          steps={[
            { do: 'f = 1: error = 1 × ½ × ½ = 0.25.', why: 'The bottom leaf of the tree.' },
            { do: 'Eve guesses right with ½ × 1 + ½ × ½ = 0.75.', why: 'Right basis: she knows the bit. Wrong basis: her outcome is a coin.' },
            { do: 'f = 0.5: error = 0.5/4 = 0.125.', why: 'Each touched qubit is wrong with probability 1/4.' },
          ]}
          answer={<p>A full attack costs 25% errors for a guess of 0.75 per bit. Touching half the qubits halves the error rate to 12.5%, and halves what Eve learns beyond a blind guess too.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="tree"
            label="The intercept and resend tree"
            caption="Move the f slider, the fraction of qubits Eve touches. Each leaf shows its probability, the product of the branches on its path. Only the bottom leaf, wrong basis and then Bob wrong, is an error, so the error rate is f/4: 0.250 at f = 1 and 0.125 at f = 0.5. The four leaves always add to 1."
          >
            <QkdTree />
          </Figure>

          <Takeaway>
            Intercept and resend on a fraction f leaves a QBER of f/4: wrong
            basis 1/2, then Bob wrong 1/2. A full attack leaves 25%.
          </Takeaway>

          <Trap
            claim="If Eve picks the wrong basis, Bob always gets the wrong bit."
            truth="He gets a fair coin, right half the time. That is why the error rate is f/4 and not f/2."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Eve could wait until Alice and Bob announce their bases, then measure. Why can she not?"
          answer="The qubit has to reach Bob before he measures, and the bases are announced only after he has measured. By then the qubit is gone. Eve has to act on it in transit, without knowing the basis."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-sample') && (
      <Part
        id="part-sample"
        index={5}
        eyebrow="Sampling"
        title="Reveal a few bits, and an attack shows"
        lede="How many bits must Alice and Bob give up to be sure Eve is not there? They compare a random sample, and each matching bit makes an attack less likely by a fixed factor."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Alice and Bob pick k sifted positions at random, announce their
            bits there, and count disagreements. The fraction that disagree
            estimates the QBER. The revealed bits are public now, so they are
            thrown away.
          </p>
          <p>
            Suppose Eve attacked a fraction f. Each sampled bit agrees with
            probability 1 − f/4, independently of the others. The chance that
            all k agree, so that the attack goes unseen, is
          </p>
          <MathText value="P(\text{unseen}) \;=\; \big(1 - \tfrac f4\big)^{k}" display />
          <p>
            For a full attack that is (3/4)<sup>k</sup>. Ten bits give 0.0563, about one
            in eighteen. Seventy-two bits give 1.0 × 10⁻⁹, about one in a
            billion. The chance falls exponentially in k, so a modest sample is
            enough to catch a large attack.
          </p>
          <p>
            A smaller attack is harder to see. At f = 0.5 each bit agrees with
            probability 0.875, and one in a billion takes 156 bits. Real links
            sample thousands of bits, both to catch small attacks and to
            estimate the QBER precisely, since part 07 sets the key length from
            that estimate.
          </p>
          <p>
            Notice what the check does and does not do. Nothing in BB84 stops
            Eve from touching the qubits. The protocol detects her: the attack
            shows up as errors in the sample before any message is encrypted,
            and an abort throws away only a key that was never used.
          </p>
          <p>
            Fig. 5 opens at f = 1.00 and k = 72: the chance an attack goes
            unseen reads 1.01e-9, and the bits needed for one in a billion
            read 73. Before you slide f down to 0.50, guess whether 73 bits
            are still enough. They are not. The readout asks for 156, because
            each sampled bit now agrees with probability 0.875 instead of
            0.75, and the line on the plot tilts flatter.
          </p>
        </Prose>

        <Worked
          title="One in a billion"
          question="Eve attacks every qubit. How many sampled bits make the chance of missing her at most 10⁻⁹?"
          steps={[
            { do: <>Solve (3/4)<sup>k</sup> ≤ 10⁻⁹: k ≥ ln(10⁻⁹)/ln(3/4) = −20.72/−0.288 = 72.03.</>, why:'Take logarithms; dividing by a negative number flips the inequality.' },
            { do: 'k = 72 gives 1.01 × 10⁻⁹, just above; k = 73 gives 7.6 × 10⁻¹⁰.', why: 'Round up to a whole bit.' },
          ]}
          answer={<p>Seventy-three bits, out of a sifted key of hundreds or thousands, make a full intercept and resend attack fail to show up less than once in a billion runs.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="sample"
            label="Bits needed to see an attack"
            caption={<>Set Eve&apos;s fraction f and the number of sampled bits k. The vertical axis is logarithmic, so (1 − f/4)<sup>k</sup> is a straight line. The dashed line is one in a billion, and the short mark is where the line crosses it: 73 bits at f = 1, where 72 bits give 1.01 × 10⁻⁹. Lower f and the line tilts flatter.</>}
          >
            <QkdSample />
          </Figure>

          <Takeaway>
            A full attack passes k sampled bits with probability (3/4)<sup>k</sup>:{' '}
            about 10⁻⁹ at k = 72. BB84 detects Eve; it does not stop her. The
            sample is revealed, so it is discarded.
          </Takeaway>

          <Trap
            claim="One disagreement in the sample proves Eve is there."
            truth="Disagreements also come from noise in the fibre and the detectors. The sample measures a rate, and part 07 decides what rate is acceptable."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Eve intercepts every qubit and Alice and Bob sample 20 bits. What is the chance all 20 agree?"
          answer="(3/4)²⁰ = 0.0032, about one in three hundred. Twenty bits would catch this attack almost every time, but not with the margin a key needs."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-tradeoff') && (
      <Part
        id="part-tradeoff"
        index={6}
        eyebrow="Information against disturbance"
        title="No attack learns without disturbing"
        lede="Can a cleverer Eve learn the bits without leaving errors? Better attacks than intercept and resend exist, but every one that learns something leaves errors, and the best possible trade has a formula."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Eve does not have to measure in Z or X. She can measure along any
            axis in the slice of the Bloch sphere that holds the four states.
            Call its angle θ: θ = 0° is Z and θ = 90° is X. A calculation over
            the four states gives a surprise: every axis in this plane leaves
            the same 25% error. What changes is how well she guesses.
          </p>
          <p>
            The best axis is halfway, θ = 45°, called the intermediate or
            Breidbart basis. It sits at the same angle from |0⟩ and |+⟩, so
            Eve&apos;s result points to the right bit with probability
            cos²(π/8) ≈ 0.854 on every qubit, against 0.75 for Z or X. Same
            disturbance, more information.
          </p>
          <p>
            Eve can do better still by entangling each qubit with a probe of
            her own and measuring the probe later. Write D for the error rate
            she causes, the disturbance. Christopher Fuchs, Nicolas Gisin,
            Robert Griffiths, Chi-Sheng Niu and Asher Peres found in 1997 the
            most any attack on single qubits can guess:
          </p>
          <MathText value="P_{\text{guess}}(D) \;=\; \tfrac12 + \sqrt{D(1 - D)}" display />
          <p>
            Check the ends. At D = 0 it is 1/2, a blind guess: no disturbance
            means no information. At D = 1/2 it is 1/2 + 1/2 = 1. In between,
            at 25%, it is 0.933, above both simple attacks.
          </p>
          <p>
            Information is measured in bits. Bob, with error D, holds 1 − h(D)
            bits per sifted bit, where h is the binary entropy,
            h(p) = −p log₂ p − (1 − p) log₂(1 − p). Eve holds 1 − h(P<sub>guess</sub>).
            The two are equal where P<sub>guess</sub> = 1 − D, which solves to
          </p>
          <MathText value="D \;=\; \tfrac12\big(1 - \tfrac{1}{\sqrt 2}\big) \;\approx\; 14.6\%" display />
          <p>
            Below 14.6% Bob knows more than Eve, and that advantage is what a
            secret key is distilled from.
          </p>
          <p>
            Fig. 6 opens with Eve&apos;s axis at θ = 0°: she guesses 0.750 and
            leaves 25.0% errors, while the best possible at that error is
            0.933. Before you move the θ slider to 45°, predict which of her
            two numbers changes. Only the guess does: it rises to 0.854, the
            error stays at 25.0%, and her dot moves straight up, still under
            the curve.
          </p>
        </Prose>

        <Worked
          title="The optimal attack at two disturbances"
          question={<>Evaluate P<sub>guess</sub> = 1/2 + √(D(1 − D)) at D = 0.1 and D = 0.25, and compare with intercept and resend.</>}
          steps={[
            { do: <>D = 0.1: √(0.1 × 0.9) = √0.09 = 0.3, so P<sub>guess</sub> = 0.8.</>, why: 'Substitute.' },
            { do: <>D = 0.25: √(0.25 × 0.75) = √0.1875 = 0.433, so P<sub>guess</sub> = 0.933.</>, why: 'Substitute again.' },
            { do: 'Intercept and resend at D = 0.25 guesses 0.75; the intermediate axis 0.854.', why: 'Part 04 and the Breidbart axis.' },
            { do: <>At the crossing, D = 0.146, P<sub>guess</sub> = 0.854 = 1 − D.</>, why: '1 − 0.146 = 0.854.' },
          ]}
          answer={<p>The optimal attack guesses 0.8 at only 10% disturbance. Simple attacks sit well under the curve. At the crossing, Eve&apos;s guess equals cos²(π/8), the Breidbart number, but bought with 14.6% error instead of 25%.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="tradeoff"
            label="Guessing against disturbance"
            caption="The curve is the most Eve can guess at disturbance D, 1/2 + √(D(1 − D)). Move the slider for Eve's measurement axis θ: her dot moves up from 0.750 at 0° to 0.854 at 45° and back down, but it stays at D = 25%, below the curve's 0.933. The dashed line is 1 − D. It meets the curve at 14.6%, where Eve knows as much as Bob."
          >
            <QkdTradeoff />
          </Figure>

          <Takeaway>
            Every attack trades information for disturbance. The best attack
            on single qubits guesses 1/2 + √(D(1 − D)) at error D, and draws
            level with Bob at D ≈ 14.6%.
          </Takeaway>

          <RealWorld title="The first BB84 link">
            Bennett, Bessette, Brassard, Salvail and Smolin built the first
            BB84 apparatus in 1989, sending polarised light pulses across about
            thirty centimetres of open air on a laboratory bench.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Intercept and resend at f = 1 gives Eve a guess of 0.75 and Bob an error of 0.25. Who holds more information?"
          answer="Neither. Eve has 1 − h(0.75) and Bob 1 − h(0.25), and h(0.75) = h(0.25), so both hold 0.189 bits per sifted bit. Intercept and resend is a poor attack for its error rate, but at 25% it already leaves Bob no advantage."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-threshold') && (
      <Part
        id="part-threshold"
        index={7}
        eyebrow="Noise looks like Eve"
        title="Every error is blamed on Eve; 11% is the limit"
        lede="If the fibre itself flips bits, how can Alice and Bob tell noise from Eve? They cannot, so they count every error as hers."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A real channel has noise: some bits arrive flipped with no
            eavesdropper at all. Call that rate p. With Eve on a fraction f,
            the total error rate on the sifted key, the QBER, is
          </p>
          <MathText value="Q \;=\; e + p - 2ep, \qquad e = \tfrac f4" display />
          <p>
            The last term counts bits flipped twice, once by Eve and once by
            noise, which arrive right. When both rates are small, Q is close to
            p + f/4.
          </p>
          <p>
            A flipped bit looks the same whatever flipped it. Eve could even
            swap the noisy fibre for a perfect one and spend the noise budget
            on her attack. So the only safe rule is to assume every error was
            Eve&apos;s. The key is then corrected and shortened to remove what
            she could know. Shor and Preskill proved in 2000 that the fraction
            left secret is
          </p>
          <MathText value="r \;=\; 1 - 2h(Q)" display />
          <p>
            One h(Q) pays for fixing Bob&apos;s errors and one for erasing
            Eve&apos;s knowledge. r reaches zero at Q ≈ 11.0%. Above that,
            Alice and Bob abort. This is stricter than 14.6% because it covers
            every attack Eve could mount, including ones on many qubits at
            once, not only attacks on one qubit at a time.
          </p>
          <p>
            How error correction and shortening work is the subject of{' '}
            <LessonLink id="qkd_in_practice" />. How loss limits the distance a
            link can reach is in <LessonLink id="quantum_networking" />.
          </p>
          <p>
            Fig. 7 opens on a clean link, p = 0.02 with no Eve. Set the noise
            p to 0.05 and Eve&apos;s f to 0.20: Q reads 9.5% and 1 − 2h(Q)
            reads 0.094, the case worked below. Before you raise f to 0.40,
            predict whether the link keeps or aborts. Q jumps to 14.0% and the
            verdict reads Abort: no secret key.
          </p>
        </Prose>

        <Worked
          title="An attack hidden in noise"
          question="The channel has p = 0.05 and Eve intercepts f = 0.2. Find Q and the secret fraction. How large can f get on a channel with p = 0.02?"
          steps={[
            { do: 'e = 0.2/4 = 0.05, so Q = 0.05 + 0.05 − 2 × 0.05 × 0.05 = 0.095.', why: 'Two flips on one bit cancel.' },
            { do: 'r = 1 − 2h(0.095) = 0.094.', why: 'h(0.095) = 0.453.' },
            { do: 'At p = 0.02, Q reaches 0.110 when e = (0.110 − 0.02)/(1 − 0.04) = 0.094, so f = 0.375.', why: 'Solve Q = e + p − 2ep for e.' },
          ]}
          answer={<p>At 9.5% the link keeps only 9.4% of its sifted bits as key, but the key it keeps is secret, because the shortening assumed all 9.5% was Eve&apos;s. On the cleaner channel, Eve can touch up to 37.5% of qubits before the link aborts, and every one of her errors is paid for in key length.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="threshold"
            label="Noise, Eve and the secret fraction"
            caption="Set the channel noise p and Eve's fraction f. The dot is the total error Q on the curve 1 − 2h(Q), the fraction of the key left secret. At p = 0.02 with no Eve, r = 0.717. Add Eve and the dot slides right; past 11.0% nothing is left and the link aborts, well before the 14.6% mark of part 06."
          >
            <QkdThreshold />
          </Figure>

          <Takeaway>
            Q = e + p − 2ep, about p + f/4. All of it is blamed on Eve. The
            secret fraction 1 − 2h(Q) reaches zero at Q ≈ 11.0%.
          </Takeaway>

          <Trap
            claim="Below 11% the attack is not there, so the whole sifted key is safe."
            truth="Below 11% some key can be made safe, not all of it. Eve may hold partial information, and the key must be shortened by the factor 1 − 2h(Q) to remove it."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A link with no Eve has a QBER of 2%. What fraction of the sifted key, after sampling, can be kept as secret key?"
          answer="1 − 2h(0.02) = 1 − 2 × 0.141 = 0.717. About 72% survives. The other 28% is spent on correcting errors and removing what an eavesdropper could have learned, even though there may be no eavesdropper."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={8}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="What did the chapter establish, and why should you believe it? Seven claims, each next to the formula or the figure that supports it."
      >
        <Split>
        <div className="fig-nm-recap">
          <table>
            <thead>
              <tr>
                <th scope="col">Claim</th>
                <th scope="col">What it rests on</th>
              </tr>
            </thead>
            <tbody>
              {RECAP.map((r, i) => (
                <tr key={i}>
                  <th scope="row">{r.claim}</th>
                  <td>{r.rests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            BB84 turns the key distribution problem into a measurement: send
            random bits in random bases, keep the matching bases, sample the
            error rate, and keep a shortened key only below 11%. It detects
            Eve rather than stopping her, and it needs an authenticated public
            channel.
          </Takeaway>

          <SelfCheck
            question="In one sentence: why can Eve not learn the key without being noticed?"
            answer="She cannot copy the qubits or know their basis in advance, so any measurement she makes disturbs some of them, and the disturbance shows up as errors in the sample Alice and Bob compare."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below runs BB84 a thousand rounds at a time with Eve and noise on dials, and decides each time whether to keep the key. The course capstone, the {PROJECT}, builds the protocol in code, attacks it, and makes the same decision.</>}
        settled={[
          'Encrypt with a one-time pad, and say what a reused key leaks.',
          'Run BB84: prepare, measure and sift, with n/2 ± √n/2 bits kept.',
          'Derive f/4 for intercept and resend from a probability tree.',
          <>Size the sample: (1 − f/4)<sup>k</sup>.</>,
          'State the information against disturbance trade and the 11% threshold.',
        ]}
        deferred={[
          {
            k: 'Error correction and privacy amplification',
            v: <>How the 2h(Q) is actually spent, and what decoy states do for real lasers, is in <LessonLink id="qkd_in_practice" />.</>,
          },
          {
            k: 'Keys from entangled pairs',
            v: <>A source of Bell pairs gives the same statistics as BB84, and a Bell test can certify it. That is <LessonLink id="entanglement_based_qkd" />.</>,
          },
          {
            k: 'Authentication',
            v: 'Part 03 assumed an authenticated public channel, which needs a short secret shared in advance. BB84 grows a long key from that seed; it cannot start one from nothing. How the authentication tags are built is outside this course.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
