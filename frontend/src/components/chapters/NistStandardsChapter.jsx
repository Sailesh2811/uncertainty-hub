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
import ProtocolRecap from './figures/ProtocolRecap.jsx'
import NsTimeline from './figures/NsTimeline.jsx'
import NsSizes from './figures/NsSizes.jsx'
import NsLattice from './figures/NsLattice.jsx'
import NsTiming from './figures/NsTiming.jsx'
import NsHandshake from './figures/NsHandshake.jsx'
import NsChain from './figures/NsChain.jsx'
import NsMigration from './figures/NsMigration.jsx'
import './chapters.css'

/**
 * NIST Standards in Use, the last lesson of the Post-Quantum Cryptography
 * elective (AICTE: "NIST recommendations; Security analysis and attacks; Use
 * cases: key distribution, meetings, authentication").
 *
 * The post_quantum_cryptography lesson already introduced the three 2024
 * standards, their headline sizes, Mosca's inequality and the hybrid key
 * exchange. This lesson owns what comes after: the process that chose them,
 * the security categories, how the margins are set, the attacks on
 * implementations, what a real handshake and certificate chain carry, where
 * the schemes are deployed, and how an organisation plans its migration.
 *
 *  - 01 the NIST process, 2016 to 2025, and why two finalists broke.
 *  - 02 the standards, their roles and the five security categories.
 *  - 03 security analysis: the best known lattice attack and its quantum speedup.
 *  - 04 implementation attacks: timing, power, faults and decryption failures.
 *  - 05 key distribution: the hybrid handshake on the wire.
 *  - 06 authentication: certificate chains, meetings and messaging, firmware.
 *  - 07 migration planning, and post-quantum cryptography beside QKD.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/pqc/standards.js, which reads the sizes the
 * earlier lesson quotes from lib/crypto/lwe.js; the chapter test pins them.
 * Dates are as of mid-2026.
 */

const FIGURES = ['timeline', 'sizes', 'lattice', 'timing', 'handshake', 'chain', 'migration']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="post_quantum_cryptography" /> (the 2024 standards, Mosca&apos;s inequality and the hybrid key exchange), <LessonLink id="lattice_cryptography" />, <LessonLink id="code_and_hash_cryptography" /> and <LessonLink id="isogeny_and_multivariate" /> from this elective, and <LessonLink id="probability_for_quantum" /> (why averaging N samples divides the noise by √N).</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { part: '01', claim: 'NIST chose its standards by an open, multi-round process, and two finalists were broken during it.', rests: '69, 26, 15, then 4 selected in 2022; Rainbow fell in February 2022 and SIKE in July 2022 (Fig. 1).' },
  { part: '02', claim: 'ML-KEM establishes keys, ML-DSA signs, SLH-DSA is the hash-based backup. Each comes in parameter sets for NIST categories 1 to 5, measured against AES and SHA.', rests: 'ML-KEM-512, 768 and 1024 put 1,568, 2,272 and 3,136 bytes on the wire (Fig. 2).' },
  { part: '03', claim: 'Parameters are set from the best known attack. For lattices that is sieving, and a quantum computer only shrinks its exponent from 0.292 to 0.265.', rests: 'A classical 2¹⁵⁰ becomes about 2¹³⁶; category 1 needs block size 490 classically, 540 with quantum sieving (Fig. 3).' },
  { part: '04', claim: 'Attacks that break deployed schemes target implementations: timing, power, faults and decryption failures. Constant-time code removes the timing signal.', rests: 'A comparison that stops early gives up a six-character secret in 8,013 timings, against 8,388,608 guesses expected by brute force (Fig. 4).' },
  { part: '05', claim: 'The hybrid key exchange adds about 2.3 kilobytes and fits in the first flight.', rests: 'X25519MLKEM768: 1,216 bytes out, 1,120 back (Fig. 5).' },
  { part: '06', claim: 'Authentication costs more than key exchange, because a chain carries two public keys and five signatures.', rests: 'With ML-DSA-44 the server sends 15,844 bytes, past the 14,600 of ten segments; FN-DSA-512 needs 6,244 (Fig. 5, 6).' },
  { part: '07', claim: 'Migration order follows Mosca: x + y against z, system by system. Signatures matter later, except where a device or root key must be trusted for years.', rests: 'At z = 15 the records archive, the code-signing root and the meter firmware are already late (Fig. 7).' },
]

export default function NistStandardsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('nist_standards_and_attacks', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="nist_standards_and_attacks"
        title="NIST Standards in Use"
        lede="The mathematics of the earlier lessons is now a set of published standards. This lesson follows them out of the competition and into use: how they were chosen, how strong each parameter set is meant to be, how real implementations are attacked, what a protected connection carries on the wire, and how an organisation decides what to move first."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Describe how NIST chose its standards, and why two finalists broke.</li>
            <li>Match ML-KEM, ML-DSA, SLH-DSA, FN-DSA and HQC to their jobs.</li>
            <li>Say what a NIST security category means, and read a scheme&apos;s category from its name.</li>
            <li>Explain how parameters are set from the best known attack, classical and quantum.</li>
            <li>Name the implementation attacks, and show why constant-time code matters.</li>
            <li>Count the bytes a hybrid handshake and a post-quantum certificate chain put on the wire.</li>
            <li>Plan a migration with Mosca&apos;s inequality, and compare post-quantum cryptography with QKD fairly.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-process') && (
      <Part
        id="part-process"
        index={1}
        eyebrow="How the standards were chosen"
        title="An open competition that broke some of its own finalists"
        lede="NIST did not design the new schemes. It ran a public contest for eight years and let cryptographers attack every entry."
      >
        <Split>
        <Prose>
          <p>
            The US National Institute of Standards and Technology (NIST) sets
            the cryptographic standards that US federal systems must use, and
            most of the world follows them. In December 2016 it asked for
            post-quantum public-key schemes: key establishment and signatures
            that a quantum computer is not known to break.
          </p>
          <p>
            The process ran in rounds. Each round, anyone could publish an
            attack, and NIST cut the list. 69 complete submissions entered round
            1 in December 2017. 26 went on to round 2 in January 2019, and 15
            (seven finalists and eight alternates) to round 3 in July 2020. In
            July 2022 NIST selected four: Kyber for key establishment, and
            Dilithium, Falcon and SPHINCS+ for signatures.
          </p>
          <p>
            The process also broke schemes. In February 2022 Ward Beullens
            published a key-recovery attack on <b>Rainbow</b>, a round 3
            finalist built on multivariate equations, that ran in about a
            weekend on a laptop. In July 2022 Wouter Castryck and Thomas Decru
            broke <b>SIKE</b>, the isogeny-based KEM then in round 4, in about an
            hour on one laptop core. The{' '}
            <LessonLink id="isogeny_and_multivariate" /> lesson explains both
            attacks. Both broke on classical computers: their mathematics was
            younger and less studied than lattices or hashes.
          </p>
          <p>
            That is the reason NIST kept families with different assumptions.
            If one assumption fails, a scheme from another family still stands.
          </p>
        </Prose>

        <Figure
          id="timeline"
          label="The NIST process, 2016 to 2025"
          caption="Bars are the candidates left after each cut, on a log scale: 69 in round 1, 26, 15, then 4 selected in July 2022 and 3 published standards in August 2024. The dashed marks below the axis are the two finalists broken during the process, Rainbow and SIKE, both by classical attacks. The last tick is HQC's selection as a backup key mechanism in March 2025."
        >
          <NsTimeline />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting the cut"
          question="What fraction of round 1 submissions became a standard in 2024, and how many of the round 3 finalists and alternates were broken outright during the process?"
          steps={[
            { do: '3 standards from 69 submissions: 3/69 = 0.043, about 4%.', why: 'FIPS 203, 204 and 205 came from Kyber, Dilithium and SPHINCS+.' },
            { do: 'Rainbow was a round 3 finalist and SIKE a round 3 alternate: 2 of 15.', why: 'Both were broken by published key-recovery attacks.' },
          ]}
          answer={<p>About 4% of the entries became standards, and 2 of the last 15 were broken. A long public process is how a scheme earns trust; it is also how weak ones are found.</p>}
        />

        <Rail>
          <Takeaway>
            The standards came out of an eight-year public contest. Two late
            candidates broke on ordinary computers, which is why NIST keeps
            schemes from more than one family.
          </Takeaway>
          <Trap
            claim="SIKE and Rainbow were broken by quantum computers."
            truth="Both attacks run on a laptop. They broke the mathematical assumption itself, which is the risk any young assumption carries."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why did NIST select a code-based KEM, HQC, in 2025 when ML-KEM was already a standard?"
          answer="To have a key mechanism that does not rest on lattices. If an attack on structured lattices were found, ML-KEM and ML-DSA would both be affected; HQC rests on decoding random codes, a different problem."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-standards') && (
      <Part
        id="part-standards"
        index={2}
        eyebrow="The standards and their categories"
        title="Five schemes, three jobs, five levels of strength"
        lede="Each standard comes in parameter sets. The number in a name such as ML-KEM-768 picks one, and NIST rates each against AES and SHA."
      >
        <Split>
        <Prose>
          <p>
            In August 2024 NIST published three Federal Information Processing
            Standards (FIPS):
          </p>
          <ul>
            <li><b>FIPS 203, ML-KEM</b>, a key encapsulation mechanism for establishing keys.</li>
            <li><b>FIPS 204, ML-DSA</b>, the general-purpose signature.</li>
            <li><b>FIPS 205, SLH-DSA</b>, a hash-based signature: the conservative backup.</li>
          </ul>
          <p>
            Two more were on the way in mid-2026. <b>FN-DSA</b> (Falcon,
            FIPS 206, still a draft) has the smallest lattice signatures, but
            its signing needs careful floating-point code. <b>HQC</b>, selected in
            March 2025, is a code-based KEM; its standard was expected around
            2027.
          </p>
          <p>
            A <b>security category</b> says how expensive the best known attack
            must be, measured against a familiar target:
          </p>
          <ul>
            <li>Category 1: at least as hard as AES-128 key search.</li>
            <li>Category 2: SHA-256 collision search.</li>
            <li>Category 3: AES-192 key search.</li>
            <li>Category 4: SHA-384 collision search.</li>
            <li>Category 5: AES-256 key search.</li>
          </ul>
          <p>
            &quot;At least as hard&quot; counts both classical and quantum
            attacks. AES is the yardstick because its security against both is
            well understood.
          </p>
          <p>
            ML-KEM-512, 768 and 1024 are categories 1, 3 and 5. ML-DSA-44, 65
            and 87 are categories 2, 3 and 5. A higher category costs bytes.
            Most deployments chose ML-KEM-768. The US National Security Agency&apos;s
            CNSA 2.0 suite (2022) requires the category 5 sets, ML-KEM-1024 and
            ML-DSA-87, for national security systems.
          </p>
        </Prose>

        <Figure
          id="sizes"
          label="Every scheme, its category and its bytes"
          caption="One bar per scheme, on a log scale. For key establishment the bar is the encapsulation key plus the ciphertext; for signatures it is the public key plus one signature. Grey bars are classical; accent bars are standards; pale accent bars are FN-DSA (a draft) and HQC (selected). The number in brackets is the NIST category. Switch between the two kinds: within one family, a higher category always costs more bytes."
        >
          <NsSizes />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="What one more category costs"
          question="A key exchange with ML-KEM sends the encapsulation key one way and the ciphertext back. Compare the three parameter sets."
          steps={[
            { do: 'ML-KEM-512: 800 + 768 = 1,568 bytes.', why: 'Category 1.' },
            { do: 'ML-KEM-768: 1,184 + 1,088 = 2,272 bytes.', why: 'Category 3, the common choice.' },
            { do: 'ML-KEM-1024: 1,568 + 1,568 = 3,136 bytes.', why: 'Category 5.' },
          ]}
          answer={<p>Going from category 1 to 5 doubles the bytes, from 1,568 to 3,136. All three still fit easily in a handshake; for key exchange, the cost of a higher category is small.</p>}
        />

        <Rail>
          <Takeaway>
            ML-KEM for keys, ML-DSA for signatures, SLH-DSA as the hash-based
            backup, with FN-DSA and HQC to follow. The category, 1 to 5, says
            the attack must cost at least as much as breaking AES-128, SHA-256,
            AES-192, SHA-384 or AES-256.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="ML-DSA-44 is category 2, not 1. What does that compare it with?"
          answer="A collision search on SHA-256: finding two inputs with the same 256-bit hash. NIST rates that as harder than AES-128 key search and easier than AES-192 key search."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-analysis') && (
      <Part
        id="part-analysis"
        index={3}
        eyebrow="Security analysis"
        title="Parameters are set by the best attack anyone knows"
        lede="Nobody can prove these problems are hard. Instead, the parameters are chosen so that the best known attack, classical or quantum, still costs more than the category demands."
      >
        <Split>
        <Prose>
          <p>
            The best known attacks on ML-KEM and ML-DSA are lattice
            reduction: an algorithm called BKZ searches for short vectors block
            by block. Its cost is set by the block size β, the dimension of the
            hardest subproblem it solves. The fastest way to solve each block
            is a <b>sieve</b>, which costs about 2<sup>0.292β</sup> operations on
            a classical computer.
          </p>
          <p>
            A quantum computer helps only inside the sieve: Grover-style search
            lowers the exponent to about 0.265β. That is a smaller gain than
            Grover gives against a symmetric key, and far smaller than what Shor
            does to RSA. It is why lattice schemes are believed to resist
            quantum computers.
          </p>
          <p>
            NIST estimated that breaking AES by key search costs about
            2<sup>143</sup> classical gates for AES-128, 2<sup>207</sup> for
            AES-192 and 2<sup>272</sup> for AES-256. A parameter set reaches
            category 1 if its lattice needs a block size large enough to cost
            more than 2<sup>143</sup>, with a margin, because attacks keep
            improving. The designers publish their estimates, and anyone can
            check them with open tools such as the lattice estimator.
          </p>
          <p>
            Two things make the margin necessary. Attacks improve, usually by a
            few bits at a time. And the cost models are approximate: memory,
            for example, is counted differently by different authors.
          </p>
        </Prose>

        <Figure
          id="lattice"
          label="Sieving cost against block size"
          caption="log2 of the attack cost against the block size β: the solid line is classical sieving, 0.292β, the dashed line quantum sieving, 0.265β. Dashed horizontal lines are the AES key-search costs that define categories 1, 3 and 5. Drag β: at 500 the classical cost is 2¹⁴⁶ and the quantum one 2¹³³. A quantum attacker needs a block size about 10% larger to cost the same, a modest gain."
        >
          <NsLattice />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="What a quantum sieve saves"
          question="A lattice is estimated to cost 2¹⁵⁰ operations to break classically. What does the same attack cost with quantum sieving, and what block size reaches category 1 each way?"
          steps={[
            { do: 'Block size: 150/0.292 = 513.7.', why: 'Classical cost is 0.292β.' },
            { do: 'Quantum cost: 0.265 × 513.7 = 136.1, so about 2¹³⁶.', why: 'Same β, quantum exponent.' },
            { do: 'Category 1, 2¹⁴³: β = 143/0.292 = 490 classically, 143/0.265 = 540 quantum.', why: 'Solve the exponent for β.' },
          ]}
          answer={<p>A quantum computer takes about 14 bits off a 150-bit attack. Parameters are chosen so that even the quantum figure stays above the category&apos;s bar, plus a margin.</p>}
        />

        <Rail>
          <Takeaway>
            Security is an estimate from the best known attack. For lattices
            that is sieving, 2<sup>0.292β</sup> classically and about
            2<sup>0.265β</sup> with a quantum computer, and parameters keep a
            margin above the AES bar.
          </Takeaway>
          <Trap
            claim="A standard is proven secure."
            truth="It is secure against every attack anyone has found, with a margin for improvement. Rainbow and SIKE show that an assumption can fail; long study of lattices and hashes is why those families were chosen."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does Grover give a larger saving against AES than quantum sieving gives against a lattice?"
          answer="Against AES, Grover searches the whole key space and halves the exponent. Inside a sieve, quantum search only speeds up one step of an algorithm that is already far better than brute force, so the exponent falls only from 0.292 to 0.265."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-implementation') && (
      <Part
        id="part-implementation"
        index={4}
        eyebrow="Implementation attacks"
        title="Breaking the code that runs the mathematics"
        lede="Deployed schemes are rarely broken by solving the hard problem. They are broken by watching the device that computes them."
      >
        <Split>
        <Prose>
          <p>
            A <b>side channel</b> is anything a device leaks besides its output:
            how long it takes, how much power it draws, its electromagnetic
            noise. Paul Kocher showed in 1996 that timing alone can recover RSA
            and Diffie-Hellman keys.
          </p>
          <p>
            Fig. 4 shows the idea on a toy. A secret is six hex characters. A
            comparison that checks one character at a time and stops at the
            first mismatch takes one time unit longer for every character that
            matches. An attacker tries all 16 first characters and times each
            one. The right one is slowest. Then the second, and so on.
          </p>
          <p>
            Each timing has noise of about 3 units, so the attacker averages
            many samples: the noise of a mean falls as one over the square root
            of the samples, as in <LessonLink id="probability_for_quantum" />.
            With 100 samples per guess the noise is 0.3 units, small next to the
            1-unit signal. The fix is <b>constant-time code</b>: compare every
            character, whatever happens, so the time carries no information.
          </p>
          <p>
            Post-quantum code has its own versions of this.
          </p>
          <ul>
            <li><b>Timing.</b> In 2024, the KyberSlash reports showed that
            several Kyber implementations divided by a secret-dependent value,
            and division time varies on many processors. Researchers recovered
            keys in demonstrations, and the code was fixed.</li>
            <li><b>Power and faults.</b> On smart cards, power traces reveal
            the arithmetic, and a glitch can make a signer skip a step and
            leak its key. Masking and redundant checks are the defences.</li>
            <li><b>Decryption failures.</b> Lattice KEMs decrypt wrongly with a
            tiny probability that depends on the secret. If an attacker could
            trigger failures, each would leak a little of the key. ML-KEM keeps
            the rate below 2<sup>−138</sup> for every parameter set (FIPS 203),
            and rejects a bad ciphertext without revealing that it failed.</li>
          </ul>
        </Prose>

        <Figure
          id="timing"
          label="A comparison that stops early leaks the secret"
          caption="Mean time for each of the 16 guesses at the first character of the toy secret 3f9a1c, averaged over the chosen samples, with noise of 3 units per timing (seed 1). The accent bar is the right character, 3; the darker bar is the attacker's pick. With 100 samples the attacker picks 3. With 1 or 10 samples the noise wins and it picks a wrong one. Switch to constant time: every guess takes the same 26 units plus noise, and nothing marks the right one."
        >
          <NsTiming />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Timing against brute force"
          question="The secret has six hex characters. How many tries does brute force expect, and how many timings does the attack in the lab use with 100 samples per guess?"
          steps={[
            { do: 'Brute force: 16⁶ = 16,777,216 secrets, half of them expected: 8,388,608.', why: 'Each character has 16 values.' },
            { do: 'Timing attack: 5 positions × 16 guesses × 100 samples = 8,000 timings.', why: 'The last character takes no timing: the right guess is accepted.' },
            { do: 'Last character: 13 tries, since c is the 13th hex digit. Total 8,013.', why: 'Try 0, 1, 2 and so on until one opens.' },
          ]}
          answer={<p>8,013 against 8,388,608, about a thousand times fewer. The attack grows with the length of the secret, 16 × 100 per character, instead of exponentially.</p>}
        />

        <Rail>
          <Takeaway>
            Side channels attack the code, not the mathematics. Constant-time,
            masked implementations and ML-KEM&apos;s tiny failure rate are as much a
            part of security as the hard problem.
          </Takeaway>
          <RealWorld title="Testing for it">
            Certification programmes such as FIPS 140-3 test implementations,
            not only algorithms. Tools that check whether running time depends
            on secret data are now part of building post-quantum libraries.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="With 10 samples a guess the attack fails. Why, and how many samples make the noise as small as at 100 if the noise per timing doubles to 6 units?"
          answer="With 10 samples the noise of a mean is 3/√10, about 0.95 units, close to the 1-unit signal, so a wrong character often looks slowest. At noise 6 the attacker needs 400 samples to bring the mean's noise back to 6/√400 = 0.3 units."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-key-exchange') && (
      <Part
        id="part-key-exchange"
        index={5}
        eyebrow="Use case: key distribution"
        title="The hybrid handshake already on the web"
        lede="Key exchange moved first, because traffic recorded today can be read later. The bytes it adds fit in the first message each way."
      >
        <Split>
        <Prose>
          <p>
            In TLS 1.3, the protocol under HTTPS, the client sends a key share
            in its first message and the server answers with its own. The{' '}
            <LessonLink id="post_quantum_cryptography" /> lesson showed the
            hybrid that combines X25519 and ML-KEM-768 and why it is secure if
            either part is. As a TLS group it is named X25519MLKEM768. Here we
            count what it puts on the wire.
          </p>
          <p>
            The client sends 32 + 1,184 = 1,216 bytes: an X25519 public key and
            an ML-KEM encapsulation key. The server sends 32 + 1,088 = 1,120
            bytes. The server&apos;s whole first flight also carries its
            certificates and a signature; part 06 counts those.
          </p>
          <p>
            Size matters because of TCP, the transport under TLS. A new
            connection may send only about ten full segments, about 14,600
            bytes, before the first acknowledgement comes back (RFC 6928). A
            flight larger than that waits a whole extra round trip.
          </p>
          <p>
            Deployment dates as of mid-2026: Chrome turned on a Kyber hybrid by
            default in 2024 and moved to X25519MLKEM768 that November; Firefox
            and Safari followed, and large content delivery networks accept it.
            A growing share of web traffic is protected this way.
          </p>
        </Prose>

        <Figure
          id="handshake"
          label="The server's first flight, in bytes"
          caption="Each bar is what the server sends: grey is its key share, accent is the public keys and signatures that prove who it is. The dashed line is ten TCP segments, 14,600 bytes. The hybrid key share adds only 1,088 bytes to X25519's 32. Authentication is what grows: with ML-DSA-44 the flight passes the line, with FN-DSA-512 it does not. Remove the two timestamps and see which bars move back under."
        >
          <NsHandshake />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting the hybrid"
          question="Count the bytes of key shares both ways for X25519 alone and for X25519MLKEM768, and the server's first flight for each with an ECDSA P-256 chain of 448 bytes."
          steps={[
            { do: 'X25519: 32 out, 32 back, 64 in all.', why: 'One public key each way.' },
            { do: 'Hybrid: 1,216 out, 1,120 back, 2,336 in all.', why: 'Both key shares in each message.' },
            { do: 'Server flight: 32 + 448 = 480 bytes, against 1,120 + 448 = 1,568.', why: 'Key share plus authentication.' },
          ]}
          answer={<p>The hybrid adds 2,272 bytes to a handshake, and its server flight of 1,568 bytes is far under 14,600. Key exchange can move now at almost no cost; signatures are the hard part.</p>}
        />

        <Rail>
          <Takeaway>
            X25519MLKEM768 sends 1,216 bytes out and 1,120 back. It was turned
            on by default in major browsers in 2024 and costs no extra round trip.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Why would a server prefer X25519MLKEM768 to ML-KEM-768 alone, which is 64 bytes smaller?"
          answer="Because the hybrid is secure if either component is. ML-KEM is young in deployed code; if an attack or an implementation bug broke it, X25519 would still protect the session against everyone without a quantum computer."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-authentication') && (
      <Part
        id="part-authentication"
        index={6}
        eyebrow="Use cases: authentication, meetings and messaging"
        title="Signatures cost more, because there are so many of them"
        lede="A connection needs one key exchange but several signatures. That makes authentication the slow part of the migration."
      >
        <Split>
        <Prose>
          <p>
            A web server proves who it is with a <b>certificate chain</b>. The
            leaf certificate holds the server&apos;s public key and is signed by
            an intermediate certificate authority. The intermediate holds its
            own public key and is signed by a root, which the client already
            stores. The server also signs the handshake itself. And the leaf
            usually carries two <b>signed certificate timestamps</b>, signatures
            from public logs that record every certificate.
          </p>
          <p>
            That is two public keys and five signatures in every handshake. With
            ECDSA P-256 they take 448 bytes. With ML-DSA-44 they take 14,724,
            more than ten TCP segments on their own.
          </p>
          <p>
            Signatures are also less urgent than key exchange, for one reason:
            a forged signature only works once a quantum computer exists. Traffic
            cannot be recorded now and &quot;forged later&quot;. Two exceptions
            are urgent. A <b>root key</b> trusted for twenty years, and{' '}
            <b>firmware</b> in devices that will check updates against a built-in
            key for their whole life, must be post-quantum before a quantum
            computer exists. Hash-based signatures (SLH-DSA, and the stateful
            LMS and XMSS of NIST SP 800-208) are the usual choice for firmware,
            because their security rests only on the hash.
          </p>
          <p>
            Meetings and messaging moved early. Signal added a Kyber key to its
            protocol, PQXDH, in 2023. Apple&apos;s iMessage moved to PQ3 in 2024,
            which also refreshes post-quantum keys during a conversation. Zoom
            announced post-quantum end-to-end encryption for meetings in 2024.
            All three protect the key exchange; their identity keys and
            signatures were still classical at the time.
          </p>
        </Prose>

        <Figure
          id="chain"
          label="What a server sends to prove who it is"
          caption="The chain from root to leaf, the timestamps and the handshake signature. The client already holds the root, so the server sends two public keys (intermediate and leaf) and five signatures. Choose a scheme to see the bytes; remove the timestamps to see three signatures instead of five. SLH-DSA-SHA2-128s has 32-byte keys but 7,856-byte signatures, so its chain is the largest."
        >
          <NsChain />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A post-quantum chain"
          question="Count the authentication bytes with ML-DSA-44 (public key 1,312, signature 2,420), add the hybrid key share, and compare with ten segments. Then try FN-DSA-512 (897 and 666)."
          steps={[
            { do: 'ML-DSA-44: 2 × 1,312 + 5 × 2,420 = 2,624 + 12,100 = 14,724.', why: 'Two keys, five signatures.' },
            { do: 'Flight: 14,724 + 1,120 = 15,844 bytes, over 14,600.', why: 'One extra round trip.' },
            { do: 'FN-DSA-512: 2 × 897 + 5 × 666 = 5,124; flight 6,244.', why: 'It fits.' },
          ]}
          answer={<p>ML-DSA-44 pushes a typical handshake past ten segments; FN-DSA-512 does not, but it is still a draft and harder to implement safely. Proposals to send fewer signatures per handshake are under study for this reason.</p>}
        />

        <Rail>
          <Takeaway>
            A handshake carries two public keys and five signatures, so
            post-quantum authentication costs kilobytes per connection. Forgery
            needs a quantum computer at the time, so certificates can move later,
            but long-lived roots and firmware keys cannot wait.
          </Takeaway>
          <Trap
            claim="Signal and iMessage are fully post-quantum."
            truth="As of mid-2026 their key exchanges are post-quantum, which stops harvest now, decrypt later. Their identity signatures were still classical, which is safe until a quantum computer exists."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A smart meter installed in 2026 will run until 2041 and accepts only updates signed by a key built into it. Why must that key be post-quantum now, if forgery needs a quantum computer?"
          answer="Because the key cannot be changed once the meter is installed. If a quantum computer exists before 2041, an attacker could forge an update the meter would accept. The key it trusts must resist that attack for the meter's whole life."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-migration') && (
      <Part
        id="part-migration"
        index={7}
        eyebrow="Migration"
        title="What to move first, and where QKD fits"
        lede="An organisation has many systems. Mosca's inequality, applied to each one, puts them in order."
      >
        <Split>
        <Prose>
          <p>
            Mosca&apos;s inequality, from the{' '}
            <LessonLink id="post_quantum_cryptography" /> lesson: if x (years a
            system must stay protected) plus y (years to migrate it) exceeds z
            (years until a quantum computer that breaks today&apos;s keys), the
            system is already late. For confidentiality, x is how long the data
            must stay secret. For authentication, x is how long a deployed key
            must go on being trusted.
          </p>
          <p>
            Migration starts with an <b>inventory</b>: every system, what
            cryptography it uses, what it protects and for how long. The plan
            then sorts systems by x + y − z, most overdue first. Nobody knows z,
            so a plan is checked at several values.
          </p>
          <p>
            Three practices make a migration survivable. <b>Crypto agility</b>:{' '}
            code that can change algorithms by configuration, not by rewrite.
            <b> Hybrids</b> during the transition, so a young scheme is never the
            only protection. And <b>deadlines</b>: NIST IR 8547, an initial
            public draft of November 2024, proposes deprecating RSA and elliptic
            curve schemes at the 112-bit level after 2030 and disallowing them
            after 2035.
          </p>
          <p>
            Where does QKD fit? <LessonLink id="quantum_key_distribution" /> and{' '}
            <LessonLink id="qkd_in_practice" /> taught a different answer: a key
            whose secrecy rests on physics, not on a hard problem. It needs
            dedicated optical links, trusted relay nodes beyond a few hundred
            kilometres, and an authenticated classical channel, which in
            practice means signatures anyway. Post-quantum cryptography runs on
            existing networks and devices and covers signatures too. Several
            national agencies, including the UK NCSC and the US NSA, recommend
            post-quantum cryptography for most uses. QKD remains a choice for
            fixed, high-value links where its guarantee is worth the hardware.
          </p>
        </Prose>

        <Figure
          id="migration"
          label="Mosca's inequality over an inventory"
          caption="Each bar is one illustrative system: accent for x, the years it must stay protected, then grey for y, the years to migrate it. The vertical line is z. A bar that crosses the line is already late. At z = 15, three systems cross: the records archive, the code-signing root and the meter firmware. Drag z down to 10 and the VPN and the payment terminals join them; at 30 none is late."
        >
          <NsMigration />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Ordering two systems"
          question="At z = 15, compare the hospital archive (x = 25, y = 5) with the site-to-site VPN (x = 10, y = 3)."
          steps={[
            { do: 'Archive: 25 + 5 = 30 > 15, late by 15 years.', why: 'Records encrypted today must stay secret for 25 years.' },
            { do: 'VPN: 10 + 3 = 13 < 15, a margin of 2 years.', why: 'Inside the deadline, barely.' },
            { do: 'At z = 10 the VPN is 3 years late too.', why: 'Nobody knows z, so test more than one value.' },
          ]}
          answer={<p>The archive goes first, by a wide margin. Its traffic recorded today is already at risk, so its key exchange should be hybrid now and its stored data re-encrypted under keys that never crossed a classical-only channel.</p>}
        />

        <Rail>
          <Takeaway>
            Inventory every system, apply x + y against z to each, test several
            z, and move the overdue ones first, with hybrids and crypto agility.
            QKD and post-quantum cryptography solve different parts of the
            problem; most systems will use post-quantum cryptography.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A web shop keeps no card data, so x = 1, and needs y = 2 years to migrate. At what z is it late?"
          answer="Only if z is under 3 years: 1 + 2 = 3. It is the last system to move, and it gains most of its protection for free when its TLS library turns on the hybrid key exchange."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={8}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Seven claims, each next to the part and the reason that supports it."
      >
        <Split>
        <ProtocolRecap caption="The claims of this chapter, in part order." rows={RECAP} />

        <Rail>
          <Takeaway>
            The standards are chosen, sized and deployed. Key exchange has
            moved; signatures, firmware and roots are the long tail; and an
            implementation is only as safe as its constant-time code.
          </Takeaway>
          <SelfCheck
            question="In one sentence: why did key exchange move to post-quantum before signatures?"
            answer="Because recorded traffic can be decrypted later, while a signature can only be forged once a quantum computer exists, and because a hybrid key share costs about 2 kilobytes while a post-quantum certificate chain costs about 15."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here, and so does the Post-Quantum Cryptography elective, which has no capstone project. The lab below counts handshake bytes, runs the timing attack and plans a migration. For the physics-based alternative, compare with <LessonLink id="quantum_key_distribution" /> and <LessonLink id="qkd_in_practice" />.</>}
        settled={[
          'Describe the NIST process and why two finalists broke.',
          'Match each standard to its job, and read its security category.',
          'Explain how parameters follow from the best known attack, classical and quantum.',
          'Show why constant-time code matters, and name the other implementation attacks.',
          'Count the bytes of a hybrid handshake and a post-quantum certificate chain.',
          'Order a migration with Mosca\'s inequality, and compare post-quantum cryptography with QKD.',
        ]}
        deferred={[
          {
            k: 'Smaller signatures',
            v: 'Proposals to send fewer signatures in each handshake, and NIST\'s additional signature round (14 candidates in round 2 from October 2024), aim to cut the kilobytes of part 06. Their outcome was open in mid-2026.',
          },
          {
            k: 'Protocols beyond TLS',
            v: 'SSH, IPsec, DNSSEC, email and payment systems each have their own migration, with their own size limits.',
          },
          {
            k: 'Further reading',
            v: 'FIPS 203, 204 and 205 (NIST, August 2024). NIST IR 8413, the round 3 status report (2022), and NIST IR 8547, the transition draft (November 2024). D. J. Bernstein and T. Lange, "Post-quantum cryptography", Nature 549, 188 (2017). P. Kocher, "Timing attacks on implementations of Diffie-Hellman, RSA, DSS and other systems", CRYPTO 1996. A. Becker, L. Ducas, N. Gama and T. Laarhoven, SODA 2016, on sieving. NSA, CNSA 2.0 (2022). The IETF drafts on hybrid key exchange in TLS 1.3.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
