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
import RsTrapdoor from './figures/RsTrapdoor.jsx'
import RsPowers from './figures/RsPowers.jsx'
import RsKeygen from './figures/RsKeygen.jsx'
import RsMalleable from './figures/RsMalleable.jsx'
import RsPrimality from './figures/RsPrimality.jsx'
import RsCost from './figures/RsCost.jsx'
import RsOrder from './figures/RsOrder.jsx'
import './chapters.css'

/**
 * RSA and the Quantum Threat, the first lesson of the Post-Quantum
 * Cryptography elective (AICTE: "Classical cryptography: RSA; Vulnerabilities:
 * Shor's algorithm; Hardware requirements and the need for PQC").
 *
 * Follows Stinson and Paterson, Cryptography: Theory and Practice (the RSA
 * chapter), Stallings, Cryptography and Network Security (public-key
 * cryptography and RSA), Rivest, Shamir and Adleman (1978), Shor (1997) and
 * Gidney and Ekerå (2021). The next lesson, post_quantum_cryptography, owns
 * Diffie-Hellman, the resource estimates in detail, Mosca's inequality and
 * Grover on AES; this one owns RSA itself and how Shor breaks it.
 *
 *  - 01 public keys, and the trapdoor: multiplying is easy, factoring is not.
 *  - 02 modular arithmetic, inverses by extended Euclid, Euler's theorem.
 *  - 03 an RSA key: generate, encrypt, decrypt, and why decryption works.
 *  - 04 signatures, and textbook RSA's flaws: deterministic, malleable.
 *  - 05 finding the primes: Fermat against Miller-Rabin.
 *  - 06 factoring classically: trial division, Pollard rho, the sieve.
 *  - 07 Shor: the factors from the order of a mod N.
 *  - 08 what breaks, what survives, and why post-quantum schemes exist.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/pqc/rsa.js; the chapter test pins them.
 */

const FIGURES = ['trapdoor', 'powers', 'keygen', 'malleable', 'primality', 'cost', 'order']

const RECORD = [
  { k: 'Assumes', v: <>School algebra and remainders. <LessonLink id="shors_algorithm" /> for the quantum half of part 07, used as a result here, and <LessonLink id="grovers_algorithm" /> for part 08.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Public-key cryptography needs a trapdoor: easy one way, hard back unless you hold a secret.', rests: 'Multiplying 1,000,003 by 1,000,033 is one step; trial division needs 500,002 divisions to undo it (Fig. 1).' },
  { claim: 'Powers of a mod N cycle, and Euler\'s theorem says a to the φ(N) is 1 when gcd(a, N) = 1.', rests: 'For N = 15 and a = 7 the order is 4, and φ(15) = 8 is a multiple of it (Fig. 2).' },
  { claim: 'An RSA key is N = pq, an exponent e, and d = e⁻¹ mod φ(N). Encrypt with mᵉ, decrypt with cᵈ.', rests: 'p = 61, q = 53, e = 17: N = 3233, d = 2753, and 65 encrypts to 2790 and back (Fig. 3).' },
  { claim: 'Textbook RSA is deterministic and malleable, so real systems pad: OAEP to encrypt, PSS to sign.', rests: 'Multiplying 2790 by 2¹⁷ mod 3233 gives 3017, which decrypts to 130 = 2 × 65 (Fig. 4).' },
  { claim: 'Keys need large random primes, found by testing random odd numbers with Miller-Rabin.', rests: '561 passes Fermat\'s test with base 2 and fails Miller-Rabin with base 2 (Fig. 5).' },
  { claim: 'The best classical attack, the number field sieve, grows faster than any power of the key length.', rests: '2048 bits: about 2 to the 116.9 operations, 4.9 × 10¹⁵ years at 10¹² a second (Fig. 6).' },
  { claim: 'Shor\'s algorithm finds the order r of a mod N; gcd(a to the r/2 ± 1, N) then gives the factors.', rests: 'N = 21, a = 2: r = 6, 2³ = 8, gcd(7, 21) = 7 and gcd(9, 21) = 3. 6 of the 11 bases work (Fig. 7).' },
  { claim: 'Shor breaks RSA, Diffie-Hellman and elliptic curves alike; symmetric keys only lose half their bits.', rests: 'Estimates for RSA-2048: about 20 million noisy qubits for about 8 hours (2019), under a million for under a week (2025).' },
]

export default function RsaThreatChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('rsa_and_the_quantum_threat', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="rsa_and_the_quantum_threat"
        title="RSA and the Quantum Threat"
        lede="RSA protects keys, software updates and signed documents across the internet. Its security rests on one belief: multiplying two primes is easy, and finding them again is hard. This lesson builds RSA from remainders up, makes and breaks toy keys, and then shows exactly which step a quantum computer makes easy."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Compute with remainders, find a modular inverse, and state Euler&apos;s theorem.</li>
            <li>Generate an RSA key from two primes, and encrypt, decrypt, sign and verify with it.</li>
            <li>Explain why textbook RSA is unsafe without padding.</li>
            <li>Test whether a number is prime the way key generation does.</li>
            <li>Compare the classical cost of factoring with the cost of Shor&apos;s algorithm.</li>
            <li>Turn the order of a mod N into the factors of N, and say when that fails.</li>
            <li>Say what a quantum computer breaks, what survives, and why new schemes are needed.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-public-key') && (
      <Part
        id="part-public-key"
        index={1}
        eyebrow="Public keys"
        title="A lock anyone can close and only you can open"
        lede="Public-key cryptography needs a calculation that is easy in one direction and hard in the other."
      >
        <Split>
        <Prose>
          <p>
            Encryption turns a message into a ciphertext that only the
            intended reader can turn back. With a symmetric cipher, such as
            AES, both sides use the same secret key. That is fast, but it
            leaves a problem: two computers that have never met cannot agree
            on a key without someone on the line reading it.
          </p>
          <p>
            Public-key cryptography solves this with two keys. The{' '}
            <b>public key</b> is published, and anyone can use it to
            encrypt a message to you. The <b>private key</b> stays with you,
            and only it can decrypt. In practice the public-key step is used
            once, to send a fresh symmetric key, and AES does the bulk work.
          </p>
          <p>
            This needs a <b>trapdoor</b>: a calculation that is easy to do,
            hard to undo, and easy again for someone who holds a secret. RSA
            uses multiplication. Multiplying two primes p and q to get
            N = pq takes one step. Recovering p and q from N alone means
            searching for a factor.
          </p>
          <p>
            Fig. 1 makes the gap concrete. For N = 3233 the search is short.
            For N = 1,000,036,000,099, the product of two seven-digit primes,
            the simplest search needs half a million divisions while the
            multiplication still took one step. Real RSA moduli have 617
            decimal digits, and no known classical method finds their factors
            in any practical time.
          </p>
        </Prose>

        <Figure
          id="trapdoor"
          label="Multiplying against factoring"
          caption="Choose a modulus. The first row is the work to make it: one multiplication. The next two rows are the work to undo it: trial division tries 2, then every odd number up to √N; Pollard rho, a cleverer search, needs far fewer steps but still grows with N. Move from 3233 to 1,000,036,000,099 and watch the factoring rows grow while the multiplying row stays at 1."
        >
          <RsTrapdoor />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting a trial division"
          question="Trial division tries 2, then 3, 5, 7, and so on. How many divisions does it take to find a factor of N = 3233?"
          steps={[
            { do: 'The smallest factor is 53, since 3233 = 53 × 61.', why: 'The search stops at the first factor it meets.' },
            { do: 'Divisions: 1 for 2, then the odd numbers 3, 5, ..., 53, which are 26 more.', why: 'From 3 to 53 in steps of 2 is 26 numbers.' },
            { do: 'Total: 27 divisions.', why: '1 + 26.' },
          ]}
          answer={<p>27 divisions. For a modulus with two 300-digit factors the same method would need about 10³⁰⁰ divisions, which is why real attacks use far better methods, and why even those fail.</p>}
        />

        <Rail>
          <Takeaway>
            Public-key cryptography needs a trapdoor. RSA&apos;s is: N = pq
            is easy to compute, and p and q are hard to recover from N.
          </Takeaway>

          <Trap
            claim="The public key is a weaker copy of the private key."
            truth="Both come from the same primes, but the public key reveals only N and e. Getting the private key from them is, as far as anyone knows, as hard as factoring N."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A user publishes N = 10403. How many trial divisions find a factor, given that 10403 = 101 × 103?"
          answer="One division by 2, then the odd numbers 3 to 101, which are 50 more: 51 divisions."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-modular') && (
      <Part
        id="part-modular"
        index={2}
        eyebrow="Modular arithmetic"
        title="Arithmetic on a clock"
        lede="RSA is ordinary arithmetic where only the remainder after dividing by N is kept."
      >
        <Split>
        <Prose>
          <p>
            Write a mod N for the remainder when a is divided by N. So
            17 mod 5 = 2, because 17 = 3 × 5 + 2. Two numbers are{' '}
            <b>congruent</b> mod N, written a ≡ b (mod N), when they leave
            the same remainder. Arithmetic mod N works like a clock with N
            hours: adding and multiplying both wrap around.
          </p>
          <p>
            A <b>modular inverse</b> of a is a number d with a·d ≡ 1 (mod N).
            It exists exactly when a and N share no factor, that is when
            gcd(a, N) = 1, where gcd is the greatest common divisor. The{' '}
            <b>extended Euclidean algorithm</b> finds it. Euclid&apos;s
            algorithm finds the gcd by repeated division; keeping track of the
            quotients lets you write the gcd as a·x + N·y, and then x is the
            inverse.
          </p>
          <p>
            Now take powers. Fig. 2 lists a⁰, a¹, a², ... mod N. When
            gcd(a, N) = 1 the list always comes back to 1 and then repeats.
            The smallest r &gt; 0 with a<sup>r</sup> ≡ 1 is the{' '}
            <b>order</b> of a mod N. Part 07 shows that finding this order
            is what a quantum computer does.
          </p>
          <p>
            Euler&apos;s <b>totient</b> φ(N) counts the numbers from 1 to N
            that share no factor with N. For N = pq with p and q prime,
            φ(N) = (p − 1)(q − 1). Euler&apos;s theorem says
          </p>
          <MathText value="a^{\varphi(N)} \equiv 1 \pmod N \quad \text{whenever } \gcd(a, N) = 1" display />
          <p>
            In Fig. 2 this shows up as a fact you can check: the order r always
            divides φ(N). RSA decryption works because of this theorem.
          </p>
        </Prose>

        <Figure
          id="powers"
          label="Powers of a mod N come back to 1"
          caption="Each tile is a power a⁰, a¹, a², ... reduced mod N, and the tiles equal to 1 are outlined. Choose N and a. For N = 15 and a = 7 the powers run 1, 7, 4, 13 and back to 1, so the order r is 4. Below, φ(N) is 8, and φ(N) ÷ r is a whole number for every choice: that is Euler's theorem."
        >
          <RsPowers />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The inverse of 17 mod 3120"
          question="RSA will need d with 17d ≡ 1 (mod 3120). Find it with the extended Euclidean algorithm."
          steps={[
            { do: '3120 = 183 × 17 + 9.', why: 'Divide the larger by the smaller.' },
            { do: '17 = 1 × 9 + 8, then 9 = 1 × 8 + 1.', why: 'Keep dividing until the remainder is 1, the gcd.' },
            { do: '1 = 9 − 8 = 9 − (17 − 9) = 2 × 9 − 17.', why: 'Work back up, substituting each remainder.' },
            { do: '1 = 2 × (3120 − 183 × 17) − 17 = 2 × 3120 − 367 × 17.', why: 'Substitute 9 = 3120 − 183 × 17.' },
            { do: 'So 17 × (−367) ≡ 1, and −367 + 3120 = 2753.', why: 'Add 3120 to make the inverse positive.' },
          ]}
          answer={<p>d = 2753. Check: 17 × 2753 = 46,801 = 15 × 3120 + 1.</p>}
        />

        <Rail>
          <Takeaway>
            a mod N is a remainder. An inverse mod N exists when the gcd is 1,
            and extended Euclid finds it. Euler: a to the φ(N) ≡ 1 mod N.
          </Takeaway>

          <Trap
            claim="Every number has an inverse mod N."
            truth="Only numbers with gcd(a, N) = 1 do. Mod 15, the number 5 has no inverse: 5 times anything is 0, 5 or 10 mod 15, never 1."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What is φ(21), and what does Euler's theorem predict for 2¹² mod 21?"
          answer="21 = 3 × 7, so φ(21) = 2 × 6 = 12, and 2¹² ≡ 1 (mod 21). In Fig. 2 the order of 2 mod 21 is 6, which divides 12."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-rsa') && (
      <Part
        id="part-rsa"
        index={3}
        eyebrow="An RSA key"
        title="Two primes, two exponents, one modulus"
        lede="Key generation is four lines of arithmetic. Encryption and decryption are one power each."
      >
        <Split>
        <Prose>
          <p>
            Rivest, Shamir and Adleman published the scheme in 1978. To make a
            key:
          </p>
          <ol>
            <li>Choose two large random primes p and q.</li>
            <li>Compute N = pq and φ(N) = (p − 1)(q − 1).</li>
            <li>Choose a public exponent e with gcd(e, φ(N)) = 1. Today almost everyone uses e = 65537.</li>
            <li>Compute the private exponent d = e⁻¹ mod φ(N), by extended Euclid.</li>
          </ol>
          <p>
            The public key is (N, e). The private key is d, and p, q and φ(N)
            must stay secret too, because any of them gives d.
          </p>
          <p>
            A message is first turned into a number m smaller than N. Then
          </p>
          <MathText value="c = m^{e} \bmod N, \qquad m = c^{d} \bmod N" display />
          <p>
            Why does decryption give m back? Because ed ≡ 1 mod φ(N), we can
            write ed = 1 + kφ(N) for some whole number k. Then
            c<sup>d</sup> = m<sup>ed</sup> = m · (m<sup>φ(N)</sup>)<sup>k</sup>,{' '}
            and Euler&apos;s theorem turns the bracket into 1. (The case where
            m shares a factor with N also works, by a short extra argument
            on p and q separately.)
          </p>
          <p>
            Large powers are cheap. <b>Repeated squaring</b> computes m², m⁴,
            m⁸, ... and multiplies together the ones the exponent&apos;s
            binary digits select. A 2048-bit exponent needs about 2048
            squarings, not 2<sup>2048</sup> multiplications. With e = 65537,
            which is 2¹⁶ + 1, encryption needs only 16 squarings and one
            multiplication.
          </p>
        </Prose>

        <Figure
          id="keygen"
          label="Make a key and use it"
          caption="Choose two primes and an exponent e. The figure computes N, φ(N) and the private exponent d, then encrypts the message m and decrypts the result. With the defaults, p = 61, q = 53 and e = 17, it gives N = 3233 and d = 2753, and m = 65 encrypts to 2790 and decrypts back to 65. Set e to 3: the figure refuses, because 3 divides φ(N) = 3120, so 3 has no inverse."
        >
          <RsKeygen />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The textbook key, end to end"
          question="p = 61, q = 53, e = 17. Build the key and encrypt m = 65."
          steps={[
            { do: 'N = 61 × 53 = 3233; φ(N) = 60 × 52 = 3120.', why: 'The modulus and the totient.' },
            { do: 'gcd(17, 3120) = 1, and d = 2753.', why: 'The inverse found in part 02.' },
            { do: 'c = 65¹⁷ mod 3233 = 2790.', why: 'Encrypt with the public key. 17 is 10001 in binary: 4 squarings and 1 multiplication.' },
            { do: '2790 to the 2753 mod 3233 = 65.', why: 'Decrypt with the private key: 11 squarings and 4 multiplications.' },
          ]}
          answer={<p>Public key (3233, 17), private key 2753, and 65 → 2790 → 65.</p>}
        />

        <Rail>
          <Takeaway>
            N = pq, d = e⁻¹ mod (p − 1)(q − 1). Encrypt c = mᵉ mod N; decrypt
            m = cᵈ mod N. Euler&apos;s theorem is why it works.
          </Takeaway>

          <RealWorld title="Sizes in use">
            A 2048-bit modulus has 617 decimal digits and each prime about
            309. RSA-2048 is the common minimum today, and 3072 or 4096 bits
            are used where keys must last.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Someone learns φ(N) = 3120 for the public key (3233, 17). Can they decrypt?"
          answer="Yes. They compute d = 17⁻¹ mod 3120 = 2753 by extended Euclid. Knowing φ(N) is as good as knowing p and q."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-flaws') && (
      <Part
        id="part-flaws"
        index={4}
        eyebrow="Signatures and padding"
        title="Signing with the private key, and why the bare formula is unsafe"
        lede="The same two exponents give signatures. The bare formulas, textbook RSA, leak information that real systems must hide."
      >
        <Split>
        <Prose>
          <p>
            Run RSA the other way round and you get a <b>signature</b>. The
            owner of d signs m by computing s = m<sup>d</sup> mod N. Anyone
            with the public key checks that s<sup>e</sup> mod N equals m.
            Only the holder of d could have made s.
          </p>
          <p>
            The formulas so far are called <b>textbook RSA</b>, and they have
            two flaws. The first: they are <b>deterministic</b>. The same
            message always gives the same ciphertext. If an attacker knows the
            message is one of a few values, say yes or no, they encrypt each
            guess with the public key and compare.
          </p>
          <p>
            The second: they are <b>malleable</b>. Anyone can change a
            ciphertext in a controlled way without reading it. Multiply c by
            k<sup>e</sup> mod N, and the result decrypts to k·m mod N, because
            (k·m)<sup>e</sup> = k<sup>e</sup>m<sup>e</sup>. Fig. 4 doubles an
            amount without ever learning it.
          </p>
          <p>
            Real systems therefore <b>pad</b> the message before the power:
            random bytes and structure are added so that the same message
            never encrypts the same way twice and a tampered ciphertext fails
            a check. OAEP is the standard padding for encryption and PSS for
            signatures. Signatures are also made on a hash of the message,
            not on the message itself. This lesson keeps to textbook RSA
            because it shows the algebra; never use it as it is.
          </p>
        </Prose>

        <Figure
          id="malleable"
          label="Changing a ciphertext without reading it"
          caption="The textbook key (N = 3233, e = 17) encrypts the message 65 as 2790. Someone in the middle multiplies 2790 by k to the 17 mod 3233 and passes it on. Drag k. The receiver decrypts k times 65 mod 3233: with k = 2 the tampered ciphertext is 3017 and it decrypts to 130. The attacker never learned 65."
        >
          <RsMalleable />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Sign and verify"
          question="Sign m = 65 with the textbook private key d = 2753, and verify the signature with (3233, 17)."
          steps={[
            { do: 's = 65 to the 2753 mod 3233 = 588.', why: 'Sign with the private exponent.' },
            { do: '588¹⁷ mod 3233 = 65.', why: 'Verify with the public exponent.' },
            { do: 'It matches m, so the signature is accepted.', why: 'Only the holder of d could produce a value that verifies.' },
          ]}
          answer={<p>s = 588, and it verifies. Changing even one digit of s makes the check fail.</p>}
        />

        <Rail>
          <Takeaway>
            Sign s = mᵈ, verify sᵉ = m. Textbook RSA is deterministic and
            malleable, so real RSA always pads: OAEP to encrypt, PSS to sign.
          </Takeaway>

          <Trap
            claim="If the ciphertext looks random, RSA is safe to use as it is."
            truth="Textbook RSA lets an attacker test guesses and scale a hidden message. Its security comes from the padding as much as from the hard problem."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With the textbook key, the messages are 0 for no and 1 for yes. An attacker sees the ciphertext 1. What was sent?"
          answer="Yes. 1 to any power is 1, so the ciphertext of 1 is 1, and 0 encrypts to 0. Small or guessable messages are exactly what padding exists for."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-primes') && (
      <Part
        id="part-primes"
        index={5}
        eyebrow="Finding the primes"
        title="Testing random numbers until one is prime"
        lede="Key generation needs two 1024-bit primes. They are found by guessing and testing, and the test must not be fooled."
      >
        <Split>
        <Prose>
          <p>
            Primes are common enough to find by guessing. The prime number
            theorem says that near a number x about one in ln x numbers is
            prime, where ln is the natural logarithm. Near 2¹⁰²⁴, ln x is
            about 710, so about one odd number in 355 is prime. Key generation
            picks random odd numbers of the right size and tests each one.
          </p>
          <p>
            Testing by division is far too slow at this size. A faster test
            comes from Fermat: if n is prime, then a<sup>n − 1</sup> ≡ 1
            (mod n) for every a not divisible by n. So if
            2<sup>n − 1</sup> mod n is not 1, n is certainly composite. The
            trouble is the converse. Some composite numbers pass: 341 passes
            with base 2, and 561 passes with every base that shares no factor
            with it. Numbers like 561 are called Carmichael numbers.
          </p>
          <p>
            The <b>Miller-Rabin test</b> asks a stricter question of the same
            power. Write n − 1 = 2<sup>s</sup> · d with d odd. For a prime n,
            the sequence a<sup>d</sup>, a<sup>2d</sup>, ..., squared step by
            step, either starts at 1 or reaches −1 before it reaches 1,
            because the only square roots of 1 mod a prime are 1 and −1. A
            composite n fails this for at least three quarters of the
            bases. Repeating it with several bases makes a wrong answer
            vanishingly unlikely.
          </p>
        </Prose>

        <Figure
          id="primality"
          label="Fermat against Miller-Rabin, base 2"
          caption="Choose n. Each row says what a test with base 2 concludes, and the last row gives the truth by trial division. 61 and 7919 are prime and pass both tests. 3233 fails both. 341 and 561 are the interesting ones: Fermat's test calls them probably prime, Miller-Rabin catches them."
        >
          <RsPrimality />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Miller-Rabin catches 341"
          question="341 passes Fermat's test with base 2. Run Miller-Rabin with base 2."
          steps={[
            { do: '340 = 2² × 85, so s = 2 and d = 85.', why: 'Strip the factors of 2 from n − 1.' },
            { do: '2⁸⁵ mod 341 = 32.', why: 'Not 1 and not −1, so keep squaring.' },
            { do: '32² mod 341 = 1024 mod 341 = 1.', why: 'One squaring reaches 1 without passing −1 = 340.' },
            { do: '32 is a square root of 1 that is neither 1 nor −1.', why: 'That cannot happen mod a prime.' },
          ]}
          answer={<p>341 is composite. Indeed 341 = 11 × 31. Fermat&apos;s test saw only the final 1 and missed the step before it.</p>}
        />

        <Rail>
          <Takeaway>
            Primes are found by testing random odd numbers. Fermat&apos;s test
            can be fooled; Miller-Rabin with several bases cannot, in
            practice.
          </Takeaway>

          <RealWorld title="When generation goes wrong">
            The primes must be random. Keys made by weak random number
            generators have shared a prime, and then one gcd of the two
            moduli factors both. Surveys of public keys have found such
            pairs in real devices.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="About how many random odd 1024-bit numbers does key generation test, on average, to find one prime?"
          answer="About 355, since one number in about 710 near 2¹⁰²⁴ is prime and only odd numbers are tried."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-classical') && (
      <Part
        id="part-classical"
        index={6}
        eyebrow="Factoring classically"
        title="How hard is factoring?"
        lede="RSA is only as safe as the best factoring method. The best known classical one is slow, but not as slow as a search."
      >
        <Split>
        <Prose>
          <p>
            For a b-bit modulus, trial division needs about 2<sup>b/2</sup>{' '}
            divisions, because it searches up to √N. <b>Pollard&apos;s rho</b>{' '}
            does better. It walks a pseudo-random sequence mod N and waits
            for two values to collide mod the hidden prime p, which takes
            about √p steps, roughly 2<sup>b/4</sup>. On
            1,000,036,000,099 it needs 478 steps against half a million
            divisions.
          </p>
          <p>
            The best known method is the <b>general number field sieve</b>.{' '}
            Its cost is <b>sub-exponential</b>: it grows faster than any
            power of b, but slower than 2 to any fixed fraction of b. Fig. 6
            puts all of them on one scale, counted as powers of two, so each
            step to the right doubles the work.
          </p>
          <p>
            Two numbers matter in that figure. First, doubling the key from
            1024 to 2048 bits multiplies the sieve&apos;s work by about 2 to
            the 30, a billion. That is why key sizes rise in large steps.
            Second, Shor&apos;s algorithm, counted in quantum gates, grows only
            as b³: doubling the key multiplies it by about 8.
          </p>
          <p>
            Nobody has proved factoring is hard. RSA rests on the fact that
            decades of effort have not found a fast classical method. The
            largest RSA challenge modulus factored in public, RSA-250 (829
            bits), took about 2,700 CPU core-years in 2020.
          </p>
        </Prose>

        <Figure
          id="cost"
          label="The work to factor a modulus"
          caption="Choose a key size. Each bar is the work as a power of two: trial division about 2 to the b/2, Pollard rho about 2 to the b/4, the number field sieve from its standard formula, and Shor's algorithm as a count of quantum gates. The readout converts the sieve to years on a machine doing a million million operations a second. At 2048 bits the sieve needs about 2 to the 116.9 operations, 4.9 × 10¹⁵ years; Shor needs about 2 to the 31.3 gates."
        >
          <RsCost />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="What doubling the key does"
          question="Use Fig. 6 to compare going from 512 to 1024 bits for the sieve and for Shor's algorithm."
          steps={[
            { do: 'Sieve: 2 to the 63.9 at 512 bits, 2 to the 86.8 at 1024.', why: 'Read the third bar at each size.' },
            { do: 'Ratio: 2 to the 22.8, about 7.5 million.', why: 'Subtract the unrounded exponents.' },
            { do: 'Shor: 2 to the 25.3 and 2 to the 28.3, a ratio of 2³ = 8.', why: 'A cube: doubling b multiplies by 8.' },
          ]}
          answer={<p>The classical work grows by millions per doubling; the quantum work by 8. Defending by longer keys works against a classical attacker and fails against a quantum one.</p>}
        />

        <Rail>
          <Takeaway>
            Best classical factoring: the number field sieve, sub-exponential.
            2048 bits is out of reach. Shor&apos;s cost grows as b³.
          </Takeaway>

          <Trap
            claim="Factoring is proved to be hard, so RSA is proved secure."
            truth="Neither is proved. RSA rests on the absence of a fast classical method after decades of search, and on padding. Against a quantum computer the method is known."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="About how many trial divisions would a 2048-bit modulus need?"
          answer="About 2 to the 1024, roughly 10³⁰⁸. The sieve needs far fewer, about 2 to the 117, and even that is out of reach."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-shor') && (
      <Part
        id="part-shor"
        index={7}
        eyebrow="Shor's algorithm"
        title="Factoring from a period"
        lede="Shor's algorithm does not search for factors. It finds the order of a number mod N, and ordinary arithmetic does the rest."
      >
        <Split>
        <Prose>
          <p>
            Pick a number a with 1 &lt; a &lt; N. If gcd(a, N) &gt; 1 you have
            found a factor by luck. Otherwise a has an order r mod N, the
            period of the powers in Fig. 2.
          </p>
          <p>
            Suppose r is even. Then a<sup>r</sup> − 1 ≡ 0 factors as
          </p>
          <MathText value="(a^{r/2} - 1)(a^{r/2} + 1) \equiv 0 \pmod N" display />
          <p>
            N divides the product. If N divides neither bracket, each bracket
            shares a factor with N, and gcd(a<sup>r/2</sup> ± 1, N) gives it.
            This fails in two cases: r is odd, or a<sup>r/2</sup> ≡ −1, which
            makes the second bracket 0. Then you pick another a. At least half
            of all a work, so a few tries suffice.
          </p>
          <p>
            Everything above is classical and fast. The one hard step is
            finding r, which for a 2048-bit N can be about as large as N
            itself. A quantum computer finds it with a superposition over all
            exponents, modular exponentiation, and a quantum Fourier
            transform that reads off the period. The{' '}
            <LessonLink id="shors_algorithm" /> lesson builds that circuit and
            the continued-fraction step that turns its output into r. Here we
            take r as given and do the rest.
          </p>
        </Prose>

        <Figure
          id="order"
          label="From an order to the factors"
          caption="Choose N and a. The figure finds the order r by brute force, the step a quantum computer would do, then computes a to the r/2 and the two gcds. N = 21, a = 2: r = 6, 2³ = 8, and gcd(7, 21) = 7, gcd(9, 21) = 3. a = 4 fails because its order 3 is odd; a = 5 fails because 5³ ≡ 20 ≡ −1. The bottom row counts how many bases work: 6 of 11 for N = 21."
        >
          <RsOrder />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Breaking the textbook key"
          question="Factor N = 3233 with Shor's reduction. Try a = 2, then a = 3."
          steps={[
            { do: 'a = 2: the order is 780, and 2 to the 390 mod 3233 = 3232 = −1.', why: 'The second failure case: try another a.' },
            { do: 'a = 3: the order is 260, and 3 to the 130 mod 3233 = 794.', why: 'Even order, and 794 is not −1.' },
            { do: 'gcd(793, 3233) = 61 and gcd(795, 3233) = 53.', why: '793 = 13 × 61 and 795 = 3 × 5 × 53.' },
            { do: 'Then φ(N) = 60 × 52 = 3120 and d = 2753.', why: 'With the factors, the private key follows as in part 03.' },
          ]}
          answer={<p>3233 = 53 × 61, and the private key is recovered. Of the 3119 bases coprime to 3233, 1950 give the factors this way.</p>}
        />

        <Rail>
          <Takeaway>
            Shor: find the order r of a mod N with a quantum computer; then
            gcd(a to the r/2 ± 1, N) gives the factors, unless r is odd or a
            to the r/2 ≡ −1.
          </Takeaway>

          <Trap
            claim="A quantum computer tries every possible factor at once."
            truth="It finds a period, using interference in a Fourier transform. The factors come afterwards from two gcds on an ordinary computer."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="For N = 15 and a = 7, the order is 4. What are the factors?"
          answer="7² = 49 ≡ 4 mod 15. gcd(3, 15) = 3 and gcd(5, 15) = 5, so 15 = 3 × 5."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-threat') && (
      <Part
        id="part-threat"
        index={8}
        eyebrow="What breaks, what survives"
        title="The whole of today's public-key cryptography, and what to do about it"
        lede="Shor's algorithm breaks more than RSA. Symmetric cryptography survives with longer keys."
      >
        <Split>
        <Prose>
          <p>
            Shor&apos;s method is period finding, and the same idea solves the{' '}
            <b>discrete logarithm</b> problem: given g and g<sup>x</sup> mod p,
            find x. Diffie-Hellman key exchange and elliptic curve
            cryptography rest on that problem, so they fall too. Together with
            RSA, that is almost all public-key cryptography in use today.
          </p>
          <p>
            No machine that can do this exists yet. Published estimates for
            RSA-2048 assume error-corrected qubits built from many noisy
            physical ones. Gidney and Ekerå (2019) estimated about 20 million
            noisy qubits running for about 8 hours. Gidney (2025) brought it
            to under a million noisy qubits running for under a week. The
            largest devices today have on the order of a thousand physical
            qubits, without the error correction these estimates assume.
          </p>
          <p>
            The threat is still current, because encrypted traffic can be
            recorded now and decrypted when such a machine arrives: harvest
            now, decrypt later. Mosca&apos;s inequality turns that into a
            deadline. The <LessonLink id="post_quantum_cryptography" /> lesson
            works through it.
          </p>
          <p>
            Symmetric ciphers and hash functions survive. The best quantum
            attack on a k-bit key is Grover&apos;s search, from the{' '}
            <LessonLink id="grovers_algorithm" /> lesson, which needs about
            2<sup>k/2</sup> steps. AES-256 keeps about 128 bits of security,
            enough. So what must be replaced is the public-key part: key
            exchange and signatures. That is what post-quantum cryptography
            does, with new hard problems that Shor&apos;s method does not
            touch.
          </p>
        </Prose>

        <Rail>
          <Takeaway>
            Shor breaks RSA, Diffie-Hellman and elliptic curves. Symmetric
            keys only halve their bits. Public-key cryptography needs new
            hard problems.
          </Takeaway>

          <RealWorld title="The estimates, side by side">
            RSA-2048, cited: about 20 million noisy qubits for about 8 hours
            (Gidney and Ekerå, 2019); under a million noisy qubits for under
            a week (Gidney, 2025). Each is an estimate for a machine that
            does not exist yet.
          </RealWorld>

          <Trap
            claim="Longer RSA keys will keep us safe from quantum computers."
            truth="Shor's cost grows as the cube of the key length, so each doubling costs an attacker only about 8 times more. Longer keys buy little; new schemes are needed."
          />
        </Rail>
        </Split>

        <Worked
          title="How many bits does Grover leave?"
          question="A system uses AES-128 and RSA-2048. What is left of each against a large quantum computer?"
          steps={[
            { do: 'AES-128: Grover needs about 2 to the 64 steps.', why: 'k/2 = 64.' },
            { do: 'RSA-2048: Shor needs about 2 to the 31.3 gates.', why: 'Fig. 6, a polynomial count.' },
            { do: 'Move to AES-256 and to a post-quantum key exchange.', why: '256/2 = 128 bits; RSA cannot be rescued by length.' },
          ]}
          answer={<p>AES-128 keeps about 64 bits of security, which is why AES-256 is advised. RSA-2048 keeps essentially none against a large enough machine.</p>}
        />

        <SelfCheck
          question="Why does Shor's algorithm break elliptic curve cryptography as well as RSA?"
          answer="Both reduce to finding a hidden period. Elliptic curve keys rest on a discrete logarithm, and Shor's period finding solves discrete logarithms as well as factoring."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={9}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Eight claims, each next to the result or the figure that supports it."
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
            RSA is N = pq with d = e⁻¹ mod φ(N). Its safety is the hardness of
            factoring. Shor finds an order, and the order gives the factors.
          </Takeaway>

          <SelfCheck
            question="For N = 21 and a = 8, the order is 2. Does it give the factors?"
            answer="8¹ = 8, not −1 mod 21. gcd(7, 21) = 7 and gcd(9, 21) = 3, so yes: 21 = 3 × 7."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below builds and uses toy keys, factors moduli by trial division, Pollard rho and order finding, and attacks textbook RSA by guessing and by tampering. Every key in it is a toy and not secure. Next in the elective is <LessonLink id="post_quantum_cryptography" />, which sets out the timeline and the replacements.</>}
        settled={[
          'Compute remainders, inverses by extended Euclid, and powers by repeated squaring.',
          'Generate an RSA key, and encrypt, decrypt, sign and verify with it.',
          'Explain why textbook RSA needs OAEP and PSS padding.',
          'Find primes with Miller-Rabin, and say why Fermat\'s test is not enough.',
          'Compare trial division, Pollard rho, the number field sieve and Shor.',
          'Turn the order of a mod N into the factors, and name the two ways it fails.',
        ]}
        deferred={[
          {
            k: 'The quantum half of Shor',
            v: <><LessonLink id="shors_algorithm" /> builds the order-finding circuit and the continued-fraction step.</>,
          },
          {
            k: 'Timeline and replacements',
            v: <><LessonLink id="post_quantum_cryptography" /> covers Diffie-Hellman in detail, Mosca&apos;s inequality and the new standards.</>,
          },
          {
            k: 'Further reading',
            v: 'D. R. Stinson and M. B. Paterson, Cryptography: Theory and Practice, the chapter on the RSA cryptosystem and factoring. W. Stallings, Cryptography and Network Security, the chapter on public-key cryptography and RSA. R. L. Rivest, A. Shamir and L. Adleman, Communications of the ACM 21, 120 (1978). P. W. Shor, SIAM Journal on Computing 26, 1484 (1997). C. Gidney and M. Ekerå, Quantum 5, 433 (2021). C. Gidney, How to factor 2048 bit RSA integers with less than a million noisy qubits (2025).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
