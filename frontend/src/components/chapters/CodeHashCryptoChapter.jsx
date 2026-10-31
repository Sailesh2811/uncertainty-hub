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
import ChSyndrome from './figures/ChSyndrome.jsx'
import ChScramble from './figures/ChScramble.jsx'
import ChIsd from './figures/ChIsd.jsx'
import ChKeySizes from './figures/ChKeySizes.jsx'
import ChLamport from './figures/ChLamport.jsx'
import ChReuse from './figures/ChReuse.jsx'
import ChWinternitz from './figures/ChWinternitz.jsx'
import ChMerkle from './figures/ChMerkle.jsx'
import './chapters.css'

/**
 * Code- and Hash-Based Cryptography, the Post-Quantum Cryptography elective's
 * fourth lesson (AICTE: "code and hash cryptography").
 *
 * Follows Bernstein, Buchmann and Dahmen (eds.), Post-Quantum Cryptography,
 * the code-based and hash-based chapters; McEliece (1978); Niederreiter
 * (1986); Lamport (1979); Merkle (1979, 1989); Bernstein et al. on SPHINCS+
 * (2019); FIPS 205 (2024); NIST SP 800-208 (2020).
 *
 * Builds on channel_coding (the Hamming [7,4] code and syndromes) and
 * post_quantum_cryptography (which names SLH-DSA, HQC and Classic McEliece
 * and nothing more). Every key here is a toy, and the chapter says so.
 *
 *  - 01 decoding a structured code is easy, a random one is hard.
 *  - 02 McEliece: hide the easy code behind S and P.
 *  - 03 attacks: brute force on the toy, Prange on the real thing.
 *  - 04 the price: public key sizes, and Niederreiter.
 *  - 05 hash functions and Lamport one-time signatures.
 *  - 06 why a one-time key must be used once.
 *  - 07 Winternitz chains.
 *  - 08 Merkle trees, stateful XMSS and LMS, stateless SLH-DSA.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/pqc/codeHash.js; the chapter test pins them.
 */

const FIGURES = ['syndrome', 'scramble', 'isd', 'keysizes', 'lamport', 'reuse', 'winternitz', 'merkle']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="channel_coding" /> (the Hamming [7,4] code and its syndrome), <LessonLink id="post_quantum_cryptography" /> (why Shor breaks RSA and what replaces it), and <LessonLink id="lattice_cryptography" /> (one family of replacements, for contrast).</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Decoding a code whose structure you know is fast. Decoding a random-looking linear code with many errors is hard, and no quantum algorithm is known to change that beyond a Grover-like speed-up.', rests: 'The [7,4] syndrome names the flipped position in three checks (Fig. 1).' },
  { claim: 'McEliece publishes G\' = S·G·P, a disguised generator of an easy code. Encrypt: c = m·G\' plus t errors. Decrypt: undo P, decode, undo S.', rests: 'Toy key, seed 1: m = 1011 and a flip at position 5 give c = 0110001, which decrypts to 1011 (Fig. 2).' },
  { claim: 'The toy falls to trying every error position. Real parameters need about 2¹⁴³ guesses even for Prange\'s simple method.', rests: 'The toy attack finds 1011 in 6 tries; mceliece348864 has about 2⁴⁵⁶ error patterns and Prange needs about 2¹⁴³ (Fig. 3).' },
  { claim: 'McEliece pays in public key size: k(n − k)/8 bytes, against a ciphertext of only (n − k)/8 bytes.', rests: '261,120 bytes and 96 bytes for mceliece348864, against 1,184 and 1,088 for ML-KEM-768 (Fig. 4).' },
  { claim: 'A Lamport signature reveals one of two secrets per digest bit. Its only assumption is that the hash is hard to invert.', rests: 'For a 256-bit digest and 32-byte secrets: 8,192-byte signature, 16,384-byte public key (Fig. 5).' },
  { claim: 'A Lamport key signs once. Each reuse halves the bits a forger must match.', rests: '128 pinned bits after two signatures, 32 after four. The toy\'s two signatures leave 1/16 of digests forgeable, and Pay Mallory 41 is forged (Fig. 6).' },
  { claim: 'Winternitz chains sign several bits per chain; a checksum stops a forger hashing a digit forward.', rests: 'w = 16: 67 chains, 2,144 bytes, 1,005 hashes to make a key (Fig. 7).' },
  { claim: 'A Merkle tree turns 2ʰ one-time keys into one 32-byte public key. Stateful schemes must never reuse a leaf; SLH-DSA removes the state at a size cost.', rests: 'h = 10: 1,024 signatures of 2,468 bytes; SLH-DSA-SHA2-128s signs in 7,856 bytes (Fig. 8).' },
]

export default function CodeHashCryptoChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('code_and_hash_cryptography', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="code_and_hash_cryptography"
        title="Code- and Hash-Based Cryptography"
        lede="Two of the oldest ideas in public-key cryptography are also two of the most trusted after quantum computers. One hides an easy error-correcting code inside a random-looking one. The other builds signatures from nothing but a hash function. This lesson works both from small examples, and every example here is a toy that offers no security."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say why decoding is easy for the key owner and hard for everyone else.</li>
            <li>Encrypt and decrypt with a toy McEliece key by hand.</li>
            <li>Estimate the work of the simplest decoding attack, and why keys are large.</li>
            <li>Sign and verify with a Lamport one-time key.</li>
            <li>Explain why reusing a one-time key lets an attacker forge.</li>
            <li>Count Winternitz chains for a given w.</li>
            <li>Climb a Merkle tree with an authentication path, and tell stateful from stateless schemes.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-hard-decoding') && (
      <Part
        id="part-hard-decoding"
        index={1}
        eyebrow="Two kinds of decoding"
        title="Easy if you know the code, hard if you do not"
        lede="Every code-based scheme rests on one gap: correcting errors is fast for a code with known structure and slow for a code that looks random."
      >
        <Split>
        <Prose>
          <p>
            A linear code adds redundancy to a message so that errors can be
            corrected. The <LessonLink id="channel_coding" /> lesson built the
            Hamming [7,4] code: 4 data bits become 7 bits, and any single
            flipped bit can be found and fixed.
          </p>
          <p>
            Finding the flip is fast because the code has structure. Three
            parity checks are computed on the received word. Read as a binary
            number, they spell the position of the flip. That number is called
            the syndrome. It is 0 when no check fails.
          </p>
          <p>
            Now take a code you know nothing about: a generator matrix of
            random-looking 0s and 1s, a received word, and the promise that t
            bits were flipped. The direct approach tries every set of t
            positions. There are C(n, t) such sets, which is astronomically
            many once n is in the thousands and t is in the tens. Berlekamp,
            McEliece and van Tilborg showed in 1978 that decoding a general
            linear code is NP-hard.
          </p>
          <p>
            That gap is the trapdoor. The owner of the key knows the structure
            and decodes in a few steps. Everyone else sees a random code.
          </p>
        </Prose>

        <Figure
          id="syndrome"
          label="The owner's shortcut: one syndrome names the flip"
          caption="The data 1101 encoded with the Hamming [7,4] code, sent as 1010101. Drag the flipped position. The three parity checks of the received word, read as a binary number, are the syndrome, and it equals the flipped position: 101 = 5 for the default. The decoder flips that bit back and reads 1101. With no flip the syndrome is 000."
        >
          <ChSyndrome />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Decoding one flip by syndrome"
          question="The Hamming [7,4] word 1010101 arrives as 1010001. Which bit flipped?"
          steps={[
            { do: 'Check 1 covers positions 1, 3, 5, 7: bits 1, 1, 0, 1. Their sum is odd, so the check fails: 1.', why: 'A failing check means an odd number of flips among its positions.' },
            { do: 'Check 2 covers 2, 3, 6, 7: bits 0, 1, 0, 1. Even: 0.', why: 'Same rule.' },
            { do: 'Check 4 covers 4, 5, 6, 7: bits 0, 0, 0, 1. Odd: 1.', why: 'Same rule.' },
            { do: 'Syndrome 101 in binary is 5. Flip position 5 back.', why: 'Position p fails exactly the checks whose numbers add to p.' },
          ]}
          answer={<p>Position 5. Three checks found it, without trying any position. That speed belongs to whoever knows which checks to run.</p>}
        />

        <Rail>
          <Takeaway>
            With the structure, decoding is a few parity checks. Without it, a
            decoder faces C(n, t) possible error sets.
          </Takeaway>

          <Trap
            claim="An error-correcting code is a kind of encryption."
            truth="A known code hides nothing: anyone with the generator can decode. Security comes from hiding which code it is."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A Hamming [7,4] word has its position 3 flipped. Which checks fail, and what is the syndrome?"
          answer="Position 3 is 011 in binary, so checks 1 and 2 fail and check 4 passes. The syndrome is 011 = 3."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-mceliece') && (
      <Part
        id="part-mceliece"
        index={2}
        eyebrow="McEliece"
        title="Hide an easy code behind a scramble"
        lede="McEliece's 1978 idea: publish a disguised generator matrix, and keep the disguise as the private key."
      >
        <Split>
        <Prose>
          <p>
            A generator matrix G turns a message m (k bits) into a codeword
            m·G (n bits). All arithmetic is modulo 2, so 1 + 1 = 0.
          </p>
          <p>
            The private key is three matrices: the generator G of a code the
            owner can decode, a random invertible k × k matrix S, and a random
            n × n permutation matrix P, which only reorders positions. The
            public key is their product:
          </p>
          <MathText value="G' = S\,G\,P" display />
          <p>
            S mixes the rows, so the public rows are not the structured rows of
            G. P shuffles the columns, so the parity positions are no longer
            where the decoder expects them. G' generates a code of the same
            size, but it looks random.
          </p>
          <p>
            To encrypt m, compute m·G' and flip t bits at random positions,
            the error vector e:
          </p>
          <MathText value="c = m\,G' + e" display />
          <p>
            To decrypt, undo P (reorder the bits of c back), which turns the
            errors into another set of t flips. Decode with the secret code to
            remove them and get m·S. Multiply by S<sup>−1</sup> to get m. The
            toy here uses the Hamming [7,4] code, so t = 1. Real McEliece uses
            binary Goppa codes, which correct tens of errors.
          </p>
        </Prose>

        <Figure
          id="scramble"
          label="The secret generator, scrambled and shuffled"
          caption="The toy key from seed 1. Secret G: the columns 3, 5, 6 and 7 hold an identity, which is the structure a decoder uses. S·G mixes the rows. The public G' = S·G·P also moves the columns, so position 1 goes to 7, 2 to 1, 5 to 2 and so on. Compare the three views: the public rows show no identity and no parity pattern."
        >
          <ChScramble />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Encrypt and decrypt with the toy key"
          question="The public key is G' with rows 0101001, 1010110, 0110010, 0101110. Encrypt m = 1011 with one flip at position 5, then decrypt with the secret."
          steps={[
            { do: 'm·G\' adds rows 1, 3 and 4: 0101001 + 0110010 + 0101110 = 0110101.', why: 'Each 1 in m selects a row; adding is XOR.' },
            { do: 'Flip position 5: c = 0110001.', why: 'The single error the toy code can correct.' },
            { do: 'Undo P: reading the bits back in secret order gives 1010100.', why: 'P only reorders, so the one flip is still one flip.' },
            { do: 'Syndrome of 1010100 is 7. Flip position 7: 1010101, the code word for 1101. So m·S = 1101.', why: 'The owner decodes with the Hamming checks.' },
            { do: 'm = 1101·S⁻¹ = 1011.', why: 'Undo the scramble.' },
          ]}
          answer={<p>The ciphertext 0110001 decrypts to 1011. Notice that 1010101 is the same word Fig. 1 decoded: the secret code is the ordinary Hamming code, only hidden.</p>}
        />

        <Rail>
          <Takeaway>
            Public key G' = S·G·P. Encrypt c = m·G' + e with t flips.
            Decrypt by undoing P, decoding, and undoing S.
          </Takeaway>

          <RealWorld title="Which codes survive">
            McEliece chose binary Goppa codes, and that choice has resisted
            attack since 1978. Versions built on other families with more
            visible structure were broken: Sidelnikov and Shestakov recovered
            the secret of a generalised Reed-Solomon version in 1992. The hiding
            only works if the code family itself leaves no trace.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Why must S be invertible and P a permutation, rather than any matrices?"
          answer="Decryption has to undo both. P must keep one flip as one flip so the code can still correct it, which only a reordering does. S must be invertible so m·S can be turned back into m."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-attacks') && (
      <Part
        id="part-attacks"
        index={3}
        eyebrow="Attacks"
        title="Trying error positions, and doing it cleverly"
        lede="An attacker without the key must remove t unknown errors from a random-looking code. The toy falls at once; real parameters do not."
      >
        <Split>
        <Prose>
          <p>
            Without S, G and P, the attacker still has G' and c. If the
            errors were removed, c would be a codeword, and solving m·G' = c is
            ordinary linear algebra. So the attack is: guess where the errors
            are, remove them, and check.
          </p>
          <p>
            For the toy, t = 1 and n = 7. The attacker tries no flip, then each
            of the 7 positions: at most 8 candidate words. That is why the toy
            is not secure. It is a teaching model only.
          </p>
          <p>
            Prange's 1962 method, information-set decoding, guesses smarter.
            Pick k positions and hope none of them holds an error. If so, those
            k bits alone determine m. The chance a random pick is error-free is
            C(n − k, t)/C(n, t), so the expected number of guesses is
          </p>
          <MathText value="\frac{\binom{n}{t}}{\binom{n-k}{t}}" display />
          <p>
            Fig. 3 plots both counts as powers of two for codes of length
            3488. Later algorithms by Stern, Becker, Joux, May and Meurer lower
            Prange's count, and parameters are chosen with the best known
            attack in mind.
          </p>
          <p>
            A quantum computer can run the guessing with Grover's search,
            which roughly halves the exponent (Bernstein, 2010). No quantum
            algorithm is known that decodes random codes the way Shor factors.
            Parameters are set so that the quantum attack is still as hard as
            searching for an AES key.
          </p>
        </Prose>

        <Figure
          id="isd"
          label="Work to decode without the key"
          caption="Codes of length 3488 over GF(2¹²), so k = 3488 − 12t. Dashed: log₂ of the number of ways to place t errors. Solid: log₂ of Prange's expected guesses. Drag t. At t = 64 (the mceliece348864 parameters) there are about 2⁴⁵⁶ error patterns and Prange needs about 2¹⁴³ guesses. The dotted line marks 128, the size of an AES-128 key search."
        >
          <ChIsd />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Breaking the toy, and pricing the real thing"
          question="Attack the toy ciphertext c = 0110001 without the key. Then estimate Prange's work for n = 3488, k = 2720, t = 64."
          steps={[
            { do: 'Try no flip: 0110001 is not in the row space of G\'. Try flips at 1, 2, 3, 4: none works.', why: 'Each test is one small linear solve.' },
            { do: 'Flip position 5: 0110101 = 1011·G\'. Found m = 1011 on the 6th try.', why: 'The row space test succeeds only at the true error.' },
            { do: 'Real: C(3488, 64) is about 2 to the power 456.3 and C(768, 64) about 2 to the power 313.5. The ratio is about 2 to the power 142.8.', why: 'Prange\'s expected number of guesses.' },
          ]}
          answer={<p>The toy breaks in 6 tries. The smallest real parameter set needs about 2<sup>143</sup> guesses even for the simplest attack, before better algorithms trim it.</p>}
        />

        <Rail>
          <Takeaway>
            Without the key, an attacker guesses error positions. Prange's
            method needs C(n, t)/C(n − k, t) guesses, about 2¹⁴³ for
            mceliece348864. Grover only roughly halves the exponent.
          </Takeaway>

          <Trap
            claim="Grover's algorithm breaks McEliece the way Shor breaks RSA."
            truth="Grover gives at most a square-root speed-up to the guessing. Shor's speed-up for factoring is exponential. Parameters absorb the square root."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="The toy is replaced by a code with n = 63 and t = 1. How many candidate words must the brute-force attack test at most?"
          answer="64: no flip, then each of the 63 positions. With one error, brute force grows only linearly in n. Real security needs many errors."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-key-size') && (
      <Part
        id="part-key-size"
        index={4}
        eyebrow="The price"
        title="Tiny ciphertexts, enormous public keys"
        lede="McEliece's weakness is not security but size: the public key is a large matrix."
      >
        <Split>
        <Prose>
          <p>
            The public key is a k × n matrix of bits. Written in systematic
            form, k of its columns are an identity and need not be sent, so the
            key is k(n − k) bits. Classic McEliece, the modern submission, uses
            Goppa codes over GF(2<sup>m</sup>) with k = n − m·t:
          </p>
          <MathText value="\text{public key} = \frac{k\,(n-k)}{8}\ \text{bytes}" display />
          <p>
            The ciphertext is short. In the Niederreiter form (1986), the
            ciphertext is the syndrome of the error vector, H'·e, which has
            n − k bits, and the message is encoded in the error pattern itself.
            For the toy, the syndrome is 3 bits. For mceliece348864 it is 96
            bytes.
          </p>
          <p>
            Big keys and small ciphertexts suit uses where the key is sent once
            and many messages follow, or where keys are installed in advance.
            They suit a web handshake, which sends a fresh key every time,
            badly.
          </p>
          <p>
            Classic McEliece reached the fourth round of the NIST process.
            In 2025 NIST chose HQC, another code-based key exchange with much
            smaller keys, as its backup to ML-KEM. Classic McEliece remains a
            conservative choice outside the NIST standards.
          </p>
        </Prose>

        <Figure
          id="keysizes"
          label="Bytes on the wire, on a log scale"
          caption="Grey: X25519 and ML-KEM-768, from the table in the Post-Quantum Cryptography lesson. Accent: the four Classic McEliece parameter sets, from k(n − k)/8 and (n − k)/8. Switch between public key and ciphertext. The smallest McEliece public key, 261,120 bytes, is about 220 times ML-KEM-768's; its ciphertext, 96 bytes, is about 11 times smaller."
        >
          <ChKeySizes />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The mceliece348864 key size"
          question="n = 3488, m = 12, t = 64. Find k, the public key size and the ciphertext size."
          steps={[
            { do: 'k = n − m·t = 3488 − 12 × 64 = 2720, so n − k = 768.', why: 'A binary Goppa code of length n over GF(2ᵐ) correcting t errors.' },
            { do: 'Public key = 2720 × 768 / 8 = 261,120 bytes.', why: 'The non-identity part of a systematic generator.' },
            { do: 'Ciphertext = 768 / 8 = 96 bytes.', why: 'One syndrome of n − k bits.' },
          ]}
          answer={<p>261,120 bytes of public key and a 96-byte ciphertext. ML-KEM-768 sends a 1,184-byte key and a 1,088-byte ciphertext.</p>}
        />

        <Rail>
          <Takeaway>
            Public key k(n − k)/8 bytes, about a quarter of a megabyte at the
            smallest level; ciphertext (n − k)/8 bytes, under 210. Size, not
            security, is McEliece's cost.
          </Takeaway>

          <SelfCheck
            question="mceliece8192128 has n = 8192, m = 13, t = 128. What is its public key size?"
            answer="k = 8192 − 1664 = 6528 and n − k = 1664, so 6528 × 1664 / 8 = 1,357,824 bytes, about 1.36 MB."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {/* 05 */}
      {show('part-lamport') && (
      <Part
        id="part-lamport"
        index={5}
        eyebrow="Lamport signatures"
        title="A signature from nothing but a hash function"
        lede="If a hash function is hard to invert, it can sign. Lamport showed how in 1979."
      >
        <Split>
        <Prose>
          <p>
            A hash function H turns any input into a fixed-length output, the
            digest, such as SHA-256's 256 bits. It must be hard to find an
            input that gives a chosen output. That property is called preimage
            resistance, and it is the only assumption hash-based signatures
            need.
          </p>
          <p>
            Lamport's key: for each of the b digest bits, pick two random
            secrets, one for a 0 and one for a 1. That is 2b secrets. The
            public key is the 2b hashes of the secrets.
          </p>
          <p>
            To sign a message, hash it to b bits. For each bit, reveal the
            secret in that bit's column. To verify, hash the message, hash each
            revealed secret, and check it matches the public key in the column
            the bit names.
          </p>
          <p>
            A forger who wants a different digest needs a secret that was not
            revealed. Finding it means inverting H on a public hash, which
            preimage resistance forbids. A quantum computer can invert a hash
            with Grover's search in about the square root of the work, so
            hash outputs are chosen twice as long as the security wanted.
          </p>
          <p>
            Fig. 5 uses an 8-bit slice of SHA-256 as a toy digest, so the
            picture fits on a page. Eight bits are far too few for security.
          </p>
        </Prose>

        <Figure
          id="lamport"
          label="Signing reveals one secret per digest bit"
          caption="A toy Lamport key, seed 1: eight rows, two secrets each. Choose the message. Its 8-bit digest (Pay Bob 10 gives 01011111) picks one column per row; those secrets are revealed in full and outlined. The others stay hidden; only their hashes, the public key, are shown. The verifier hashes each revealed secret and compares."
        >
          <ChLamport />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How big a real Lamport signature is"
          question="Sign a SHA-256 digest with 32-byte secrets. How large are the signature and the public key?"
          steps={[
            { do: 'One revealed secret per digest bit: 256 × 32 = 8,192 bytes.', why: 'The signature.' },
            { do: 'Two hashes per digest bit: 2 × 256 × 32 = 16,384 bytes.', why: 'The public key.' },
          ]}
          answer={<p>An 8,192-byte signature and a 16,384-byte public key, for one signature only. The rest of this lesson is about shrinking both and signing more than once.</p>}
        />

        <Rail>
          <Takeaway>
            Lamport: two secrets per digest bit, public key their hashes, sign
            by revealing one per bit. Security rests only on the hash.
          </Takeaway>

          <Trap
            claim="A hash-based signature encrypts the message with the secret."
            truth="Nothing is encrypted. The signature is a set of secrets whose hashes are already public; revealing them proves you held them."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With the toy key, Pay Bob 10's signature is checked against the message Pay Bob 11. Why does it fail?"
          answer="Pay Bob 11 has a different digest, so in some rows it names the other column. The revealed secret there hashes to the wrong public value, so verification fails."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-reuse') && (
      <Part
        id="part-reuse"
        index={6}
        eyebrow="One time means once"
        title="Why reusing a Lamport key lets a forger in"
        lede="Each signature reveals half the secrets. A second signature reveals more, and the key soon covers digests nobody signed."
      >
        <Split>
        <Prose>
          <p>
            After one signature, each row has one known secret. A forger can
            only sign messages with exactly the same digest, which needs a
            second preimage of the hash.
          </p>
          <p>
            After a second signature on a different message, the two digests
            disagree in some rows. In those rows both secrets are now known, so
            the forger can sign either bit there. Only the rows where the two
            digests agree are still pinned to one value.
          </p>
          <p>
            For a random digest, each row is still pinned after s signatures
            with probability 2<sup>1 − s</sup>. With b digest bits, a forger
            must match about
          </p>
          <MathText value="b \cdot 2^{\,1-s}" display />
          <p>
            pinned bits, by trying messages until one fits: about 2 to that
            power tries. For b = 256 that is 128 bits after two signatures, 32
            after four and 8 after six. The security falls by half with each
            reuse, and an attacker who can choose which messages get signed
            does even better.
          </p>
          <p>
            In the toy, Pay Bob 10 (01011111) and Pay Bob 20 (11011000)
            disagree in rows 1, 6, 7 and 8. Four rows stay pinned, so 1 digest
            in 2<sup>4</sup> = 16 can be forged.
          </p>
        </Prose>

        <Figure
          id="reuse"
          label="Pinned bits left after s signatures"
          caption="For a 256-bit digest, the expected number of digest positions still pinned to one secret after s signatures with the same key, b · 2¹⁻ˢ. A forger needs about 2 to that power tries. Drag s: 128 after two signatures, 32 after four, 8 after six. Already at four, forgery is within reach of a laptop."
        >
          <ChReuse />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Forging after two toy signatures"
          question="The toy key signs Pay Bob 10 (01011111) and Pay Bob 20 (11011000). What fraction of digests can now be forged, and how long does a search over Pay Mallory 1, 2, 3, ... take?"
          steps={[
            { do: 'Compare the digests row by row: they differ in rows 1, 6, 7 and 8.', why: 'In those rows both secrets are now known.' },
            { do: 'Rows 2, 3, 4 and 5 stay pinned: 4 bits. Fraction forgeable = 2⁻⁴ = 1/16.', why: 'A forged digest must match the pinned bits.' },
            { do: 'Pay Mallory 41 is the first candidate whose digest matches. The forged signature verifies.', why: 'About 16 tries expected; this run took 41.' },
          ]}
          answer={<p>One sixteenth of all digests, and a forgery after 41 tries, using only what the two signatures revealed. After one signature the fraction is 1/256, and the first fit is Pay Mallory 276: that is the toy's 8-bit digest showing its size, not reuse.</p>}
        />

        <Rail>
          <Takeaway>
            Never sign twice with a one-time key. After s signatures a forger
            must match only about b · 2¹⁻ˢ bits.
          </Takeaway>

          <Trap
            claim="Two signatures with one key are fine, because 128 bits is still a lot."
            truth="128 is the average after two, and each further reuse halves it. Real failures come from reuse that nobody counted, so the rule is zero reuse."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With b = 256, how many pinned bits remain after three signatures?"
          answer="256 × 2⁻² = 64. About 2⁶⁴ tries forge one, which a determined attacker can afford."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-winternitz') && (
      <Part
        id="part-winternitz"
        index={7}
        eyebrow="Winternitz"
        title="Sign several bits per chain of hashes"
        lede="Lamport spends two secrets per bit. Winternitz signs a whole digit with one chain, trading signature size for hashing."
      >
        <Split>
        <Prose>
          <p>
            A Winternitz chain starts at a secret and hashes it w − 1 times.
            The end of the chain is public. To sign a digit d between 0 and
            w − 1, reveal the value d hashes along. The verifier hashes it
            w − 1 − d more times and checks it reaches the public end.
          </p>
          <p>
            With w = 16, each chain signs a 4-bit digit, so a 256-bit digest
            needs 64 chains instead of Lamport's 512 secrets.
          </p>
          <p>
            Revealing a value leaks every value after it, because anyone can
            hash forward. So a forger could raise a digit. A checksum stops
            this. The signer also signs the sum of (w − 1 − d) over all
            digits. Raising any digit lowers that sum, and lowering a signed
            digit would mean hashing backwards, which is impossible. With
            w = 16 the checksum needs 3 more chains.
          </p>
          <p>
            The scheme used in the standards, WOTS+ (RFC 8391), adds random
            masks to each hash step. The chain count is the same:
          </p>
          <MathText value="\ell = \left\lceil \frac{8n}{\log_2 w} \right\rceil + \left\lfloor \frac{\log_2\!\big(\ell_1 (w-1)\big)}{\log_2 w} \right\rfloor + 1" display />
          <p>
            for an n-byte hash, where ℓ<sub>1</sub> is the first term.
          </p>
        </Prose>

        <Figure
          id="winternitz"
          label="One chain, and what w trades"
          caption="Top: one w = 16 chain from the secret (left) to the public end (right). Drag the digit: the revealed value is cyan, the values after it are grey because anyone can compute them, and the values before it stay hidden. Below: for a 256-bit hash with 32-byte values, the chains, signature bytes and key generation hashes. w = 16 gives 67 chains and 2,144 bytes; w = 256 gives 34 chains and 1,088 bytes but 8,670 hashes."
        >
          <ChWinternitz />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Counting chains for w = 16"
          question="A 32-byte hash, w = 16. How many chains, how large is the signature, and how many hashes make a key?"
          steps={[
            { do: 'Message digits: 256 bits / 4 bits per digit = 64.', why: 'log₂ 16 = 4.' },
            { do: 'The checksum is at most 64 × 15 = 960, which needs 3 base-16 digits.', why: 'floor(log₂ 960 / 4) + 1 = 3.' },
            { do: '67 chains × 32 bytes = 2,144 bytes.', why: 'One revealed value per chain.' },
            { do: 'Key generation: 67 chains × 15 hashes = 1,005 hashes.', why: 'Each chain is computed to its end.' },
          ]}
          answer={<p>67 chains and a 2,144-byte signature, against Lamport's 8,192 bytes. The price is about 1,000 hashes per key instead of 512.</p>}
        />

        <Rail>
          <Takeaway>
            One chain signs one base-w digit. A checksum stops forward
            hashing. w = 16: 67 chains, 2,144 bytes.
          </Takeaway>

          <Trap
            claim="The checksum is there to catch transmission errors."
            truth="It is there to stop forgery. Without it, anyone holding a signature could hash some chains forward and sign a larger digit."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why can a verifier check a chain value but not compute it from the public end?"
          answer="Checking means hashing forward, which is easy. Computing a value from the public end means inverting the hash, which preimage resistance forbids."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-merkle') && (
      <Part
        id="part-merkle"
        index={8}
        eyebrow="Merkle trees"
        title="Many one-time keys under one public key"
        lede="A tree of hashes binds 2ʰ one-time keys to a single 32-byte root. Then the question is how to remember which keys are used."
      >
        <Split>
        <Prose>
          <p>
            Merkle's idea (1979): make 2<sup>h</sup> one-time key pairs. Hash
            each one-time public key to a leaf. Hash pairs of leaves together,
            then pairs of those, up to a single root. The root is the long-term
            public key.
          </p>
          <p>
            To sign, use the next unused leaf's one-time key and include the
            authentication path: the h sibling hashes on the way to the root.
            The verifier checks the one-time signature, hashes up the path, and
            compares with the root. Changing any leaf changes the root, so the
            path proves the one-time key belongs to the tree.
          </p>
          <p>
            The signer must never use a leaf twice, so it must keep a counter:
            the scheme is stateful. XMSS (RFC 8391) and LMS (RFC 8554) are the
            standardised stateful schemes, approved by NIST in SP 800-208. A
            restored backup, a cloned virtual machine or two servers sharing a
            key can each repeat a leaf, which is the reuse of part 06.
          </p>
          <p>
            SLH-DSA (FIPS 205, 2024, from SPHINCS+) removes the state. It
            builds a hypertree so large that it can pick a leaf at random from
            the message, and the leaves sign with FORS, a few-time scheme that
            tolerates the rare repeat. The price is size: SLH-DSA-SHA2-128s
            signs in 7,856 bytes.
          </p>
        </Prose>

        <Figure
          id="merkle"
          label="Climbing from a leaf to the root"
          caption="A toy tree over 8 one-time public keys; each box shows the start of its hash. Drag the leaf. Its way up is shaded and its authentication path, the three siblings, is outlined in cyan. For leaf 5 the path is 984a2755, 14ad473a, 25976b81, and hashing up reaches the root 72305523."
        >
          <ChMerkle />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Sizing a stateful scheme"
          question="WOTS+ with w = 16 under a Merkle tree of height 10, with 32-byte hashes. How many signatures, how large is each, and how does it compare with SLH-DSA-SHA2-128s?"
          steps={[
            { do: 'Signatures: 2¹⁰ = 1,024.', why: 'One per leaf.' },
            { do: 'Path: 10 × 32 = 320 bytes.', why: 'One sibling per level.' },
            { do: 'Signature: 2,144 + 320 + 4 = 2,468 bytes.', why: 'The WOTS+ signature, the path and a 4-byte leaf index.' },
            { do: '7,856 / 2,468 ≈ 3.2.', why: 'SLH-DSA-SHA2-128s, which keeps no state.' },
          ]}
          answer={<p>1,024 signatures of 2,468 bytes, with a 32-byte public key. A height of 20 allows 1,048,576 signatures at 2,788 bytes. SLH-DSA is about three times larger but cannot be broken by a lost counter. These sizes are our own count; XMSS and LMS encode a few bytes differently.</p>}
        />

        <Rail>
          <Takeaway>
            A Merkle tree turns 2ʰ one-time keys into one root; a signature
            adds h path hashes. Stateful schemes are small but must never repeat
            a leaf. SLH-DSA is stateless and larger.
          </Takeaway>

          <RealWorld title="Where each is used">
            Stateful schemes fit signers that sign rarely and keep careful
            state, such as firmware signing in a single hardware module.
            SLH-DSA fits places where state cannot be guaranteed, as a
            conservative alternative to ML-DSA that rests on hashes alone.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A tree has height 3. How many sibling hashes does each signature carry, and how many signatures can the tree make?"
          answer="3 sibling hashes, and 2³ = 8 signatures."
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
            Code-based encryption trades key size for decades of failed
            attacks. Hash-based signatures trade signature size for the
            weakest assumption there is. Neither is touched by Shor.
          </Takeaway>

          <SelfCheck
            question="Your device can store only a few kilobytes of public key but can keep a reliable counter. Which of this lesson's schemes fits?"
            answer="A stateful Merkle scheme such as LMS or XMSS: a 32-byte public key and signatures of a few kilobytes. Classic McEliece's keys are far too large, and SLH-DSA is larger than needed when state is safe."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below encrypts with a toy McEliece key and breaks it without the key, signs with a Lamport key and forges after reuse, and climbs a Merkle tree. Next in the course is <LessonLink id="isogeny_and_multivariate" />, two more families, and the attacks that broke two of their best-known schemes.</>}
        settled={[
          'Decode a Hamming word by syndrome, and say why random codes are hard.',
          'Encrypt and decrypt with a toy McEliece key.',
          'Price Prange\'s attack and a Classic McEliece key.',
          'Sign and verify with a Lamport key, and explain reuse.',
          'Count Winternitz chains for a given w.',
          'Climb a Merkle tree, and tell stateful from stateless.',
        ]}
        deferred={[
          {
            k: 'The standards in use',
            v: <><LessonLink id="nist_standards_and_attacks" /> covers FIPS 205 alongside ML-KEM and ML-DSA, hybrid deployment and the attacks on implementations.</>,
          },
          {
            k: 'Goppa codes',
            v: 'The codes Classic McEliece uses, and Patterson\'s decoder, need finite fields of size 2ᵐ. The toy uses the Hamming code instead, which corrects only one error.',
          },
          {
            k: 'Further reading',
            v: 'D. J. Bernstein, J. Buchmann and E. Dahmen (eds.), Post-Quantum Cryptography, Springer (2009), the chapters on code-based cryptography and hash-based digital signature schemes. R. J. McEliece, DSN Progress Report 42-44 (1978). H. Niederreiter, Problems of Control and Information Theory 15 (1986). L. Lamport, SRI technical report CSL-98 (1979). R. Merkle, CRYPTO 1989. E. Prange, IRE Trans. Inf. Theory 8 (1962). D. J. Bernstein, Grover vs. McEliece, PQCrypto 2010. D. J. Bernstein et al., The SPHINCS+ signature framework, ACM CCS 2019. NIST FIPS 205 (2024) and SP 800-208 (2020). RFC 8391 (XMSS) and RFC 8554 (LMS).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
