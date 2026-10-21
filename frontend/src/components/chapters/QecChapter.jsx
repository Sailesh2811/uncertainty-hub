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
import ErrorZoo from './figures/ErrorZoo.jsx'
import CloneFidelity from './figures/CloneFidelity.jsx'
import EncodeSpread from './figures/EncodeSpread.jsx'
import SyndromeExtract from './figures/SyndromeExtract.jsx'
import ErrorDiscretised from './figures/ErrorDiscretised.jsx'
import PhaseCode from './figures/PhaseCode.jsx'
import ShorNine from './figures/ShorNine.jsx'
import CodeTable from './figures/CodeTable.jsx'
import ThresholdCurve from './figures/ThresholdCurve.jsx'
import QecTable from './figures/QecTable.jsx'
import './chapters.css'

/**
 * Quantum error correction, the tenth intermediate chapter.
 *
 * This is the chapter where the course stops describing what a quantum
 * computer could do and starts explaining why there is not one yet. It is also
 * the chapter most often taught as a sequence of circuits, which is exactly
 * the way to leave a reader able to reproduce the three qubit code and unable
 * to say why any of it is allowed.
 *
 * So the argument is built as a sequence of obstacles, each one removed before
 * the next is raised.
 *
 *  - 01 removes "errors are continuous, so a finite table is hopeless" by
 *    algebra: every one qubit error is a combination of four operators. The
 *    figure lets a reader drag a rotation about any axis and watch the weights
 *    stay on those four rows.
 *  - 02 removes the obvious fix. No-cloning is proved on screen from linearity
 *    rather than quoted, and the fidelity between what a copier would have to
 *    produce and what linearity forces is exactly one half at the equator.
 *  - 03 answers the question that immediately follows, which is how encoding
 *    differs from the copying just ruled out. It is answered by measurement
 *    rather than by assertion: each physical qubit's Bloch vector is read off
 *    the engine, and it has length |cos theta| where a copy would give 1.
 *  - 04 is the syndrome, and 05 is the part the whole chapter exists for. A
 *    partial rotation is applied instead of a full flip, and both branches of
 *    the parity measurement come back at fidelity exactly 1. The measurement
 *    is what makes a continuous error discrete. Nothing else in the subject is
 *    as surprising or as easy to state badly.
 *  - 06 and 07 are the honest accounting of the three qubit code: it is a
 *    classical code that catches one kind of error, its mirror image catches
 *    the other, and Shor's nine qubits are the two nested.
 *  - 08 gives the stabiliser language, which is what makes 09 possible: five
 *    codes, one commutation rule, and every syndrome in the chapter computed
 *    from the same three lines.
 *  - 09 is the part most accounts leave out. Under depolarizing noise the
 *    three qubit code is worse than a bare qubit at every error rate, and the
 *    figure will not print a threshold for it because it does not have one.
 *    Concatenation is then shown as the thing that does work, and why.
 *  - 10 is the claims table.
 *
 * Every number comes from figures/qec.js, which runs the project's own
 * statevector engine on the same circuit the lab at the foot of the last page
 * runs, so the chapter and the lab cannot disagree. Syndromes for the larger
 * codes come from Pauli commutation against the code's own generators rather
 * than from a table, which is why the reader can pick any of the twenty seven
 * single qubit errors on the Shor code and get an answer.
 *
 * Voice: as the rest of the course. Short sentences, plain words, and no em
 * dashes anywhere a reader sees.
 */

/* The figure order, which is where figure numbers come from. Keep it in step
   with the JSX below. */
const FIGURES = [
  'errors', 'cloning', 'encode', 'syndrome', 'discrete',
  'phase', 'shor', 'codes', 'threshold', 'catalogue',
]

const RECORD = [
  { k: 'Assumes', v: 'Chapters 1 to 14. Superposition, entanglement, measurement, CNOT, and what noise does to a qubit.' },
  { k: 'Reading', v: 'Five short pages, about 60 minutes in total, plus the lab' },
  { k: 'Figures', v: '10, all live, and every syndrome in them is computed rather than looked up' },
  { k: 'Practice', v: 'Three worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

export default function QecChapter({ page = 0 }) {
  const pages = chapterPagesFor('quantum_error_correction')
  const current = pages[Math.min(Math.max(page, 0), pages.length - 1)]
  const onPage = partIdsOnPage(current)
  const show = (id) => onPage.has(id)
  const isFirstPage = current === pages[0]
  const isLastPage = current === pages[pages.length - 1]

  const rail = [
    { id: isFirstPage ? 'chapter-open' : 'chapter-page-open', label: isFirstPage ? 'Open' : 'Start' },
    ...current.parts,
    ...(isLastPage
      ? [{ id: 'simulation', label: 'Lab' }, { id: 'quiz', label: 'Check' }]
      : []),
  ]

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && (
        <header className="chapter-page-open" id="chapter-page-open">
          <p className="chapter-page-open-eyebrow">
            Quantum error correction · Page {pages.indexOf(current) + 1} of {pages.length}
          </p>
          <h1 className="chapter-page-open-title">{current.title}</h1>
          <p className="chapter-page-open-lede">{current.lede}</p>
        </header>
      )}

      {isFirstPage && (
      <ChapterCover
        eyebrow="Intermediate · Chapter 10"
        title="Quantum Error Correction"
        lede="Every qubit that has ever been built loses its state within milliseconds, and no gate is exact. A quantum computer that runs for an hour therefore has to repair itself faster than it breaks, without ever being allowed to look at the thing it is repairing. This chapter is how that is done, and what it costs."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say why four operators are enough to describe every possible one qubit error.</li>
            <li>Prove the no-cloning theorem in two lines, from linearity alone.</li>
            <li>Explain how encoding differs from copying, in terms of what a single physical qubit holds.</li>
            <li>Read a syndrome, and say why measuring it does not destroy the state it protects.</li>
            <li>Say what makes a continuous error discrete, which is the one idea the subject turns on.</li>
            <li>Write a code as a list of Pauli checks, and work out its syndromes by hand.</li>
            <li>Say when encoding helps, when it makes things worse, and what a threshold is.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-damage') && (
      <Part
        id="part-damage"
        index={1}
        eyebrow="The damage"
        title="What can actually go wrong"
        lede="Before anything can be repaired, the list of things that break has to be finite. It looks like it cannot be. It is, and the reason is algebra rather than physics."
      >
        <Split>
        <Prose>
          <p>
            A classical bit has one failure mode. It was 0 and now it is 1, or
            the other way round. There is nothing else that can happen to it,
            which is why classical error correction can be built out of majority
            votes.
          </p>
          <p>
            A qubit looks far worse off. Its state is a point on a sphere, and
            noise nudges that point by some small amount in some direction.
            There are infinitely many directions and infinitely many amounts. A
            correction table with a finite number of rows appears to be the
            wrong tool for the job before it is even written down.
          </p>
          <p>
            The way out is to stop thinking about points and start thinking
            about operators. Whatever the environment did to the qubit, it acted
            on it as some 2 by 2 matrix. And every 2 by 2 matrix is a
            combination of four fixed ones:
          </p>
          <MathText value="E \;=\; c_I\,I \;+\; c_X\,X \;+\; c_Y\,Y \;+\; c_Z\,Z" display />
          <p>
            Those four are the Pauli operators. I does nothing. X is a bit flip:
            it swaps the amplitudes of |0&gt; and |1&gt;. Z is a phase flip: it
            leaves the probabilities alone and negates the amplitude of |1&gt;.
            Y is both at once, since Y = iXZ, and the i in front is a global
            phase that no measurement can detect.
          </p>
          <p>
            So there are two kinds of damage, not infinitely many. A bit flip is
            the error a classical bit can have. A phase flip is the one it
            cannot, because a classical bit has no phase to flip. Everything
            else is a mixture of the two.
          </p>
        </Prose>

        <Figure
          id="errors"
          label="Every error, on four bars"
          caption="Pick an axis and drag the rotation angle. The four weights are the squared coefficients of I, X, Y and Z, and they add to one whatever you choose. A tilted axis puts weight on three rows at once, which is what a real imperfection does, and it is still only these four."
        >
          <ErrorZoo />
        </Figure>
        </Split>

        <RealWorld title="What the environment is actually doing">
          <p>
            Two clocks matter on real hardware. T1 is how long a qubit takes to
            fall from |1&gt; to |0&gt;, which is bit flip damage. T2 is how long
            it takes to lose the phase relationship between |0&gt; and |1&gt;,
            which is phase flip damage, and on almost every platform T2 is the
            shorter of the two. Phase is the fragile part, and it is exactly the
            part a classical code was never built to protect.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          Any single qubit error is a combination of I, X, Y and Z. Handle bit
          flips and phase flips, and you have handled everything, including
          errors nobody wrote down.
        </Takeaway>

        <Trap
          claim="Small errors are less dangerous than big ones, so a good enough gate does not need correcting."
          truth="Small errors accumulate. A gate that is wrong by a thousandth of a turn is wrong by a full turn after a thousand gates, and a useful algorithm runs billions. Correction is not about surviving one bad gate. It is about stopping the small ones adding up."
        />
        </Row>

        <SelfCheck
          question="A qubit in (|0> + |1>)/root 2 suffers a Z error. What are the chances of reading 0 and 1 afterwards, and has anything been lost?"
          answer="The chances are still 50 and 50, because Z only changes the sign of the |1> amplitude and probabilities are squared magnitudes. Everything has been lost anyway: the state is now (|0> - |1>)/root 2, which is the opposite state on the equator, and any later interference will come out backwards. This is why a classical error check, which only ever compares values, cannot protect a qubit."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-nocloning') && (
      <Part
        id="part-nocloning"
        index={2}
        eyebrow="The obstacle"
        title="The obvious fix is illegal"
        lede="Classically you keep three copies and take a vote. That plan fails at the first step, and the proof takes two lines."
      >
        <Prose>
          <p>
            The classical repetition code is easy. Write the bit three times.
            If one copy is corrupted, the other two outvote it. It would be
            reasonable to expect the quantum version to be the same idea with
            kets in it.
          </p>
          <p>
            It is not, because there is no machine that copies an unknown
            quantum state. Suppose there were. Call it U, and say it takes a
            state to be copied together with a blank qubit. On the two classical
            states it must do this:
          </p>
          <MathText value="U|0\rangle|0\rangle = |00\rangle, \qquad U|1\rangle|0\rangle = |11\rangle" display />
          <p>
            Now feed it a superposition. Every quantum operation is linear, so
            its action here is not a choice. It is forced:
          </p>
          <MathText value="U(\alpha|0\rangle + \beta|1\rangle)|0\rangle \;=\; \alpha|00\rangle + \beta|11\rangle" display />
          <p>
            Compare that with what an actual copy would be, which is the same
            state twice over:
          </p>
          <MathText value="(\alpha|0\rangle + \beta|1\rangle)(\alpha|0\rangle + \beta|1\rangle) \;=\; \alpha^2|00\rangle + \alpha\beta|01\rangle + \alpha\beta|10\rangle + \beta^2|11\rangle" display />
          <p>
            These are different states unless alpha or beta is zero. The forced
            output has no amplitude on |01&gt; or |10&gt; at all. So no U does
            the job, and the reason is linearity, which is not a rule anyone can
            engineer around.
          </p>
          <p>
            That is the no-cloning theorem. It has a second consequence, and it
            is the one that makes error correction hard rather than merely
            different. You also cannot look. Measuring a data qubit to check
            whether it is still right collapses it, which destroys the
            superposition you were trying to protect. The error correction has
            to be done by a machine that is never allowed to learn the state.
          </p>
        </Prose>

        <Figure
          id="cloning"
          label="What linearity forces, next to what a copy would be"
          wide
          caption="Drag the state to be copied. The two columns of amplitudes agree only at the poles, where the state is classical. At the equator the overlap is exactly one half, which is the worst a cloning machine can be, and the row it gets wrong is the one that shows the output is an entangled pair rather than two copies."
        >
          <CloneFidelity />
        </Figure>

        <Worked
          title="The overlap at the equator"
          question="A copier is asked to copy (|0> + |1>)/root 2. What does linearity force it to output, what would a real copy have been, and how close are they?"
          steps={[
            { do: 'Write alpha = beta = 1/root 2.', why: 'The equal superposition, which is where the two outputs are furthest apart.' },
            { do: 'Linearity forces (|00> + |11>)/root 2.', why: 'The action on the two classical inputs, added together with the same weights.' },
            { do: 'A real copy would be (|00> + |01> + |10> + |11>)/2.', why: 'The product of the state with itself, expanded.' },
            { do: 'Overlap: (1/root 2)(1/2) + (1/root 2)(1/2) = 1/root 2.', why: 'Only the |00> and |11> terms contribute, since the forced output is empty elsewhere.' },
            { do: 'Fidelity is that squared: 0.5.', why: 'Fidelity is the squared overlap, which is the chance a test would confuse the two.' },
          ]}
          answer={<p>Linearity gives an entangled pair, not two copies, and the fidelity against a real copy is 0.5. That is a coin flip. The machine is not slightly wrong here, it is as wrong as it is possible to be while still producing the right answer on |0&gt; and |1&gt;.</p>}
        />

        <Row>
        <Takeaway>
          You cannot copy an unknown qubit and you cannot look at one without
          destroying it. Any code has to protect a state it never holds twice
          and never reads.
        </Takeaway>

        <Trap
          claim="No-cloning means quantum information cannot be moved or protected."
          truth="It cannot be duplicated. Moving it is fine: teleportation moves a state exactly, and destroys the original in doing so, which is what keeps it legal. Protecting it is also fine, and this chapter is how."
        />
        </Row>

        <SelfCheck
          question="Why does the proof only need the machine's behaviour on |0> and |1>?"
          answer="Because those two states are a basis, and every operation is linear. Fixing what a linear map does to a basis fixes what it does to everything. There is no freedom left to use on the superpositions, which is why the contradiction cannot be dodged by building a better machine."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-encode') && (
      <Part
        id="part-encode"
        index={3}
        eyebrow="The encoding"
        title="Spreading a qubit without copying it"
        lede="Two CNOTs turn one qubit into three. The result looks like a copy and is not one, and the difference is measurable."
      >
        <Split>
        <Prose>
          <p>
            Start with the qubit to protect and two more in |0&gt;. Apply a
            CNOT from the first to each of the others. The result is:
          </p>
          <MathText value="\alpha|0\rangle + \beta|1\rangle \;\longmapsto\; \alpha|000\rangle + \beta|111\rangle" display />
          <p>
            Read the arrow carefully, because the whole part is in it. The
            output is not three qubits each in the state alpha|0&gt; +
            beta|1&gt;. It is one state of three qubits, with amplitude on
            exactly two of the eight basis states. Those two are called the code
            words, and everything else in the eight dimensional space is outside
            the code.
          </p>
          <p>
            Here is how to tell that apart from a copy without taking anyone's
            word for it. Ask what a single physical qubit holds on its own. If
            this were three copies, each qubit would be in the state alpha|0&gt;
            + beta|1&gt;, and its Bloch vector would have length 1.
          </p>
          <p>
            It does not. The length is |cos theta|, where theta is the angle of
            the logical state. At the equator, where the superposition is
            strongest, the length is zero: each qubit on its own is a fair coin
            and holds nothing at all. The information is not in the qubits. It
            is in how they agree with each other.
          </p>
          <p>
            That is also what makes the code useful. |000&gt; and |111&gt; differ
            in all three positions, so one bit flip cannot turn either of them
            into the other. It lands somewhere neither of them could reach, and
            that is what leaves room to work out where it came from.
          </p>
        </Prose>

        <Figure
          id="encode"
          label="What each physical qubit holds on its own"
          caption="The top bars are the encoded register, which has amplitude on two of the eight basis states. The lower bars are how much state each physical qubit has by itself. A copy would put all three at 1.000. Drag to the equator and all three fall to zero."
        >
          <EncodeSpread />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          Encoding spreads one logical state across three qubits so that no
          single qubit holds any of it. That is why it is not a copy, and it is
          also why reading one qubit tells an eavesdropper, or a noise process,
          nothing.
        </Takeaway>

        <Trap
          claim="The three qubit code stores three copies of the qubit."
          truth="It stores none. Measure any one of the three and you get a coin flip that reveals nothing about alpha and beta. The state lives in the correlations between the qubits, which is exactly the resource no-cloning left available."
        />
        </Row>

        <SelfCheck
          question="An encoded register is measured on qubit 1 alone and reads 0. What has happened to the logical state?"
          answer="It has collapsed. The register drops to |000>, so the logical qubit is now |0> and alpha and beta are gone. This is why the code never measures a data qubit, and why the next part goes to some trouble to ask a question the data qubits can answer without being read."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-syndrome') && (
      <Part
        id="part-syndrome"
        index={4}
        eyebrow="The diagnosis"
        title="Asking where the error is without asking what the state is"
        lede="The trick that makes the whole subject work. Two extra qubits learn whether the data agrees with itself, and learn nothing else."
      >
        <Prose>
          <p>
            The code words are |000&gt; and |111&gt;. In both of them, all three
            qubits agree. So the useful question is not "what is qubit 0", which
            would collapse the state. It is "do qubits 0 and 1 agree", which is
            a question about a pair and not about either one.
          </p>
          <p>
            That question has a name. It is a parity check, and for two qubits it
            is measured by the operator Z0Z1: its answer is +1 when the two
            agree and -1 when they differ. Two checks are enough for three
            qubits:
          </p>
          <MathText value="S_1 = Z_0 Z_1, \qquad S_2 = Z_1 Z_2" display />
          <p>
            To read a check without touching the data, bring in an extra qubit
            called an ancilla, start it in |0&gt;, and apply a CNOT to it from
            each of the two data qubits being compared. Each CNOT flips the
            ancilla when its control is 1, so after both, the ancilla holds the
            parity: 0 if the pair agrees, 1 if it does not. Then measure the
            ancilla, and only the ancilla.
          </p>
          <p>
            The two ancilla readings are called the syndrome. Four values are
            possible and each names a different situation, which is what makes
            the correction unambiguous:
          </p>
          <MathText value="00 \rightarrow \text{no error} \quad 10 \rightarrow q_0 \quad 11 \rightarrow q_1 \quad 01 \rightarrow q_2" display />
          <p>
            Now the part worth stopping on. The syndrome depends on where the
            error is and not at all on what was being protected. The same X
            error on q1 gives 11 for every value of alpha and beta. So the
            measurement extracts exactly the information needed to repair the
            state and exactly none of the information that would destroy it.
            Drag the angle in the figure and watch the syndrome refuse to move.
          </p>
        </Prose>

        <Figure
          id="syndrome"
          label="The diagnosis, run on the engine"
          wide
          caption="Choose an error and drag the logical state underneath it. The two ancilla readings name the qubit, and the fidelity is the repaired register compared against a clean encode of the same logical state. It comes back at 1 for any bit flip and any angle. The Z row is there to be tried: it reports no error at all."
        >
          <SyndromeExtract />
        </Figure>

        <Worked
          title="Reading a syndrome by hand"
          question="An encoded register suffers an X error on q2. What do the two parity checks read, and why is that enough to name the qubit?"
          steps={[
            { do: 'The register was alpha|000> + beta|111>. After X on q2 it is alpha|100> + beta|011>, writing q0 first.', why: 'X flips the third qubit in both code words at once. It is one operator acting on the whole state, not a choice between branches.' },
            { do: 'Check S1 compares q0 and q1. In both terms those two still agree, so it reads 0.', why: 'The error never touched q0 or q1, so their relationship is untouched.' },
            { do: 'Check S2 compares q1 and q2. In both terms they now differ, so it reads 1.', why: 'This is the pair the error broke.' },
            { do: 'Syndrome 01 appears once in the table, against q2.', why: 'q0 breaks only the first check, q1 breaks both, q2 breaks only the second. Three errors, three distinct patterns, no ambiguity.' },
          ]}
          answer={<p>The syndrome is 01, the decoder applies X to q2, and the register returns to alpha|000&gt; + beta|111&gt; exactly. Notice that alpha and beta appeared in every line and never affected the answer. That is the property being bought.</p>}
        />

        <Row>
        <Takeaway>
          A parity check asks whether two qubits agree, which is a question the
          code words all answer the same way. Reading it on an ancilla therefore
          locates an error without revealing or disturbing the logical state.
        </Takeaway>

        <Trap
          claim="The syndrome measurement collapses the state a little, so repeated correction slowly degrades it."
          truth="It collapses the register onto the space where the syndrome has that value, and both code words live in that space together. Nothing about the logical state is projected. A perfect code can be corrected forever."
        />
        </Row>

        <SelfCheck
          question="Why are two checks enough, when there are three qubits that could have been hit?"
          answer="Two bits have four values, and there are four situations to tell apart: no error, and an error on each of the three qubits. Two checks is the smallest number that fits, and the three single-qubit errors happen to land on three different non-zero patterns, so the fit is exact."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-discretise') && (
      <Part
        id="part-discretise"
        index={5}
        eyebrow="The key idea"
        title="How a continuous error becomes a discrete one"
        lede="Part 01 left a debt. Real errors are small rotations, and the correction table only holds full flips. This is where that is paid, and it is the most surprising fact in the subject."
      >
        <Prose>
          <p>
            A real error is not a bit flip. It is a small rotation, say by one
            degree, about whatever axis the hardware's imperfection points
            along. The table in part 04 has no row for that.
          </p>
          <p>
            Write the rotation in the Pauli basis, as part 01 showed:
          </p>
          <MathText value="R_x(\epsilon) \;=\; \cos(\epsilon/2)\,I \;-\; i\sin(\epsilon/2)\,X" display />
          <p>
            So the register after the error is not "slightly damaged". It is a
            superposition of two things: the clean encoded state, with amplitude
            cos(eps/2), and the encoded state with a full bit flip on it, with
            amplitude -i sin(eps/2). Both of those are states the table knows.
          </p>
          <p>
            Now measure the syndrome. The ancillas read 00 in the first branch
            and the error's own pattern in the second, so the measurement is a
            question whose two answers separate the two branches. The register
            lands in one of them.
          </p>
          <p>
            That is the whole thing. After the measurement there is no partial
            error left. With probability cos squared of eps over 2 the register
            is exactly the clean code word, and the small error has been removed
            rather than tolerated. With probability sin squared of eps over 2 it
            is exactly one full bit flip, which the table corrects exactly.
            Either way the state that comes out is perfect, not perfect to first
            order in eps.
          </p>
          <p>
            This is why quantum computers can be error corrected and analogue
            classical computers cannot. An analogue machine has no measurement
            that snaps its state back onto a discrete set. A quantum one does,
            and the syndrome measurement is it. The discreteness is not a
            property of the noise. It is manufactured by the act of asking.
          </p>
        </Prose>

        <Figure
          id="discrete"
          label="A partial rotation, and the two branches it collapses onto"
          wide
          caption="The error here is a rotation by the angle on the slider, not a flip. Both outcomes come back at fidelity 1 at every angle, and the chance of the syndrome firing matches sin squared of eps over 2 exactly. Set the slider to one degree: the syndrome almost always reads 00, and that outcome is the register being projected back onto the clean code word rather than the error being too small to matter."
        >
          <ErrorDiscretised />
        </Figure>

        <RealWorld title="Why hardware teams quote a gate error rate">
          <p>
            Because of this part, a device's noise can be summarised by a single
            probability rather than by the shape of its imperfections. Whatever
            the environment actually does, the syndrome measurement turns it
            into "a Pauli error happened with probability p". That is what makes
            the threshold in part 09 a number rather than a curve, and it is why
            benchmarking a quantum computer means measuring one figure per gate.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          A small rotation is a superposition of no error and a full error. The
          syndrome measurement projects onto one or the other, so the code only
          ever has to correct the discrete cases in its table, and the
          correction is exact rather than approximate.
        </Takeaway>

        <Trap
          claim="Error correction reduces the error rather than removing it."
          truth="Within its distance, it removes it. The corrected state is the original state exactly, with no residual. What is left is the chance that too many errors landed at once for the code to tell them apart, and that is a probability of total failure rather than a small ongoing degradation."
        />
        </Row>

        <SelfCheck
          question="A qubit suffers a rotation of 2 degrees. How often does the syndrome fire, and what happens on the shots where it does not?"
          answer="It fires with probability sin squared of 1 degree, which is about 0.0003, so roughly three shots in ten thousand. On the other 9997, the register has been projected exactly back onto the clean code word. The rotation is gone, not merely small, and this is what stops small errors accumulating over a long computation."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-phase') && (
      <Part
        id="part-phase"
        index={6}
        eyebrow="The blind spot"
        title="The code protects the wrong half"
        lede="Everything so far works, and the code it works for is not a quantum code at all. Here is what it misses, and the one line that fixes it."
      >
        <Split>
        <Prose>
          <p>
            Apply a Z error to any data qubit in the three qubit code. The
            syndrome reads 00. The code reports that the register is healthy.
            The register is destroyed.
          </p>
          <p>
            The reason is direct. Z commutes with Z, so a Z error commutes with
            both parity checks, and an operator that commutes with a check
            cannot move it. Meanwhile the state has gone from alpha|000&gt; +
            beta|111&gt; to alpha|000&gt; - beta|111&gt;, which is a different
            logical qubit.
          </p>
          <p>
            This is not a flaw in the construction. It is what the construction
            is. The three qubit code is the classical repetition code written in
            quantum notation, and a classical code protects values. Phase is not
            a value. It is the thing a classical bit does not have, and it is
            the thing quantum algorithms are made of.
          </p>
          <p>
            The repair is one line, and it is the same trick the rest of the
            course keeps using. The Hadamard gate turns Z into X:
          </p>
          <MathText value="H Z H = X, \qquad H X H = Z" display />
          <p>
            So put a Hadamard on each data qubit after encoding. The code words
            become |+++&gt; and |---&gt;, a phase flip in the original basis is a
            bit flip in this one, and the same two parity checks catch it. That
            is the phase flip code. It catches every Z error and is blind to
            every X error, which is the first code's failure exactly reversed.
          </p>
          <p>
            Neither code protects a qubit. Each protects half of one.
          </p>
        </Prose>

        <Figure
          id="phase"
          label="Two codes, two blind spots"
          caption="Six combinations to work through. Each code repairs one kind of error exactly and is destroyed by the other, and the Y row is destroyed by both. The difference between the two codes is a Hadamard on each data qubit and nothing else."
        >
          <PhaseCode />
        </Figure>
        </Split>

        <Row>
        <Takeaway>
          The three qubit code catches bit flips and is blind to phase flips,
          because Z commutes with every check it makes. Conjugating the whole
          code by Hadamards swaps which error it catches. A real code has to do
          both jobs at once.
        </Takeaway>

        <Trap
          claim="Phase errors are rarer, so a bit flip code is a reasonable first line of defence."
          truth="On most hardware phase errors are the more common kind: T2 is usually shorter than T1. And a code that is blind to them does not merely fail to help. Part 09 shows it actively makes things worse, because three qubits give a phase error three places to land."
        />
        </Row>

        <SelfCheck
          question="A Y error hits one qubit of the bit flip code. What does the syndrome say, and is the state recoverable?"
          answer="Y is a bit flip and a phase flip together, so the syndrome fires and correctly names the qubit. The X part is undone. The Z part is not, because the code has no way to see it, so the state comes back with the wrong sign on beta and the fidelity is 0. A syndrome firing is not the same as a state being saved."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-shor') && (
      <Part
        id="part-shor"
        index={7}
        eyebrow="A complete code"
        title="Nine qubits, and both jobs at once"
        lede="Two codes that each do half the work, nested one inside the other. It is the first complete quantum code and it is still the clearest to read."
      >
        <Split>
        <Prose>
          <p>
            The two codes are not rivals. They can be composed. Take the phase
            flip code, which protects one qubit against Z using three qubits.
            Then protect each of those three qubits against X, using a three
            qubit bit flip code on each. Three blocks of three is nine.
          </p>
          <MathText value="|0_L\rangle = \tfrac{1}{2\sqrt{2}}(|000\rangle + |111\rangle)^{\otimes 3}, \qquad |1_L\rangle = \tfrac{1}{2\sqrt{2}}(|000\rangle - |111\rangle)^{\otimes 3}" display />
          <p>
            The checks split the same way. Six inner checks compare qubits
            inside a block and catch bit flips. Two outer checks compare whole
            blocks and catch phase flips. A reader can predict every syndrome in
            the figure from that sentence alone.
          </p>
          <p>
            One detail is worth pausing on. A phase error is caught by the outer
            checks, which name a block rather than a qubit. That looks like less
            information than the code needs, and it is not. A Z on any qubit in
            a block does the same thing to the logical state, so correcting a
            different qubit of the same block is just as good. A code where
            different errors have the same effect is called degenerate, and
            Shor's code was the first one.
          </p>
          <p>
            Nine physical qubits to protect one. That is the honest price of
            correcting an arbitrary single qubit error, and part 08 shows it is
            not the best price available.
          </p>
        </Prose>

        <Figure
          id="shor"
          label="Where each kind of error shows up"
          caption="Pick an error type and a qubit. Bit flips move an inner check inside their own block. Phase flips are invisible to every inner check and move an outer one instead. Y errors move both. All twenty seven single qubit errors are seen, which is what makes this the first complete quantum code."
        >
          <ShorNine />
        </Figure>
        </Split>

        <RealWorld title="1995, and what it settled">
          <p>
            Before Shor's code, a serious argument held that quantum computing
            was impossible in principle: the state is continuous, it cannot be
            copied, it cannot be examined, and so it cannot be protected. The
            nine qubit code answered that argument by construction, and the
            threshold theorem two years later turned the answer into an
            engineering target. Everything since has been about lowering the
            price rather than about whether it can be paid.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          Shor's code is the bit flip code nested inside the phase flip code.
          Inner checks catch X, outer checks catch Z, and Y is caught as both.
          Nine qubits protect one against any single qubit error.
        </Takeaway>

        <Trap
          claim="Nine qubits means the code can survive nine errors."
          truth="It survives one, anywhere. Its distance is 3, and distance 3 means it can correct one error and nothing more. Two errors in the right places produce a syndrome the decoder reads as a different single error, and the correction it applies then completes the damage."
        />
        </Row>

        <SelfCheck
          question="Z errors on q0 and q1, which are in the same block. What does the code see?"
          answer="Nothing. Two Zs in the same block multiply to an operator that commutes with every check, so the syndrome is all zeros. It also does nothing to the logical state, for the same reason: the phase flip code is protecting the block as a whole, and flipping a block's phase twice is flipping it back. This is degeneracy, and here it works in the code's favour."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-stabiliser') && (
      <Part
        id="part-stabiliser"
        index={8}
        eyebrow="The language"
        title="A code written as a list of checks"
        lede="Circuits do not scale as a way of describing codes. This notation does, and it turns every syndrome in the chapter into a rule that can be applied by eye."
      >
        <Prose>
          <p>
            So far a code has been a circuit. That stops working at any size: the
            surface code has hundreds of checks and nobody reads it as a
            circuit. What is needed is a description of the code words rather
            than of the gates.
          </p>
          <p>
            The stabiliser formalism supplies it. A code is defined by a list of
            Pauli operators called stabiliser generators, and the code words are
            exactly the states that all of them leave alone:
          </p>
          <MathText value="S_j |\psi\rangle = +|\psi\rangle \quad \text{for every generator } S_j" display />
          <p>
            For the three qubit code the generators are Z0Z1 and Z1Z2, written
            ZZI and IZZ. Check it: both leave |000&gt; and |111&gt; alone, and
            those are the code words.
          </p>
          <p>
            Now the rule that makes the notation worth learning. An error either
            commutes with a check or anticommutes with it, and the check reads 1
            exactly when it anticommutes. Two Pauli strings anticommute when the
            number of positions where they differ, and where neither is I, is
            odd. That is the whole of syndrome extraction, and it can be done by
            counting.
          </p>
          <p>
            A code gets three numbers. n is how many physical qubits it uses, k
            is how many logical qubits it protects, and d is its distance, which
            is the smallest number of single qubit errors that can change a code
            word into another one without being seen. Written [[n,k,d]]. A code
            with distance d corrects any (d-1)/2 errors, so distance 3 is the
            smallest that corrects anything at all.
          </p>
          <p>
            By this measure the three qubit codes are [[3,1,1]]. They are
            distance 3 against the one kind of error they were built for and
            distance 1 as general codes, which is the precise statement of what
            part 06 showed.
          </p>
        </Prose>

        <Figure
          id="codes"
          label="Five codes, and every error each one can see"
          wide
          caption="The grid applies the commutation rule to all 3n single qubit errors on the selected code. Nothing is looked up. The three qubit codes show a column of zeros, which are the errors they are blind to. The three distance 3 codes have none."
        >
          <CodeTable />
        </Figure>

        <Worked
          title="A syndrome by counting"
          question="The five qubit code has the check XZZXI. What does it read when a Z error lands on qubit 1?"
          steps={[
            { do: 'Write the error as a string: IZIII.', why: 'One Pauli per qubit, identity everywhere the error did not land.' },
            { do: 'Compare position by position. Position 0: X against I, one is identity, so it commutes.', why: 'Anything commutes with the identity, so those positions never contribute.' },
            { do: 'Position 1: Z against Z. Neither is identity and they are the same, so it commutes.', why: 'A Pauli commutes with itself. Only different non-identity Paulis anticommute.' },
            { do: 'Positions 2, 3 and 4 are all against I. Nothing contributes.', why: 'Same reason as position 0.' },
            { do: 'Count the anticommuting positions: zero, which is even.', why: 'Even means the strings commute overall, so this check reads 0.' },
          ]}
          answer={<p>This check reads 0. That does not mean the error is invisible: the code has three other checks, and IZIII anticommutes with some of them. Try it in the figure. A code sees an error when at least one check moves, which is why five qubits with four checks can see all fifteen single qubit errors.</p>}
        />

        <Row>
        <Takeaway>
          A code is a list of Pauli checks, and its syndrome is which of them
          anticommute with the error. [[n,k,d]] gives qubits used, qubits
          protected, and distance, and distance 3 is the minimum that corrects
          anything.
        </Takeaway>

        <Trap
          claim="More physical qubits means a better code."
          truth="Shor uses 9 to get distance 3 and the five qubit code gets the same distance with 5, which is provably the fewest possible. What the extra qubits buy in practice is not distance but locality: the surface code uses far more qubits than either, and its checks only ever touch neighbours, which is the only reason it can be built."
        />
        </Row>

        <SelfCheck
          question="Why can a code with distance 2 detect an error but not correct one?"
          answer="Distance 2 means every single error moves at least one check, so the code knows something happened. But two different single errors can share a syndrome, so the decoder cannot tell which one it was, and applying the wrong correction adds a second error instead of removing the first. Correcting needs the syndrome to name the error uniquely, and that starts at distance 3."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-threshold') && (
      <Part
        id="part-threshold"
        index={9}
        eyebrow="The accounting"
        title="When encoding helps, and when it makes things worse"
        lede="A code adds qubits, and every added qubit is another thing that can break. Whether that is a good trade is a calculation, and for the first code in this chapter it comes out badly."
      >
        <Prose>
          <p>
            Take the three qubit code and a channel that only produces bit
            flips, each qubit flipping with probability p. The code survives one
            flip and fails on two or three, so:
          </p>
          <MathText value="p_L \;=\; 3p^2(1-p) + p^3 \;=\; 3p^2 - 2p^3" display />
          <p>
            Compare that with p, which is what an unprotected qubit does. Below
            p = 0.5 the encoded rate is lower, so encoding helps. This is the
            curve almost every account of error correction draws, and it is
            correct.
          </p>
          <p>
            Now switch the channel to depolarizing, which is the honest model of
            a real device: X, Y and Z each arrive with probability p/3. The code
            cannot see the phase part of any of them, and there are now three
            qubits for a phase error to land on. The chance of at least one is
            about 2p, against p for doing nothing.
          </p>
          <p>
            So the code is worse, at every error rate. There is no crossing
            point to find, and the figure will not print one. This is not a
            subtlety. It is the reason distance 3 is the minimum for a real
            code, and it is the part that gets left out of short accounts,
            which is how a reader ends up believing that any encoding is better
            than none.
          </p>
          <p>
            For a code that does handle both errors, the accounting works, and it
            works remarkably. Below the break-even point, encoding the encoded
            qubits again squares the error rate a second time. Each level of
            nesting squares, while the qubit count only multiplies. Squaring
            beats multiplying, so:
          </p>
          <MathText value="p_L \;\approx\; p_{\text{th}} \left( \frac{p}{p_{\text{th}}} \right)^{2^{L}}" display />
          <p>
            The error falls doubly exponentially in the number of levels L, for
            a price that only grows exponentially. Any accuracy you name is
            reachable at some finite cost, as long as p is below the threshold
            p_th. That is the threshold theorem, and it is why a hardware team
            quotes a gate error rate rather than a qubit count: below the
            threshold the qubit count is a matter of budget, and above it no
            budget is enough.
          </p>
        </Prose>

        <Figure
          id="threshold"
          label="Logical error against physical error, under two channels"
          wide
          caption="The straight line is doing nothing. Under a bit flip channel the code drops below it up to p = 0.5. Switch to depolarizing and the curve sits above the line everywhere, and the break-even readout says there is none. The ladder underneath is concatenation: each level squares the error rate and triples the qubit count."
        >
          <ThresholdCurve />
        </Figure>

        <RealWorld title="What the threshold is worth in practice">
          <p>
            The surface code is the leading candidate because its checks only
            touch neighbouring qubits on a two dimensional grid, which is what
            hardware can actually wire. Its threshold is around one percent,
            which is a rate several platforms have now reached, and the price at
            useful error rates is roughly a thousand physical qubits per logical
            qubit. Published estimates for factoring a 2048 bit RSA key run to
            around twenty million physical qubits running for several hours. The
            gap between that and current devices is the reason this chapter
            exists.
          </p>
        </RealWorld>

        <Row>
        <Takeaway>
          Encoding helps only when the code covers the errors the hardware
          actually makes. Below the threshold error rate, concatenation drives
          the logical error down doubly exponentially for an exponential price,
          which is what makes arbitrarily long computation possible in
          principle.
        </Takeaway>

        <Trap
          claim="The threshold is a property of the hardware."
          truth="It is a property of the code, the decoder and the noise model together. Quoted thresholds move by an order of magnitude between papers because those three things differ, so a threshold number is only meaningful next to the assumptions it was computed under."
        />
        </Row>

        <SelfCheck
          question="A device has p = 0.001 under bit flip noise. What does one level of the three qubit code give, and what does a second?"
          answer="One level gives 3p squared, about 3 in a million. A second level squares that again, to about 3 in a hundred billion, and costs 9 physical qubits. That is the doubly exponential fall. The catch is that this channel has no phase errors in it, and on real hardware it would, at which point the code makes things worse rather than better."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-traps') && (
      <Part
        id="part-traps"
        index={10}
        eyebrow="The chapter on one page"
        title="What is true, and what everybody says instead"
        lede="Error correction is described badly more often than any other topic in the course, usually in one of these seven ways."
      >
        <Figure
          id="catalogue"
          label="Seven claims, and whether they hold"
          wide
          caption="Each row is a sentence a reader might repeat after a short account of error correction. Select one for the reason it holds or fails. The panel underneath is the ordinary reference summary."
        >
          <QecTable />
        </Figure>

        <Row cols={2}>
        <Trap
          claim="Error correction keeps three copies and takes a majority vote."
          truth="It cannot: no-cloning forbids the copies, and reading them to vote would destroy the state. It spreads one state over several qubits so no single qubit holds any of it, then asks the qubits about each other rather than about themselves."
        />

        <Trap
          claim="Errors are continuous, so quantum computers can never be reliable."
          truth="This was a serious argument until 1995. The syndrome measurement projects a continuous error onto a discrete one, so the correction is exact rather than approximate, and the small errors that would have accumulated are removed instead."
        />

        <Trap
          claim="Once the hardware is good enough, error correction will not be needed."
          truth="No physical process has zero error rate, and a useful algorithm runs billions of gates. Error rates of one in a billion are not on any roadmap. The plan is not better qubits instead of correction, it is better qubits so that correction becomes affordable."
        />

        <Trap
          claim="A logical qubit costs a handful of physical ones."
          truth="Roughly a thousand, at error rates a real device has. And the syndrome has to be extracted and decoded continuously for the whole computation, in real time, which is a substantial classical computing problem in its own right."
        />
        </Row>

        <Takeaway>
          Encode one qubit into many so no single qubit holds it. Measure
          parities on ancillas to locate errors without reading the state. The
          measurement makes continuous errors discrete, so the correction is
          exact. Handle both X and Z or the code makes things worse. Below the
          threshold, nesting the code drives the error as low as you like.
        </Takeaway>

        <SelfCheck
          question="One sentence: what does a quantum error correcting code do that a classical one does not?"
          answer="It protects phase as well as value, and it does so without ever copying or reading the data, by measuring only relationships between qubits. The extra thing it gets in return, which classical codes never needed, is that the measurement itself discretises the error, so a finite correction table is enough for a continuous world."
        />
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="End of intermediate chapter 10"
        lede="The intermediate track ends here, and it ends on the reason the advanced track is written the way it is. Every algorithm ahead assumes logical qubits, and this chapter is the price of one."
        settled={[
          'Name the four operators that describe every single qubit error, and say why the list is that short.',
          'Prove no-cloning from linearity, and say what it rules out beyond copying.',
          'Say how encoding differs from copying, in terms of what one physical qubit holds.',
          'Read a syndrome, and say why measuring it leaves the logical state untouched.',
          'Explain how the syndrome measurement makes a continuous error discrete.',
          'Write a code as Pauli checks, work out its syndromes, and read [[n,k,d]].',
          'Say when encoding helps, when it makes things worse, and what a threshold means.',
        ]}
        deferred={[
          {
            k: 'The surface code',
            v: 'The code that will actually be built. Its checks touch only neighbouring qubits on a grid, which is what hardware can wire, and its threshold is around one percent. The advanced track has a lesson and a lab for it.',
          },
          {
            k: 'Fault tolerance',
            v: 'This chapter assumed the correction circuit itself is perfect. It is not. Fault tolerant design is what stops one faulty ancilla spreading errors through the block it was meant to protect, and it is where most of the real cost lives.',
          },
          {
            k: 'Decoding',
            v: 'Turning a stream of syndromes into a correction, in real time, faster than the syndromes arrive. For the surface code this is a matching problem on a graph, and it is an active engineering field of its own.',
          },
          {
            k: 'Error mitigation',
            v: 'What to do before any of this is affordable. Rather than correcting errors, estimate what the answer would have been without them, by running deliberately noisier circuits and extrapolating. The research track has a studio for it.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
