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
  Row,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import CxPlane from './figures/CxPlane.jsx'
import CxTimesI from './figures/CxTimesI.jsx'
import CxAngle from './figures/CxAngle.jsx'
import CxEuler from './figures/CxEuler.jsx'
import CxTurnStretch from './figures/CxTurnStretch.jsx'
import CxConjugate from './figures/CxConjugate.jsx'
import CxPhase from './figures/CxPhase.jsx'
import CxInterference from './figures/CxInterference.jsx'
import './chapters.css'

/**
 * Complex numbers, the first lesson of QTM 01, Mathematical Methods for
 * Quantum Technologies (the course once called the Mathematical Toolkit).
 *
 * A quantum state is a list of complex numbers, so this is the first thing
 * the rest of the app leans on. The chapter keeps to what those lessons use:
 * the plane, arithmetic, length and angle, Euler's formula, the conjugate,
 * and the two facts about phase that a reader of the qubit lessons needs.
 *
 * Eight parts on four pages:
 *
 *  - 01 i, i² = −1, and a + bi as the point (a, b).
 *  - 02 adding (tip to tail), multiplying (FOIL), multiplying by i.
 *  - 03 length |z| and angle θ, with atan2 quadrants; converting both ways.
 *  - 04 Euler's formula, z = r e^{iθ}, lengths multiply and angles add.
 *  - 05 the conjugate, z z̄ = |z|², division.
 *  - 06 global phase changes nothing measurable, relative phase does.
 *  - 07 adding equal arrows: |z₁ + z₂|² from 0 to 4|z|², interference.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/toolkit/complexNumbers.js; the chapter test
 * pins the worked examples against it.
 */

const FIGURES = ['plane', 'times-i', 'angle', 'euler', 'turn', 'conjugate', 'phase', 'interference']

const RECORD = [
  { k: 'Assumes', v: 'School algebra: brackets, square roots, and sine and cosine of an angle.' },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'i is a number with i² = −1, and a + bi is the point (a, b) on the complex plane.', rests: 'The real part a is read along the horizontal axis, the imaginary part b up the vertical one (Fig. 1).' },
  { claim: 'Add part by part; multiply by FOIL and replace i² with −1.', rests: '(1 + 2i)(3 − i) = 3 − i + 6i − 2i² = 5 + 5i. Multiplying by i turns a point a quarter turn (Fig. 2).' },
  { claim: 'Every complex number has a length |z| = √(a² + b²) and an angle θ.', rests: 'θ comes from atan2(b, a), which reads the signs of a and b; atan(b/a) alone is wrong when a < 0 (Fig. 3).' },
  { claim: <>e<sup>iθ</sup> = cos θ + i sin θ, a point on the unit circle, and z = r e<sup>iθ</sup>.</>, rests: 'Both sides start at 1 and change at the rate i times themselves (Fig. 4).' },
  { claim: 'Multiplying multiplies lengths and adds angles.', rests: <>r₁e<sup>iθ₁</sup> × r₂e<sup>iθ₂</sup> = r₁r₂ e<sup>i(θ₁ + θ₂)</sup>; FOIL agrees (Fig. 5).</> },
  { claim: 'The conjugate z̄ = a − bi is a reflection, and z z̄ = |z|².', rests: 'Opposite angles add to 0. Divide by w by multiplying top and bottom by w̄ (Fig. 6).' },
  { claim: 'A global phase changes no probability; a relative phase can.', rests: <>|e<sup>iθ</sup>α|² = |α|², but |α + β|² depends on the angle between α and β (Fig. 7).</> },
  { claim: 'Two equal arrows add to a squared length 2r²(1 + cos Δ), from 4r² down to 0.', rests: 'The cross term 2 Re(z₁ z̄₂). This is interference (Fig. 8).' },
]

export default function ComplexNumbersChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('complex_numbers', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="complex_numbers"
        title="Complex Numbers"
        lede="A qubit is described by complex numbers, not ordinary ones. This chapter builds them from one new rule, i² = −1, and ends with the two facts the qubit lessons lean on: what a phase changes, and why two complex numbers can add to zero."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Place a + bi on the complex plane and read off its real and imaginary parts.</li>
            <li>Add, multiply and divide complex numbers by hand.</li>
            <li>Convert between a + bi and length and angle, getting the quadrant right.</li>
            <li>Use e<sup>iθ</sup> = cos θ + i sin θ, and multiply by adding angles.</li>
            <li>Say why a global phase changes nothing measurable and a relative phase can.</li>
            <li>Compute |z₁ + z₂|² and explain how two amplitudes cancel.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-plane') && (
      <Part
        id="part-plane"
        index={1}
        eyebrow="The complex plane"
        title="One new number, i, and a plane to put it on"
        lede="What number squares to −1? None on the number line. Add one that does, call it i, and every new number becomes a point on a plane."
      >
        <Split>
        <Prose>
          <p>
            The square of every real number is zero or positive. So the
            equation x² = −1 has no real solution. Mathematicians add one new
            number, written i, defined by a single rule:
          </p>
          <MathText value="i^2 = -1" display />
          <p>
            Everything else follows from that rule and ordinary algebra. A
            complex number is any number of the form z = a + bi, where a and b
            are real numbers. The number a is called the real part of z. The
            number b is called the imaginary part. For z = 3 + 2i the real
            part is 3 and the imaginary part is 2. Note that the imaginary part
            is the real number 2, not 2i.
          </p>
          <p>
            A complex number needs two real numbers to describe it, so it fits
            on a plane, not on a line. Draw the real part along the horizontal
            axis and the imaginary part up the vertical axis. Then a + bi is
            the point (a, b). This picture is called the complex plane, or the
            Argand plane, after Jean-Robert Argand, who drew it in 1806. The
            horizontal axis is the real axis and the vertical axis is the
            imaginary axis.
          </p>
          <p>
            Ordinary real numbers are still here: they are the points with
            b = 0, on the real axis. The number i itself is the point (0, 1),
            one unit up.
          </p>
          <p>
            Try it in Fig. 1. Set the Imaginary part b slider to 1 and the
            Real part a slider to 0: the point sits one unit up and the
            readout says z = 0.0 + 1.0i. Before you move anything else,
            predict where −2 goes. Then set a to −2 and b to 0, and check that
            the point lands on the real axis, two units left of the origin.
          </p>
          <p>
            A qubit’s amplitudes are numbers of exactly this kind.{' '}
            <LessonLink id="qubits_states" /> draws them as arrows on this
            plane.
          </p>
        </Prose>

        <Figure
          id="plane"
          label="A complex number is a point"
          caption="Set a and b with the sliders. The dashed lines drop to the axes: the real part a is read along the horizontal axis and the imaginary part b up the vertical axis. The point (3, 2) is the number 3 + 2i. The readout also shows the length r and angle θ, which part 03 explains."
        >
          <CxPlane />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Powers of i"
          question="Use only i² = −1 to find i³ and i⁴."
          steps={[
            { do: 'i³ = i² × i = −1 × i = −i.', why: 'Split off one i² and replace it with −1.' },
            { do: 'i⁴ = i² × i² = (−1) × (−1) = 1.', why: 'Two factors of i².' },
            { do: 'i⁵ = i⁴ × i = i, so the powers repeat: i, −1, −i, 1, i, …', why: 'Every fourth power is 1.' },
          ]}
          answer={<p>i³ = −i and i⁴ = 1. The powers of i cycle through four values. Part 02 shows that each step is a quarter turn on the plane.</p>}
        />

        <Rail>
          <Takeaway>
            i² = −1. The complex number a + bi is the point (a, b): real part a
            across, imaginary part b up.
          </Takeaway>

          <Trap
            claim="The imaginary part of 3 + 2i is 2i."
            truth="The imaginary part is the real number 2, the coefficient of i. Both parts of a complex number are real numbers; i only marks which one is which."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Where on the plane are the numbers −2, 4i and −1 − 3i?"
          answer="−2 is the point (−2, 0) on the real axis. 4i is (0, 4) on the imaginary axis. −1 − 3i is (−1, −3), one unit left and three down."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-arithmetic') && (
      <Part
        id="part-arithmetic"
        index={2}
        eyebrow="Arithmetic"
        title={'Add part by part, multiply with i² = −1'}
        lede="What does multiplying by i do to a point? Complex arithmetic is ordinary algebra with one replacement, and each operation has a picture on the plane."
      >
        <Split>
        <Prose>
          <p>
            To add two complex numbers, add the real parts and add the
            imaginary parts:
          </p>
          <MathText value="(a + bi) + (c + di) = (a + c) + (b + d)\,i" display />
          <p>
            On the plane, draw each number as an arrow from the origin to its
            point. Adding is placing the second arrow so that it starts at the
            tip of the first. The sum is the arrow from the origin to where
            the second one ends. This is called adding tip to tail.
          </p>
          <p>
            To multiply, expand the brackets as in school algebra. FOIL means
            first, outer, inner, last: the four products of one term from each
            bracket. Then replace i² with −1:
          </p>
          <MathText value="\begin{aligned} (a + bi)(c + di) &= ac + adi + bci + bd\,i^2 \\ &= (ac - bd) + (ad + bc)\,i \end{aligned}" display />
          <p>
            Multiplying by i has a simple picture. i(a + bi) = ai + bi² =
            −b + ai. The point (a, b) moves to (−b, a). That is the same point
            turned a quarter turn (90°) counterclockwise about the origin, at
            the same distance. Four quarter turns bring it back, which is why
            i⁴ = 1.
          </p>
          <p>
            Predict before you press: where does 3 + 2i land after one
            multiplication by i? Then press Multiply by i in Fig. 2 and
            compare. Keep pressing and watch the readout. The length stays at
            3.606 while the arrow turns, and the fourth press brings back z.
          </p>
          <p>
            Quantum gates multiply amplitudes like this. The S gate in{' '}
            <LessonLink id="single_gates" /> multiplies one amplitude by i:
            this same quarter turn.
          </p>
        </Prose>

        <Figure
          id="times-i"
          label="Multiplying by i turns a quarter turn"
          caption="Set z, then press Multiply by i. Each press turns the arrow 90° counterclockwise about the origin and leaves its length unchanged: 3 + 2i becomes −2 + 3i, then −3 − 2i, then 2 − 3i. The fourth press brings it back to z, because i⁴ = 1."
        >
          <CxTimesI />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Add, then multiply"
          question="Find (2 + 3i) + (1 − i), and then (1 + 2i)(3 − i)."
          steps={[
            { do: 'Sum: (2 + 1) + (3 − 1)i = 3 + 2i.', why: 'Real parts together, imaginary parts together.' },
            { do: 'Product, FOIL: 1×3 + 1×(−i) + 2i×3 + 2i×(−i) = 3 − i + 6i − 2i².', why: 'Four products, one term from each bracket.' },
            { do: 'Replace i² with −1: 3 − i + 6i + 2 = 5 + 5i.', why: '−2i² = −2 × (−1) = +2.' },
          ]}
          answer={<p>The sum is 3 + 2i and the product is 5 + 5i. The real part of the product is 5: the 3 from the first terms plus the 2 that came from i².</p>}
        />

        <Rail>
          <Takeaway>
            Add part by part, which is tip to tail on the plane. Multiply by
            FOIL and replace i² with −1. Multiplying by i turns a point 90°
            counterclockwise.
          </Takeaway>

          <Trap
            claim="(1 + 2i)(3 − i) = 3 − 2i, multiplying the real parts and the imaginary parts separately."
            truth="Multiplication is not part by part. The two cross terms, −i and 6i, and the last term, −2i² = +2, all contribute. The product is 5 + 5i."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Compute i(3 + 2i). Where is the result on the plane compared with 3 + 2i?"
          answer="i(3 + 2i) = 3i + 2i² = −2 + 3i. The point (3, 2) has moved to (−2, 3): a quarter turn counterclockwise, at the same distance √13 from the origin."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-polar') && (
      <Part
        id="part-polar"
        index={3}
        eyebrow="Length and angle"
        title="The same point, by distance and direction"
        lede="How far, and which way? A point on the plane can be given by its two coordinates, or by its distance from the origin and its direction. Quantum mechanics uses both."
      >
        <Split>
        <Prose>
          <p>
            The magnitude, or modulus, of z = a + bi is the length of its arrow.
            By Pythagoras:
          </p>
          <MathText value="|z| = r = \sqrt{a^2 + b^2}" display />
          <p>
            The argument, or angle, θ is the direction of the arrow. It is
            measured from the positive real axis, counterclockwise positive,
            and in this chapter it is given in degrees between −180° and 180°.
            Turning it into coordinates is trigonometry:
          </p>
          <MathText value="a = r\cos\theta, \qquad b = r\sin\theta" display />
          <p>
            Going the other way is where mistakes happen. tan θ = b/a, so it is
            tempting to write θ = atan(b/a). Here atan, the inverse tangent,
            gives the angle between −90° and 90° whose tangent is b/a. But
            1 + i and −1 − i have the same ratio b/a = 1, and they point in
            opposite directions. The ratio
            has lost the signs. The function atan2(b, a), found in every
            programming language, looks at the signs of a and b separately and
            returns the angle in the correct quadrant. A quadrant is one of the
            four quarters of the plane cut out by the axes, numbered 1 to 4
            counterclockwise from the upper right.
          </p>
          <p>
            By hand: compute atan(b/a). If a &gt; 0 it is the answer. If a &lt; 0,
            the point is in the left half of the plane: add 180° when b ≥ 0 and
            subtract 180° when b &lt; 0, which keeps θ between −180° and 180°.
            If a = 0, the point is on the imaginary axis and θ is 90° or −90°.
          </p>
          <p>
            Fig. 3 opens on exactly that trap, the point −1 − i. Read the two
            angles: atan2 says −135.0°, and atan(b/a) says 45.0° and flags the
            wrong quadrant. Now set a to 1 and b to 1. Both read 45.0°,
            because in the right half the shortcut works.
          </p>
          <p>
            Of the two numbers, the length is the one you will use most. In
            the qubit lessons a probability is the squared length of an
            amplitude.
          </p>
        </Prose>

        <Figure
          id="angle"
          label="Length, angle and the quadrant"
          caption="Set a and b with the sliders. The readout gives the length r, the angle θ from atan2, and the angle atan(b/a) would give. The figure opens on −1 − i: atan2 gives −135°, atan(b/a) gives 45°, which points the opposite way. Move the point into the right half and the two agree. r cos θ and r sin θ always give back a and b."
        >
          <CxAngle />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title={'Length and angle of 3 + 4i and of −1 − i'}
          question="Find r and θ for 3 + 4i, then for −1 − i."
          steps={[
            { do: '|3 + 4i| = √(9 + 16) = √25 = 5.', why: 'Pythagoras on the arrow.' },
            { do: 'θ = atan(4/3) = 53.13°, and a > 0, so that is the angle.', why: 'Upper right quadrant.' },
            { do: '|−1 − i| = √(1 + 1) = √2 ≈ 1.414.', why: 'Squares remove the signs.' },
            { do: 'atan(−1/−1) = atan(1) = 45°. But a < 0, so subtract 180°: θ = −135°.', why: 'The point is in the lower left quadrant.' },
          ]}
          answer={<p>3&nbsp;+&nbsp;4i has r = 5 and θ = 53.13°. −1&nbsp;−&nbsp;i has r = 1.414 and θ = −135°, which is the same direction as 225°.</p>}
        />

        <Rail>
          <Takeaway>
            |z| = √(a² + b²) and θ = atan2(b, a). Back again:
            a&nbsp;=&nbsp;r&nbsp;cos&nbsp;θ, b&nbsp;=&nbsp;r&nbsp;sin&nbsp;θ.
          </Takeaway>

          <Trap
            claim="The angle of −1 − i is atan(−1/−1) = 45°."
            truth="45° points to 1 + i, the opposite corner. The ratio b/a forgets the signs. Use atan2, or add 180° when a is negative: −135°."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A complex number has length 2 and angle 60°. Write it as a + bi."
          answer="a = 2 cos 60° = 1 and b = 2 sin 60° = √3 ≈ 1.732, so it is 1 + 1.732i."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-euler') && (
      <Part
        id="part-euler"
        index={4}
        eyebrow="Euler’s formula"
        title={<>e<sup>iθ</sup> is the point on the unit circle at angle θ</>}
        lede="What does an exponential have to do with a circle? Leonhard Euler found a formula that joins the two. It turns every length and angle into a short product, and it makes multiplication easy."
      >
        <Split>
        <Prose>
          <p>Euler’s formula says that for every angle θ,</p>
          <MathText value="e^{i\theta} = \cos\theta + i\sin\theta" display />
          <p>
            The right side is the point (cos θ, sin θ). Its length is
            √(cos²θ + sin²θ) = 1. So e<sup>iθ</sup> always lies on the unit circle, the
            circle of radius 1 around the origin, at angle θ. At θ = 0° it is 1.
            At 90° it is i. At 180° it is −1:
          </p>
          <MathText value="e^{i\pi} = -1" display />
          <p>
            Here e ≈ 2.718 is the base of the natural exponential, and the
            angle is in radians: π radians is 180°. The figures and examples
            in this chapter use degrees, so e<sup>i90°</sup> is short for
            e<sup>iπ/2</sup>.
          </p>
          <p>
            Predict e<sup>i180°</sup> before you look, then press the 180°
            chip in Fig. 4. The readout says −1.000 + 0.000i. Now drag θ
            anywhere you like: cos θ and sin θ change, and the length
            |e<sup>iθ</sup>| never leaves 1.000. The qubit lessons write every
            relative phase this way: the Bloch sphere formula in{' '}
            <LessonLink id="qubits_states" /> puts e<sup>iφ</sup> on the second
            amplitude.
          </p>
          <p>
            Why is it true? This paragraph uses derivatives (rates of change)
            from calculus. Nothing later depends on it, so skip it if you have
            not met them. Follow the point g(θ) = cos θ + i sin θ as θ grows,
            in radians. Its rate of change is −sin θ + i cos θ. Multiply g by i
            and you get i cos θ + i² sin θ = −sin θ + i cos θ, the same thing.
            So g changes at the rate i × g, and g(0) = 1. The exponential
            e<sup>kθ</sup> is the function that starts at 1 and changes at the
            rate k times itself. With k = i, both sides of Euler’s formula obey
            the same rule from the same start, so they are the same function.
            The rule also explains the circle: the velocity i × g is the
            position turned a quarter turn, always at right angles to the
            radius, so the point never moves closer to or farther from the
            origin.
          </p>
        </Prose>

        <Figure
          id="euler"
          label="The point at angle θ walks round the unit circle"
          caption={<>Drag θ from 0° to 360°. The point e<sup>iθ</sup> goes once round the dashed circle of radius 1. Its horizontal shadow is cos θ and its vertical shadow is sin θ. The chips jump to 0°, 90°, 180° and 270°, where e<sup>iθ</sup> is 1, i, −1 and −i. The length always reads 1.000.</>}
        >
          <CxEuler />
        </Figure>
        </Split>

        <Split>
        <div>
        <Prose>
          <p>
            Any complex number is a length times a direction. With length r
            and angle θ,
          </p>
          <MathText value="z = r\,e^{i\theta} = r\cos\theta + i\,r\sin\theta" display />
          <p>
            This is called the polar form. Exponents add when you multiply, so
          </p>
          <MathText value="r_1 e^{i\theta_1} \cdot r_2 e^{i\theta_2} = r_1 r_2\, e^{i(\theta_1 + \theta_2)}" display />
          <p>
            Multiplying two complex numbers multiplies their lengths and adds
            their angles. In words: the product is the first arrow, stretched
            by the second length and turned by the second angle. Multiplying
            by i is the special case of length 1 and angle 90°, the quarter
            turn of part 02. Multiplying by e<sup>iθ</sup> turns by θ and does not
            stretch at all.
          </p>
          <p>
            Fig. 5 opens on z = 2e<sup>i30°</sup> and w = 1.5e<sup>i60°</sup>.{' '}
            Work out the product in your head first: lengths 2 × 1.5, angles
            30° + 60°. The readout agrees: zw = 0.000 + 3.000i, length 3.000,
            angle 90.0°. Now set Angle of w to 150°. The angle reads 180.0°,
            and the product lands on the negative real axis.
          </p>
        </Prose>

        <Worked
          title="Multiply in polar form, check with FOIL"
          question={<>Multiply z = 2e<sup>i30°</sup> by w = 3e<sup>i60°</sup>. Check the answer in a + bi form.</>}
          steps={[
            { do: <>Lengths multiply: 2 × 3 = 6. Angles add: 30° + 60° = 90°. So zw = 6e<sup>i90°</sup> = 6i.</>, why: 'Polar form.' },
            { do: 'z = 2 cos 30° + 2i sin 30° = 1.732 + i. w = 3 cos 60° + 3i sin 60° = 1.5 + 2.598i.', why: 'a = r cos θ, b = r sin θ.' },
            { do: 'Real part: 1.732 × 1.5 − 1 × 2.598 = 2.598 − 2.598 = 0.', why: 'ac − bd.' },
            { do: 'Imaginary part: 1.732 × 2.598 + 1 × 1.5 = 4.5 + 1.5 = 6.', why: 'ad + bc.' },
          ]}
          answer={<p>Both ways give zw = 6i. The polar form took one line; FOIL took four.</p>}
        />
        </div>

        <Figure
          id="turn"
          label="Multiplying is turning and stretching"
          caption={<>Set the length and angle of z and of w. The thick arrow is the product zw, computed by FOIL in a + bi form. Its length is always the product of the two lengths and its angle the sum of the two angles (less 360° when the sum passes 180°). With z = 2e<sup>i30°</sup> and w = 1.5e<sup>i60°</sup>, zw = 3i: length 3, angle 90°.</>}
        >
          <CxTurnStretch />
        </Figure>
        </Split>

        <Row>
          <Takeaway>
            e<sup>iθ</sup> = cos θ + i sin θ is on the unit circle at angle θ, and
            e<sup>iπ</sup> = −1. Writing z = r e<sup>iθ</sup>, multiplication
            multiplies lengths and adds angles.
          </Takeaway>

          <Trap
            claim={<>Multiplying by e<sup>iθ</sup> makes a number bigger, because it is an exponential.</>}
            truth={<>|e<sup>iθ</sup>| = 1 for every real θ. Multiplying by it only turns the arrow by θ. The length is unchanged.</>}
          />
        </Row>

        <SelfCheck
          question={<>What is e<sup>i90°</sup> × e<sup>i90°</sup>, and what rule from part 01 does that confirm?</>}
          answer={<>The angles add to 180°, so the product is e<sup>i180°</sup> = −1. Since e<sup>i90°</sup> = i, this says i × i = −1: the rule we started with.</>}
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-conjugate') && (
      <Part
        id="part-conjugate"
        index={5}
        eyebrow="The conjugate"
        title="Flip the sign of i, get the squared length"
        lede="How do you divide by a complex number? Flip the sign of its i. The conjugate is a reflection, and multiplying a number by its conjugate gives a real number, which makes division possible."
      >
        <Split>
        <Prose>
          <p>
            The complex conjugate of z = a + bi is
          </p>
          <MathText value="\bar z = a - bi" display />
          <p>
            It keeps the real part and changes the sign of the imaginary part.
            On the plane that is a reflection in the real axis: the same
            length, the opposite angle. In polar form the conjugate of r e<sup>iθ</sup>{' '}
            is r e<sup>−iθ</sup>. Physics books often write z* for the conjugate; it is
            the same thing.
          </p>
          <p>
            Multiply a number by its own conjugate:
          </p>
          <MathText value="\begin{aligned} z\,\bar z &= (a + bi)(a - bi) \\ &= a^2 - abi + abi - b^2 i^2 \\ &= a^2 + b^2 = |z|^2 \end{aligned}" display />
          <p>
            The result is always a real number, zero or positive, and it is
            the squared length. In polar form: the lengths multiply to r² and
            the angles θ and −θ add to 0.
          </p>
          <p>
            Fig. 6 shows it. It opens on z = 3.0 + 2.0i, with angles 33.7° and
            −33.7°, and the product reads 13.00 + 0.00i. Predict before you
            touch anything: set b to 0, and where does z̄ go? It lands on z,
            because a real number is its own mirror image. This product is
            how every probability in the course is computed: |α|² is α times
            its conjugate.
          </p>
          <p>
            This gives division. To divide by w, multiply the top and the
            bottom by w̄. The bottom becomes the real number |w|², and dividing
            by a real number is easy:
          </p>
          <MathText value="\frac{z}{w} = \frac{z\,\bar w}{w\,\bar w} = \frac{z\,\bar w}{|w|^2}" display />
        </Prose>

        <Figure
          id="conjugate"
          label="The conjugate is a mirror image"
          caption="Set a and b with the sliders. The second arrow is z̄, its reflection in the real axis: the same length, the angle with its sign flipped. The readout multiplies the two and always gets a real number, |z|². For 3 + 2i the product is 13."
        >
          <CxConjugate />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Divide 5 + 5i by 1 + 2i"
          question="Compute (5 + 5i)/(1 + 2i)."
          steps={[
            { do: 'The conjugate of 1 + 2i is 1 − 2i, and (1 + 2i)(1 − 2i) = 1 + 4 = 5.', why: 'w w̄ = |w|².' },
            { do: 'Top: (5 + 5i)(1 − 2i) = 5 − 10i + 5i − 10i² = 15 − 5i.', why: 'FOIL, then −10i² = +10.' },
            { do: 'Divide by 5: 3 − i.', why: 'Dividing by a real number divides each part.' },
          ]}
          answer={<p>(5 + 5i)/(1 + 2i) = 3 − i. Check: part 02 found (1 + 2i)(3 − i) = 5 + 5i, so the division undoes that product.</p>}
        />

        <Rail>
          <Takeaway>
            z̄ = a − bi, the reflection in the real axis. z z̄ = |z|², always
            real. Divide by w by multiplying top and bottom by w̄.
          </Takeaway>

          <Trap
            claim="|z|² = z², so |3 + 4i|² = (3 + 4i)²."
            truth="(3 + 4i)² = 9 + 24i − 16 = −7 + 24i, which is not even real. The squared length is z times its conjugate: (3 + 4i)(3 − 4i) = 25."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What is 1/i? Use the conjugate."
          answer="Multiply top and bottom by −i, the conjugate of i: 1/i = −i/(i × −i) = −i/1 = −i. Check: i × (−i) = −i² = 1."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-phase') && (
      <Part
        id="part-phase"
        index={6}
        eyebrow="Phase"
        title="Global phase hides; relative phase shows"
        lede="Can you change a state without any measurement noticing? The angle of a complex number is also called its phase. In a quantum state, one kind of phase is invisible and the other is not."
      >
        <Split>
        <Prose>
          <p>
            The <LessonLink id="qubits_states" /> lesson describes a qubit by
            two complex numbers, α and β, called amplitudes, with
            <MathText value="|\alpha|^2 + |\beta|^2 = 1" />. Measuring the
            qubit gives the outcome 0 with probability{' '}
            <MathText value="|\alpha|^2" /> and the outcome 1 with
            probability <MathText value="|\beta|^2" />. This part needs only
            that rule. The physics is taught in that lesson.
          </p>
          <p>
            We write such a state as the pair (α, β). The phase of a complex
            number is its angle θ. Multiplying by e<sup>iθ</sup> changes the
            phase and leaves the length alone. Now there are two
            different things you could do to a state.
          </p>
          <p>
            A global phase multiplies every amplitude by the same e<sup>iθ</sup>.{' '}
            Each length is unchanged, so |e<sup>iθ</sup>α|² = |α|² and every probability is
            unchanged. In fact no measurement at all can detect a global
            phase, so states that differ only by one are treated as the same
            state.
          </p>
          <p>
            A relative phase changes the angle of one amplitude compared with
            another. Take the state with amplitudes
          </p>
          <MathText value="\alpha = \tfrac{1}{\sqrt 2}, \qquad \beta = \tfrac{1}{\sqrt 2}\, e^{i\varphi}" display />
          <p>
            Write this state as (1/√2)(1, e<sup>iφ</sup>): the number in front
            multiplies both entries. For every φ,{' '}
            <MathText value="|\alpha|^2 = |\beta|^2 = \tfrac12" />. But a
            Hadamard gate, from the <LessonLink id="single_gates" /> lesson,
            followed by a measurement gives the first outcome with
            probability <MathText value="|\alpha + \beta|^2 / 2" />. That
            depends on the angle between the two arrows: it is{' '}
            <MathText value="(1 + \cos\varphi)/2" />. At φ = 0° it is 1, at
            90° it is ½, at 180° it is 0. The{' '}
            <LessonLink id="superposition" /> lesson builds a whole experiment
            on this.
          </p>
          <p>
            Test both in Fig. 7. First predict which of the two sliders can
            move the third bar. Then drag Global phase θ all the way round:
            both arrows turn together and no bar moves. Drag Relative phase φ
            instead: |α|² and |β|² hold at 0.500, while |α + β|²/2 falls from
            1.000 at 0° to 0.500 at 90° and 0.000 at 180°.
          </p>
        </Prose>

        <Figure
          id="phase"
          label="Global phase against relative phase"
          caption={<>The two arrows are the amplitudes α and β of (1/√2)(1, e<sup>iφ</sup>), both multiplied by a global phase e<sup>iθ</sup>. Drag θ: both arrows turn together and no bar moves. Drag φ: only β turns, |α|² and |β|² stay at 0.500, and |α + β|²/2 falls from 1.000 at 0° to 0.000 at 180°.</>}
        >
          <CxPhase />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A phase that shows and one that does not"
          question={<>For the state (1/√2)(1, e<sup>iφ</sup>), find |α|², |β|² and <MathText value="|\alpha + \beta|^2 / 2" /> at φ = 90°. Then multiply both amplitudes of (0.6, 0.8i) by e<sup>i40°</sup> and find |α|².</>}
          steps={[
            { do: 'At φ = 90°, β = i/√2. |α|² = ½ and |β|² = |i|²/2 = ½.', why: <>|e<sup>iφ</sup>| = 1.</> },
            { do: 'α + β = (1 + i)/√2, so |α + β|² = (1 + 1)/2 = 1 and |α + β|²/2 = 0.5.', why: '|1 + i|² = 2.' },
            { do: <>Global phase: |e<sup>i40°</sup> × 0.6|² = 1 × 0.36 = 0.36.</>, why: <>Lengths multiply, and |e<sup>i40°</sup>| = 1.</> },
          ]}
          answer={<p>At φ = 90° the three numbers are 0.5, 0.5 and 0.5; at φ = 0° the last would be 1. The global phase leaves |α|² at 0.36, exactly as before.</p>}
        />

        <Rail>
          <Takeaway>
            A global phase multiplies every amplitude by the same e<sup>iθ</sup>{' '}
            and changes no probability. A relative phase changes the angle between
            amplitudes, and a later gate can turn it into a change of
            probability.
          </Takeaway>

          <Trap
            claim="The state (1/√2)(1, −1) is the same as (1/√2)(1, 1), because both give ½ and ½."
            truth="The −1 is a relative phase of 180°, not a global one. The two states give the same probabilities when measured directly, but after a Hadamard gate one always gives the first outcome and the other never does."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Is the state (i/√2, i/√2) different from (1/√2, 1/√2)?"
          answer={<>No. The first is the second multiplied by i = e<sup>i90°</sup>, a global phase. Every probability, including |α + β|²/2 = 1, is the same, so they are the same state.</>}
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-amplitudes') && (
      <Part
        id="part-amplitudes"
        index={7}
        eyebrow="Adding amplitudes"
        title="Two complex numbers can add up to nothing"
        lede="Can two nonzero numbers add up to nothing? When amplitudes add, what matters is the angle between them. This is the arithmetic behind interference."
      >
        <Split>
        <Prose>
          <p>
            Positive real numbers only grow when you add them. Complex
            numbers are arrows, and arrows pointing opposite ways cancel.
            Expanding with the conjugate shows exactly how much:
          </p>
          <MathText value="|z_1 + z_2|^2 = |z_1|^2 + |z_2|^2 + 2\,\mathrm{Re}(z_1 \bar z_2)" display />
          <p>
            Re means the real part. The last term is called the cross term,
            and it is the only place the angle between the two arrows enters.
            For two arrows of the same length r with an angle Δ between them,
            Re(z₁z̄₂) = r² cos Δ, so
          </p>
          <MathText value="|z_1 + z_2|^2 = 2r^2\,(1 + \cos\Delta)" display />
          <p>
            Pointing the same way (Δ = 0°) it is 4r², twice the 2r² you would
            get by adding the squared lengths. At right angles (Δ = 90°) the
            cross term is 0 and it is 2r². Pointing opposite ways (Δ = 180°) it
            is 0: the two arrows cancel completely.
          </p>
          <p>
            In quantum mechanics, when two routes lead to the same outcome,
            their amplitudes add, and the probability is the squared length of
            the sum. So the cross term raises or lowers a probability according
            to the angle between the amplitudes. That rise and fall is called
            interference. The <LessonLink id="superposition" /> lesson shows it
            in a circuit.
          </p>
          <p>
            In Fig. 8, guess the bar at 180° before you press that chip. Then
            press the 0°, 90° and 180° chips in turn. The bar reads 4.000,
            2.000 and 0.000, and at 180° the line under it says the arrows
            cancel completely. The figure opens at 120°, the case the worked
            example below takes apart.
          </p>
        </Prose>

        <Figure
          id="interference"
          label="Adding two arrows of equal length"
          caption="z₁ points along the real axis and z₂, of the same length r, points at angle Δ. They are drawn tip to tail, and the dashed arrow is the sum. The bar is |z₁ + z₂|² out of its largest value 4r². At r = 1: 4 at 0°, 2 at 90°, 1 at 120° and 0 at 180°, where the arrows cancel."
        >
          <CxInterference />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Two unit arrows 120° apart"
          question={<>Add z₁ = 1 and z₂ = e<sup>i120°</sup>, and find |z₁ + z₂|².</>}
          steps={[
            { do: 'z₂ = cos 120° + i sin 120° = −0.5 + 0.866i.', why: 'Euler’s formula.' },
            { do: 'z₁ + z₂ = 0.5 + 0.866i.', why: 'Add part by part.' },
            { do: '|z₁ + z₂|² = 0.25 + 0.75 = 1.', why: 'a² + b².' },
            { do: 'Check: 2 × 1² × (1 + cos 120°) = 2 × 0.5 = 1.', why: 'The formula for equal arrows.' },
          ]}
          answer={<p>|z₁ + z₂|² = 1, a quarter of the 4 the arrows give when they line up. Each arrow alone has squared length 1, so here the sum is no longer than either part.</p>}
        />

        <Rail>
          <Takeaway>
            |z₁ + z₂|² = |z₁|² + |z₂|² + 2 Re(z₁z̄₂). For two arrows of length r
            at angle Δ it is 2r²(1 + cos Δ): 4r² aligned, 0 opposite.
          </Takeaway>

          <Trap
            claim="Probabilities add, so two routes to an outcome always make it more likely."
            truth="Amplitudes add, not probabilities. The probability is the squared length of the sum, and the cross term can be negative. Two equal amplitudes 180° apart give probability 0."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Two amplitudes are each ½, one with phase 0° and one with phase 180°. What is the squared length of their sum?"
          answer={<>½ + ½e<sup>i180°</sup> = ½ − ½ = 0, so the squared length is 0. With 2r²(1 + cos Δ): 2 × ¼ × (1 − 1) = 0.</>}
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
        lede="Could you defend each of these on paper now? Eight claims, each next to the calculation or figure that supports it."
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
            A complex number is a point, an arrow, and a length with an angle.
            Multiplying turns and stretches. A global phase is invisible; the
            angle between amplitudes decides whether they add or cancel.
          </Takeaway>

          <RealWorld title="Where this goes next">
            The next lesson in the course, <LessonLink id="vectors_and_kets" />,
            stacks complex numbers into a column and calls it a state. The
            course capstone, the{' '}
            <Link to="/projects/statevector-simulator-from-scratch" className="lesson-link">statevector simulator project</Link>,
            stores every amplitude as a pair of real numbers and multiplies
            them with exactly the rules of part 02.
          </RealWorld>

          <SelfCheck
            question="In one sentence: why can two nonzero amplitudes give probability 0?"
            answer="Because amplitudes are complex numbers that add as arrows, and two arrows of equal length pointing opposite ways sum to zero, whose squared length is 0."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below sets two complex numbers by length and angle, shows their sum, product and conjugate, and lets you turn one by e<sup>iφ</sup> again and again. The next lesson, <LessonLink id="vectors_and_kets" />, puts these numbers into a list and calls it a state.</>}
        settled={[
          'Place a + bi on the plane and read its real and imaginary parts.',
          'Add, multiply and divide complex numbers.',
          <>Convert between a + bi and r e<sup>iθ</sup>, with the right quadrant.</>,
          'Multiply by multiplying lengths and adding angles.',
          'Tell a global phase from a relative phase, and compute |z₁ + z₂|².',
        ]}
        deferred={[
          {
            k: 'Amplitudes and measurement',
            v: <>Why a probability is the squared length of an amplitude is physics, not algebra. The <LessonLink id="qubits_states" /> and <LessonLink id="measurement" /> lessons teach it.</>,
          },
          {
            k: 'Roots of unity',
            v: <>The numbers e<sup>i·360°k/n</sup>, for k = 0, 1, …, n − 1, split the unit circle into n equal steps. They are the building blocks of the quantum Fourier transform, taught much later in <LessonLink id="qft" />.</>,
          },
          {
            k: 'Functions of a complex variable',
            v: 'Calculus with complex inputs is a large subject of its own. Nothing in this course needs more of it than Euler’s formula.',
          },
          {
            k: 'Further reading',
            v: 'Kreyszig, Advanced Engineering Mathematics: the opening sections of the chapter on complex numbers and functions (the complex plane, polar form, the exponential function). Arfken and Weber, Mathematical Methods for Physicists: the chapter on functions of a complex variable, for what lies beyond Euler’s formula.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
