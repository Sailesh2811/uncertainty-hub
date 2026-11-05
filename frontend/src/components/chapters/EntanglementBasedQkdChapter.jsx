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
import E91Pairs from './figures/E91Pairs.jsx'
import E91Steering from './figures/E91Steering.jsx'
import E91Source from './figures/E91Source.jsx'
import E91Monogamy from './figures/E91Monogamy.jsx'
import E91Rounds from './figures/E91Rounds.jsx'
import E91Rate from './figures/E91Rate.jsx'
import E91Detectors from './figures/E91Detectors.jsx'
import './chapters.css'

/**
 * E91 and device independence, the second lesson of the Quantum
 * Cryptography and Communication course.
 *
 * BB84 trusts Alice's source and both sets of devices. This chapter moves the
 * source into the middle (BBM92), shows it is BB84 with the preparation done
 * by a measurement, lets Eve own the source, and then uses the CHSH value
 * itself as the security check (E91), which removes the devices from the
 * trust list. It ends with what that costs: a lower noise threshold and
 * detectors above about 92%.
 *
 *  - 01 BBM92: pairs, random Z or X, sifting.
 *  - 02 Bob's conditional state is the BB84 state; Q = (1 − v)/2.
 *  - 03 an untrusted source, and the |00⟩ or |11⟩ example.
 *  - 04 monogamy: S_AB² + S_AC² ≤ 8.
 *  - 05 E91: key rounds and CHSH test rounds.
 *  - 06 the DI rate of Acín et al. (2007); 7.1% against BB84's 11.0%.
 *  - 07 detector efficiency, the 92.3% threshold, the 2022 experiments.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/quantum/e91.js (built on bellInequality.js and
 * densityMatrix.js); the chapter test pins the worked examples against it.
 */

const FIGURES = ['pairs', 'steering', 'source', 'monogamy', 'rounds', 'rate', 'detectors']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="quantum_key_distribution" />, and from earlier courses: <LessonLink id="bell_inequalities" />, <LessonLink id="quantum_entropy" /> and <LessonLink id="density_matrices" />.</> },
  { k: 'Figures', v: '7, each computed from the state it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'BBM92: a source of Φ+ pairs, random Z or X on each side, keep the rounds with matching bases. The kept bits agree.', rests: 'For Φ+, E(a, b) = cos(a − b), so equal angles give E = 1 (Fig. 1).' },
  { claim: 'Alice measuring her half in basis b with result x leaves Bob in the BB84 state for (x, b). A Werner pair of visibility v gives Q = (1 − v)/2.', rests: <>Bob's conditional state Tr<sub>A</sub>[(P ⊗ I)ρ(P ⊗ I)]/p, computed with ρ (Fig. 2).</> },
  { claim: 'The source can be in Eve\'s hands. A source of |00⟩ or |11⟩ at random has no Z error and 50% X error, so testing both bases catches it.', rests: 'Its correlators are cos a cos b, which gives E = 0 in X and S = √2 (Fig. 3).' },
  { claim: <>CHSH violations are monogamous: S<sub>AB</sub>² + S<sub>AC</sub>² ≤ 8. S<sub>AB</sub> = 2.5 leaves Eve at most 1.32.</>, rests: 'Toner and Verstraete (2006) (Fig. 4).' },
  { claim: 'E91 uses the CHSH value as the security test: key rounds at Alice 0°, Bob 0°; test rounds at 0°, 90° against 45°, −45°.', rests: 'Ekert (1991); the round types of Fig. 5.' },
  { claim: 'With black-box devices the key rate is r ≥ 1 − h(Q) − h((1 + √((S/2)² − 1))/2). For Werner noise it reaches 0 at Q = 7.1%, against 11.0% for BB84.', rests: 'Acín, Brunner, Gisin, Massar, Pironio and Scarani (2007), with the full proof by Pironio and colleagues (2009) (Fig. 6).' },
  { claim: 'If silent detectors are counted as +1, the simple DI rate is zero below detector efficiency η ≈ 0.923, although S passes 2 already at 0.828.', rests: 'S = 2√2 η² + 2(1 − η)² and Q = η(1 − η) (Fig. 7).' },
]

export default function EntanglementBasedQkdChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('entanglement_based_qkd', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="entanglement_based_qkd"
        title="E91 and Device Independence"
        lede="BB84 asks Alice and Bob to trust the source and their own devices. This chapter replaces the source with entangled pairs, lets the eavesdropper own it, and then removes the devices from the trust list too, by testing the CHSH inequality while the key is made."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Run BBM92 and show it has the same statistics as BB84.</li>
            <li>Compute Bob's state after Alice measures her half of a noisy pair.</li>
            <li>Explain why the source can be untrusted, and catch a classical source.</li>
            <li>Use monogamy of entanglement to bound what an eavesdropper shares.</li>
            <li>Describe the key and test rounds of E91.</li>
            <li>Compute a device-independent key rate from S and Q, and its thresholds.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-bbm92') && (
      <Part
        id="part-bbm92"
        index={1}
        eyebrow="BBM92"
        title="A Bell pair gives both ends one random bit"
        lede="Can Alice and Bob share a key without anyone preparing a state? Put a source of entangled pairs between them. Each measures in Z or X at random, and they keep the rounds where their bases matched."
      >
        <Split>
        <div>
        <Prose>
          <p>
            In BB84 Alice prepares one of four states and sends it to Bob. In
            1992 Charles Bennett, Gilles Brassard and David Mermin described a
            version with no preparation at all. A source makes pairs of qubits
            in the Bell state
          </p>
          <MathText value="|\Phi^+\rangle \;=\; \tfrac{1}{\sqrt 2}\big(|00\rangle + |11\rangle\big)" display />
          <p>
            and sends one qubit of each pair to Alice and the other to Bob.
            This protocol is called BBM92.
          </p>
          <p>
            For each pair, Alice picks Z or X at random and measures her qubit.
            Bob does the same with his, independently. In the Bloch-angle
            convention of the <LessonLink id="bell_inequalities" /> lesson, Z is
            the angle 0° and X is the angle 90°, and for Φ+ the correlator is
            E(a, b) = cos(a − b). The correlator is the average of the product
            of the two outcomes, written as ±1.
          </p>
          <p>
            When both chose the same basis, a − b = 0 and E = 1: their bits
            always agree. When they chose different bases, a − b = ±90° and
            E = 0: their bits are unrelated. Each bit on its own is a fair coin
            in every case.
          </p>
          <p>
            The rest is the BB84 recipe. They announce their bases over a
            public channel, never their bits. They keep the rounds where the
            bases matched, about half of them. This step is called sifting.
            They then sacrifice a sample of the kept bits to estimate the error
            rate Q, and turn the rest into a key.
          </p>
          <p>
            Try it in Fig. 1, which opens on twelve pairs. Before you press
            Sift: keep matching bases, guess how many of the twelve rows
            survive and how many of those disagree. The figure reads Kept: 5
            of 12 and Errors in kept rounds: 0. Press New 12 pairs a few times
            and watch the kept count wander around six while the errors stay
            at 0. The worked example below turns that into numbers for a
            thousand pairs. Every entanglement-based link later in this
            course, up to the repeater chains of{' '}
            <LessonLink id="quantum_repeaters" />, starts from these pairs and
            this sifting step.
          </p>
        </Prose>

        <Worked
          title="How much survives sifting"
          question="A source sends 1,000 Φ+ pairs and both sides choose Z or X with equal probability. How many sifted bits do they expect, and how many errors among them?"
          steps={[
            { do: 'The bases match with probability ½ × ½ + ½ × ½ = ½.', why: 'Both Z or both X.' },
            { do: 'Expected sifted bits: 1,000 × ½ = 500.', why: 'One bit per matching round.' },
            { do: 'In a matching round E = cos 0 = 1, so P(different) = (1 − E)/2 = 0.', why: 'P(different) = (1 − E)/2.' },
          ]}
          answer={<p>About 500 sifted bits with no errors. Errors appear only when the pairs are noisy or someone interferes, which is what the next three parts measure.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="pairs"
            label="Twelve pairs, then sifting"
            caption="Each row is one pair. Alice and Bob each pick Z or X at random and record a bit. Rows with different bases are faded: their bits are unrelated. Press Sift: keep matching bases to keep only the matching rows. Every kept row has equal bits, because Φ+ measured at equal angles gives E = 1. Press New 12 pairs a few times to see that about half the rows survive."
          >
            <E91Pairs />
          </Figure>

          <Takeaway>
            BBM92: share Φ+ pairs, measure each half in Z or X at random, keep
            the rounds with matching bases. Matching bases give equal bits
            because E = cos 0 = 1.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Alice measures Z and Bob measures X on the same Φ+ pair. What is the chance their bits agree?"
          answer="The angles differ by 90°, so E = cos 90° = 0 and P(same) = (1 + E)/2 = ½. The bits are unrelated, which is why such rounds are discarded in sifting."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-equivalence') && (
      <Part
        id="part-equivalence"
        index={2}
        eyebrow="Same statistics as BB84"
        title="Measuring half a pair prepares the other half"
        lede="What does Alice's measurement do to the qubit Bob is holding? It leaves it in exactly the state Alice would have sent him in BB84."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Alice measures her half of a two-qubit state ρ along the angle of
            basis b and gets bit x. Write P for the projector onto her outcome
            state. Bob's qubit is then in the state
          </p>
          <MathText value="\rho_B^{(x,b)} \;=\; \frac{\mathrm{Tr}_A\big[(P \otimes I)\,\rho\,(P \otimes I)\big]}{p(x)}" display />
          <p>
            where p(x) is the probability of her outcome and Tr<sub>A</sub> is the
            partial trace over Alice's qubit, from the{' '}
            <LessonLink id="density_matrices" /> lesson. This is called Bob's
            conditional state.
          </p>
          <p>
            For Φ+ the result is simple. If Alice measures Z and gets 0, Bob
            holds |0⟩; if she gets 1, he holds |1⟩. If she measures X and gets
            0, Bob holds |+⟩; if she gets 1, he holds |−⟩. Each outcome has
            probability ½. These are the four BB84 states, each paired with the
            bit and basis Alice would have used to prepare it.
          </p>
          <p>
            So BBM92 is BB84 with the preparation moved into the source. Alice
            does not choose her bit; her measurement chooses it at random. From
            Bob's side nothing can tell the two protocols apart.
          </p>
          <p>
            Noise carries over too. A Werner pair of visibility v is
            v·Φ+ + (1 − v)·I/4. Alice's measurement then leaves Bob's Bloch
            vector pointing at the BB84 state with length v instead of 1. When
            Bob measures in the same basis, he gets the wrong bit with
            probability
          </p>
          <MathText value="Q \;=\; \frac{1 - v}{2}" display />
          <p>
            Fig. 2 opens with Alice measuring X and getting bit 0 at v = 1.00:
            Bob holds |+⟩ and his error in basis X reads 0.000. Before you
            move the visibility slider to 0.90, predict the arrow's new length
            and Bob's error. The figure answers |+⟩ shrunk to length 0.90 and
            0.050, which is the worked example below. Then press Alice
            measures Z and Alice gets bit 1, and watch the same shortened
            arrow swing to |1⟩ with the same error.
          </p>
          <p>
            This equivalence is what lets BBM92 borrow the security proofs of{' '}
            <LessonLink id="quantum_key_distribution" /> unchanged.
          </p>
        </Prose>

        <Worked
          title="A pair with visibility 0.9"
          question="The source makes Werner pairs with v = 0.9. Alice measures X and gets 0. What does Bob hold, and what is the sifted error rate?"
          steps={[
            { do: 'For Φ+ Bob would hold |+⟩, Bloch vector (1, 0, 0).', why: 'X with result 0 steers Bob to |+⟩.' },
            { do: 'The I/4 part leaves Bob in I/2 whatever Alice saw, with weight 0.1.', why: 'White noise has no correlations.' },
            { do: 'Bob\'s Bloch vector is 0.9 × (1, 0, 0) = (0.9, 0, 0).', why: 'Mix the two with weights 0.9 and 0.1.' },
            { do: 'Measuring X, Bob gets 1 with probability (1 − 0.9)/2 = 0.05.', why: 'P(−) = (1 − x)/2 for Bloch component x.' },
          ]}
          answer={<p>Bob holds |+⟩ shrunk to length 0.9, and the sifted error rate is Q = 5%, the same in Z and in X.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="steering"
            label="Bob's state after Alice measures"
            caption="Choose Alice's basis and her result. The arrow is Bob's Bloch vector in the x-z plane, computed from the pair's density matrix. At v = 1 it points exactly at |0⟩, |1⟩, |+⟩ or |−⟩: the BB84 state for that bit and basis. Move the visibility slider down and the arrow shortens to length v, and Bob's error in the same basis rises to (1 − v)/2."
          >
            <E91Steering />
          </Figure>

          <Takeaway>
            Measuring half of Φ+ in basis b with result x leaves the other half
            in the BB84 state for (x, b). With visibility v the sifted error is
            Q = (1 − v)/2.
          </Takeaway>

          <Trap
            claim="Alice's measurement sends Bob's qubit a signal that sets its state."
            truth="Nothing travels. Bob's state averaged over Alice's outcomes is I/2 whatever she does. His conditional state only becomes meaningful once he learns her basis and bit, which comes over the ordinary classical channel."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A source has visibility 0.8. What sifted error rate do Alice and Bob see?"
          answer="Q = (1 − 0.8)/2 = 0.10, or 10%. That is close to BB84's 11% abort threshold from BB84 and Catching an Eavesdropper."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-source') && (
      <Part
        id="part-source"
        index={3}
        eyebrow="An untrusted source"
        title="Eve may build the source; two bases catch her"
        lede="What if Eve built the source? It sits between Alice and Bob, so assume the worst: she made it and chooses what it sends."
      >
        <Split>
        <div>
        <Prose>
          <p>
            In BB84 Alice's laser is in her own lab. In BBM92 the source is
            somewhere on the line between the two labs. So the safe assumption
            is that Eve controls it: she may send any two-qubit state she likes,
            and keep a third system of her own that is correlated with it.
          </p>
          <p>
            Alice and Bob do not need to trust the source. The security proofs
            of BB84 depend only on what Alice and Bob measure, and Bob's side
            cannot tell BBM92 from BB84. If the error rates in both bases are
            low, the state they share must be close to Φ+, whoever made it.
          </p>
          <p>
            A worked example shows why both bases matter. Suppose Eve's source
            flips a coin and sends |00⟩ or |11⟩. She knows every bit in advance,
            because she chose it. In Z the bits always agree, so a check in Z
            alone sees a perfect channel.
          </p>
          <p>
            In X the source fails. Its correlators are E(a, b) = cos a cos b,
            the correlations of a classical coin, so at X (a = b = 90°) E = 0
            and Bob's bit disagrees with Alice's half of the time. Averaged over
            both bases the sifted error is 25%, the same figure an
            intercept-resend attack gives in BB84.
          </p>
          <p>
            Fig. 3 opens on Eve's coin-flip source, |00⟩ or |11⟩: Error in Z
            reads 0.000, Error in X reads 0.500, and S at the CHSH angles is
            1.414. The worked example below is this source. Before you press
            Φ+, guess both bars and S. The figure answers 0.000, 0.000 and
            2.828, Both bases clean. Then press Φ+ at v = 0.9 and see noise
            look different from a fake: 0.050 in both bases, not 0 in one
            and 0.500 in the other.
          </p>
        </Prose>

        <Worked
          title="Catching the classical source"
          question="Eve's source sends |00⟩ or |11⟩ with probability ½ each. Find the sifted error in Z, in X, and on average when half the kept rounds are each basis."
          steps={[
            { do: <>In Z both qubits are |0⟩ or both |1⟩: the bits always agree, so Q<sub>Z</sub> = 0.</>, why: 'The source writes the same bit on both.' },
            { do: <>In X each qubit gives + or − with probability ½, independently, so Q<sub>X</sub> = ½.</>, why: 'E(90°, 90°) = cos 90° cos 90° = 0.' },
            { do: 'Average: (0 + 0.5)/2 = 0.25.', why: 'Half the sifted rounds are X.' },
          ]}
          answer={<p>25% error, far above the 11% threshold, so Alice and Bob abort. A source can fake perfect correlations in one basis, but not in two at once without entanglement.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="source"
            label="What the source sends, and what each basis sees"
            caption="Pick the source. The bars are the sifted error in Z and in X. Φ+ is clean in both. The classical source of |00⟩ or |11⟩ is perfect in Z and wrong half the time in X, so it is caught as soon as X rounds are checked; its S of 1.414 shows it cannot violate CHSH either. A noisy Φ+ at v = 0.9 shows 5% in both."
          >
            <E91Source />
          </Figure>

          <Takeaway>
            In BBM92 the source can be untrusted. Low error in both Z and X
            forces the shared state close to Φ+. A classical source that is
            perfect in Z shows 50% error in X.
          </Takeaway>

          <Trap
            claim="Perfect agreement in one basis proves the pairs are entangled."
            truth="A source that writes the same classical bit on both qubits agrees perfectly in Z. Entanglement shows only in the combination: agreement in Z and in X, which no classical source can produce together."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Eve's source always sends |00⟩. What do Alice and Bob see in Z and in X?"
          answer={<>In Z both always get 0, so Q<sub>Z</sub> = 0 (and the key would be all zeros, which a randomness check also catches). In X the two outcomes are independent fair coins, so Q<sub>X</sub> = ½. Testing X catches it.</>}
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-monogamy') && (
      <Part
        id="part-monogamy"
        index={4}
        eyebrow="Monogamy"
        title="Monogamy: a perfect pair shares with no one"
        lede="If Alice and Bob share strong correlations, how much is left for Eve? Less the stronger theirs are, because entanglement cannot be shared freely."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Let Eve hold a third system C, and let A and B be Alice's and Bob's
            qubits. If A and B together are in the pure state Φ+, the joint state
            of all three must be Φ+ ⊗ ρ<sub>C</sub>: a pure state of AB cannot be
            correlated with anything else. Eve's system then tells her nothing
            about the bits. This is called monogamy of entanglement.
          </p>
          <p>
            Monogamy also holds in a graded form for CHSH. Write S<sub>AB</sub> for the
            CHSH value Alice and Bob would measure and S<sub>AC</sub> for the one Alice and
            Eve would measure with Alice's same two settings. Toner and
            Verstraete proved in 2006 that
          </p>
          <MathText value="S_{AB}^2 + S_{AC}^2 \;\le\; 8" display />
          <p>
            The bound makes the trade-off a number. If Alice and Bob see the
            maximum S<sub>AB</sub> = 2√2, then S<sub>AC</sub>² ≤ 8 − 8 = 0, so S<sub>AC</sub> = 0. If they see
            S<sub>AB</sub> = 2.5, Eve is left with S<sub>AC</sub> ≤ √(8 − 6.25) ≈ 1.32, well inside
            the local limit 2. Any violation between Alice and Bob forces Eve
            below 2.
          </p>
          <p>
            This is the idea behind the next two parts. The CHSH value that
            Alice and Bob measure themselves limits how strongly Eve can be
            correlated with Alice, without any description of the source.
          </p>
          <p>
            Fig. 4 opens at S between A and B = 2.50, where the largest S
            between A and C reads 1.32 and the figure says Eve cannot violate
            with Alice; the worked example below checks that number. Before
            you push the slider all the way right, predict where the dot
            lands. At 2.83 it reads 0.05, and it would reach 0 exactly at
            2√2 = 2.8284. Then pull it down to 1.50: Eve's
            ceiling rises to 2.40, above the dashed line, because without a
            violation between Alice and Bob monogamy promises nothing.
          </p>
        </Prose>

        <Worked
          title={<>What S<sub>AB</sub> = 2.5 leaves for Eve</>}
          question={<>Alice and Bob measure S<sub>AB</sub> = 2.5. What is the largest CHSH value Alice and Eve could reach?</>}
          steps={[
            { do: <>S<sub>AB</sub>² = 6.25.</>, why: 'Square the measured value.' },
            { do: <>S<sub>AC</sub>² ≤ 8 − 6.25 = 1.75.</>, why: 'Toner and Verstraete.' },
            { do: <>S<sub>AC</sub> ≤ √1.75 ≈ 1.32.</>, why: 'Take the square root.' },
          ]}
          answer={<p>At most 1.32, below the local limit 2. Whatever Eve builds, her correlations with Alice cannot violate CHSH. That is how a violation between Alice and Bob limits her.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="monogamy"
            label="The two CHSH values share a budget of 8"
            caption={<>Move the S between A and B slider (Alice and Bob). The dot sits on the quarter circle S<sub>AB</sub>² + S<sub>AC</sub>² = 8, at the largest S between A and C (Alice and Eve). At S<sub>AB</sub> = 2.5 it is 1.32. Past S<sub>AB</sub> = 2 the dot is always below the dashed local limit, and at 2√2 it reaches 0.</>}
          >
            <E91Monogamy />
          </Figure>

          <Takeaway>
            Monogamy: S<sub>AB</sub>² + S<sub>AC</sub>² ≤ 8. S<sub>AB</sub> = 2√2
            forces S<sub>AC</sub> = 0, and any S<sub>AB</sub> above 2 forces
            S<sub>AC</sub> below 2.
          </Takeaway>

          <RealWorld title="Monogamy in entropies">
            The same limit appears in the language of the{' '}
            <LessonLink id="quantum_entropy" /> lesson: a pure AB state has
            S(AB) = 0, so it shares no mutual information with any C. Security
            proofs turn this into a bound on Eve's conditional entropy.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question={<>Alice and Bob measure S<sub>AB</sub> = 2. What does monogamy say about Eve?</>}
          answer={<>S<sub>AC</sub>² ≤ 8 − 4 = 4, so S<sub>AC</sub> ≤ 2. Eve could match Alice and Bob exactly. With no violation there is no guarantee at all, which is why S must exceed 2 before any key can be certified.</>}
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-e91') && (
      <Part
        id="part-e91"
        index={5}
        eyebrow="E91"
        title="The CHSH test as the security check"
        lede="Can the same pairs both make the key and check for an eavesdropper? Artur Ekert proposed in 1991 to do exactly that, by testing Bell's inequality on some of them."
      >
        <Split>
        <div>
        <Prose>
          <p>
            In BBM92 the security check is the error rate in two bases. In
            E91 the check is the CHSH value S. Ekert's 1991 paper gave each
            side three settings. This chapter uses the arrangement of the
            device-independent analyses below: one side has the two CHSH
            settings, the other has those two plus an extra key setting. Here
            the extra setting is Bob's. In Bloch angles:
          </p>
          <ul>
            <li>Alice measures at a0 = 0° or a1 = 90°.</li>
            <li>Bob measures at 0° (his key setting), b0 = 45° or b1 = −45°.</li>
          </ul>
          <p>
            Each side chooses its setting at random and independently for every
            pair. After all pairs are measured, both announce their settings,
            and each round falls into one of three types.
          </p>
          <ul>
            <li>Key round: Alice at 0° and Bob at 0°. For Φ+, E = cos 0 = 1, so the bits agree. These bits become the key, and their error rate is Q.</li>
            <li>Test round: Bob at 45° or −45°, Alice at either angle. These are the four CHSH settings of the <LessonLink id="bell_inequalities" /> lesson. Alice and Bob announce the outcomes of these rounds and compute S.</li>
            <li>Discarded: Alice at 90° and Bob at 0°.</li>
          </ul>
          <p>
            If S is close to 2√2 and Q is small, monogamy limits what Eve can
            know. In practice the choice is biased so that most rounds are key
            rounds and only enough are test rounds to estimate S well.
          </p>
          <p>
            Fig. 5 opens on the key round at v = 1.00: E(0°, 0°) = 1.000, and
            the key error Q reads 0.000. Before you click the Test round in
            row Alice 90°, column Bob −45°, predict the sign of E. The figure
            reads −0.707 and says E enters S with a minus sign. Now move the
            visibility slider to 0.90 and click the key round again: E falls
            to 0.900 and Q rises to 0.050, while every test cell shrinks by
            the same factor.
          </p>
        </Prose>

        <Worked
          title="How the rounds divide"
          question="Alice picks 0° or 90° with probability ½ each, and Bob picks 0°, 45° or −45° with probability ⅓ each. What fraction of rounds is key, test and discarded, and what does a perfect pair give?"
          steps={[
            { do: 'Key: ½ × ⅓ = 1/6 ≈ 16.7%.', why: 'Alice 0° and Bob 0°.' },
            { do: 'Test: Bob at ±45°, probability ⅔, with either Alice setting: 66.7%.', why: 'Four of the six cells.' },
            { do: 'Discarded: ½ × ⅓ = 1/6.', why: 'Alice 90° and Bob 0°.' },
            { do: 'For Φ+: key rounds have Q = 0; test rounds give S = 0.707 + 0.707 + 0.707 + 0.707 = 2.828.', why: 'The last correlator, cos 135°, is subtracted.' },
          ]}
          answer={<p>One round in six makes key at these uniform choices. A real run biases the choice towards 0° on both sides, so most rounds are key rounds and a small random fraction tests S.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="rounds"
            label="Six setting pairs, three jobs"
            caption="Rows are Alice's settings, columns Bob's. Click a cell to see its correlator for a pair of visibility v and what the round is used for. Alice 0° with Bob 0° is the key round, with E = v. The four cells with Bob at ±45° are the CHSH test, each E = ±0.707 v. Alice 90° with Bob 0° has E = 0 and is dropped."
          >
            <E91Rounds />
          </Figure>

          <Takeaway>
            E91: key rounds at Alice 0°, Bob 0°; test rounds at 0°, 90° against
            45°, −45°, which give S. Settings are chosen at random per pair and
            announced only after measuring.
          </Takeaway>

          <Trap
            claim="The test rounds must use different pairs from a different source."
            truth="They use the same source and the same stream of pairs. Which rounds are tests is decided by random setting choices made after the pairs are sent, so the source cannot know which pairs will be checked."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why must the setting choices be random and secret until after the measurement?"
          answer="If the source knew in advance which rounds were key rounds and which were tests, it could send perfect Bell pairs for the tests and classical bits it knows for the key. Random, late choices force it to treat every pair the same way."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-di-rate') && (
      <Part
        id="part-di-rate"
        index={6}
        eyebrow="Device independence"
        title="A key rate from S and Q alone"
        lede="What can you prove about a key if you trust nothing inside the measuring boxes? Treat them as black boxes, and the key rate depends on two observed numbers, S and Q."
      >
        <Split>
        <div>
        <Prose>
          <p>
            BB84 and BBM92 assume the devices do what their makers say: a qubit
            measured in Z or in X, nothing more. A device could fail that
            assumption, for example by leaking a hidden dimension of the photon
            that Eve can read. Device-independent QKD (DIQKD) drops the
            assumption. Each device is a black box: a setting goes in, ±1 comes
            out, and nothing is assumed about how.
          </p>
          <p>
            What remains is the statistics. Acín, Brunner, Gisin, Massar,
            Pironio and Scarani proved in 2007, with the full proof given by
            Pironio and colleagues in 2009, a bound for collective attacks. In
            a collective attack Eve treats every pair the same way and
            independently of the others. Against such attacks the key rate per
            key round is at least
          </p>
          <MathText value="r \;\ge\; 1 - h(Q) - h\!\left(\frac{1 + \sqrt{(S/2)^2 - 1}}{2}\right)" display />
          <p>
            Here h is the binary entropy from the{' '}
            <LessonLink id="quantum_entropy" /> lesson. The term h(Q) is the
            cost of error correction. The last term bounds what Eve can know
            about Alice's key bit; it depends only on S. At S = 2√2 the square
            root is 1, the term is h(1) = 0, and Eve knows nothing. At S = 2 the
            square root is 0, the term is h(½) = 1, and Eve may know everything.
          </p>
          <p>
            For a Werner pair, S = 2√2 v and Q = (1 − v)/2, so one dial sets
            both. Solving r = 0 numerically gives v ≈ 0.857, which is
            Q ≈ 7.1% and S ≈ 2.42. BB84 with the Shor-Preskill rate 1 − 2h(Q)
            tolerates 11.0%. The lower threshold is the price of assuming less:
            the rate must hold for every device that produces these statistics,
            including ones built by Eve.
          </p>
          <p>
            Fig. 6 opens at v = 0.90: S = 2.546, Q = 5.0%, DI rate 0.225 and
            BB84 rate 0.427, the worked example below. Before you move the
            visibility slider to 0.85, predict which rate hits zero first. The
            figure reads Q = 7.5%, DI rate 0.000 and BB84 rate 0.231: the
            black-box key is gone while BB84 still makes one. Slide on to 0.75
            and BB84 runs out too, at Q = 12.5%.
          </p>
        </Prose>

        <Worked
          title="The DI rate at visibility 0.9"
          question="A Werner pair with v = 0.9. Compute S, Q, the DI rate and the BB84 rate."
          steps={[
            { do: 'S = 2√2 × 0.9 = 2.546 and Q = (1 − 0.9)/2 = 0.05.', why: 'The Werner relations.' },
            { do: 'h(0.05) = 0.286.', why: 'h(p) = −p log₂ p − (1 − p) log₂(1 − p).' },
            { do: '(S/2)² − 1 = 0.620, √0.620 = 0.787, (1 + 0.787)/2 = 0.894, h(0.894) = 0.489.', why: 'The term that bounds Eve.' },
            { do: 'r = 1 − 0.286 − 0.489 = 0.225.', why: 'Subtract both.' },
            { do: 'BB84: 1 − 2 × 0.286 = 0.427.', why: 'The Shor-Preskill rate.' },
          ]}
          answer={<p>The DI rate is 0.225 bits per key round, about half of BB84's 0.427 at the same error rate. Both are positive, but the DI rate is closer to zero.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="rate"
            label="Device-independent rate against BB84"
            caption="Move the visibility slider for a Werner pair. Both curves are plotted against the error Q = (1 − v)/2. The solid curve is the DI rate from S = 2√2 v and Q; the dashed curve is BB84's 1 − 2h(Q). The DI rate reaches 0 at Q = 7.1%, BB84's at 11.0%. At v = 0.9 the rates are 0.225 and 0.427."
          >
            <E91Rate />
          </Figure>

          <Takeaway>
            DIQKD: r ≥ 1 − h(Q) − h((1 + √((S/2)² − 1))/2), with no model of the
            devices. For Werner noise it reaches 0 at Q ≈ 7.1%, against 11.0% for
            BB84.
          </Takeaway>

          <Trap
            claim="A device-independent protocol needs no assumptions at all."
            truth="It still assumes quantum mechanics, private labs that leak nothing out, trusted random setting choices, and an authenticated classical channel. What it drops is any model of how the devices measure."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Alice and Bob see S = 2 and Q = 0. What does the DI rate give, and why?"
          answer="The Eve term is h((1 + 0)/2) = h(½) = 1, so r = 1 − 0 − 1 = 0. Perfect agreement in the key rounds is not enough: without a violation a list of pre-agreed answers, which Eve could know, explains everything."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-di-loopholes') && (
      <Part
        id="part-di-loopholes"
        index={7}
        eyebrow="What it costs"
        title="Detectors must click more than 92% of the time"
        lede="What happens to the black-box key when a detector misses? Every round has to count, including those where a detector stayed silent."
      >
        <Split>
        <div>
        <Prose>
          <p>
            A device-independent proof cannot throw away the rounds where a
            detector missed. Doing so opens the detection loophole of the{' '}
            <LessonLink id="bell_inequalities" /> lesson: a box could choose to
            stay silent exactly on the rounds that would spoil the statistics.
            So every round is kept, and a silent detector outputs +1.
          </p>
          <p>
            The locality loophole is handled differently. The 2015 Bell tests
            of Hensen, Giustina, Shalm and their colleagues closed it by
            placing the two sides far apart. A key link instead assumes that
            each lab is sealed and leaks nothing out, an assumption a key
            distribution scheme needs anyway, so the detection loophole is the
            one that remains to be closed in the experiment.
          </p>
          <p>
            Take a perfect Φ+ and detectors that each click with probability η,
            the detector efficiency. The Bell lesson found the CHSH value
          </p>
          <MathText value="S(\eta) \;=\; 2\sqrt 2\,\eta^2 + 2(1 - \eta)^2" display />
          <p>
            The key rounds suffer too. When both click, the bits agree. When
            both are silent, both output +1 and agree. When only one clicks,
            its bit is a fair coin against a fixed +1, wrong half the time.
            That gives
          </p>
          <MathText value="Q(\eta) \;=\; \tfrac12 \cdot 2\eta(1 - \eta) \;=\; \eta(1 - \eta)" display />
          <p>
            Put both into the DI rate and solve r = 0 numerically: the rate is
            zero below η ≈ 0.923. The violation itself survives down to 0.828,
            so between the two the test violates and still certifies no key.
            Better analyses lower this threshold somewhat, but every
            device-independent scheme needs detectors far better than BB84
            does.
          </p>
          <p>
            For this reason the first DIQKD experiments used atoms, whose state
            can be read out nearly perfectly, not photons. In 2022 Nadlinger
            and colleagues (Nature) distributed a key between two trapped ions
            about 2 m apart, and Zhang and colleagues (Nature) showed that two neutral atoms in
            labs 400 m apart can supply one. In both,
            each atom emits a photon entangled with it, and the two photons
            meet at a middle station that heralds an entangled pair of atoms.
            Pairs arrive slowly: the ion experiment made 95,628 key bits in
            about eight hours, and the atom experiment reported a positive rate
            only in the limit of many rounds. These links are far slower than a
            fibre BB84 system. They show that the method works, not that it is
            ready for use.
          </p>
          <p>
            Fig. 7 opens at η = 0.950: S = 2.558, Q = 4.7%, DI rate 0.251,
            Violates and gives key. Before you move the Detector η slider to
            0.920, predict whether the pair still violates and whether it
            still gives key. The figure reads S = 2.407, DI rate 0.000,
            Violates, but no key. Step up to 0.930 and the rate comes back at
            0.059; step down to 0.825 and S = 1.986 reads No violation.
          </p>
        </Prose>

        <Worked
          title="Detectors at 95% and at 90%"
          question="A perfect Φ+ with both detectors at η = 0.95, then at 0.90. Find S, Q and the DI rate."
          steps={[
            { do: 'η = 0.95: S = 2.828 × 0.9025 + 2 × 0.0025 = 2.558; Q = 0.95 × 0.05 = 0.0475.', why: 'The two formulas above.' },
            { do: 'h(0.0475) = 0.2757 and the Eve term is h(0.899) = 0.4735, so r = 1 − 0.2757 − 0.4735 = 0.251.', why: 'The DI rate.' },
            { do: 'η = 0.90: S = 2.311 and Q = 0.09.', why: 'Same formulas.' },
            { do: 'h(0.09) = 0.436 and the Eve term is 0.742, so r = 1 − 0.436 − 0.742 = −0.18: no key.', why: 'Eve\'s term grows as S falls.' },
          ]}
          answer={<p>At 95% the rate is 0.251 bits per key round. At 90% the pair still violates CHSH with S = 2.311, but the simple DI rate is zero: the threshold is η ≈ 0.923.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="detectors"
            label="Detector efficiency and the DI rate"
            caption="Move the Detector η slider for a perfect pair; a silent detector answers +1. The curve is the DI rate from S = 2√2 η² + 2(1 − η)² and Q = η(1 − η). The shaded band runs from 0.828, where S passes 2, to 0.923, where the rate passes 0: in the band the test violates but gives no key. At 0.95 the rate is 0.251."
          >
            <E91Detectors />
          </Figure>

          <Takeaway>
            With silent detectors counted as +1, S = 2√2 η² + 2(1 − η)² and
            Q = η(1 − η). The simple DI rate needs η above about 0.923, higher
            than the 0.828 a bare violation needs.
          </Takeaway>

          <RealWorld title="The 2022 experiments">
            Nadlinger et al. (trapped ions, about 2 m) and Zhang et al. (neutral
            atoms, 400 m) were the first DIQKD demonstrations. Both relied on
            near-perfect atomic readout, which is what closes the detection
            loophole in a way photon detectors find hard.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why can a DIQKD experiment not simply discard the rounds where a detector failed?"
          answer="The devices are not trusted, so a box could fail on purpose on the rounds that would have revealed Eve. Keeping those rounds, as +1, removes that freedom but costs S and Q, which is why detector efficiency sets the threshold."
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
        lede="Seven claims, each next to the formula or the figure that supports it."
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
            BBM92 is BB84 with the preparation moved into an untrusted source.
            E91 makes the CHSH value the security check, and with S and Q alone
            it certifies a key from black boxes, at the cost of a 7.1% error
            threshold and detectors above about 92%.
          </Takeaway>

          <SelfCheck
            question="In one sentence: what does device independence remove from the trust list, and what does it cost?"
            answer="It removes any model of how the measuring devices work; the cost is a lower noise tolerance (7.1% instead of 11% for Werner noise) and detectors efficient enough to count every round."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below sets the visibility, the detector efficiency and the CHSH angles, then plays batches of E91 rounds and estimates S and Q from the counts. The next lesson, <LessonLink id="more_qkd_protocols" />, covers three more prepare-and-measure protocols, and <LessonLink id="qkd_in_practice" /> then turns sifted bits into a finished key.</>}
        settled={[
          'Run BBM92 and show it gives BB84\'s statistics.',
          'Compute Bob\'s conditional state and Q = (1 − v)/2.',
          'Catch a classical source by testing both bases.',
          <>Use S<sub>AB</sub>² + S<sub>AC</sub>² ≤ 8 to bound Eve.</>,
          'Compute the DI rate from S and Q, and its 7.1% and 92.3% thresholds.',
        ]}
        deferred={[
          {
            k: 'Finite keys',
            v: 'The rates here assume infinitely many rounds. With a finite number S and Q are only estimates, and the rate must allow for their statistical error.',
          },
          {
            k: 'Measurement-device-independent QKD',
            v: 'A middle ground proposed by Lo, Curty and Qi in 2012: the detectors may be untrusted, but the sources are trusted. It removes the attacks on detectors with ordinary photon equipment.',
          },
          {
            k: 'Certified randomness',
            v: <>The same S that bounds Eve's knowledge of a key also certifies that outcomes are random. The <LessonLink id="bell_inequalities" /> lesson ends on that idea.</>,
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
