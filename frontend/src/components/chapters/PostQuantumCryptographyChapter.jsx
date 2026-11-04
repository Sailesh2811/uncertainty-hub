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
import PqcDiffieHellman from './figures/PqcDiffieHellman.jsx'
import PqcMosca from './figures/PqcMosca.jsx'
import PqcGrover from './figures/PqcGrover.jsx'
import PqcLweToy from './figures/PqcLweToy.jsx'
import PqcFailure from './figures/PqcFailure.jsx'
import PqcSizes from './figures/PqcSizes.jsx'
import PqcHybrid from './figures/PqcHybrid.jsx'
import ProtocolRecap from './figures/ProtocolRecap.jsx'
import './chapters.css'

/**
 * Post-Quantum Cryptography, the overview lesson of the Post-Quantum
 * Cryptography elective (after rsa_and_the_quantum_threat, before the four
 * family lessons and nist_standards_and_attacks), and a research-track
 * chapter: it completes on reading and ends on open questions.
 *
 * QKD (QTM 11) builds keys from physics. This chapter is about the other
 * answer to Shor's algorithm, the one actually being deployed: classical
 * public-key schemes built on problems nobody knows how to solve quickly with
 * a quantum computer. The argument runs in four steps.
 *
 *  - What breaks: public-key cryptography rests on factoring and discrete
 *    logarithms, Shor solves both, and the resource estimates have fallen.
 *  - When to move: recorded traffic can be read later, so Mosca's inequality
 *    puts the deadline earlier than the machine. Symmetric keys only double.
 *  - What replaces it: learning with errors, shown as a toy Regev encryption
 *    whose noise is both the security and the cause of decryption failures,
 *    then the NIST standards and their sizes.
 *  - How it is deployed: hybrid key exchange, the NIST transition dates, and
 *    where QKD fits, stated fairly.
 *
 * Every number comes from lib/crypto/lwe.js and is pinned in lwe.test.js and
 * in this chapter's test. The resource estimates and standards are cited, not
 * computed, and only the ones named in the brief are quoted.
 */

const FIGURES = ['dh', 'mosca', 'grover', 'lwe', 'failure', 'sizes', 'hybrid']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="rsa_and_the_quantum_threat" /> for RSA and why Shor breaks it, and <LessonLink id="quantum_key_distribution" /> for the comparison in part 07. Shor&apos;s and Grover&apos;s algorithms are used as results, not re-derived; modular arithmetic is explained as it comes</> },
  { k: 'Figures', v: '7, each computed from the arithmetic it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and this field\'s open research questions' },
]

const RECAP = [
  { part: '01', claim: 'RSA rests on factoring; Diffie-Hellman and elliptic curves rest on discrete logarithms.', rests: 'Recovering a private key from a public one is exactly one of those problems (Fig. 1).' },
  { part: '02', claim: 'Shor\'s algorithm solves both, and the estimated machine needed for RSA-2048 has shrunk.', rests: 'Both reduce to period finding. Gidney and Ekerå (2019): about 20 million noisy qubits; Gidney (2025): under a million.' },
  { part: '03', claim: 'If x + y > z, the migration is already late.', rests: 'Traffic recorded today can be decrypted whenever the machine arrives (Fig. 2).' },
  { part: '04', claim: 'Symmetric keys are not broken: Grover at best halves the bits, and AES-256 is the conservative choice.', rests: <>Grover needs about 2<sup>64</sup> serial AES circuits for AES-128, and M machines only gain √M (Fig. 3).</> },
  { part: '05', claim: 'Learning with errors is hard because of the noise, and the noise is also what limits decryption.', rests: 'Without e, elimination recovers s; with too much, decryption fails (Figs. 4 and 5).' },
  { part: '06', claim: 'ML-KEM, ML-DSA and SLH-DSA are standards since August 2024, and they are larger.', rests: 'FIPS 203, 204 and 205; a key exchange grows 35.5 times (Fig. 6).' },
  { part: '07', claim: 'A hybrid key exchange is secure if either component is.', rests: 'Both secrets go through one key derivation function (Fig. 7).' },
]

export default function PostQuantumCryptographyChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('post_quantum_cryptography', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="post_quantum_cryptography"
        title="Post-Quantum Cryptography"
        lede="A large quantum computer would break the public-key cryptography that protects almost every connection on the internet. Quantum key distribution is one response: keys from physics. This chapter is the other response, the one being deployed now: classical schemes built on problems a quantum computer is not known to solve quickly."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what public-key cryptography does, and which hard problem RSA, Diffie-Hellman and elliptic curves each rest on.</li>
            <li>Explain why Shor&apos;s algorithm breaks all three, and why falling resource estimates matter more than any predicted date.</li>
            <li>Apply Mosca&apos;s inequality to decide whether a system is already late to migrate.</li>
            <li>Say why Grover at best halves the bits of a symmetric key, and why AES-128 is not simply a 64-bit key.</li>
            <li>Encrypt and decrypt one bit with a toy learning with errors scheme, and say where its security and its failures come from.</li>
            <li>Name the NIST standards, read their sizes, and explain how a hybrid key exchange protects a connection during migration.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-public-key') && (
      <Part
        id="part-public-key"
        index={1}
        eyebrow="What public keys are for"
        title="Two strangers agree a secret over an open line"
        lede="Public-key cryptography does two jobs: key exchange and signatures. Each rests on a problem believed to be hard."
      >
        <Split>
        <Prose>
          <p>
            Symmetric encryption, such as AES, uses one secret key to encrypt and
            decrypt. It is fast, but both sides need the same key first. Two
            computers that have never met cannot simply send it, because anyone
            on the line would read it.
          </p>
          <p>
            Public-key cryptography solves that. Each party has a private key,
            kept secret, and a public key, published. It does two jobs. A{' '}
            <b>key exchange</b> lets two parties agree a shared secret over an
            open line. A <b>signature</b> lets anyone check, with a public key,
            that a message came from the holder of the matching private key.
          </p>
          <p>
            Diffie-Hellman key exchange works with arithmetic mod a prime p.
            Mod p means: keep only the remainder after dividing by p. Everyone
            agrees p and a base g. Alice picks a secret a and publishes
            A = g<sup>a</sup> mod p. Bob picks b and publishes
            B = g<sup>b</sup> mod p. Alice computes B<sup>a</sup> and Bob
            computes A<sup>b</sup>. Both equal g<sup>ab</sup> mod p, the shared
            secret.
          </p>
          <MathText value="B^{a} \equiv (g^{b})^{a} = g^{ab} = (g^{a})^{b} \equiv A^{b} \pmod p" display />
          <p>
            An eavesdropper sees p, g, A and B. To get the secret it must find a
            from A: the <b>discrete logarithm</b> problem. RSA rests on a
            different problem, <b>factoring</b>: its public key contains a
            product of two large primes, and anyone who can split that product
            into its primes can compute the private key. Elliptic-curve
            cryptography is Diffie-Hellman in a different group, the points of
            an elliptic curve, and rests on the discrete logarithm there.
          </p>
        </Prose>

        <Figure
          id="dh"
          label="Diffie-Hellman with p = 23 and g = 5"
          caption={<>The 22 cells are 5<sup>k</sup> mod 23 for k = 0 to 21. Drag Alice&apos;s a and Bob&apos;s b: their public numbers are the values in the highlighted cells, and both ends compute the same shared secret. Reading k back from a value is the discrete logarithm. Here you can read it off the row; for a 2048-bit p the row has about 2<sup>2048</sup> cells.</>}
        >
          <PqcDiffieHellman />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A key exchange you can check by hand"
          question="With p = 23 and g = 5, Alice picks a = 6 and Bob picks b = 15. Find A, B and the shared secret."
          steps={[
            { do: <>A = 5<sup>6</sup> mod 23. 5<sup>2</sup> = 25 = 2 mod 23, so 5<sup>6</sup> = 2<sup>3</sup> = 8.</>, why: 'Reduce mod 23 after each step to keep the numbers small.' },
            { do: <>B = 5<sup>15</sup> mod 23 = 19.</>, why: 'The same square and multiply steps.' },
            { do: <>Alice computes 19<sup>6</sup> mod 23 = 2. Bob computes 8<sup>15</sup> mod 23 = 2.</>, why: 'Both are 5⁹⁰ mod 23.' },
          ]}
          answer={<p>A = 8, B = 19, shared secret 2. An eavesdropper who tries 5<sup>0</sup>, 5<sup>1</sup>, ... in turn reaches 8 at the seventh try and learns a = 6. That search is trivial at p = 23 and hopeless at 2048 bits.</p>}
        />

        <Rail>
          <Takeaway>
            Key exchange and signatures need public-key cryptography. RSA rests
            on factoring; Diffie-Hellman and elliptic curves rest on the
            discrete logarithm.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="In the Diffie-Hellman exchange, which numbers travel over the open line, and which one problem must an eavesdropper solve?"
          answer={<>p, g, A and B travel openly. The eavesdropper must recover a from A = g<sup>a</sup> mod p (or b from B): the discrete logarithm. With a or b in hand it computes the shared secret exactly as Alice or Bob does.</>}
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-shor-break') && (
      <Part
        id="part-shor-break"
        index={2}
        eyebrow="What Shor breaks"
        title="Factoring and discrete logarithms are both period finding"
        lede="Shor's algorithm solves both problems in polynomial time on a large enough fault-tolerant quantum computer. How large has been estimated, and the estimate has fallen."
      >
        <Split lean>
        <Prose>
          <p>
            <LessonLink id="shors_algorithm" /> finds the period of a function:
            the smallest r with f(x + r) = f(x) for every x. Factoring N reduces
            to the period of a<sup>x</sup> mod N. The discrete logarithm reduces to the
            period of a function of two variables built from g and A. That
            lesson and <LessonLink id="rsa_and_the_quantum_threat" /> show the
            reduction for factoring; the point here is only the consequence. Both problems fall to the same algorithm, so RSA,
            Diffie-Hellman and elliptic-curve cryptography all fall together.
          </p>
          <p>
            The row in Fig. 1 already shows a period. 5<sup>k</sup> mod 23 repeats every
            22 steps. Shor finds such a period for numbers with thousands of
            bits, where writing the row out is impossible.
          </p>
          <p>
            A machine that can do this is called a <b>cryptographically
            relevant quantum computer</b> (CRQC). It needs error-corrected qubits
            built from many noisy physical ones. Two published estimates for
            breaking RSA-2048, a common key size, show how the requirement
            has moved:
          </p>
          <ul>
            <li>Gidney and Ekerå (2019): about 20 million noisy qubits, running for about 8 hours.</li>
            <li>Gidney (2025): under a million noisy qubits, running for under a week.</li>
          </ul>
          <p>
            Both assume a physical error rate of about 0.1% per gate and a
            surface-code cycle of one microsecond, which no machine yet
            delivers at that scale.
          </p>
          <p>
            The second estimate trades time for space: fewer qubits, a longer
            run. The drop came from better algorithms and better
            error-correction layouts, not from new hardware. That is why it
            matters. Nobody can say when the hardware will exist, but the
            target it has to reach has moved closer by more than a factor of
            twenty in six years, and it can move again.
          </p>
        </Prose>

        <Rail>
          <Trap
            claim="Quantum computers today have factored small numbers, so RSA-2048 is next."
            truth="Demonstrations on small numbers do not scale to 2048 bits; the estimates above need close to a million to tens of millions of physical qubits running error correction for hours to a week. The honest statement is that the target is known, it has shrunk, and no date can be read off it."
          />

          <Takeaway>
            Shor turns factoring and discrete logarithms into period finding,
            so every widely deployed public-key scheme falls to one machine.
            Estimates for that machine dropped from about 20 million to under a
            million noisy qubits between 2019 and 2025.
          </Takeaway>
        </Rail>
        </Split>

        <Worked
          title="Why the eavesdropper's search does not scale"
          question="In Fig. 1, trying k = 0, 1, 2, ... found a = 6 in 7 tries. How many tries could a 2048-bit prime need?"
          steps={[
            { do: 'The powers of g repeat with period 22 here, so at most 22 tries.', why: 'After one period the values repeat.' },
            { do: <>For a 2048-bit p the period can be about 2<sup>2048</sup>.</>, why: 'The period divides p − 1.' },
            { do: 'Better classical algorithms exist, but for well-chosen groups none is fast enough at these sizes.', why: 'That gap is the security.' },
          ]}
          answer={<p>Trying powers in turn is hopeless. Shor&apos;s algorithm does not try them: it reads the period from interference, which is why it alone breaks the scheme.</p>}
        />

        <SelfCheck
          question="Why does Shor's algorithm threaten elliptic-curve cryptography as well as RSA, when RSA is about factoring?"
          answer="Elliptic-curve cryptography rests on the discrete logarithm in the group of curve points, and Shor's algorithm also solves discrete logarithms by period finding. Both problems reduce to the same quantum step."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-mosca') && (
      <Part
        id="part-mosca"
        index={3}
        eyebrow="Harvest now, decrypt later"
        title="The deadline is set by how long your data must stay secret"
        lede="An attacker can record encrypted traffic today and decrypt it when a quantum computer exists. Mosca's inequality turns that into a test."
      >
        <Split>
        <Prose>
          <p>
            Encrypted traffic can be copied and stored. Storage is cheap. If the
            key exchange that protected it is later broken, the recording can be
            decrypted then. This is called <b>harvest now, decrypt later</b>.{' '}
            It means the danger to today&apos;s data starts today, not on the
            day a quantum computer is switched on.
          </p>
          <p>
            Michele Mosca (2015) put it as three numbers. x is how many years
            your data must stay secret. y is how many years it will take to
            migrate your systems to quantum-safe cryptography. z is how many
            years until a cryptographically relevant quantum computer exists.
          </p>
          <MathText value="x + y > z \quad\Rightarrow\quad \text{you are already late}" display />
          <p>
            The reasoning is short. Data sent just before the migration ends is
            still protected by the old scheme. It must stay secret x more years.
            So the old scheme must hold for x + y years from now. If the
            machine arrives sooner, at z, that data is exposed.
          </p>
          <p>
            Each number is an estimate, and z is the most uncertain. The test is
            still useful, because x and y are numbers an organisation can
            measure about itself. Medical records and state secrets have a large
            x. A fleet of embedded devices has a large y.
          </p>
        </Prose>

        <Figure
          id="mosca"
          label="Mosca's inequality on one time axis"
          caption="The upper bar is y (migration) followed by x (secrecy). The lower bar is z (years until a cryptographically relevant quantum computer). Drag the three sliders. Wherever the upper bar runs past the dashed line, recorded data is readable while it still matters, and the outlined stretch is how late you are. The figure takes your estimates; it predicts nothing."
        >
          <PqcMosca />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A hospital's records"
          question="Records must stay confidential for x = 10 years. Migration will take y = 5 years. Suppose z = 12. Is the hospital late?"
          steps={[
            { do: 'x + y = 10 + 5 = 15 years.', why: 'How long the old scheme must hold.' },
            { do: '15 > 12.', why: 'Compare with z.' },
            { do: 'Records sent in the last three years before migration ends are exposed while still confidential.', why: '15 − 12 = 3.' },
          ]}
          answer={<p>Late by 3 years, even though the quantum computer is still 12 years away. The only levers are y (migrate faster) and x (keep less data for less time).</p>}
        />

        <Rail>
          <Takeaway>
            Recorded traffic can be decrypted later. If x + y exceeds z, the
            migration is already late, whatever z turns out to be.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Signatures are not harvested in the same way. Why does a forged signature only matter after the quantum computer exists?"
          answer="A signature is checked when it is used. Breaking it later lets an attacker forge new signatures from then on, but cannot change a decision already made. Key exchange is different: a recording of today's traffic is decrypted later, so key exchange is migrated first."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-symmetric') && (
      <Part
        id="part-symmetric"
        index={4}
        eyebrow="Symmetric keys"
        title="Grover at best halves the bits of a key"
        lede="Symmetric ciphers and hash functions are not broken by Shor. Grover's search speeds up attacks on them by a square root, and a longer key restores the margin."
      >
        <Split>
        <Prose>
          <p>
            AES has no hidden structure like a period for Shor to find. The
            generic quantum attack is <LessonLink id="grovers_algorithm" />:
            searching N possible keys takes about (π/4)√N Grover iterations,
            where a classical search needs N/2 tries on average.
          </p>
          <p>
            A k-bit key has N = 2<sup>k</sup> keys, so Grover needs about
            2<sup>k/2</sup> iterations. For AES-128 that is about
            2<sup>64</sup> iterations; for AES-256, about 2<sup>128</sup>.
          </p>
          <p>
            This is often summarised as &ldquo;AES-128 has only 64-bit security
            against a quantum computer&rdquo;. That is an oversimplification.
            2<sup>64</sup> classical steps can be done in parallel by ordinary
            hardware. 2<sup>64</sup> Grover iterations cannot, for two
            reasons. First, the iterations are <b>serial</b>: each one runs a
            whole AES circuit on error-corrected qubits, and the next cannot
            start until it ends. Second, Grover <b>parallelises badly</b>.{' '}
            Split the key space across M machines and each must search
            2<sup>k</sup>/M keys, which takes √(2<sup>k</sup>/M) iterations.
            M machines shorten the run by √M, not by M.
          </p>
          <p>
            NIST still uses AES-128 key search as the yardstick for its lowest
            post-quantum security category and does not require replacing
            AES-128. AES-256 is the conservative choice, and some national
            guidance, such as the US NSA&apos;s, requires it. Hash functions
            behave in a similar way: finding an input with a given n-bit hash
            (a preimage) takes about 2<sup>n/2</sup> Grover iterations.
          </p>
        </Prose>

        <Figure
          id="grover"
          label="Classical and Grover key search, in powers of two"
          caption={<>Bars are log<sub>2</sub> of the steps. Pick a key length and drag m, where the number of machines is 2<sup>m</sup>. Classical search is 2<sup>k−1</sup>. One Grover machine is about 2<sup>k/2</sup>. With 2<sup>m</sup> machines, each runs about 2<sup>(k−m)/2</sup>: adding twenty powers of two of machines removes only ten from each run. The years assume, generously, one microsecond per iteration.</>}
        >
          <PqcGrover />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A million quantum computers against AES-128"
          question={<>Split an AES-128 search across 2<sup>20</sup> (about a million) machines, each running one Grover iteration per microsecond. How long does each machine run?</>}
          steps={[
            { do: <>One machine: (π/4) · 2<sup>64</sup> = 2<sup>63.65</sup> iterations.</>, why: 'log₂(π/4) = −0.35.' },
            { do: <>Each of 2<sup>20</sup> machines: 2<sup>63.65</sup> / √(2<sup>20</sup>) = 2<sup>53.65</sup> iterations.</>, why: 'The gain is √M = 1,024, not M = 1,048,576.' },
            { do: <>2<sup>53.65</sup> microseconds is about 448 years.</>, why: 'One machine alone would need about 459,000 years.' },
          ]}
          answer={<p>Each machine runs for about 448 years, and the microsecond per iteration is an optimistic assumption. AES-128 is not broken by this. AES-256 is the conservative choice because it keeps a large margin whatever the hardware does.</p>}
        />

        <Rail>
          <Trap
            claim="Quantum computers halve the security of everything."
            truth="Grover at best halves the bits of a symmetric key or hash, and in practice gains less, because its iterations are serial. A longer key restores the margin. Public-key schemes built on factoring and discrete logarithms lose everything, to Shor. The two threats need different responses."
          />
          <Takeaway>
            Grover turns a 2<sup>k</sup> key search into about 2<sup>k/2</sup>{' '}
            serial iterations, and M machines gain only √M. AES-128 is not
            broken; AES-256 is the conservative choice.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Why can't an attacker beat the √M penalty by running more machines for a shorter time each?"
          answer="Grover's speed-up comes from about √N iterations in sequence on one search space. Splitting into M pieces makes each piece M times smaller, so each run is √M times shorter. To cut the time by 1,000 you need a million machines."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-lwe') && (
      <Part
        id="part-lwe"
        index={5}
        eyebrow="Learning with errors"
        title="A system of equations that becomes hard when you add small errors"
        lede="The main family of new public-key schemes rests on learning with errors. A toy version encrypts one bit with numbers small enough to check by hand."
      >
        <Split>
        <Prose>
          <p>
            Take a secret vector s of n numbers mod q. Publish a matrix A with m
            rows and n columns of random numbers mod q, and the vector
          </p>
          <MathText value="b = A s + e \pmod q" display />
          <p>
            where e is a vector of small random <b>errors</b>, here whole
            numbers between −w and w. w is the noise width. The{' '}
            <b>learning with errors</b> problem (Regev, 2005) is: given A and b,
            find s. No known classical or quantum algorithm solves it quickly
            for suitable parameters.
          </p>
          <p>
            Without e it would be easy. b = A s is a system of linear equations,
            and Gaussian elimination solves it in a moment. The small errors are
            what make it hard: elimination combines rows, and combining rows
            adds their errors, so the answer it returns is wrong and gives no
            hint of how wrong.
          </p>
          <p>
            Regev&apos;s scheme encrypts one bit with the public key (A, b). To
            encrypt, pick a random subset of rows. Sum their rows of A to get u,
            and sum their entries of b to get a number. Add ⌊q/2⌋ if the bit is
            1. That total is v. The ciphertext is (u, v).
          </p>
          <p>
            To decrypt with s, compute d = v − ⟨u, s⟩ mod q, where ⟨u, s⟩ is
            the sum of the products of matching entries. The A s parts cancel
            and leave d = bit · ⌊q/2⌋ + N, where N is the sum of the chosen
            errors. If d is nearer 0 the bit is 0; if nearer q/2 it is 1.
          </p>
        </Prose>

        <Figure
          id="lwe"
          label="One bit through a toy LWE encryption"
          caption="n = 4, m = 8, q = 97. The table is the public key: each row of A with its b, and the secret error e. Ticked rows are the ones the encryption summed. The dial is the numbers 0 to 96 around a circle; the dot is d = v − ⟨u, s⟩. It sits N steps from 0 or from 48. Raise the noise width w and press New key and encryption until the dot lands in the wrong half."
        >
          <PqcLweToy />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Without the errors, elimination finds s"
          question="q = 97, s = (4, 9). The first two rows of A are (1, 2) and (3, 5). Solve for s from b, first without errors, then with e = (1, −1). A third row (10, 20) has error 2, so its b is 4·10 + 9·20 + 2 = 222 = 28 mod 97."
          steps={[
            { do: 'Without errors, b = (22, 57).', why: '1·4 + 2·9 = 22 and 3·4 + 5·9 = 57.' },
            { do: <>Eliminate: s<sub>1</sub> = 22 − 2s<sub>2</sub>, then 3(22 − 2s<sub>2</sub>) + 5s<sub>2</sub> = 57 gives s<sub>2</sub> = 9 and s<sub>1</sub> = 4.</>, why: 'Ordinary elimination, mod 97.' },
            { do: 'With errors, b = (23, 56). The same steps give s = (94, 13).', why: 'The errors pass through elimination and spread.' },
            { do: 'Check (94, 13) on the third row (10, 20): it predicts 36, but its b is 28.', why: 'The wrong s fits no other row.' },
          ]}
          answer={<p>Two errors of size 1 turned the right answer (4, 9) into (94, 13), and nothing about (94, 13) says how far it is from s. That is the hardness, in miniature.</p>}
        />

        <Rail>
          <Trap
            claim="The toy scheme here is a small version of a secure one."
            truth={<>It shows the mechanism only, and its parameters are insecure on purpose. With n = 4 and q = 97 there are 97<sup>4</sup>, under 89 million, possible secrets, and a laptop tries them all in seconds. ML-KEM-768 works in dimension 768 (three blocks of 256) with q = 3329, and its parameters are chosen from years of attack analysis.</>}
          />
          <Takeaway>
            Learning with errors: given A and b = A s + e mod q, find s. Without
            e, elimination solves it. With small e, no fast algorithm is known,
            classical or quantum.
          </Takeaway>
        </Rail>
        </Split>

        <Split>
        <Prose>
          <p>
            The noise has a cost. Decryption reads d correctly only while the
            accumulated noise N is smaller than about q/4. At q = 97, every
            |N| ≤ 23 decrypts and every |N| ≥ 25 fails; ±24 depends on the bit,
            because ⌊97/2⌋ = 48 is half a step short of q/2.
          </p>
          <p>
            With m = 8 rows and noise width w, N is at most 8w in size. At w = 2
            that is 16, so no ciphertext can fail. Above that, failures become
            possible, though they stay rare at first. Fig. 5 counts them in
            1,000 seeded trials: none at w = 6, 13 at w = 8, 102 at w = 12, and
            388 at w = 24, heading for one half, a coin toss.
          </p>
          <p>
            Raising q to 193 brings w = 12 back to zero failures. That is not
            free. What matters for security is the noise relative to q, so a
            larger q at the same noise makes the problem easier to attack. Real
            parameter sets balance the two so that failures are rare enough
            (far below one in a billion) while the noise keeps the problem
            hard.
          </p>
          <p>
            <LessonLink id="lattice_cryptography" /> takes this further: the
            lattices behind the problem, the attacks that set real parameters,
            and how module learning with errors builds ML-KEM and ML-DSA.
          </p>
        </Prose>

        <Figure
          id="failure"
          label="Decryption failures against noise width"
          caption="Each point is 1,000 seeded trials at n = 4, m = 8: a fresh key, a random bit and a fresh encryption each time. Up to the dashed line the worst-case noise 8w is under q/4, so no ciphertext can fail. Drag w to see the count rise; switch q to 193 and the curve moves right."
        >
          <PqcFailure />
        </Figure>
        </Split>

        <Worked
          title="Decrypting one bit by hand"
          question="Use the key from the elimination example, with a fourth row (7, 1) and error 0, so b = (23, 56, 28, 37). Encrypt the bit 1 with rows 1 and 3, then decrypt with s = (4, 9)."
          steps={[
            { do: 'u = (1, 2) + (10, 20) = (11, 22).', why: 'Sum the chosen rows of A.' },
            { do: 'v = 23 + 28 + 48 = 99 = 2 mod 97.', why: 'Sum their b entries and add ⌊97/2⌋ = 48 for the bit 1.' },
            { do: '⟨u, s⟩ = 11·4 + 22·9 = 242 = 48 mod 97.', why: 'The part an eavesdropper cannot compute without s.' },
            { do: 'd = 2 − 48 = −46 = 51 mod 97. Its distance from 0 is 46, more than 97/4.', why: 'Read as 1.' },
          ]}
          answer={<p>The bit is 1. d − 48 = 3, which is exactly N = 1 + 2, the errors of the two rows used. A larger N would have pushed d towards 0.</p>}
        />

        <SelfCheck
          question="Why must the encryption sum a random subset of rows, rather than using one row of the public key?"
          answer="One row (a, b) with b = ⟨a, s⟩ + e would give u = a and v = b + bit·48. Anyone holding the public key can see which row was used and subtract its b, which reveals the bit. Summing a random subset gives a u that, for suitable parameters, cannot be traced to its rows."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-mlkem') && (
      <Part
        id="part-mlkem"
        index={6}
        eyebrow="The new standards"
        title="ML-KEM, ML-DSA and SLH-DSA, and what they cost in bytes"
        lede="NIST published the first post-quantum standards in August 2024 after an open competition. They are larger than what they replace."
      >
        <Split>
        <Prose>
          <p>
            In August 2024 NIST published three standards:
          </p>
          <ul>
            <li><b>FIPS 203, ML-KEM</b>, from Kyber: a key encapsulation mechanism, the post-quantum form of a key exchange.</li>
            <li><b>FIPS 204, ML-DSA</b>, from Dilithium: a signature scheme.</li>
            <li><b>FIPS 205, SLH-DSA</b>, from SPHINCS+: a signature scheme built only on hash functions.</li>
          </ul>
          <p>
            A key encapsulation mechanism (KEM) works like this. One side
            publishes an encapsulation key. The other uses it to create a fresh
            shared secret and a ciphertext that carries it, and sends the
            ciphertext. Only the holder of the private key can recover the
            secret from it.
          </p>
          <p>
            ML-KEM and ML-DSA rest on module learning with errors, a structured
            version of part 05 that makes keys smaller and arithmetic faster.
            SLH-DSA rests only on the security of hash functions, which is
            better understood, at the cost of large signatures. Two more are on
            the way. FN-DSA, from Falcon, is a lattice signature with smaller
            signatures; its standard, FIPS 206, was still a draft in mid-2026. In
            March 2025 NIST selected HQC, based on error-correcting codes, as a
            backup KEM, so that not every key exchange depends on lattices; its
            final standard is expected around 2027.
          </p>
          <p>
            Lattices are one of five families of post-quantum schemes. Each
            rests on a different problem that is believed hard for quantum
            computers as well as classical ones:
          </p>
          <ul>
            <li><b>Lattices:</b> learning with errors and related problems. ML-KEM, ML-DSA and FN-DSA. See <LessonLink id="lattice_cryptography" />.</li>
            <li><b>Codes:</b> decoding a random-looking error-correcting code. Classic McEliece, proposed in 1978, and HQC. See <LessonLink id="code_and_hash_cryptography" />.</li>
            <li><b>Hashes:</b> inverting a hash function. SLH-DSA. Same lesson.</li>
            <li><b>Isogenies:</b> finding a map between two elliptic curves. SIKE, a candidate in the competition, was broken in 2022 by a classical attack. See <LessonLink id="isogeny_and_multivariate" />.</li>
            <li><b>Multivariate:</b> solving systems of quadratic equations. The Rainbow signature, a finalist, was also broken in 2022 by a classical attack. Same lesson.</li>
          </ul>
          <p>
            The two breaks of 2022 are why the standards spread their bets
            across assumptions rather than trusting one family.
          </p>
          <p>
            The cost is size. A classical X25519 key exchange sends a 32-byte
            public key each way. ML-KEM-768 sends a 1,184-byte encapsulation key
            and a 1,088-byte ciphertext back. An Ed25519 signature is 64 bytes;
            an ML-DSA-65 signature is 3,309 and its public key 1,952; an
            SLH-DSA-SHA2-128s signature is 7,856.
          </p>
        </Prose>

        <Figure
          id="sizes"
          label="Key and signature sizes, classical and post-quantum"
          caption="Bytes on the wire, on a linear scale, so the bars compare the way the bytes do. Grey bars are classical schemes, coloured bars post-quantum. Switch between key exchange and signatures. The post-quantum bars are tens of times longer, and a certificate chain carries several signatures and public keys."
        >
          <PqcSizes />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How much a key exchange grows"
          question="Count the bytes both directions for X25519 and for ML-KEM-768."
          steps={[
            { do: 'X25519: 32 + 32 = 64 bytes.', why: 'One public key each way.' },
            { do: 'ML-KEM-768: 1,184 + 1,088 = 2,272 bytes.', why: 'Encapsulation key one way, ciphertext back.' },
            { do: '2,272 / 64 = 35.5.', why: 'The ratio.' },
          ]}
          answer={<p>About 35 times larger, roughly 2 kilobytes more per connection. That fits in a handshake. Signatures cost more in practice, because a certificate chain carries several of them.</p>}
        />

        <Rail>
          <Takeaway>
            FIPS 203 (ML-KEM), FIPS 204 (ML-DSA) and FIPS 205 (SLH-DSA) were
            published in August 2024. They run on ordinary computers and cost
            kilobytes where the old schemes cost tens of bytes.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="Why standardise SLH-DSA when ML-DSA has signatures less than half its size?"
          answer="Because it rests on a different assumption. SLH-DSA needs only secure hash functions. If an attack on structured lattices were found, ML-DSA and ML-KEM would be affected together, and a hash-based signature would still stand. HQC plays the same role for key exchange."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-hybrid') && (
      <Part
        id="part-hybrid"
        index={7}
        eyebrow="Hybrid migration"
        title="Run the old and the new together, and keep the stronger"
        lede="The new schemes are young. Deployments combine them with the classical ones so that an attacker must break both."
      >
        <Split>
        <Prose>
          <p>
            Lattice schemes have been studied for decades, but far less than
            elliptic curves in deployed code. A <b>hybrid</b> key exchange runs
            both. In TLS 1.3, the protocol behind HTTPS, the common hybrid pairs
            X25519 with ML-KEM-768. Both shared secrets go into a{' '}
            <b>key derivation function</b>, a hash-based function that turns
            input secrets into a session key. Major browsers and content
            delivery networks have enabled such hybrids since 2024.
          </p>
          <p>
            The session key can only be computed by someone who knows both
            inputs. A quantum computer breaks X25519 but not ML-KEM. A future
            classical attack on ML-KEM would not break X25519. Only both
            together expose the key. The price is the sum of the sizes: 2,336
            bytes per exchange against 64.
          </p>
          <p>
            Governments have proposed dates. NIST&apos;s transition plan, NIST
            IR 8547, published as an initial public draft in November 2024,
            proposes to deprecate RSA and elliptic-curve schemes at
            the 112-bit security level after 2030, and to disallow RSA and
            elliptic-curve schemes at every security level after 2035.{' '}
            <LessonLink id="nist_standards_and_attacks" /> plans such a
            migration in detail.
          </p>
          <p>
            Where does QKD fit? <LessonLink id="quantum_key_distribution" />{' '}
            showed what it guarantees: a key whose
            secrecy follows from physics rather than from a hard problem. It
            also needs dedicated optical links, trusted nodes beyond a few
            hundred kilometres, and an authenticated classical channel, which
            in practice means classical or post-quantum signatures anyway.
            Several national security agencies, for example the UK NCSC and the
            US NSA, recommend post-quantum cryptography over QKD for most uses.
            QKD remains studied for fixed links where its guarantee is worth the
            hardware. <LessonLink id="quantum_networking" /> ends with the same
            comparison in brief.
          </p>
        </Prose>

        <Figure
          id="hybrid"
          label="A hybrid key exchange as a combiner"
          caption="Two shared secrets, from X25519 and ML-KEM-768, go through one key derivation function. Toggle what the attacker can break. Of the four cases, only breaking both exposes the session key. The readout shows the price in bytes."
        >
          <PqcHybrid />
        </Figure>
        </Split>

        <Split lean>
        <Rail>
          <Trap
            claim="QKD and post-quantum cryptography are rivals, and one must win."
            truth="They solve different parts of the problem with different costs. Post-quantum cryptography replaces software on existing networks and covers signatures too. QKD gives a key whose secrecy does not depend on a hard problem, on special links, and still needs authentication. Most systems will use post-quantum cryptography; a few links may add QKD."
          />
        </Rail>
        <Rail>
          <Takeaway>
            A hybrid key exchange is secure if either of its components is.
            It lets systems move to post-quantum key exchange now without
            betting everything on young schemes.
          </Takeaway>
          <RealWorld title="What has already moved">
            Key exchange moved first, because harvest now, decrypt later
            threatens it today. Signatures are moving more slowly: certificates
            are larger and every party in a chain must upgrade.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="An engineer proposes XOR-ing the two secrets instead of a key derivation function. Why use the function?"
          answer="The function is designed so its output stays unpredictable if either input is secret, and it binds the result to the handshake. A hash-based key derivation function is the standard, analysed way to combine them; ad hoc combinations have subtle failure modes, for example when one input is chosen by the attacker."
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
        <ProtocolRecap
          caption="The claims of this chapter, in part order."
          rows={RECAP}
        />

        <Rail>
          <Takeaway>
            Shor breaks today&apos;s public-key schemes; recorded traffic makes
            the deadline early; symmetric keys only need to double; and lattice
            schemes, deployed in hybrids, are the replacement being rolled out.
          </Takeaway>
          <SelfCheck
            question="In one sentence: why is key exchange being migrated before a quantum computer exists?"
            answer="Because traffic recorded today can be decrypted once one does, so data that must stay secret for x years is exposed if x plus the migration time exceeds the time until the machine."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The overview of this elective ends here. The lab below runs the toy LWE scheme, the Mosca calculator and the size comparison. Next, <LessonLink id="lattice_cryptography" /> opens the family this chapter used most; the code, hash, isogeny and multivariate families follow, and <LessonLink id="nist_standards_and_attacks" /> closes the elective with the standards, the attacks and migration. The open questions below are as they stood in October 2026.</>}
        settled={[
          'Say which hard problem RSA, Diffie-Hellman and elliptic curves rest on, and why Shor breaks all three.',
          'Apply Mosca\'s inequality to decide whether a migration is already late.',
          'Explain why Grover at best halves the bits of a symmetric key, and why AES-128 still stands.',
          'Encrypt and decrypt a bit with toy LWE, and say where its hardness and its failures come from.',
          'Name the 2024 standards and explain a hybrid key exchange.',
        ]}
        deferred={[
          {
            k: 'Lattice cryptanalysis',
            v: <>The security of ML-KEM and ML-DSA rests on the best known lattice attacks. Choosing parameters from those attacks is a field of its own; <LessonLink id="lattice_cryptography" /> begins it.</>,
          },
          {
            k: 'Implementations',
            v: <>Timing and power side channels, and decryption-failure attacks, target implementations rather than the mathematics. Constant-time code for these schemes is an active area, and <LessonLink id="nist_standards_and_attacks" /> covers the attacks.</>,
          },
          {
            k: 'Quantum resource estimates',
            v: 'The numbers in part 02 come from specific architectures and error models. Better algorithms and codes have lowered them before, and estimates for elliptic curves are a separate line of work.',
          },
          {
            k: 'Further reading',
            v: 'D. J. Bernstein and T. Lange, Post-quantum cryptography, Nature 549, 188 (2017), a short survey of the families. D. J. Bernstein, J. Buchmann and E. Dahmen (eds.), Post-Quantum Cryptography, Springer, a chapter per family. NIST IR 8413, the status report on the third round of the standardisation process (2022), for why each candidate was chosen or dropped. FIPS 203, 204 and 205 (August 2024), the standards themselves. Regev (2005) for learning with errors, and Gidney (2025) for the resource estimate in part 02.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
