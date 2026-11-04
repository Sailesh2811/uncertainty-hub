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
import BcdB92 from './figures/BcdB92.jsx'
import BcdUsd from './figures/BcdUsd.jsx'
import BcdCow from './figures/BcdCow.jsx'
import BcdDps from './figures/BcdDps.jsx'
import BcdRates from './figures/BcdRates.jsx'
import './chapters.css'

/**
 * B92, COW and DPS, a lesson of QTM 11 Introduction to Quantum
 * Communication (AICTE: "QKD: BB84, E91, BBM92, B92, COW, DPS").
 *
 * Follows Bennett, PRL 68, 3121 (1992) for B92; Stucki, Brunner, Gisin,
 * Scarani and Zbinden, APL 87, 194108 (2005) for COW; Inoue, Waks and
 * Yamamoto, PRL 89, 037902 (2002) for DPS; Waks, Takesue and Yamamoto,
 * PRA 73, 012344 (2006) for the DPS individual attack bound; and Scarani
 * et al., RMP 81, 1301 (2009) for the comparison.
 *
 *  - 01 why more protocols than BB84.
 *  - 02 B92: two states and conclusive results.
 *  - 03 unambiguous discrimination and the lossy line.
 *  - 04 COW: time bins, a data line and decoys.
 *  - 05 the monitoring line: coherence across bit boundaries.
 *  - 06 DPS: phase differences and a delay interferometer.
 *  - 07 key rate against distance.
 *  - 08 what has been proved.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/qcomm/protocols.js; the chapter test pins
 * them.
 */

const FIGURES = ['b92', 'usd', 'cow', 'dps', 'rates']

const RECORD = [
  { k: 'Assumes', v: <>BB84, sifting and the QBER from <LessonLink id="quantum_key_distribution" />, entanglement based keys from <LessonLink id="entanglement_based_qkd" />, and coherent states and Poisson photon numbers from <LessonLink id="states_of_light" />.</> },
  { k: 'Figures', v: '5, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Five worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const PROOFS = [
  { p: 'Decoy BB84', what: 'Proved against all attacks, with finite key versions.', who: 'Gottesman, Lo, Lütkenhaus and Preskill 2004; Lo, Ma and Chen 2005' },
  { p: 'B92, single photons', what: 'Proved against all attacks; tolerates less noise than BB84.', who: 'Tamaki, Koashi and Imoto 2003' },
  { p: 'B92, strong reference', what: 'Proved against all attacks for coherent states with a bright reference pulse.', who: 'Koashi 2004' },
  { p: 'COW', what: 'For years, only specific attacks. Under general attacks the rate of the original protocol falls at least as fast as η².', who: 'Branciard, Gisin and Scarani 2008; Gonzalez-Payo, Trényi, Wang and Curty 2020' },
  { p: 'DPS', what: 'Individual attacks first. Proofs against all attacks came later and give lower rates.', who: 'Waks, Takesue and Yamamoto 2006; later work from about 2009' },
]

const RECAP = [
  { claim: 'BB84 is not the only way to share a key. B92 uses two states; COW and DPS code the key in time or in phase between neighbouring pulses.', rests: 'Bennett 1992, Stucki et al. 2005, Inoue, Waks and Yamamoto 2002.' },
  { claim: 'In B92 Bob keeps only conclusive results: a click that rules one state out.', rests: 'Two states 45° apart: 25% of received photons are conclusive, against 50% sifted in BB84 (Fig. 1).' },
  { claim: 'B92 turns misalignment into a larger QBER, because it discards most correct clicks.', rests: 'A misalignment of 3.3% gives a QBER of 6.2% at 45° and 16.3% at 22.5° (Fig. 1).' },
  { claim: 'Unambiguous discrimination succeeds with probability 1 − s at best, so a lossy line can hide it.', rests: 'At 45°, 1 − s = 0.293: the attack is invisible beyond 5.33 dB, 25.4 km of fibre (Fig. 2).' },
  { claim: 'With weak coherent pulses and no reference, B92 is open to USD at any distance.', rests: 'μ = 0.1: Eve succeeds 18.1% of the time, while Bob clicks at most 9.5% of the time.' },
  { claim: 'COW reads the bit from arrival time and checks coherence between neighbouring pulses on a monitoring line.', rests: 'Eve reading every slot leaves the data QBER near 1% but drops the visibility from 0.970 to 0.024 (lab).' },
  { claim: 'DPS reads the bit from the phase difference of neighbouring pulses, and intercept and resend costs 25%.', rests: 'Simulated QBER 0.98% honest, 24.5% under a full attack (lab).' },
  { claim: 'On one fibre and one detector, restricted attack bounds make COW and DPS look better than their full proofs allow.', rests: 'Reach: decoy BB84 142 km (all attacks), COW 160 km (beam splitting only), DPS 95 km, B92 25 km (Fig. 5).' },
]

export default function MoreQkdProtocolsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('more_qkd_protocols', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="more_qkd_protocols"
        title="B92, COW and DPS"
        lede="BB84 needs four states and two bases, and throws away half of what Bob detects. This lesson studies three protocols that do it differently. B92 uses only two states. Coherent one-way (COW) and differential phase shift (DPS) put the key in the timing or the phase between neighbouring laser pulses, which makes the hardware simple and fast. Each one changes what Eve can try, and each one has a different answer to the question that matters: what has been proved?"
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Explain how two nonorthogonal states can carry a key, and what a conclusive result is.</li>
            <li>Compute the fraction of B92 results Bob keeps and the QBER a misalignment causes.</li>
            <li>State the limit on unambiguous state discrimination and find the loss at which it hides.</li>
            <li>Explain why B92 with weak pulses needs a strong reference.</li>
            <li>Describe the data line, decoys and monitoring line of COW.</li>
            <li>Read the bits of a DPS pulse train and explain why intercept and resend causes errors.</li>
            <li>Compare key rates against distance and say which attacks each bound covers.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-why') && (
      <Part
        id="part-why"
        index={1}
        eyebrow="Why more protocols"
        title="Three other ways to share a key"
        lede="Every QKD protocol answers the same question: how can Alice and Bob detect an eavesdropper? The answers differ in what they ask of the hardware."
      >
        <Split>
        <Prose>
          <p>
            In BB84 Alice sends one of four polarisation states in one of two
            bases, and Bob measures in a random basis. They keep only the
            results where the bases agree, about half, and estimate the
            <b> quantum bit error rate</b> (QBER), the fraction of kept bits
            that disagree. Eve cannot measure without disturbing the states,
            so she raises the QBER.
          </p>
          <p>
            Three protocols in the AICTE syllabus change this recipe.
          </p>
          <ul>
            <li>
              <b>B92</b> (Bennett 1992) uses <b>two</b> states instead of four.
              Bob keeps only the outcomes that tell the two apart for certain.
            </li>
            <li>
              <b>COW</b>, coherent one-way (Stucki and coworkers 2005), codes a
              bit in <b>which of two time bins</b> holds a pulse, and checks
              for Eve with an interferometer on a separate line.
            </li>
            <li>
              <b>DPS</b>, differential phase shift (Inoue, Waks and Yamamoto
              2002), codes each bit in the <b>phase difference</b> between two
              neighbouring pulses of a laser.
            </li>
          </ul>
          <p>
            COW and DPS are called <b>distributed phase reference</b>{' '}
            protocols: the security rests on phase coherence that runs along
            the whole pulse train, not on separate photons. That makes them
            hard to analyse, and the last page of this lesson says what has
            and has not been proved.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            B92 uses two states; COW uses time bins; DPS uses phase
            differences. All three detect Eve, but in different ways and with
            different proofs.
          </Takeaway>

          <RealWorld title="Why engineers liked them">
            COW and DPS need no basis choice at Bob and no polarisation
            control, only a laser, a modulator and an interferometer. Both
            were run over 100 km and more of fibre in the 2000s.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="In BB84 roughly half of Bob's detections are discarded at sifting. Which part of the protocol causes that?"
          answer="The random basis choice. Bob guesses the basis, and when his guess differs from Alice's the result is random and is thrown away. DPS has no basis choice, so every detection gives a bit."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-b92') && (
      <Part
        id="part-b92"
        index={2}
        eyebrow="B92"
        title="Two states, and results that are certain"
        lede="If two states cannot always be told apart, how can they carry a key? B92 keeps only the moments when they can."
      >
        <Split>
        <Prose>
          <p>
            Alice sends ψ<sub>0</sub> for bit 0 and ψ<sub>1</sub> for bit 1.
            Here they are linear polarisations an angle θ apart, for example
            horizontal and 45°. Two states are <b>nonorthogonal</b> when their
            overlap is not zero. The overlap is
          </p>
          <MathText value="s = |\langle\psi_0|\psi_1\rangle| = \cos\theta," display />
          <p>
            which is 0.707 at θ = 45°. No measurement can always say which of
            two nonorthogonal states was sent; that is the point, because Eve
            cannot either.
          </p>
          <p>
            Bob picks one of two tests at random. In the first he asks
            &quot;is it ψ<sub>0</sub>, or the state orthogonal to
            ψ<sub>0</sub>?&quot; If he gets <b>not ψ<sub>0</sub></b>, the
            photon cannot have been ψ<sub>0</sub>, so it was ψ<sub>1</sub>:{' '}
            bit 1, with certainty. That is a <b>conclusive</b> result. If he
            gets ψ<sub>0</sub>, either state could have produced it, and he
            discards it. The second test does the same with the roles
            swapped. Bob announces which photons were conclusive, never which
            test he used, and those bits are the sifted key.
          </p>
          <p>
            A photon in state ψ<sub>1</sub> gives &quot;not ψ<sub>0</sub>&quot;
            with probability sin²θ, and Bob uses the right test half the time.
            So the fraction of received photons that are conclusive is
          </p>
          <MathText value="P_{\text{conc}} = \tfrac12 \sin^2\theta," display />
          <p>
            0.25 at θ = 45°. BB84 keeps 0.5. B92 pays for its simplicity with
            half the sifted key.
          </p>
          <p>
            In Fig. 1, before you move the angle, predict whether a smaller
            angle keeps more of Bob&apos;s photons or fewer. Then set θ to
            22.5° and read Conclusive 0.073 against 0.250 at 45°, with the QBER
            now 16.3%.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="b92"
            label="The two B92 states and Bob's two tests"
            caption="ψ0 is horizontal and ψ1 sits θ from it. The dashed lines are their orthogonal complements: a click there rules one state out, so it is a conclusive result. The readout gives the overlap s = cos θ, the best unambiguous discrimination 1 − s, the conclusive fraction sin²θ/2 and the QBER for a misalignment of 3.3%. At 45°: s = 0.707, conclusive 0.250, QBER 6.2%."
          >
            <BcdB92 />
          </Figure>

          <Takeaway>
            B92 keeps a click only when it rules a state out. That keeps
            sin²θ/2 of received photons and magnifies misalignment errors.
          </Takeaway>

          <Trap
            claim="Two states are simpler, so B92 is at least as good as BB84."
            truth="It keeps half as many bits at 45°, turns a 3.3% misalignment into a 6.2% QBER, and, as the next part shows, it is far more fragile against loss."
          />
        </Rail>
        </Split>

        <Worked
          title="How misalignment becomes a QBER in B92"
          question="Bob's optics misalign one photon in thirty, a misalignment of 3.3% that flips the outcome of a test. With θ = 45°, what QBER do the conclusive results have?"
          steps={[
            { do: 'Right conclusive results: ½[sin²θ × 0.967 + cos²θ × 0.033] = ½[0.5 × 0.967 + 0.5 × 0.033] = 0.250.', why: 'The right test and a correct outcome, or a flipped outcome from the wrong test that still lands on the complement.' },
            { do: 'Wrong conclusive results: ½ × 0.033 = 0.0165.', why: 'The test matching the state sent should never give its complement; a flip makes it do so, and Bob then names the wrong bit.' },
            { do: 'QBER = 0.0165 / (0.250 + 0.0165) = 0.062.', why: 'Errors divided by everything kept.' },
          ]}
          answer={<p>6.2%, nearly twice the misalignment. In BB84 the same optics give a QBER of 3.3%. B92 keeps a small share of the correct clicks but every flipped one, so errors are concentrated. At θ = 22.5° the QBER is 16.3%.</p>}
        />

        <SelfCheck
          question="What happens to B92 if θ = 90°, so the two states are orthogonal?"
          answer="Then s = 0 and every photon is conclusive, but Eve can also measure in the same basis and learn every bit without disturbing anything. Nonorthogonality is what protects the key."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-usd') && (
      <Part
        id="part-usd"
        index={3}
        eyebrow="Unambiguous discrimination"
        title="When loss lets Eve hide"
        lede="Can Eve try for conclusive results as well? On a lossy line, she can even make her failures look like loss."
      >
        <Split>
        <Prose>
          <p>
            <b>Unambiguous state discrimination</b> (USD) is a measurement
            that either names the state correctly or says &quot;I do not
            know&quot;, and never names it wrongly. For two equally likely
            pure states with overlap s, the best possible success probability
            is (Ivanovic, Dieks, Peres)
          </p>
          <MathText value="P_{\text{USD}} = 1 - s," display />
          <p>
            0.293 at θ = 45°. Bob&apos;s two random tests reach 0.25; the
            optimum is a little better.
          </p>
          <p>
            Now the attack. Eve sits next to Alice and does USD on every
            photon. When it succeeds, she knows the bit and sends Bob a fresh
            copy of the right state over her own lossless line. When it fails,
            she sends nothing. Bob then receives a fraction 1 − s of the
            photons, every one of which Eve knows, and his QBER is unchanged.
          </p>
          <p>
            Bob expects to receive the fibre&apos;s transmittance, η, with
            η = 10<sup>−αL/10</sup> for loss α in dB per km. If η is smaller
            than 1 − s, Eve can deliver more photons than Bob expects, add
            loss until the numbers match, and be invisible. The attack hides
            once
          </p>
          <MathText value="\eta \le 1 - s." display />
          <p>
            At θ = 45° that is 5.33 dB, or 25.4 km of fibre at 0.21 dB/km
            (Fig. 2). A smaller angle helps: at θ = 22.5° the limit is 53.3
            km, but only 7.3% of received photons are conclusive and the QBER
            from the same optics is 16.3%.
          </p>
          <p>
            In Fig. 2, the shaded band is where Eve is invisible. Before you
            move it, predict which way a smaller angle pushes the band. Then
            set θ to 22.5° and watch the crossing move out from 25.4 km to 53.3
            km.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="usd"
            label="When the USD attack hides in the loss"
            caption="The solid curve is the fibre's transmittance, the share of photons Bob expects. The dashed line is 1 − s, the share Eve can deliver after unambiguous discrimination over a lossless line. Where the curve falls below the line (shaded), Eve supplies every photon Bob expects and knows every bit. At θ = 45° the crossing is 0.293, 5.33 dB, 25.4 km."
          >
            <BcdUsd />
          </Figure>

          <Takeaway>
            USD succeeds with probability 1 − s at best. Once the line
            transmits less than that, Eve&apos;s failures hide in the loss.
          </Takeaway>

          <RealWorld title="Why Bennett added a bright pulse">
            With weak coherent pulses the two states are |α⟩ and |−α⟩, with
            overlap e<sup>−2μ</sup>. At μ = 0.1, USD succeeds 18.1% of the
            time, while Bob clicks at most 9.5% of the time even with no loss.
            Eve outruns Bob at every distance. Bennett&apos;s fix was a strong
            reference pulse from the same laser sent with every weak one. Bob
            checks that the reference always arrives, and Eve can no longer
            block a pulse she failed to identify without causing clicks where
            none should be.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Is Eve caught by the count?"
          question="Alice sends 10,000 single photons at θ = 45°. Bob has an ideal detector. How many photons does he expect at 20 km and at 30 km, and can the USD attack hide?"
          steps={[
            { do: 'η at 20 km = 10 to the power −0.42 = 0.380, so Bob expects 3,802 photons.', why: 'Loss 0.21 dB/km times 20 km is 4.2 dB.' },
            { do: 'η at 30 km = 0.234, so Bob expects 2,344.', why: '6.3 dB of loss.' },
            { do: 'Eve delivers 1 − s = 0.293 of 10,000: about 2,929.', why: 'Every USD success, sent over her lossless line.' },
          ]}
          answer={<p>At 20 km Eve can deliver only 2,929 of the 3,802 photons Bob expects, so the shortfall exposes her. At 30 km she can deliver more than the 2,344 Bob expects, throw the surplus away, and remain invisible while knowing every bit. The lab runs both cases.</p>}
        />

        <SelfCheck
          question="Bob's detector has an efficiency of 10%. Does that change the distance at which the USD attack hides, in this simple model?"
          answer="No. Eve's resent photons also pass through Bob's detector, so its efficiency scales both counts by the same factor. The comparison is between the channel's transmittance and 1 − s."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-cow') && (
      <Part
        id="part-cow"
        index={4}
        eyebrow="Coherent one-way"
        title="A bit in a time bin"
        lede="How do you send a key with no basis choice at all? COW codes each bit in which time bin holds a pulse."
      >
        <Split>
        <Prose>
          <p>
            In COW each bit occupies a <b>slot</b> of two <b>time bins</b>.{' '}
            Bit 0 is a pulse of mean photon number μ in the first bin and
            nothing in the second; bit 1 is the reverse. A small fraction of
            slots, here 10%, are <b>decoys</b>, with a pulse in both bins.
            Every pulse is cut from one continuous laser, so all pulses have a
            fixed phase relation.
          </p>
          <p>
            At Bob a coupler sends most of the light, here 90%, to the
            <b> data line</b>: one detector that records the arrival time of
            each click. A click in the first bin of a slot means 0, in the
            second means 1. Reading a time is easy and robust, which is why
            the data line has a low error rate. Bob announces which slots gave
            a click, Alice says which were decoys, and the rest are the raw
            key.
          </p>
          <p>
            The arrival time alone is not secure. Eve could read every slot
            herself with a detector and send Bob a fresh pulse in the bin she
            saw. Nothing about the time of arrival would change. What would
            change is the <b>phase</b>: Eve&apos;s fresh pulse has no phase
            relation to its neighbours. COW checks exactly that, on the
            second line.
          </p>
          <p>
            In Fig. 3, choose The fifth slot for Eve to read and watch Broken
            by Eve rise from 0: her fresh pulse carries no phase link to its
            neighbours, so every arc it touches snaps.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="cow"
            label="A COW pulse train and the pairs the monitoring line checks"
            caption="Six slots: 0, 1, 0, a decoy, 1, 0. The arcs join neighbouring non-empty pulses, the pairs whose phase the monitoring interferometer compares. There are 3, and 2 of them cross a bit boundary: a 1 followed by a 0. Choose a slot for Eve to read: her fresh pulse breaks every arc it touches."
          >
            <BcdCow />
          </Figure>

          <Takeaway>
            COW codes a bit in which time bin holds the pulse. The data line
            reads arrival times; decoys and phase coherence are kept for
            checking Eve.
          </Takeaway>

          <Trap
            claim="If the data line QBER is low, nobody has touched the pulses."
            truth="An Eve who reads arrival times and resends in the same bin causes almost no data errors. She is caught by the phase, not by the bits."
          />
        </Rail>
        </Split>

        <Worked
          title="Counting monitored pairs"
          question="Which neighbouring pulses in the train 0, 1, 0, decoy, 1, 0 does the monitoring line compare?"
          steps={[
            { do: 'Write the bins: 10 01 10 11 01 10.', why: 'Bit 0 is 10, bit 1 is 01, a decoy is 11.' },
            { do: 'Mark every place where two neighbouring bins both hold a pulse.', why: 'Only two pulses can interfere.' },
            { do: 'They are 01|10 between slots 2 and 3, the 11 of the decoy, and 01|10 between slots 5 and 6.', why: 'A 1 followed by a 0 puts pulses side by side across the boundary.' },
          ]}
          answer={<p>Three pairs, two across a bit boundary. An Eve who reads slots one at a time cannot keep the phase between slots, and those boundary pairs show it.</p>}
        />

        <SelfCheck
          question="Why are decoys a pulse in both bins, rather than an empty slot?"
          answer="A decoy gives the monitoring line a pair of neighbouring pulses inside one slot. An empty slot would give it nothing to compare."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-monitor') && (
      <Part
        id="part-monitor"
        index={5}
        eyebrow="The monitoring line"
        title="Checking coherence across bit boundaries"
        lede="If the data line only reads arrival times, what stops Eve copying them? A second interferometer makes each pulse interfere with the one before it."
      >
        <Split>
        <Prose>
          <p>
            The remaining 10% of Bob&apos;s light goes to the <b>monitoring
            line</b>: an unbalanced interferometer whose long arm delays light
            by exactly one time bin, followed by two detectors, DM1 and DM2.
            A pulse from the long arm meets the next pulse from the short arm.
            If the two pulses have the laser&apos;s fixed phase relation, the
            interference is set so that DM1 clicks and DM2 stays dark.
          </p>
          <p>
            The <b>visibility</b> summarises how well this works:
          </p>
          <MathText value="V = \frac{N_{\text{DM1}} - N_{\text{DM2}}}{N_{\text{DM1}} + N_{\text{DM2}}}." display />
          <p>
            V is near 1 for coherent pairs. A pair whose phases are unrelated
            sends the photon to either detector with equal chance, which gives
            V = 0. Real interferometers are not perfect; the lab uses an
            intrinsic visibility of 0.98.
          </p>
          <p>
            In the lab Bob receives 300,000 slots at μ = 0.5 with total
            transmittance 0.2. With no Eve the data line gives 23,232 clicks
            at a QBER of 0.93%, and the monitoring line gives V = 0.970. When
            Eve reads 25% of the slots, V falls to 0.767; at 50%, to 0.562;
            when she reads every slot, to 0.024. The data QBER stays near 1%
            throughout. Bob&apos;s data clicks also fall, from 23,232 to
            9,384, because Eve resends nothing when she sees nothing; a real
            Eve would hide that by replacing the fibre with a better one.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            The monitoring line measures visibility between neighbouring
            pulses. Eve&apos;s fresh pulses break the phase, and the visibility
            falls while the data errors stay put.
          </Takeaway>

          <Trap
            claim="The visibility check catches every attack on COW."
            truth="It catches attacks that break phase coherence. Cleverer attacks that keep coherence on some pulses exist, and for years there was no proof covering all of them. Part 8 says what is known."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Eve reads half the slots and the visibility falls from 0.970 to 0.562. Why does it not fall to half?"
          answer="A boundary pair spans two slots and stays coherent only if Eve read neither; a decoy pair spans one. Also Eve blocks most of the slots she reads, removing those pairs from the count altogether. The fall is a mixture of these effects, not a straight half."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-dps') && (
      <Part
        id="part-dps"
        index={6}
        eyebrow="Differential phase shift"
        title="A bit in the phase between two pulses"
        lede="Can a key live in the phase between pulses instead of their timing? DPS reads each bit from two neighbours."
      >
        <Split>
        <Prose>
          <p>
            In DPS Alice sends a long train of weak pulses, each with phase 0
            or π chosen at random. Bob uses the same kind of delay
            interferometer as COW&apos;s monitoring line, now on all his
            light. Each pulse meets the one before it. Equal phases send the
            photon to detector D1, which is bit 0; opposite phases send it to
            D2, which is bit 1.
          </p>
          <p>
            Bob records when each click happened. He announces only the
            times; Alice knows the phases, so she knows which pair interfered
            and which bit Bob got. There is <b>no basis choice and no
            sifting</b>: every click becomes a bit. And a single photon is
            spread over many pulses, so Eve cannot isolate &quot;the
            photon&quot; carrying one bit.
          </p>
          <p>
            In Fig. 4 the train starts at phases 0 π π 0 0 π 0 0, which give
            the bits 1 0 1 0 1 1 0. Press any pulse to flip its phase, and
            watch two bits change at once, because every pulse belongs to two
            neighbouring pairs.
          </p>
          <p>
            Intercept and resend shows the protection. Eve measures with her
            own interferometer, learns one bit, and sends Bob two pulses with
            the right phase difference. In Bob&apos;s interferometer that pair
            makes three time slots: the middle one, where the two pulses meet
            (probability ½), and two edge slots where one pulse meets an empty
            slot (¼ each). An edge click picks D1 or D2 at random. So half of
            Eve&apos;s bits arrive in an edge slot and half of those are
            wrong: a QBER of 25% from the attack alone.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="dps"
            label="A DPS pulse train and the bits Bob reads"
            caption="Eight weak pulses with phase 0 or π; press a pulse to flip it. Bob's delay interferometer makes each pulse interfere with the previous one: equal phases go to D1 (bit 0), opposite phases to D2 (bit 1). The starting train 0 π π 0 0 π 0 0 gives 1 0 1 0 1 1 0. Flipping one pulse changes two bits."
          >
            <BcdDps />
          </Figure>

          <Takeaway>
            DPS reads each bit from the phase difference of neighbouring
            pulses, keeps every click, and spreads each photon over many
            pulses, so a measure and resend Eve causes 25% errors.
          </Takeaway>

          <Trap
            claim="DPS has no basis, so Eve can measure exactly what Bob measures and copy it."
            truth="She can measure a phase difference, but she cannot recreate the coherence with the pulses she did not catch. Her resent pair produces edge clicks, and those are random."
          />
        </Rail>
        </Split>

        <Worked
          title="The QBER of intercept and resend"
          question="Eve intercepts a fraction a of the photons Bob detects and Bob's interferometer has a misalignment of 1%. What QBER does Bob see?"
          steps={[
            { do: 'Untouched photons: error 1%, a share 1 − a.', why: 'Only the misalignment.' },
            { do: 'Attacked photons: middle slot with probability ½ (error 1%), edge slot with ½ (error 50%): 0.005 + 0.25 = 0.255.', why: 'An edge click is a random detector.' },
            { do: 'QBER = (1 − a) × 0.01 + a × 0.255.', why: 'Weighted by how many Eve touched.' },
          ]}
          answer={<p>13.3% at a = ½ and 25.5% at a = 1. The lab&apos;s seeded run over 200,000 pulses gives 0.98%, 13.75% and 24.47%: the expected values within the scatter of about 4,000 clicks.</p>}
        />

        <SelfCheck
          question="Why does DPS need μ well below 1 per pulse?"
          answer="A pulse with two or more photons lets Eve split one off and keep it, as in the photon number splitting attack on BB84. In the DPS bound used on the next page this costs a factor 1 − 2μ, so μ near 0.14 is best and above ½ no key is left."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-rates') && (
      <Part
        id="part-rates"
        index={7}
        eyebrow="Key rates"
        title="Four rates, and what each curve assumes"
        lede="On one fibre, which protocol reaches furthest? The honest answer is not the highest curve."
      >
        <Split>
        <Prose>
          <p>
            Fig. 5 uses one link for all four: 0.21 dB/km of fibre, a detector
            of efficiency 4.5% with a dark click probability Y<sub>0</sub> of
            1.7 × 10<sup>−6</sup> per gate, and a misalignment e<sub>d</sub>{' '}
            of 3.3%. These are the values used for decoy BB84 in{' '}
            <LessonLink id="qkd_in_practice" />, which comes next in this
            course. Each rate R is in secret bits per time slot of the laser.
          </p>
          <p>
            <b>Decoy BB84</b> at its best μ (about 0.48) is the reference, and
            it is proved against all attacks. <b>DPS</b> uses the bound
            against individual attacks of Waks, Takesue and Yamamoto:
          </p>
          <MathText value="R = Q\left[-(1 - 2\mu)\log_2 P_c - f\,h(E)\right],\quad P_c = 1 - E^2 - \tfrac12(1 - 6E)^2," display />
          <p>
            with Q the click probability per pulse, E the QBER, f = 1.22 the
            error correction cost and h the binary entropy. Its best μ is
            about 0.14. <b>COW</b> is shown against the beam splitting attack
            only, in which Eve keeps the light the fibre loses, at a fixed
            μ = 0.5. <b>B92</b> uses an ideal single photon source with no
            leakage term at all, cut off where USD hides.
          </p>
          <p>
            At 50 km: decoy BB84 2.23 × 10<sup>−4</sup>, DPS 7.38 ×
            10<sup>−5</sup>, COW 3.06 × 10<sup>−4</sup>, B92 no key. The
            reaches are 142 km, 95 km, 160 km and 25 km.
          </p>
          <p>
            In Fig. 5, drag Distance out to 120 km and watch DPS and B92 fall
            to no key while COW and decoy BB84 hold on. Then read the next part
            to see why the two survivors are not equally trustworthy.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="rates"
            label="Key rate per time slot against distance"
            caption="One fibre and one detector for all four protocols. Decoy BB84 (all attacks) reaches 142 km; DPS (individual attacks only) 95 km; COW (beam splitting attack only) 160 km; B92 (ideal single photons, no leakage term) stops at 25 km where USD hides. Move the distance to read each rate."
          >
            <BcdRates />
          </Figure>

          <Takeaway>
            Rates against distance are only comparable when they are proved
            against the same attacks. Here only decoy BB84 covers all of them.
          </Takeaway>

          <Trap
            claim="B92 gives the highest rate at short distance, so it is the protocol to use in a building."
            truth="Its curve assumes a perfect single photon source and subtracts nothing for leakage. It is an upper bound, and it ends at 25 km."
          />
        </Rail>
        </Split>

        <Worked
          title="Why COW looks best, and why that is misleading"
          question="COW's curve sits above decoy BB84 at 50 km. Does that mean COW is the better protocol on this link?"
          steps={[
            { do: 'Check which attacks each curve covers.', why: 'BB84: all. COW: one specific attack.' },
            { do: 'Note that a bound against fewer attacks can only be higher.', why: 'Eve has fewer options to pay for.' },
            { do: 'Recall the 2020 result: under general attacks, the rate of COW falls at least as fast as η².', why: 'At 50 km on this link η is 0.0040, so η² is about 250 times smaller than η.' },
          ]}
          answer={<p>No. The COW curve is an upper bound against one attack. Only the decoy BB84 curve is a rate you could promise. Comparing them directly compares a proof with a hope.</p>}
        />

        <SelfCheck
          question="Why does the DPS curve end at 95 km while decoy BB84 goes to 142 km on the same detector?"
          answer="DPS has to work at μ near 0.14 because of its 1 − 2μ factor, so fewer photons reach Bob and dark clicks take over the QBER sooner. Decoy BB84 runs at μ near 0.48."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-proofs') && (
      <Part
        id="part-proofs"
        index={8}
        eyebrow="What has been proved"
        title="Only as good as its security proof"
        lede="A security proof says: against every attack quantum mechanics allows, this many bits are secret. Protocols differ most in whether such a proof exists."
      >
        <Split>
        <div className="fig-nm-recap">
          <table>
            <thead>
              <tr>
                <th scope="col">Protocol</th>
                <th scope="col">What is proved</th>
                <th scope="col">Who</th>
              </tr>
            </thead>
            <tbody>
              {PROOFS.map((r) => (
                <tr key={r.p}>
                  <th scope="row">{r.p}</th>
                  <td>{r.what}</td>
                  <td>{r.who}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            Decoy BB84 and B92 with single photons or a strong reference have
            proofs against all attacks. COW and DPS were deployed long before
            such proofs, and the proofs give lower rates.
          </Takeaway>

          <RealWorld title="Why it took so long">
            In BB84 each pulse is a separate signal, so the analysis can treat
            them one at a time. In COW and DPS the security lives in the phase
            between pulses, so Eve can attack many pulses together, and the
            proof has to as well.
          </RealWorld>
        </Rail>
        </Split>

        <Prose solo>
          <p>
            Three kinds of statement appear in the literature, and they are
            easy to confuse. A <b>specific attack</b> analysis, such as the
            beam splitting attack used for COW in Fig. 5, shows that one
            strategy fails; it is an upper bound on the true secure rate. An
            <b> individual attack</b> analysis lets Eve attack each signal
            separately and measure at once. A proof against <b>all
            attacks</b>, also called unconditional or composable security,
            lets Eve do anything, including storing everything in a quantum
            memory and measuring after the classical discussion. Only the
            last justifies calling a key secret.
          </p>
        </Prose>

        <SelfCheck
          question="A vendor quotes a DPS link at 200 km. What should you ask?"
          answer="Which attacks the rate is proved against, and whether the proof includes finite key effects. A rate against individual attacks can be much higher than a rate proved against all attacks."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={9}
        eyebrow="The chapter on one page"
        title="Every claim, and what it rests on"
        lede="Eight claims, each next to the number or figure that supports it."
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
              {RECAP.map((r) => (
                <tr key={r.claim}>
                  <th scope="row">{r.claim}</th>
                  <td>{r.rests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Rail>
          <Takeaway>
            B92 needs two states and loses to USD on lossy lines unless a
            strong reference is added. COW and DPS are simple and fast, catch
            Eve through phase coherence, and were proved secure only later and
            at lower rates.
          </Takeaway>

          <SelfCheck
            question="Which of the three protocols keeps every click as a key bit, and which discards most of them?"
            answer="DPS keeps every click. B92 discards most: three quarters of received photons at θ = 45°."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has four benches: B92 with and without the USD attack, COW with an Eve who reads time bins, DPS under intercept and resend, and the four key rates against distance.</>}
        settled={[
          'Explain conclusive results in B92 and compute their fraction.',
          'Compute the QBER that misalignment causes in B92.',
          'Find the loss at which the USD attack hides.',
          'Explain why weak pulse B92 needs a strong reference.',
          'Describe the COW data line, decoys and monitoring line.',
          'Read DPS bits and the QBER of intercept and resend.',
          'Say which attacks a rate against distance covers.',
        ]}
        deferred={[
          {
            k: 'Where this goes next',
            v: <>Decoy states, error correction and privacy amplification, which turn raw detections into a secret key, are in <LessonLink id="qkd_in_practice" />. Going beyond the reach of a single link needs <LessonLink id="quantum_repeaters" />.</>,
          },
          {
            k: 'Not covered',
            v: 'The full security proofs, finite key analysis, the zero error attacks on DPS and COW, round robin DPS, and measurement device independent and twin field protocols.',
          },
          {
            k: 'Further reading',
            v: 'C. H. Bennett, PRL 68, 3121 (1992). H. Inoue, E. Waks and Y. Yamamoto, PRL 89, 037902 (2002). D. Stucki, N. Brunner, N. Gisin, V. Scarani and H. Zbinden, APL 87, 194108 (2005). E. Waks, H. Takesue and Y. Yamamoto, PRA 73, 012344 (2006). V. Scarani et al., Rev. Mod. Phys. 81, 1301 (2009): the sections on distributed phase reference protocols.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
