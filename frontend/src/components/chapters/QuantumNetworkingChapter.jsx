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
import NetLoss from './figures/NetLoss.jsx'
import NetRepeater from './figures/NetRepeater.jsx'
import NetFidelity from './figures/NetFidelity.jsx'
import NetKeyRate from './figures/NetKeyRate.jsx'
import NetStages from './figures/NetStages.jsx'
import NetClaimsTable from './figures/NetClaimsTable.jsx'
import ProtocolRecap from './figures/ProtocolRecap.jsx'
import './chapters.css'

/**
 * Quantum Networking, the research track's sixth hand-built chapter and the
 * last lesson in the course.
 *
 * The teleportation chapter already taught the mechanism this one needs. It
 * moved a state nobody could look at, and its swapping part showed how
 * teleporting half of a pair entangles two strangers. It stopped there,
 * correctly, because it was a chapter about a protocol. This one asks the
 * question a network has to answer instead: what does any of that cost over
 * three hundred kilometres of real fibre?
 *
 * The answer is one number, computed in the first figure, and the whole
 * chapter is organised around it. A ten gigahertz source at one end of a
 * thousand kilometres of the best fibre in the world delivers one photon every
 * three hundred years. A classical link would fix that with an amplifier every
 * eighty kilometres. Amplifying means reading a weak signal and emitting a
 * fresh copy of it, and no-cloning forbids the copy, so that repair is not
 * available. Everything after part one is a way around that single fact:
 *
 *  - Cut the link into segments and swap, which turns the exponential into a
 *    polynomial. The figure grows an optimum as soon as the Bell measurement
 *    is realistic, because every extra segment buys a shorter exponent and
 *    pays another factor of the swap probability.
 *  - Swapping degrades fidelity, so purification buys it back, at two pairs a
 *    round and only above F = 1/2. Rate and fidelity are one budget, not two.
 *  - Key distribution is what works today, and its ceiling is the
 *    repeaterless bound, which is a property of the channel and not of the
 *    apparatus. That ceiling is what sends the reader back to the repeater.
 *  - The stage table then says plainly which rungs exist, which settles the
 *    argument about what "already deployed" means.
 *
 * Every number is computed. The dark count crossing lands at 400 km and the
 * key distribution range at 320 km, both without either being written down
 * anywhere in the module, and both where the experimental records sit. That
 * agreement is the chapter's check on itself.
 *
 * See figures/quantumNetworking.js and figures/quantumNetworking.test.js.
 *
 * Voice: as the rest of the course. Short sentences, plain words, no em
 * dashes anywhere a reader sees.
 */

const FIGURES = ['loss', 'repeater', 'fidelity', 'keyrate', 'stages', 'claims']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="quantum_teleportation" />, the lesson before this one: the protocol, entanglement swapping, no-cloning, and fidelity as a single number with two thirds as the classical bar. <LessonLink id="entanglement" /> for Bell pairs</> },
  { k: 'Figures', v: '6, every number computed from the channel up' },
  { k: 'Practice', v: 'One worked example, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and this course\'s open research questions' },
]

/* The closing recap: one row per claim, with the part that argued it. The
   misconceptions stay where they were corrected, as Trap boxes. */
const RECAP = [
  { part: '01', claim: 'A thousand kilometres of fibre passes one photon in 10²⁰.', rests: 'Loss of 0.2 dB per kilometre, and every 10 dB is a factor of ten.' },
  { part: '02', claim: 'A quantum link cannot be amplified.', rests: 'Amplifying is copying, and the no cloning theorem forbids copying an unknown state.' },
  { part: '03', claim: 'Cutting the link into segments turns an exponential cost into a polynomial one, with a best segment count.', rests: 'Shorter segments shrink the loss exponent; each extra swap succeeds only half the time.' },
  { part: '04', claim: 'A repeater needs a memory that outlasts the wait for the slowest segment.', rests: 'Heralds travel at the speed of light, and a segment needs hundreds of attempts.' },
  { part: '05', claim: 'Every swap lowers the fidelity.', rests: 'F1 F2 + (1 − F1)(1 − F2) / 3 is below both inputs.' },
  { part: '06', claim: 'Purification raises fidelity only above F = 1/2, at a cost of pairs.', rests: 'Two pairs in, at most one out, and a fixed point at one half.' },
  { part: '07', claim: 'Key distribution stops near 320 km on telecom fibre.', rests: 'r = 1 − 2h(Q) reaches zero at Q = 0.11, and dark counts push Q there.' },
  { part: '08', claim: 'No direct link beats the repeaterless bound.', rests: 'It is the secret key capacity of the channel, about 1.44 η bits per use.' },
  { part: '09', claim: 'Three of the six stages of a quantum internet have been demonstrated, and two are deployed.', rests: 'Everything above them needs the quantum memory of part 04.' },
]

export default function QuantumNetworkingChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('quantum_networking', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="quantum_networking"
        title="Quantum Networking"
        lede="Send a photon down a thousand kilometres of standard telecom fibre, from a source firing ten billion times a second, and one arrives every three hundred years. A classical link fixes this with an amplifier. No-cloning forbids the amplifier. This chapter is what is done instead, and what it costs."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say why fibre loss cannot be repaired the way a classical link repairs it, and compute what that costs over a real distance.</li>
            <li>Explain how cutting a link into segments turns an exponential cost into a polynomial one, and find the segment count that is actually best.</li>
            <li>Say what a repeater needs that a fibre does not, and why that single requirement is the boundary between what exists and what does not.</li>
            <li>Compute how fidelity falls under swapping and what purification charges to restore it.</li>
            <li>Read a secret key rate against the repeaterless bound, and say what that bound is a statement about.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-loss') && (
      <Part
        id="part-loss"
        index={1}
        eyebrow="The whole problem, in one number"
        title="Fibre loss is exponential in distance"
        lede="How much light survives a long fibre, and what does that leave of one photon sent a thousand kilometres? The fading compounds with distance, and this part computes how fast."
      >
        <Split>
        <div>
        <Prose>
          <p>
            Start with the channel. Light in an optical fibre is absorbed and
            scattered as it travels, and the loss is quoted in decibels per
            kilometre. A decibel figure is ten times the base ten logarithm of
            a power ratio, so every 10 dB of loss is another factor of ten
            lost.
          </p>
          <p>
            Standard silica fibre at the telecom wavelength of 1550 nanometres
            loses about 0.2 dB per kilometre. The loss in decibels grows in a
            straight line with distance, so the fraction of light that survives
            falls exponentially:
          </p>
          <MathText value="\eta(L) = 10^{-\frac{\alpha L}{10}}, \qquad \alpha = 0.2\ \text{dB per km}" display />
          <p>
            Here η is the transmission, the fraction of photons that arrive.
            Put a number in. Over 100 kilometres about one photon in a hundred
            arrives. Over 500 kilometres it is one in ten billion.
          </p>
          <p>
            Over a thousand kilometres it is one in 10<sup>20</sup>. A source
            firing ten billion times a second then delivers one photon every
            three hundred years.
          </p>
          <p>
            Try it in Fig. 1, which opens at 200 km of telecom fibre. Before
            you drag, guess where the dot will drop below the dashed dark count
            line. Then drag the fibre length out. The dot crosses at 400 km, and
            at 1000 km the wait for one photon reads 317 years. Now press
            Ultra-low-loss fibre. The wait falls to 2.78 hours: a million times
            better, and still useless. The worked example below checks that by
            hand.
          </p>
        </Prose>

        <Worked
          title="Why a better fibre does not rescue this"
          question="Ultra-low-loss fibre reaches 0.14 dB/km against the standard 0.2. Over 1000 km, how much does that buy?"
          steps={[
            { do: 'Compute both losses. 0.2 dB/km over 1000 km is 200 dB; 0.14 dB/km is 140 dB.', why: 'Loss in decibels is the coefficient times the length.' },
            { do: 'Convert both to a surviving fraction. 200 dB is 10⁻²⁰ and 140 dB is 10⁻¹⁴.', why: 'Every 10 dB is a factor of ten, so 60 dB less loss means a million times more photons arrive.' },
            { do: 'Turn both into a waiting time at ten billion attempts per second. The first is one photon every three hundred years. The second is one every ten thousand seconds, nearly three hours.', why: 'Nearly three hours per photon is still unusable, and this is the best fibre ever manufactured.' },
          ]}
          answer={<p>A factor of a million, and it does not change the conclusion. The improvement is a constant factor and the loss is an exponent, so the gain is used up by adding about three hundred kilometres of standard fibre. A better channel cannot fix a cost that is exponential in distance. Something structural has to change, and part 03 is that change.</p>}
        />
        </div>

        <Rail>
          <Figure
            id="loss"
            label="Photons arriving, against distance"
            caption="A ten gigahertz source into fibre, with the detector's own dark count rate drawn as a dashed floor. Drag the length past 400 km, where the dot falls below the floor, then press Ultra-low-loss fibre: at 1000 km the wait drops from 317 years to 2.78 hours, which is still hopeless."
          >
            <NetLoss />
          </Figure>

          <Trap
            claim="If the loss is the problem, send more photons."
            truth="A detector clicks occasionally with nothing in front of it. Once the arrival rate falls below that dark count rate, most clicks are noise. Running for longer does not help, because the noise accumulates at the same rate as the signal. On telecom fibre that wall is computed to be 400 km, and point to point experiments stop close to there."
          />

          <Takeaway>
            The fraction of photons that survive a fibre falls exponentially with
            its length. At 0.2 dB per kilometre, a thousand kilometres lets one
            photon in 10²⁰ through.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Over 50 km of 0.2 dB/km fibre, what fraction of photons arrives?"
          answer="One in ten. The loss is 0.2 times 50, which is 10 dB, and 10 dB is one factor of ten. Doubling the distance to 100 km doubles the decibels to 20 and squares the fraction to one in a hundred, which is what exponential means here."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-amplifier') && (
      <Part
        id="part-amplifier"
        index={2}
        eyebrow="The repair that is missing"
        title="A quantum link cannot be amplified"
        lede="Classical fibre loses light at exactly the same rate, and it works over any distance. Why can a quantum link not do the same?"
      >
        <Split lean>
        <Prose>
          <p>
            A classical fibre link has exactly the same physics. It works over
            any distance because every eighty kilometres or so there is an
            amplifier. The amplifier takes in a weakened pulse and sends out a
            strong copy of it. The loss never accumulates past one span.
          </p>
          <p>
            That repair is not available for a qubit. Amplifying means making a
            copy, and the no cloning theorem, proved in <LessonLink id="measurement" />, forbids
            copying an unknown state.
          </p>
          <p>
            This is not an engineering gap that a better amplifier closes. It
            is a theorem. The loss in Fig. 1 therefore runs from one end of a
            quantum link to the other with nothing interrupting it. Before you
            read the card beside this, decide whether an amplifier that never
            looks at the photon could get round the theorem.
          </p>
          <p>
            A quantum repeater has to work a different way. It distributes
            entanglement over each short span of the link, then joins the spans
            together. No node along the way ever learns, or copies, the state
            being sent. The next two parts are how that join works and what it
            costs.
          </p>
        </Prose>

        <Rail>
          <RealWorld title="Why the obvious fix is closed by a theorem">
            <p>
              An amplifier that worked on qubits would also be a cloning machine:
              feed it one copy of a state and take two out. The no cloning
              theorem rules that machine out for every input it does not already
              know, so no future component can supply it.
            </p>
          </RealWorld>

          <Takeaway>
            Loss in fibre is exponential in distance, and no cloning removes the
            one repair that classical networks use against it. Every technique in
            this chapter exists because of that one sentence.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A classical amplifier and a quantum repeater are both placed every 100 km along a link. Why is only one of them a hard problem?"
          answer="The amplifier is allowed to copy. It turns a weak pulse into a strong one carrying the same bits, and nothing forbids copying classical information. A quantum repeater may not copy the state it relays, and it may not measure it either, because measuring destroys it. So it cannot receive and retransmit at all. It has to distribute entanglement over each span and join the spans instead."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-repeater') && (
      <Part
        id="part-repeater"
        index={3}
        eyebrow="The structural change"
        title="Shorter segments shrink the exponent"
        lede="If one long fibre is hopeless, does cutting it into short pieces help, and what does each cut cost? The join is the entanglement swap from Quantum Teleportation. What is new here is the price."
      >
        <Split>
        <Prose>
          <p>
            <LessonLink id="quantum_teleportation" /> already built the join. Teleport one half of an
            entangled pair using another entangled pair, and the two outer
            qubits end up entangled with each other without ever having met.
            That is entanglement swapping. A repeater chain is that operation
            applied at every node along a link.
          </p>
          <p>
            It helps because of the exponent. Cut a link of length L into N
            segments and each one is L/N long, so each one transmits{' '}
            <MathText value="10^{-\frac{\alpha L}{10N}}" />. Cutting 1000
            kilometres into eight pieces takes the surviving fraction of one
            span from 10<sup>−20</sup> to about 3 in a thousand.
          </p>
          <p>
            Three things then cost something. First, each segment has to be
            told whether its attempt worked. That message is called a herald,
            and it travels at the speed of light in fibre, so one attempt round
            takes L/(Nc) seconds, where c is that speed.
          </p>
          <p>
            Second, all N segments have to hold a pair at the same moment, so
            the chain waits for the slowest. That multiplies the expected wait
            by the harmonic number H<sub>N</sub> = 1 + 1/2 + … + 1/N. Third,
            the N − 1 swaps each have to succeed.
          </p>
          <p>
            The third cost is the largest. A Bell measurement built from beam
            splitters and detectors can tell apart only two of the four
            outcomes. It succeeds at best half the time, and the chain needs
            N − 1 of them to succeed together.
          </p>
          <p>
            See the price in Fig. 2. It opens at 1000 km with the linear optics
            swap, and one link end to end gives one pair every 1.6 × 10¹⁰
            years. Before you read the table, guess which number of segments
            wins. The highlighted row is 8, one pair every 68.8 s, and the rows
            on either side are worse. Now press Deterministic swap: the best row
            moves to 64 and the maximum disappears, because no swap can fail.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="repeater"
            label="Segments against end to end rate"
            caption="The same distance cut into different numbers of pieces. The figure opens on the linear optics swap, where the table has a maximum at 8 segments. Press Deterministic swap and more segments are always better."
          >
            <NetRepeater />
          </Figure>

          <Takeaway>
            Repeaters turn an exponential cost into a polynomial one. With a
            realistic swap the rate has a maximum, so there is a best number of
            segments and cutting the link further makes it worse.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="With a swap that succeeds half the time, the best chain over 1000 km is about eight segments. Why not sixteen?"
          answer="Going from eight segments to sixteen improves each span's transmission, and it also adds eight more swaps. Each swap contributes a factor of one half, so eight more cost a factor of 256. Below the optimum the transmission gain is larger, and above it the swap loss is, so the rate rises and then falls. A more reliable Bell measurement moves that optimum, which is why it is worth more than adding nodes."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-memory') && (
      <Part
        id="part-memory"
        index={4}
        eyebrow="The missing component"
        title="What a repeater needs that a fibre does not"
        lede="While one segment waits for its slowest neighbour, where does its half of the pair go? It has to sit in a quantum memory, and that memory is the whole engineering problem."
      >
        <Split lean>
        <Prose>
          <p>
            A segment that has succeeded must hold its half of the pair while
            its neighbour keeps trying. The neighbour's attempts are paced by a
            herald crossing the span, so work out how long one attempt takes.
          </p>
          <p>
            Take the best row of Fig. 2: 8 segments of 125 kilometres. A herald
            crosses 125 kilometres at 2 × 10⁸ metres per second in about six
            hundred microseconds. The Survives column for that row reads
            3.2 × 10⁻³, so a segment needs about three hundred attempts. A
            finished segment therefore waits a substantial fraction of a
            second.
          </p>
          <p>
            The device that holds the qubit is a quantum memory. Its coherence
            time is how long it keeps a stored state before noise erases it. A
            repeater memory needs four things at once: a coherence time longer
            than that wait, a wavelength a fibre carries, a swap operation on
            the stored qubit, and good enough fidelity.
          </p>
          <p>
            That combination is why quantum repeaters are demonstrated across
            laboratories and not between cities. The fibre has been ready for
            decades.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Entanglement is instantaneous, so a repeater chain has no latency."
            truth="Every step needs a classical message. Heralding says whether a segment succeeded, and each swap outcome has to reach the far end before the correction can be applied. Both travel no faster than light. In this chapter that classical round trip sets the attempt rate, and so it sets the entanglement rate of the whole chain."
          />

          <Takeaway>
            A repeater is only as good as its memory. The memory must outlast the
            wait for the slowest segment, and that wait is set by heralds moving
            at the speed of light.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Segments are 125 km long, one attempt round takes about 0.6 ms, and a segment needs about 300 attempts on average. Is a memory with a 10 ms coherence time good enough?"
          answer="No. 300 attempts at 0.6 ms each is about 180 ms, so a finished segment waits roughly eighteen times longer than its memory holds a state. By the time the slowest neighbour succeeds, the stored pair has decayed to noise. This chain needs a coherence time of a substantial fraction of a second."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-fidelity') && (
      <Part
        id="part-fidelity"
        index={5}
        eyebrow="The second budget"
        title="Every swap makes the pair worse"
        lede="Parts 03 and 04 counted pairs. Are the pairs still any good after all that swapping? Joining two imperfect pairs gives a pair worse than either."
      >
        <Split>
        <Prose>
          <p>
            A real entangled pair is not a Bell state. It is a Bell state mixed
            with noise. Its fidelity F is the same kind of overlap{' '}
            <LessonLink id="quantum_teleportation" /> used: how close the pair
            is to the Bell state you wanted, here the fraction of the mixture
            that is that state.
          </p>
          <p>
            A perfect pair has F = 1. A completely useless one has F = 1/4,
            which is what an even mixture of all four Bell states gives. A pair
            whose noise is spread evenly over the other three Bell states is
            called a Werner state, and every pair in this chapter is one.
          </p>
          <p>
            Swapping two Werner pairs gives another Werner pair, and its
            fidelity has a closed form:
          </p>
          <MathText value="F \;=\; F_1 F_2 \;+\; \frac{(1 - F_1)(1 - F_2)}{3}" display />
          <p>
            Check the ends of it. Two perfect pairs give a perfect pair, and two
            useless ones give a useless one. Everything in between loses ground
            at every swap. A chain of thirty two segments has been swapped
            through five levels and arrives far below where it started.
          </p>
          <p>
            Fig. 3 opens with fresh segments at F0 = 0.950 and 8 of them
            swapped together. The fidelity on arrival reads 0.6819. Before you
            press 16, guess whether the pair will still arrive above the
            purification threshold of 0.50. It arrives at 0.4987, just under
            it. One more doubling of the chain takes the pair from repairable
            to beyond repair, which is what part 06 is about.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="fidelity"
            label="Fidelity through a chain, and the cost of getting it back"
            caption="Set the quality of a single fresh segment, choose how many are swapped together, and read the fidelity on arrival. The table underneath is what purification charges to repair it, which part 06 reads."
          >
            <NetFidelity />
          </Figure>

          <Takeaway>
            A swap gives a pair worse than either input, so fidelity falls along
            a chain. Adding segments raises the rate and lowers the fidelity at
            the same time.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Two pairs at F = 0.9 are swapped. What is the fidelity of the pair that comes out?"
          answer="About 0.813. The formula gives 0.9 × 0.9 + (0.1 × 0.1) / 3, which is 0.81 + 0.0033. The gap to a perfect pair grew from 0.1 to about 0.19 in one swap."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-purify') && (
      <Part
        id="part-purify"
        index={6}
        eyebrow="Buying fidelity back"
        title="Purification trades pairs for fidelity"
        lede="If every swap lowers the fidelity, can you raise it again? Only by spending pairs, and only above a threshold that decides which links can be repaired at all."
      >
        <Split lean>
        <Prose>
          <p>
            Purification runs the other way from swapping. Take two pairs and
            apply a CNOT at each end, with the first pair as control and the
            second as target. Measure the second pair at each end and compare
            the two results over the classical channel.
          </p>
          <p>
            If the results agree, keep the first pair, which is now better than
            either input. If they disagree, throw it away. Two pairs are
            consumed, one is produced, and only some of the time.
          </p>
          <p>
            The protocol has a fixed point at exactly F = 1/2. Above it every
            round improves the pair. Below it every round makes the pair worse,
            so a link that arrives too noisy cannot be rescued at the far end
            at all.
          </p>
          <p>
            The table under Fig. 3 prices this. At its opening setting the pair
            arrives at 0.6819, and four rounds bring it to 0.8288 for 63 raw
            pairs. Guess first: does a better starting pair make the repair
            cheaper or dearer? Drag F0 up to 0.990 and the same four rounds cost
            about 21 raw pairs. Either way, four rounds cost tens of raw pairs
            for every clean pair that comes out.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Purification can clean up any link, given enough attempts."
            truth="Only above F = 1/2, and that threshold is a property of the protocol rather than of patience. Below it every round moves the pair further from where you want it. The same line decides teleportation: a pair of fidelity F teleports at (2F + 1)/3, which beats the classical two thirds exactly when F is above one half. Below one half a pair is neither repairable nor worth teleporting through."
          />

          <Takeaway>
            Rate and fidelity are one budget, not two. A chain that produces a
            pair every second, feeding purification that consumes tens of raw
            pairs for every clean one, delivers a usable pair every tens of
            seconds.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A segment produces pairs at F = 0.95. Is a chain of eight such segments usable? What about sixteen?"
          answer="Eight yes, sixteen not at all. Set the fidelity figure in part 05 to 0.95: eight segments arrive at 0.682, which teleports at (2 × 0.682 + 1)/3 = 0.788, comfortably past the classical two thirds. Sixteen arrive at 0.499, just below the purification threshold of one half: it teleports at 0.666, no better than a classical guess, and no number of rounds at the far end can repair it. This is why repeater designs purify between swaps rather than only at the end."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-qkd') && (
      <Part
        id="part-qkd"
        index={7}
        eyebrow="What already works"
        title="Key distribution, and where it collapses"
        lede="One application of all this is already deployed, commercial and useful. Where does its rate collapse, and why does that explain the rest of the chapter?"
      >
        <Split>
        <Prose>
          <p>
            Quantum key distribution does not send a message. It lets two
            parties agree on a shared random key. Any eavesdropper listening in
            disturbs what is sent and shows up as errors. The parties measure
            their error rate Q and then decide whether to keep the key. The
            standard protocol, BB84, sends single photons prepared in one of
            two bases.
          </p>
          <p>
            That decision has a number attached. Here h(Q) is the binary
            entropy, the number of bits per key bit needed to describe errors
            that occur at rate Q. Of every bit shared, h(Q) is spent correcting
            errors.
          </p>
          <p>
            Another h(Q) is spent on privacy amplification, which shortens the
            key by hashing so that whatever an eavesdropper learned is diluted
            away. Every observed error has to be blamed on an eavesdropper, so
            this cost is not optional. What is left is secret:
          </p>
          <MathText value="\begin{aligned} r &= 1 - 2h(Q) \\ h(Q) &= -Q\log_2 Q \\ &\quad - (1-Q)\log_2(1-Q) \end{aligned}" display />
          <p>
            That reaches zero at about Q = 0.11. It is not a hardware limit. It
            is the point where an eavesdropper could hold as much information
            about the key as the receiver does.
          </p>
          <p>
            The errors come from two places. Real photons land in the wrong
            detector a fixed fraction of the time because of misalignment, and
            that does not change with distance. Dark counts arrive with no
            photon at all and are right only half the time, so they take over
            once the signal has faded, past about 250 kilometres.
          </p>
          <p>
            Fig. 4 opens at 200 km, where the error rate reads 1.05% and the
            link makes 4.2 × 10⁴ secret bits per second. Predict the distance
            where the key runs out, then drag the fibre length. At 320 km the
            error rate reads 10.84% and a trickle of key is left. At 325 km it
            has passed 11%, and the verdict says there is no secrecy left in
            the photons that still arrive.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="keyrate"
            label="Secret key rate, and the bound no repeaterless link passes"
            caption="The lower curve is what a real link delivers, collapsing near 320 km as the error rate crosses 11 percent. The upper curve is the secret key capacity of the channel itself, which part 08 explains."
          >
            <NetKeyRate />
          </Figure>
        </Rail>
        </Split>

        <Row>
          <Trap
            claim="Quantum key distribution makes communication unbreakable."
            truth="It secures the key exchange against an adversary limited only by physics, assuming the equipment behaves as modelled. Real attacks target that assumption, for example by blinding detectors with bright light. The message is still encrypted with a classical cipher, the endpoints are still ordinary computers, and in a trusted-node network the operator holds the key in the clear."
          />

          <Takeaway>
            Key distribution works today over a few hundred kilometres. It stops
            where the dark counts catch the signal and the error rate passes 11
            percent.
          </Takeaway>
        </Row>

        <SelfCheck
          question="A vendor reports a link at 400 km with a secret key rate of a few bits per second. What would you check?"
          answer="Whether there is a trusted node in the middle, and what the error rate is. This model puts the BB84 limit near 320 km. A plain point to point link at 400 km either uses a better detector than the one modelled, or it is a trusted-node relay of two shorter links. The second is legitimate but is a different security claim, because the operator can read the key."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-bound') && (
      <Part
        id="part-bound"
        index={8}
        eyebrow="The ceiling"
        title="The repeaterless bound belongs to the channel"
        lede="Is the upper curve in Fig. 4 just what a better machine would deliver? No. It is the most any machine could ever get from one length of fibre."
      >
        <Split lean>
        <Prose>
          <p>
            The upper curve is the secret key capacity of a lossy channel: the
            largest number of secret bits per use of the channel that any
            protocol can extract. For a channel with transmission η it is
          </p>
          <MathText value="-\log_2(1 - \eta) \;\approx\; 1.44\,\eta" display />
          <p>
            The approximation holds once η is small, which it is at any useful
            distance. This is the repeaterless bound of Pirandola, Laurenza,
            Ottaviani and Banchi.
          </p>
          <p>
            Read it off Fig. 4. At 200 km the repeaterless ceiling reads
            1.4 × 10⁶ secret bits per second against 4.2 × 10⁴ delivered, a gap
            of about 35 times. Drag towards 500 km and both fall together,
            the ceiling in a straight line on this log scale.
          </p>
          <p>
            It is not a limit on this apparatus. No source, no detector and no
            post-processing scheme gets past it while the link is one channel
            end to end. That is a much stronger claim than a benchmark, and it
            is why the field takes repeaters seriously rather than waiting for
            better components.
          </p>
          <p>
            The only way over the curve is to stop using one channel, which is
            what the segments of part 03 do. Twin-field experiments put a
            measuring station in the middle of the link, so neither half is the
            whole channel. They are the first real steps past the bound.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Once quantum computers can break encryption, quantum networks are what protects us."
            truth="They are one answer and not the practical one. Key distribution needs new hardware, dedicated fibre and a trusted node every few hundred kilometres, and it protects only the key exchange. Post-quantum cryptography replaces vulnerable algorithms with classical ones believed hard for quantum computers, runs on existing machines, and has been standardised."
          />

          <Takeaway>
            The ceiling on key distribution belongs to the channel, not to the
            equipment. That is what makes the repeater the only real answer
            rather than one option among several.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="At 200 km of 0.2 dB/km fibre the transmission is η = 10⁻⁴. What is the most secret key one channel use can give, and what does a 10 GHz source make of it?"
          answer="About 1.44 × 10⁻⁴ bits per use, from 1.44 η. At ten billion uses a second that is about 1.44 million secret bits per second, the bound the key rate figure draws at 200 km. No direct link at that distance can do better, whatever its detectors."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-stages') && (
      <Part
        id="part-stages"
        index={9}
        eyebrow="What is actually built"
        title="Six stages of a quantum internet"
        lede="Long distance quantum networks are announced regularly, and they are real. Which rung of the stage table does each one sit on? Reading that is what makes the announcements interpretable."
      >
        <Split lean>
        <Prose>
          <p>
            The useful way to order this field is by capability rather than by
            hardware. A stage defined by what it can do can be tested against a
            demonstration without arguing about qubit counts. Wehner, Elkouss
            and Hanson's stages do that, and each rung is defined by something
            the rung below cannot do at all.
          </p>
          <p>
            The bottom rung is a trusted repeater network. There is no
            entanglement between the end points. Each link runs its own key
            exchange, and the intermediate nodes relay by combining keys. That
            works over any distance and means every node can read the key. Most
            deployed long distance quantum networks are this, including the
            headline continental links.
          </p>
          <p>
            The boundary in the table is one requirement, a quantum memory.
            The bottom three rungs need none. Two of them are deployed today,
            and the third, entanglement distribution, has been demonstrated
            between laboratories. Without trusted nodes and without a memory, a
            fibre link stops at a few hundred kilometres. Everything above the
            third rung needs the memory of part 04.
          </p>
          <p>
            Before you look at Fig. 5 below, guess how many of the six rungs
            read yes.
            Then press each stage name for what it requires. The first three
            read yes and the last three read not yet, and the line under the
            table names the memory as the one requirement between them.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="A quantum internet will replace the internet."
            truth="Quantum channels carry qubits expensively and classical channels carry bits almost for free, so nobody proposes moving ordinary traffic. A quantum network is a specialised layer beside the classical one, for tasks that need entanglement between distant parties: key exchange, clock synchronisation, blind computing on a remote machine, and joining processors. Every one still needs the classical internet."
          />

          <Takeaway>
            A quantum network spanning thousands of kilometres and a quantum
            internet are different things, and the difference is not scale. It
            is whether the end points share entanglement or whether the nodes in
            between hold the key.
          </Takeaway>
        </Rail>
        </Split>

        <Figure
          id="stages"
          label="Six stages of a quantum internet, and where the line sits"
          wide
          caption="Ordered by what each stage makes possible rather than by hardware. Select a row for what it actually requires. The boundary between demonstrated and not is a single requirement."
        >
          <NetStages />
        </Figure>

        <SelfCheck
          question="Why is device independent key distribution on a higher rung than ordinary key distribution, when both produce a key?"
          answer="Because of what the security rests on. Ordinary key distribution assumes the equipment does what the model says. Device independent key distribution rests on a Bell violation measured by the end points: if no local description explains the correlations, no eavesdropper holds a copy, even one who built the hardware. That test needs the end points to share entanglement, which is the higher rung."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-verdict') && (
      <Part
        id="part-verdict"
        index={10}
        eyebrow="The chapter on one page"
        title="Six sentences tested, and every claim"
        lede="Which of the sentences people repeat about quantum networks actually hold? In Fig. 6, decide yes or no for each row before you press it for the reason. The table under it lists what this chapter computed and what each result rests on."
      >
        <Figure
          id="claims"
          label="Six claims about quantum networking, and whether they hold"
          wide
          caption="Each row is a sentence a reader might repeat after a short account of the field. Select one for the reason it holds or fails. The panel underneath is the ordinary reference summary."
        >
          <NetClaimsTable />
        </Figure>

        <ProtocolRecap
          caption="The claims of this chapter, in part order."
          rows={RECAP}
        />

        <SelfCheck
          question="One sentence: what has to arrive for a quantum internet to become real?"
          answer="A quantum memory that holds entanglement for longer than a herald takes to cross a link segment, at a wavelength fibre carries, with a Bell measurement on the stored qubit and enough fidelity to stay above the purification threshold after swapping. Every rung of the stage table above the third waits on it."
        />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The last lesson of this course, and the next course opens with <LessonLink id="deutsch_jozsa" />. Every open question below is one this chapter's own figures ran into directly.</>}
        settled={[
          'Say why fibre loss cannot be repaired the way a classical link repairs it, and compute what that costs over a real distance.',
          'Turn an exponential distance cost into a polynomial one by cutting the link up, and find the segment count that is actually best.',
          'Name the one component that separates a deployed quantum network from a quantum internet.',
          'Compute how fidelity falls under swapping, and read what purification charges to restore it from the table in part 05 (the lab leaves purification out).',
          'Read a secret key rate against the repeaterless bound, and say what kind of statement that bound is.',
        ]}
        deferred={[
          {
            k: 'Quantum memories',
            v: 'Everything above the third rung of the stage table waits on one component: a memory that outlives the classical latency of a link segment, at a fibre wavelength, with a swap available on it. No platform has all four properties at once yet.',
          },
          {
            k: 'A deterministic Bell measurement',
            v: 'Linear optics caps the swap at one half, which is what puts a maximum in the repeater figure. A deterministic swap removes the maximum entirely, and how to build one at scale is open.',
          },
          {
            k: 'Purification that is affordable',
            v: 'In the fidelity figure of part 05, four rounds cost 63 raw pairs at its opening setting. Real architectures have to interleave purification with swapping to keep that number down, and the best schedule for doing so is an active question.',
          },
          {
            k: 'What a quantum internet is actually for',
            v: 'Key distribution works and its market is narrow. Clock synchronisation, blind computing and distributed processing are the applications that would justify the higher rungs, and none has yet been demonstrated at a distance where it would matter.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
