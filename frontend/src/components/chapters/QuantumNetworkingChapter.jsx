import MathText from '../MathText.jsx'
import SectionRail from '../SectionRail.jsx'
import {
  ChapterRoot,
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
  Row,
} from './Chapter.jsx'
import { chapterPagesFor, partIdsOnPage } from './chapterPages.js'
import NetLoss from './figures/NetLoss.jsx'
import NetRepeater from './figures/NetRepeater.jsx'
import NetFidelity from './figures/NetFidelity.jsx'
import NetKeyRate from './figures/NetKeyRate.jsx'
import NetStages from './figures/NetStages.jsx'
import NetClaimsTable from './figures/NetClaimsTable.jsx'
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
  { k: 'Assumes', v: 'The Teleportation chapter\'s protocol and its entanglement swapping, and the idea of fidelity as a single number' },
  { k: 'Reading', v: 'Six short parts, about 45 minutes, plus the lab' },
  { k: 'Figures', v: '6, every number computed from the channel up' },
  { k: 'Ends with', v: 'A guided lab and this course\'s open research questions' },
]

export default function QuantumNetworkingChapter({ page = 0 }) {
  const pages = chapterPagesFor('quantum_networking')
  const current = pages[Math.min(Math.max(page, 0), pages.length - 1)]
  const onPage = partIdsOnPage(current)
  const show = (id) => onPage.has(id)
  const isFirstPage = current === pages[0]
  const isLastPage = current === pages[pages.length - 1]

  const rail = [
    { id: isFirstPage ? 'chapter-open' : 'chapter-page-open', label: isFirstPage ? 'Open' : 'Start' },
    ...current.parts,
    ...(isLastPage
      ? [{ id: 'simulation', label: 'Lab' }, { id: 'open-questions', label: 'Open questions' }]
      : []),
  ]

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && (
        <header className="chapter-page-open" id="chapter-page-open">
          <p className="chapter-page-open-eyebrow">
            Quantum Networking · Page {pages.indexOf(current) + 1} of {pages.length}
          </p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Research · Chapter 6"
        title="Quantum Networking"
        lede="Send a photon down a thousand kilometres of the best fibre ever made, from a source firing ten billion times a second, and one arrives every three hundred years. A classical link fixes this with an amplifier. No-cloning forbids the amplifier. This chapter is what is done instead, and what it costs."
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
        title="You cannot amplify a qubit, and the fibre does not care"
        lede="Every classical long distance link in the world is built on one repair: read the fading signal and send out a fresh strong copy. This chapter opens by computing what happens when that repair is unavailable."
      >
        <Prose>
          <p>
            Start with the channel. Light in an optical fibre is absorbed and
            scattered as it travels, and the loss is quoted in decibels per
            kilometre. The best silica fibre at the telecom wavelength of 1550
            nanometres loses about 0.2 dB per kilometre. Decibels are
            logarithmic, so a loss that is linear in distance means a
            transmission that is exponential in it:
          </p>
          <MathText value="\eta(L) \;=\; 10^{-\alpha L / 10}, \qquad \alpha = 0.2\ \text{dB/km}" display />
          <p>
            Put a number in. Over 100 kilometres about one photon in a hundred
            arrives. Over 500 kilometres it is one in ten billion. Over a
            thousand kilometres it is one in 10^20, and a source firing ten
            billion times a second delivers one photon every three hundred
            years.
          </p>
          <p>
            A classical fibre link has exactly the same physics and does not
            care, because every eighty kilometres or so there is an amplifier.
            It receives a weakened pulse, measures it, and emits a fresh strong
            one. The loss never accumulates past one span.
          </p>
          <p>
            That repair is not available here, and the reason is the first thing
            this course taught about quantum information. Amplifying means
            making a copy, and the no-cloning theorem forbids copying an unknown
            state. This is not an engineering gap that a better amplifier
            closes. It is a theorem, and it means the loss in the figure below
            runs from one end of the link to the other with nothing interrupting
            it.
          </p>
        </Prose>

        <Figure
          id="loss"
          label="Photons arriving, against distance"
          wide
          caption="A ten gigahertz source into fibre, with the detector's own dark count rate drawn as a floor. Drag out past the dashed line, then switch to the best fibre ever drawn and watch how little it moves."
        >
          <NetLoss />
        </Figure>

        <Worked
          title="Why a better fibre does not rescue this"
          question="Ultra-low-loss fibre reaches 0.14 dB/km against the standard 0.2. Over 1000 km, how much does that buy?"
          steps={[
            { do: 'Compute both losses. 0.2 dB/km over 1000 km is 200 dB; 0.14 dB/km is 140 dB.', why: 'Loss in decibels is just the coefficient times the length, which is the only easy step in this calculation.' },
            { do: 'Convert both to a surviving fraction. 200 dB is 10^-20 and 140 dB is 10^-14.', why: 'A million times more photons arrive through the better fibre, which sounds like it should settle the question.' },
            { do: 'Turn both into a waiting time at ten billion attempts per second. The first is one photon every three hundred years. The second is one every three hundred seconds.', why: 'Five minutes per photon is still unusable for anything, and this is the best fibre that has ever been manufactured, over a distance people actually want.' },
          ]}
          answer={<p>A factor of a million, and it does not matter. The improvement is a constant and the thing beating it is an exponent, so every gain of that kind is spent by adding a couple of hundred kilometres. This is the shape of the whole field: no amount of making the channel better fixes a channel whose cost is exponential in the quantity you want to increase. Something structural has to change, and part two is the structural change.</p>}
        />

        <Row>
        <Takeaway>
          Loss in fibre is exponential in distance, and no-cloning removes the
          one repair that classical networks use against it. Every technique in
          this chapter exists because of that one sentence.
        </Takeaway>

        <Trap
          claim="If the loss is the problem, send more photons."
          truth="The figure has a second line for this reason. A detector clicks occasionally with nothing in front of it, and once the arrival rate falls below that dark count rate the clicks are mostly the detector talking to itself. Running for longer does not help, because the noise accumulates at the same rate as the signal. On telecom fibre that wall is computed to be 400 km, and repeaterless experiments in the literature stop close to there."
        />
        </Row>

        <SelfCheck
          question="A classical amplifier and a quantum repeater are both placed every 100 km along a link. Why is only one of them a hard problem?"
          answer="The amplifier is allowed to look. It measures the incoming pulse, learns what it was, and emits a fresh copy, and nothing forbids any of those steps for classical information. A quantum repeater may not measure the state it is relaying, because measuring destroys it and copying it is impossible. So it cannot work by receive and retransmit at all. It has to work by a completely different route, which is to distribute entanglement over each short span and then join the spans without any node learning what is being sent."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-repeater') && (
      <Part
        id="part-repeater"
        index={2}
        eyebrow="The structural change"
        title="Cut the link into pieces, and the exponent goes with it"
        lede="A repeater cannot copy the signal, so it does something else: it produces entanglement over one short span, waits for its neighbour to do the same, and joins them. The mechanism is the teleportation chapter's swap. What is new here is the price."
      >
        <Split>
        <Prose>
          <p>
            The teleportation chapter already built the join. Teleport one half
            of an entangled pair using another entangled pair, and the two
            outer qubits end up entangled with each other despite never having
            met. That is entanglement swapping, and a repeater is that
            operation applied along a chain.
          </p>
          <p>
            The reason it helps is the exponent. Cut a link of length L into N
            segments and each one is L/N long, so each one transmits
            <MathText value="10^{-\alpha L / 10N}" />. Cutting 1000 kilometres
            into eight pieces takes the surviving fraction of one span from
            10^-20 to about 3 in a thousand, which is the difference between
            impossible and routine.
          </p>
          <p>
            Three things then cost something. Each segment has to be told
            whether its attempt worked, and that message travels at the speed of
            light in fibre, so one attempt round takes L/(Nc) seconds. All N
            segments have to be holding a pair at the same moment, so the chain
            waits for the slowest, which multiplies the expected wait by the
            harmonic number of N. And the N-1 swaps each have to succeed.
          </p>
          <p>
            That last term is the one that bites. A Bell measurement built from
            beam splitters and detectors can distinguish only two of the four
            outcomes, so it succeeds at best half the time, and the chain needs
            N-1 of them in a row.
          </p>
        </Prose>

        <Figure
          id="repeater"
          label="Segments against end to end rate"
          caption="The same distance cut into different numbers of pieces. With a perfect swap, more is always better. Switch to a realistic Bell measurement and a maximum appears."
        >
          <NetRepeater />
        </Figure>
        </Split>

        <RealWorld title="What a repeater needs that a fibre does not">
          <p>
            Read the attempt time in the figure's note again, because it is the
            whole engineering problem. A segment that has succeeded must hold
            its half of the pair while its neighbour keeps trying, and the
            neighbour's attempts are paced by a classical message crossing the
            span. For 125 kilometre segments that is about six hundred
            microseconds per attempt, and a segment may need hundreds of
            attempts. So the memory has to keep a qubit coherent for a
            substantial fraction of a second, at a wavelength a fibre carries,
            with a swap operation available on it. That combination is the
            reason quantum repeaters are demonstrated across laboratories and
            not between cities. The fibre has been ready for decades.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          Repeaters turn an exponential cost into a polynomial one, which is an
          enormous improvement and is not the same as making it easy. With a
          realistic swap the rate has a maximum, so there is a best number of
          segments and cutting the link further makes it worse.
        </Takeaway>

        <Trap
          claim="Entanglement is instantaneous, so a repeater chain has no latency."
          truth="Every step of this needs a classical message. Heralding says whether a segment succeeded, the swap outcome has to be sent to the far end before the correction can be applied, and both travel no faster than light. In this chapter that shows up as arithmetic rather than as philosophy: the classical round trip is what sets the attempt rate, and therefore it sets the entanglement rate of the whole chain."
        />
        </Row>

        <SelfCheck
          question="With a swap that succeeds half the time, the best chain over 1000 km is about eight segments. Why not sixteen, when sixteen segments transmit so much better per span?"
          answer="Because the swap term overtakes the transmission term. Going from eight segments to sixteen improves each span's transmission by a large factor, and it also adds eight more swaps, each contributing another factor of one half, which is a factor of 256 against. Below the optimum the transmission gain is the bigger of the two and above it the swap loss is, so the rate rises and then falls. That crossing point moves with the swap probability, which is why making the Bell measurement more reliable is worth more than adding nodes."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-fidelity') && (
      <Part
        id="part-fidelity"
        index={3}
        eyebrow="The second budget"
        title="Every swap makes the pair worse, and repairing it costs pairs"
        lede="The previous part counted pairs and said nothing about whether they were any good. They are not. Joining two imperfect pairs gives a pair worse than either, and the only way back is to spend several pairs to make one."
      >
        <Prose>
          <p>
            A real entangled pair is not a Bell state. It is a Bell state mixed
            with noise, and the fraction of it that is the state you wanted is
            called the fidelity, written F. A perfect pair has F = 1 and a
            completely useless one has F = 1/4, which is what you get by
            guessing.
          </p>
          <p>
            Swapping two such pairs gives another one, and the arithmetic is
            closed form:
          </p>
          <MathText value="F \;=\; F_1 F_2 \;+\; \frac{(1 - F_1)(1 - F_2)}{3}" display />
          <p>
            Check the ends of it. Two perfect pairs give a perfect pair, and two
            useless ones give a useless one. Everything in between loses ground,
            and it loses it every time, so a chain of thirty two segments has
            swapped five times over and arrives far below where it started.
          </p>
          <p>
            Purification runs the other way. Take two pairs, apply a CNOT at
            each end, measure one of them at each end, and compare the two
            results over the classical channel. If they agree, keep the
            surviving pair, which is now better than either input. If they
            disagree, throw it away. Two pairs consumed, one produced, and only
            sometimes.
          </p>
          <p>
            The protocol has a fixed point at exactly F = 1/2. Above it every
            round improves the pair. Below it every round makes it worse, so a
            link that arrives too noisy cannot be rescued at the far end at all.
          </p>
        </Prose>

        <Figure
          id="fidelity"
          label="Fidelity through a chain, and the cost of getting it back"
          wide
          caption="Set the quality of a single fresh segment, choose how many are swapped together, and read what arrives. The table underneath is what purification charges to repair it."
        >
          <NetFidelity />
        </Figure>

        <Row cols={2}>
        <Takeaway>
          Rate and fidelity are one budget, not two. A chain that produces a
          pair every second, feeding purification that consumes tens of raw
          pairs for every clean one, delivers a usable pair every tens of
          seconds. Every improvement in one is paid for out of the other.
        </Takeaway>

        <Trap
          claim="Purification can clean up any link, given enough attempts."
          truth="Only above F = 1/2, and that threshold is a property of the protocol rather than of patience. Below it the recursion runs the other way and every round moves the pair further from where you want it. There is a second line worth holding on to as well: teleportation only beats every classical strategy above F = 2/3, the number the teleportation chapter derived. A pair between one half and two thirds can be improved and is not yet worth using."
        />
        </Row>

        <SelfCheck
          question="A segment produces pairs at F = 0.95, which sounds excellent. Is a chain of eight such segments usable? What about sixteen?"
          answer="Eight barely, sixteen not at all. Set the figure to 0.95 and read it off: eight segments arrive at 0.682, which is just past the classical bound of two thirds, so the chain is usable and has almost nothing to spare. Sixteen segments arrive at 0.499, which is below the purification threshold of one half, so it is not merely unusable but unrepairable. No number of rounds at the far end brings it back, because below the threshold every round moves it further away. This is why a repeater architecture interleaves purification with swapping instead of swapping all the way and repairing at the end: keeping fidelity high along the chain is not an optimisation, it is the difference between a link that can be fixed and one that cannot."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-qkd') && (
      <Part
        id="part-qkd"
        index={4}
        eyebrow="What already works"
        title="Key distribution, and the ceiling above it"
        lede="One application of all this is deployed, commercial and genuinely useful. Looking at where its rate collapses, and at the bound sitting above it, explains the rest of the chapter better than any argument."
      >
        <Prose>
          <p>
            Quantum key distribution does not send a message. It lets two
            parties agree on a shared random key, in such a way that any
            eavesdropper listening in disturbs what is sent and shows up as
            errors. They then measure their error rate and decide whether to
            keep the key.
          </p>
          <p>
            That decision has a number attached. Of every bit they share, h(Q)
            has to be spent correcting errors, and another h(Q) has to be
            sacrificed to privacy amplification, because every error observed
            must be attributed to an eavesdropper who might have learned
            something. What is left is secret:
          </p>
          <MathText value="r \;=\; 1 - 2h(Q), \qquad h(Q) = -Q\log_2 Q - (1-Q)\log_2(1-Q)" display />
          <p>
            That reaches zero at about Q = 0.11. It is not a hardware limit. It
            is the point where an eavesdropper could hold as much information
            about the key as the receiver does, so there is nothing left to
            extract.
          </p>
          <p>
            Where does the error rate come from? Two places. Real photons land
            in the wrong detector a fixed fraction of the time from
            misalignment, which does not change with distance. Dark counts
            arrive with no photon at all and are right only half the time,
            which takes over once the signal has faded. The first term sets a
            floor near the source and the second runs away past 250 kilometres.
          </p>
        </Prose>

        <Figure
          id="keyrate"
          label="Secret key rate, and the bound no repeaterless link passes"
          wide
          caption="The lower curve is what a real link delivers, collapsing near 320 km as the error rate crosses 11 percent. The upper curve is the secret key capacity of the channel itself."
        >
          <NetKeyRate />
        </Figure>

        <RealWorld title="What the upper curve is a statement about">
          <p>
            The repeaterless bound is not a limit on this apparatus. It is the
            secret key capacity of a lossy channel, which means no source, no
            detector and no post-processing scheme gets past it while the link
            is one channel end to end. That is a much stronger claim than a
            benchmark, and it is the reason the field takes repeaters seriously
            rather than waiting for better components. The only way over that
            curve is to stop using one channel, which is part two. Experiments
            that beat it, using a twin-field protocol with an intermediate
            measuring station, are the first genuine steps past the boundary
            this figure draws.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          Key distribution works today, over a few hundred kilometres, and stops
          where the dark counts catch the signal. Its ceiling is a property of
          the channel rather than of the equipment, which is what makes the
          repeater the only real answer rather than one option among several.
        </Takeaway>

        <Trap
          claim="Quantum key distribution makes communication unbreakable."
          truth="It makes the key exchange secure against an adversary limited only by physics, on the assumption that the equipment behaves as modelled. Real attacks target that assumption rather than the physics, by blinding detectors with bright light or exploiting an imperfect source. And it secures only the key exchange. The message is still encrypted with a classical cipher, the endpoints are still ordinary computers, and the operator of a trusted-node network still holds the key in the clear."
        />
        </Row>

        <SelfCheck
          question="A vendor reports a link at 400 km with a secret key rate of a few bits per second. What would you check?"
          answer="Whether the intermediate node is trusted, and what the error rate is. This model puts the one-way BB84 limit near 320 km, so a plain point to point link at 400 km with a positive key rate is either using a better detector than the one modelled here, which moves the wall, or it is a trusted-node relay of two shorter links, which is a different security claim entirely. The second is common and legitimate and is the first rung of the next part's table. It is worth knowing which one is on offer, because in a trusted-node network the operator can read the key."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-stages') && (
      <Part
        id="part-stages"
        index={5}
        eyebrow="What is actually built"
        title="A quantum internet is six things, and two of them exist"
        lede="Long distance quantum networks are announced regularly and they are real. Reading which rung they sit on is what makes the announcements interpretable, and there is a standard ladder for exactly that."
      >
        <Prose>
          <p>
            The useful way to order this field is by capability rather than by
            hardware, because a stage defined by what it can do can be tested
            against a demonstration without arguing about qubit counts. Wehner,
            Elkouss and Hanson's stages do that, and each rung is defined by
            something the rung below cannot do at all.
          </p>
          <p>
            The bottom rung is a trusted repeater network. There is no
            entanglement between the end points. Each link runs its own key
            exchange and the intermediate nodes relay by combining keys, which
            works over any distance and means every node can read the key. Most
            deployed long distance quantum networks are this, including the
            headline continental links.
          </p>
          <p>
            The boundary in the table is one requirement. Everything on the
            bottom two rungs needs no quantum memory at all, which is exactly
            why it is deployable now and exactly why it stops at a few hundred
            kilometres. Everything above needs a memory holding entanglement
            for longer than a classical message takes to cross the link, which
            is the repeater from part two.
          </p>
        </Prose>

        <Figure
          id="stages"
          label="Six stages of a quantum internet, and where the line sits"
          wide
          caption="Ordered by what each stage makes possible rather than by hardware. Select a row for what it actually requires. The boundary between demonstrated and not is a single requirement."
        >
          <NetStages />
        </Figure>

        <Row cols={2}>
        <Takeaway>
          A quantum network already spanning thousands of kilometres and a
          quantum internet are different things, and the difference is not
          scale. It is whether the end points share entanglement or whether the
          nodes in between hold the key.
        </Takeaway>

        <Trap
          claim="The hard part of a quantum network is making good photon sources."
          truth="Sources are good and improving steadily. The hard part is memory. A repeater has to hold entanglement while a neighbouring segment keeps trying, which means a coherence time longer than the classical heralding latency, at a wavelength fibre carries, with a swap operation available on the stored qubit. That one requirement is the entire boundary between the rungs that exist and the four that do not."
        />
        </Row>

        <SelfCheck
          question="Why is device independent key distribution on a higher rung than ordinary key distribution, when both produce a key?"
          answer="Because of what the security rests on. Ordinary key distribution assumes the equipment does what the model says, which is the assumption real attacks break. Device independent key distribution rests on a Bell violation measured by the end points themselves: if the correlations cannot be explained by any local description, then no eavesdropper holds a copy, even if the adversary built the hardware. That test requires the end points to actually share entanglement and to measure it, which is why it needs the entanglement distribution rung and ordinary key distribution does not."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-verdict') && (
      <Part
        id="part-verdict"
        index={6}
        eyebrow="The chapter on one page"
        title="What holds about quantum networks, and what only sounds like it should"
        lede="This topic attracts looser language than any other in the course. Here are the sentences, next to what this chapter computed."
      >
        <Figure
          id="claims"
          label="Six claims about quantum networking, and whether they hold"
          wide
          caption="Each row is a sentence a reader might repeat after a short account of the field. Select one for the reason it holds or fails. The panel underneath is the ordinary reference summary."
        >
          <NetClaimsTable />
        </Figure>

        <Row cols={2}>
        <Trap
          claim="A quantum internet will replace the internet."
          truth="Nothing in this chapter suggests that and the stage table says why. Quantum channels carry qubits expensively and classical channels carry bits almost for free, so nobody is proposing to move ordinary traffic. A quantum network is a specialised layer running alongside the classical one, for the few tasks that need entanglement between distant parties: key exchange whose security rests on physics, clock synchronisation beyond the classical limit, blind computing on a remote machine, and eventually joining processors. Every one of those still needs the classical internet to complete."
        />

        <Trap
          claim="Once quantum computers can break encryption, quantum networks are what protects us."
          truth="They are one answer and not the practical one. Key distribution needs new hardware, dedicated fibre, and a trusted node every few hundred kilometres, and it protects only the key exchange. Post-quantum cryptography replaces the vulnerable algorithms with classical ones believed hard for quantum computers, runs on the machines already deployed, and has been standardised. The realistic future has post-quantum cryptography everywhere and key distribution where the physical security is worth its cost."
        />
        </Row>

        <Takeaway>
          Fibre loss is exponential in distance and no-cloning removes the
          amplifier, which is why one photon per three hundred years is the
          honest starting point for a thousand kilometre link. Cutting the link
          into segments and swapping turns that exponential into a polynomial,
          and with a realistic Bell measurement there is a best number of
          segments rather than a bigger-is-better rule. Every swap costs
          fidelity, purification buys it back at two pairs per round and only
          above F = 1/2, so rate and quality are one budget. Key distribution is
          what works today, stopping near 320 km where dark counts push the
          error rate past 11 percent, and its ceiling is the capacity of the
          channel itself. What separates the two rungs of a quantum internet
          that exist from the four that do not is a single component: a memory
          that outlasts the speed of light across a segment.
        </Takeaway>

        <SelfCheck
          question="One sentence: what has to arrive for a quantum internet to become real?"
          answer="A quantum memory that holds entanglement for longer than a classical message takes to cross a link segment, at a wavelength fibre carries, with a Bell measurement available on the stored qubit and a fidelity high enough to stay above the purification threshold after swapping. Everything else in this chapter is arithmetic that follows once that component exists, and every rung of the stage table above the second one is waiting on it."
        />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="End of research chapter 6"
        lede="The last lesson of the course. Every open question below is one this chapter's own figures ran into directly."
        settled={[
          'Say why fibre loss cannot be repaired the way a classical link repairs it, and compute what that costs over a real distance.',
          'Turn an exponential distance cost into a polynomial one by cutting the link up, and find the segment count that is actually best.',
          'Name the one component that separates a deployed quantum network from a quantum internet.',
          'Compute how fidelity falls under swapping, and what purification charges to restore it.',
          'Read a secret key rate against the repeaterless bound, and say what kind of statement that bound is.',
        ]}
        deferred={[
          {
            k: 'Quantum memories',
            v: 'Everything above the second rung of the stage table waits on one component: a memory that outlives the classical latency of a link segment, at a fibre wavelength, with a swap available on it. No platform has all four properties at once yet.',
          },
          {
            k: 'A deterministic Bell measurement',
            v: 'Linear optics caps the swap at one half, which is what puts a maximum in the repeater figure. A deterministic swap removes the maximum entirely, and how to build one at scale is open.',
          },
          {
            k: 'Purification that is affordable',
            v: 'This chapter charges twenty two raw pairs for four rounds. Real architectures have to interleave purification with swapping to keep that number down, and the best schedule for doing so is an active question.',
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
