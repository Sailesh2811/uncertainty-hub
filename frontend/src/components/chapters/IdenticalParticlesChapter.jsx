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
import IpExchange from './figures/IpExchange.jsx'
import IpJoint from './figures/IpJoint.jsx'
import IpSeparation from './figures/IpSeparation.jsx'
import IpSpinSpace from './figures/IpSpinSpace.jsx'
import IpFilling from './figures/IpFilling.jsx'
import IpOccupation from './figures/IpOccupation.jsx'
import IpHom from './figures/IpHom.jsx'
import './chapters.css'

/**
 * Identical Particles, QTM 02 Principles of Quantum Mechanics (AICTE
 * syllabus line: "Angular momentum algebra; identical particles, bosons and
 * fermions").
 *
 * Follows Griffiths, Introduction to Quantum Mechanics, 3rd ed., Sections
 * 5.1 (two-particle systems, bosons and fermions, exchange forces), 5.2
 * (atoms: helium and the Pauli principle) and 5.4 (quantum statistical
 * mechanics), with Shankar's chapter on identical particles for the
 * exchange operator.
 *
 * Eight parts on four pages:
 *
 *  - 01 what identical means; the exchange operator and its ±1.
 *  - 02 symmetric and antisymmetric states; bosons and fermions.
 *  - 03 the exchange term: bunching and anti-bunching in a box.
 *  - 04 spin and space together: singlet, triplet, Hund's rule.
 *  - 05 the Pauli principle, Slater determinants, filling levels.
 *  - 06 counting at a temperature: Bose-Einstein, Fermi-Dirac, Boltzmann.
 *  - 07 Hong-Ou-Mandel: two photons at a beam splitter.
 *  - 08 the chapter on one page.
 *
 * Every number comes from lib/qm/identicalParticles.js; the chapter test
 * pins the worked examples against it.
 */

const FIGURES = ['exchange', 'joint', 'separation', 'spinspace', 'filling', 'occupation', 'hom']

const RECORD = [
  { k: 'Assumes', v: <><LessonLink id="postulates_and_dirac" /> for states and operators, <LessonLink id="one_dimensional_potentials" /> for the particle in a box, and <LessonLink id="angular_momentum_and_spin" /> for the singlet and triplet in part 04.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Identical particles carry no labels. Swapping them changes no measurement, so the state is an eigenstate of the exchange operator P₁₂, with eigenvalue +1 or −1.', rests: 'P₁₂ applied twice is the identity. A labelled product state fails: it gives density 4 at one point and 0 at its mirror (Fig. 1).' },
  { claim: 'Bosons have symmetric states and integer spin. Fermions have antisymmetric states and half-integer spin.', rests: 'The spin-statistics theorem. In levels 1 and 2 of a box, bosons have density 0 at (0.25, 0.75), fermions 4 (Fig. 2).' },
  { claim: 'Symmetrising adds an exchange term to ⟨(x₁ − x₂)²⟩: bosons sit closer together, fermions further apart.', rests: 'rms separation 0.196, 0.321 and 0.410 for bosons, distinguishable particles and fermions in levels 1 and 2 (Fig. 3).' },
  { claim: 'For electrons the whole state, space times spin, is antisymmetric. A singlet takes a symmetric space part, a triplet an antisymmetric one.', rests: 'Two electrons in level 1 can only be a singlet. Triplet electrons sit further apart, which lowers their repulsion (Fig. 4).' },
  { claim: 'No two fermions share a one-particle state. N fermions fill the levels from the bottom, and the top filled level is the Fermi level.', rests: 'A Slater determinant with two equal rows is zero. Five electrons in a 1 nm box: 19 E₁ = 7.14 eV (Fig. 5).' },
  { claim: 'At temperature T, a state holds 1/(eᵘ − 1) bosons or 1/(eᵘ + 1) fermions on average, with u = (E − μ)/kT.', rests: 'At u = 1: 0.582, 0.269, against 0.368 for Boltzmann. All three agree once u is a few (Fig. 6).' },
  { claim: 'Two identical photons meeting at a 50:50 beam splitter always leave together. The coincidence rate is (1 − M)/2, where M is their overlap.', rests: 'The two ways to get one photon at each output cancel. A delay of τc gives 0.316 (Fig. 7).' },
]

export default function IdenticalParticlesChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('identical_particles', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="identical_particles"
        title="Identical Particles"
        lede="Two electrons are not just alike. They are identical: no experiment can tell which is which. That one fact fixes the form of every many-particle state, explains why atoms have shells, and makes two photons at a beam splitter leave together."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what identical means in quantum mechanics, and what the exchange operator does.</li>
            <li>Build the symmetric and antisymmetric states of two particles.</li>
            <li>Tell bosons from fermions by their spin.</li>
            <li>Compute the exchange term and say whether particles bunch or spread out.</li>
            <li>Combine spin and space for two electrons.</li>
            <li>Fill energy levels with fermions and with bosons.</li>
            <li>Compare the Bose-Einstein, Fermi-Dirac and Boltzmann occupations.</li>
            <li>Predict the Hong-Ou-Mandel coincidence rate.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-identical') && (
      <Part
        id="part-identical"
        index={1}
        eyebrow="What identical means"
        title="No label survives"
        lede="If no experiment can tell two electrons apart, what does that force on the state that describes them?"
      >
        <Split>
        <Prose>
          <p>
            Two billiard balls can be identical in every property and still
            be followed: you can watch ball 1 roll left and ball 2 roll right.
            A quantum particle has no trajectory to follow. Once two
            electrons&apos; wavefunctions overlap, nothing records which one
            is which.
          </p>
          <p>
            Two particles in one dimension are described by one wavefunction
            of two positions, ψ(x<sub>1</sub>, x<sub>2</sub>). Its squared
            size |ψ(x<sub>1</sub>, x<sub>2</sub>)|² is the probability density
            for finding one particle at x<sub>1</sub> and the other at
            x<sub>2</sub>.
          </p>
          <p>
            The exchange operator P<sub>12</sub> swaps the two arguments:
          </p>
          <MathText value="P_{12}\,\psi(x_1, x_2) = \psi(x_2, x_1)" display />
          <p>
            Particles are identical when swapping them changes no measurable
            prediction. In particular the density must not change:
            |ψ(x<sub>2</sub>, x<sub>1</sub>)|² = |ψ(x<sub>1</sub>, x<sub>2</sub>)|².
          </p>
          <p>
            Quantum mechanics asks for more: the state itself must be an
            eigenstate of P<sub>12</sub>. Swapping twice gives back the
            original, so P<sub>12</sub>² = 1, and the only eigenvalues are
            +1 and −1:
          </p>
          <MathText value="\psi(x_2, x_1) = \pm\,\psi(x_1, x_2)" display />
          <p>
            This is the symmetrisation requirement. In three dimensions it is
            the whole story. (In two dimensions other phases are possible;
            those particles are called anyons.)
          </p>
          <p>
            Fig. 1 maps the labelled product ψ<sub>1</sub>(x<sub>1</sub>)ψ<sub>2</sub>(x<sub>2</sub>).
            Before you press After P<sub>12</sub>, predict what the swap does to
            the dark spot at A. Then press it and watch A drop to density 0
            while its mirror B rises to 4. A state that trades values under a swap claims to know which
            particle is where, so it cannot describe identical particles.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="exchange"
            label="A labelled product, and what exchange does to it"
            caption="The map is |ψ|² for particle 1 in level 1 and particle 2 in level 2 of a box, ψ₁(x₁)ψ₂(x₂). Darker means more likely. The dashed line is x₁ = x₂. Point A puts particle 1 at 0.5 and particle 2 at 0.25: density 4. Its mirror B swaps them: density 0. Press After P₁₂: the map reflects in the diagonal, and A and B trade values. A state that changes under exchange claims to know which particle is where."
          >
            <IpExchange />
          </Figure>

          <Takeaway>
            Identical particles have no labels. Their state satisfies
            ψ(x₂, x₁) = ±ψ(x₁, x₂): it is an eigenstate of the exchange
            operator with eigenvalue +1 or −1.
          </Takeaway>

          <Trap
            claim="Identical just means the same mass, charge and spin."
            truth="Those make particles alike. Identical also means they cannot be tracked, so the state must be symmetric or antisymmetric under exchange. That extra rule has measurable effects."
          />
        </Rail>
        </Split>

        <Worked
          title="A product state is not allowed"
          question="Two identical particles in a box of width 1 are put in the state ψ₁(x₁)ψ₂(x₂), where ψn(x) = √2 sin(nπx). Compare the density at A = (0.5, 0.25) and at B = (0.25, 0.5)."
          steps={[
            { do: 'At A: ψ₁(0.5) = √2 and ψ₂(0.25) = √2 sin(π/2) = √2. Density (√2 × √2)² = 4.', why: 'ψ₁(x₁)ψ₂(x₂) at x₁ = 0.5, x₂ = 0.25.' },
            { do: 'At B: ψ₁(0.25) = 1 and ψ₂(0.5) = √2 sin(π) = 0. Density 0.', why: 'The same product at the swapped point.' },
            { do: 'A and B describe the same arrangement: one particle at 0.5, one at 0.25.', why: 'Only the labels differ.' },
          ]}
          answer={<p>The product gives 4 and 0 for one physical arrangement, so it is not a state of identical particles. The next part builds the states that are.</p>}
        />

        <SelfCheck
          question="Why can the eigenvalues of P₁₂ only be +1 or −1?"
          answer="Exchanging twice puts every particle back, so P₁₂² = 1. If P₁₂ψ = λψ, then ψ = P₁₂²ψ = λ²ψ, so λ² = 1 and λ = ±1."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-bosons-fermions') && (
      <Part
        id="part-bosons-fermions"
        index={2}
        eyebrow="Bosons and fermions"
        title="Symmetric or antisymmetric"
        lede="Given two one-particle states, how many two-particle states do identical particles allow, and which one does nature pick?"
      >
        <Split>
        <Prose>
          <p>
            Put one particle in state ψ<sub>a</sub> and one in state
            ψ<sub>b</sub>. The product ψ<sub>a</sub>(x<sub>1</sub>)ψ<sub>b</sub>(x<sub>2</sub>){' '}
            is not an eigenstate of exchange. Its sum and its difference with
            the swapped product are:
          </p>
          <MathText value="\psi_\pm(x_1, x_2) = \frac{1}{\sqrt 2}\Big[\psi_a(x_1)\,\psi_b(x_2) \pm \psi_b(x_1)\,\psi_a(x_2)\Big]" display />
          <p>
            The factor 1/√2 keeps the state normalised when ψ<sub>a</sub> and
            ψ<sub>b</sub> are orthogonal. ψ<sub>+</sub> is symmetric: swapping
            leaves it unchanged. ψ<sub>−</sub> is antisymmetric: swapping
            flips its sign.
          </p>
          <p>
            Particles whose states are symmetric are called bosons. Particles
            whose states are antisymmetric are called fermions. Which kind a
            particle is follows from its spin, a result called the
            spin-statistics theorem. It is proved in relativistic quantum
            field theory; here we use it as a rule:
          </p>
          <ul>
            <li>Integer spin (0, 1, 2 and so on): bosons. Photons, helium-4 atoms, rubidium-87 atoms.</li>
            <li>Half-integer spin (½, 3/2 and so on): fermions. Electrons, protons, neutrons, helium-3 atoms.</li>
          </ul>
          <p>
            A composite particle made of an even number of fermions is a
            boson; an odd number makes a fermion.
          </p>
          <p>
            The antisymmetric state has a striking property. On the diagonal
            x<sub>1</sub> = x<sub>2</sub> the two terms are equal, so
            ψ<sub>−</sub> = 0: two identical fermions are never found at the
            same place.
          </p>
          <p>
            Fig. 2 draws the joint density for the three cases side by side.
            Before you read point P at (0.25, 0.75), predict which map is dark
            along the diagonal and which is empty there. Then read P: 2 for
            distinguishable particles, 0 for bosons, 4 for fermions, one point
            with three answers.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="joint"
            label="Two particles in levels 1 and 2, three ways"
            caption="|ψ(x₁, x₂)|² for one particle in level 1 and one in level 2 of a box. Distinguishable is the plain product. Bosons pile probability near the diagonal x₁ = x₂. Fermions empty the diagonal completely. Point P is (0.25, 0.75): density 2 for distinguishable particles, 0 for bosons, 4 for fermions. The second readout is the chance both particles are in the same half of the box."
          >
            <IpJoint />
          </Figure>

          <Takeaway>
            ψ± = [ψa(x₁)ψb(x₂) ± ψb(x₁)ψa(x₂)]/√2. Bosons (integer spin)
            take +. Fermions (half-integer spin) take −, and are never at
            the same place.
          </Takeaway>

          <Trap
            claim="Bosons attract each other and fermions repel."
            truth="There is no force in ψ±. The particles here do not interact at all. The difference comes only from the sign that combines the two terms."
          />
        </Rail>
        </Split>

        <Worked
          title="The three states at one point"
          question="Levels 1 and 2 of a box, ψn(x) = √2 sin(nπx). Find |ψ|² at P = (0.25, 0.75) for distinguishable particles, bosons and fermions."
          steps={[
            { do: 'ψ₁(0.25) = 1, ψ₁(0.75) = 1, ψ₂(0.25) = √2, ψ₂(0.75) = −√2.', why: '√2 sin(π/4) = 1 and √2 sin(±π/2) = ±√2.' },
            { do: 'Product: ψ₁(0.25)ψ₂(0.75) = −√2, so |ψ|² = 2.', why: 'Distinguishable particles.' },
            { do: 'Swapped product: ψ₂(0.25)ψ₁(0.75) = √2.', why: 'The second term of ψ±.' },
            { do: 'ψ+ = (−√2 + √2)/√2 = 0 and ψ− = (−√2 − √2)/√2 = −2.', why: 'Add or subtract, then divide by √2.' },
          ]}
          answer={<p>|ψ|² = 2 for distinguishable particles, 0 for bosons and 4 for fermions. Same levels, same point, three different answers: the symmetry is physics, not bookkeeping.</p>}
        />

        <SelfCheck
          question="A helium-4 atom has 2 protons, 2 neutrons and 2 electrons. Is it a boson or a fermion? What about helium-3, with one neutron fewer?"
          answer="Helium-4 has 6 fermions, an even number, so it is a boson. Helium-3 has 5, an odd number, so it is a fermion. The two isotopes behave very differently when cooled."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-exchange-force') && (
      <Part
        id="part-exchange-force"
        index={3}
        eyebrow="The exchange term"
        title="Bosons bunch, fermions spread out"
        lede="By how much does making the state symmetric or antisymmetric change how far apart the two particles sit?"
      >
        <Split>
        <Prose>
          <p>
            A simple measure of how close two particles are is the mean
            squared separation, ⟨(x<sub>1</sub> − x<sub>2</sub>)²⟩. Expanding
            it for the three states (Griffiths, Section 5.1.2) gives:
          </p>
          <MathText value="\langle (x_1 - x_2)^2 \rangle = \langle x^2\rangle_a + \langle x^2\rangle_b - 2\langle x\rangle_a \langle x\rangle_b \mp 2\,|\langle x\rangle_{ab}|^2" display />
          <p>
            The first three terms are the answer for distinguishable
            particles. The last is the exchange term. It is subtracted for
            bosons and added for fermions. It contains the overlap integral
          </p>
          <MathText value="\langle x\rangle_{ab} = \int x\,\psi_a(x)\,\psi_b(x)\,dx" display />
          <p>
            For levels 1 and 2 of a box of width 1, ⟨x⟩<sub>12</sub> =
            −16/(9π²) = −0.180, so the exchange term is 2 × 0.180² = 0.0649.
            The root-mean-square separation is 0.321 for distinguishable
            particles, 0.196 for bosons and 0.410 for fermions.
          </p>
          <p>
            Bosons are found closer together than distinguishable particles,
            and fermions further apart. This is often called the exchange
            force, but no force acts: it is the symmetry of the state.
          </p>
          <p>
            The exchange term needs ⟨x⟩<sub>ab</sub> ≠ 0, which requires the
            two wavefunctions to overlap. For levels 1 and 3 of a box,
            ⟨x⟩<sub>13</sub> = 0 by symmetry, and all three answers agree.
          </p>
          <p>
            Fig. 3 draws the three separations as bars. Predict the order
            before you read them, then check: bosons shortest at 0.196,
            fermions longest at 0.410, distinguishable between at 0.321. Switch
            to levels 1 and 3 and watch the three bars become equal, because the
            overlap, and with it the exchange term, drops to zero.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="separation"
            label="How far apart, for each kind of particle"
            caption="Each bar is the root-mean-square separation √⟨(x₁ − x₂)²⟩ for one particle in each of two box levels, in units of the box width. For levels 1 and 2 the bosons sit closest, 0.196, and the fermions furthest, 0.410, either side of the distinguishable 0.321. Choose levels 1 and 3: the exchange term is 0 and the three bars are equal."
          >
            <IpSeparation />
          </Figure>

          <Takeaway>
            Symmetrising adds ∓2|⟨x⟩ab|² to ⟨(x₁ − x₂)²⟩. Bosons bunch,
            fermions spread out, and the effect needs overlapping
            wavefunctions.
          </Takeaway>

          <Trap
            claim="Every electron in the universe must be antisymmetrised with every other."
            truth="Formally yes, but when two wavefunctions do not overlap, ⟨x⟩ab = 0 and the exchange term vanishes. An electron in your lab and one on the Moon can be treated as distinguishable."
          />
        </Rail>
        </Split>

        <Worked
          title="Separation in levels 1 and 2"
          question="Use ⟨x⟩ = ½ in every level, ⟨x²⟩ₙ = 1/3 − 1/(2n²π²) and ⟨x⟩₁₂ = −0.180 to find the rms separation of distinguishable particles, bosons and fermions in levels 1 and 2."
          steps={[
            { do: '⟨x²⟩₁ = 0.2827 and ⟨x²⟩₂ = 0.3207.', why: 'The formula with n = 1 and n = 2.' },
            { do: 'Distinguishable: 0.2827 + 0.3207 − 2 × ½ × ½ = 0.1033, root 0.321.', why: 'No exchange term.' },
            { do: 'Exchange term: 2 × (−0.180)² = 0.0649.', why: '2|⟨x⟩₁₂|².' },
            { do: 'Bosons: 0.1033 − 0.0649 = 0.0384, root 0.196. Fermions: 0.1033 + 0.0649 = 0.1682, root 0.410.', why: 'Subtract for bosons, add for fermions.' },
          ]}
          answer={<p>0.321, 0.196 and 0.410. Measured another way, both particles are in the same half of the box with probability 0.500, 0.860 and 0.140.</p>}
        />

        <SelfCheck
          question="Two bosons are in levels 1 and 3 of a box. Is their rms separation smaller than for distinguishable particles?"
          answer="No. ⟨x⟩₁₃ = 0, because sin(πx) sin(3πx) is symmetric about the centre while x − ½ is antisymmetric. The exchange term vanishes and all three kinds give 0.332."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-spin-space') && (
      <Part
        id="part-spin-space"
        index={4}
        eyebrow="Spin and space"
        title="Two electrons: antisymmetric overall"
        lede="An electron carries spin too. How do the spin part and the space part share the work of making the whole state antisymmetric?"
      >
        <Split>
        <Prose>
          <p>
            The state of two electrons is a space part times a spin part.
            Exchange swaps both positions and both spins, and for fermions
            the whole state must change sign.
          </p>
          <p>
            The <LessonLink id="angular_momentum_and_spin" /> lesson combined
            two spins ½ into four states. The three triplet states are
            symmetric under exchange. The singlet,
          </p>
          <MathText value="\tfrac{1}{\sqrt 2}\big(|{\uparrow\downarrow}\rangle - |{\downarrow\uparrow}\rangle\big)" display />
          <p>
            is antisymmetric. A symmetric part times an antisymmetric part is
            antisymmetric. So:
          </p>
          <ul>
            <li>Singlet spin: the space part must be symmetric, ψ<sub>+</sub>.</li>
            <li>Triplet spin: the space part must be antisymmetric, ψ<sub>−</sub>.</li>
          </ul>
          <p>
            In levels 1 and 2 of a box, triplet electrons therefore sit 0.410
            apart on average and singlet electrons 0.196. If both electrons
            are in level 1, no antisymmetric space part exists, so they must
            form a singlet: opposite spins.
          </p>
          <p>
            Electrons repel. Triplet electrons, being further apart, repel
            less, so a triplet is usually lower in energy than the matching
            singlet. This is behind Hund&apos;s first rule for atoms, and
            explains why the excited states of helium with parallel spins
            (orthohelium) lie below those with opposite spins (parahelium).
          </p>
          <p>
            In Fig. 4, pick a spin state and predict which space symmetry it
            forces before you read the separation. The singlet pairs with the
            symmetric space part, 0.196 apart; the triplet with the
            antisymmetric one, 0.410 apart. Set both electrons to level 1 and
            the triplet vanishes: there is no antisymmetric space part to hold
            it.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="spinspace"
            label="Spin part times space part"
            caption="The whole state of two electrons must be antisymmetric. Choose a spin state: the singlet is antisymmetric, so the space part must be symmetric; the triplet is symmetric, so the space part must be antisymmetric. The readout is the rms separation of that space part in levels 1 and 2. Choose both in level 1: the triplet has no space part left and the state is zero."
          >
            <IpSpinSpace />
          </Figure>

          <Takeaway>
            For two electrons, space × spin is antisymmetric. Singlet goes
            with a symmetric space part, triplet with an antisymmetric one.
            Same orbital means singlet.
          </Takeaway>

          <RealWorld title="Singlet-triplet qubits">
            In a double quantum dot, two electrons can be held in the singlet
            or one triplet state, and those two states form a qubit. The
            energy gap between them comes from exactly this exchange effect.
            See <LessonLink id="diamond_and_spin_qubits" />.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="The helium ground state"
          question="Helium has two electrons. In its ground state both are in the lowest orbital. What is their spin state, and why?"
          steps={[
            { do: 'Both electrons share one spatial orbital, so the space part is ψ(r1)ψ(r2).', why: 'A product of one function with itself is symmetric.' },
            { do: 'The antisymmetric space combination is ψ(r1)ψ(r2) − ψ(r2)ψ(r1) = 0.', why: 'It cannot be used.' },
            { do: 'The spin part must therefore be antisymmetric: the singlet.', why: 'Space times spin must be antisymmetric.' },
          ]}
          answer={<p>The two ground-state electrons of helium are in the singlet, with opposite spins. This is the Pauli principle of the next part in its most familiar form.</p>}
        />

        <SelfCheck
          question="Two electrons are in levels 1 and 2 of a box with both spins up. Which space state do they have, and what is their rms separation?"
          answer="Both up is a triplet state, which is symmetric, so the space part is antisymmetric, ψ−. The rms separation is 0.410."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-pauli') && (
      <Part
        id="part-pauli"
        index={5}
        eyebrow="The Pauli principle"
        title="One fermion per state"
        lede="What stops two identical fermions from sharing a state, and what does filling the levels one by one build?"
      >
        <Split>
        <Prose>
          <p>
            Set a = b in ψ<sub>−</sub>. The two terms are equal and cancel:
            ψ<sub>−</sub> = 0. Two identical fermions cannot be in the same
            one-particle state. This is the Pauli exclusion principle. For
            electrons, &quot;state&quot; includes spin, so each spatial level
            holds two electrons: one spin up, one spin down.
          </p>
          <p>
            For N fermions the antisymmetric state is a determinant, called a
            Slater determinant:
          </p>
          <MathText value="\psi(x_1, \dots, x_N) = \frac{1}{\sqrt{N!}}\det\begin{pmatrix} \psi_a(x_1) & \psi_b(x_1) & \cdots \\ \psi_a(x_2) & \psi_b(x_2) & \cdots \\ \vdots & \vdots & \ddots \end{pmatrix}" display />
          <p>
            Swapping two particles swaps two rows, which flips the sign of a
            determinant. Two particles at the same place make two rows equal,
            and two fermions in the same state make two columns equal; either
            way the determinant is zero.
          </p>
          <p>
            Now fill a box with N particles that do not interact. Level n has
            energy E<sub>n</sub> = n²E<sub>1</sub>, with
            E<sub>1</sub> = π²ħ²/(2mL²). The ground state puts the particles
            in the lowest levels allowed:
          </p>
          <ul>
            <li>Bosons: all N in level 1.</li>
            <li>Spin-½ fermions: two per level, up to level N/2 rounded up.</li>
          </ul>
          <p>
            The highest filled level is the Fermi level, and its energy the
            Fermi energy. For an electron in a box of width 1 nm,
            E<sub>1</sub> = 0.376 eV.
          </p>
          <p>
            Fig. 5 fills a box for each kind. Before you switch kinds, predict
            how five electrons compare with five bosons. Then read the total:
            19 E<sub>1</sub> = 7.14 eV for the electrons, stacked two per level
            up to n = 3, against 5 E<sub>1</sub> = 1.88 eV for bosons, all in
            level 1.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="filling"
            label="Filling the levels of a box"
            caption="Levels n = 1, 2, 3 and so on of a box, drawn at their energies n²E₁. Each dot is a particle. Bosons all crowd into level 1. Spin-½ fermions take two per level, and spinless fermions one, so the top level rises with N. The darker line is the highest filled level. The readout gives the total energy in E₁ and in eV for an electron in a 1 nm box."
          >
            <IpFilling />
          </Figure>

          <Takeaway>
            Two identical fermions cannot share a state. N fermions fill the
            levels from the bottom, two per level for spin ½. The top level
            is the Fermi level.
          </Takeaway>

          <Trap
            claim="The Pauli principle is a repulsive force between fermions."
            truth="It is a property of antisymmetric states, not a force. It still has large effects: the pressure it creates holds up white dwarf stars and keeps ordinary matter from collapsing."
          />
        </Rail>
        </Split>

        <Worked
          title="Five electrons in a 1 nm box"
          question="Five electrons, ignoring their repulsion, are in a box of width 1 nm, where E₁ = 0.376 eV. Find the ground-state energy and the Fermi energy. Compare five bosons."
          steps={[
            { do: 'Fill two per level: 2 in n = 1, 2 in n = 2, 1 in n = 3.', why: 'Pauli: one per state, two spin states per level.' },
            { do: 'Total = (2 × 1 + 2 × 4 + 1 × 9) E₁ = 19 E₁ = 7.14 eV.', why: 'En = n²E₁.' },
            { do: 'Fermi level n = 3, Fermi energy 9 E₁ = 3.38 eV.', why: 'The highest filled level.' },
            { do: 'Five bosons: all in n = 1, total 5 E₁ = 1.88 eV.', why: 'No exclusion.' },
          ]}
          answer={<p>19 E<sub>1</sub> = 7.14 eV for the electrons, against 5 E<sub>1</sub> = 1.88 eV for bosons. Spinless fermions, one per level, would need 1 + 4 + 9 + 16 + 25 = 55 E<sub>1</sub>.</p>}
        />

        <SelfCheck
          question="Six electrons in the same box. What is the total energy in units of E₁, and which level is the Fermi level?"
          answer="Two each in levels 1, 2 and 3: 2 × (1 + 4 + 9) = 28 E₁. The Fermi level is n = 3, as for five electrons, now full."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-statistics') && (
      <Part
        id="part-statistics"
        index={6}
        eyebrow="Quantum statistics"
        title="Occupation at a temperature"
        lede="At a temperature T, how many identical particles share one state on average, and why do bosons and fermions count differently?"
      >
        <Split>
        <Prose>
          <p>
            In thermal equilibrium a state of energy E is occupied on
            average by n(E) particles. Write u = (E − μ)/kT, where k is
            Boltzmann&apos;s constant and μ, the chemical potential, is set by
            how many particles there are. Counting identical particles gives
            (Griffiths, Section 5.4):
          </p>
          <MathText value="n_{\text{BE}} = \frac{1}{e^{u} - 1}, \qquad n_{\text{FD}} = \frac{1}{e^{u} + 1}, \qquad n_{\text{MB}} = e^{-u}" display />
          <p>
            Bose-Einstein (BE) is for bosons, Fermi-Dirac (FD) for fermions,
            and Maxwell-Boltzmann (MB) for distinguishable particles.
          </p>
          <p>
            The Fermi-Dirac value never passes 1: that is the Pauli principle
            again. As T falls to 0 it becomes a step: every state below the
            Fermi energy full, every state above it empty.
          </p>
          <p>
            The Bose-Einstein value grows without limit as u approaches 0.
            Cooled far enough, a large fraction of the bosons gathers in the
            lowest state. This is a Bose-Einstein condensate, first made in
            1995 with rubidium and sodium atoms.
          </p>
          <p>
            When u is a few or more, states are sparsely filled and the three
            laws agree. Photons have μ = 0, so the mean number of photons in
            a mode of frequency f is the Bose-Einstein value at u = hf/kT,
            the thermal photon number of the{' '}
            <LessonLink id="statistics_and_noise" /> lesson.
          </p>
          <p>
            Fig. 6 plots all three laws against u. Before you move the slider to
            u = 1, predict which curve sits highest and which can never pass 1.
            Then read 0.582 for Bose-Einstein, 0.269 for Fermi-Dirac and 0.368
            for Boltzmann, and slide out to u = 4 to watch the three agree.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="occupation"
            label="Bose-Einstein, Fermi-Dirac and Boltzmann"
            caption="Mean occupation of one state against u = (E − μ)/kT. The solid curve, Bose-Einstein, rises steeply as u approaches 0. The dashed curve, Fermi-Dirac, stays below 1. The dotted curve, Boltzmann, lies between. Drag u: at u = 1 the three are 0.582, 0.269 and 0.368; by u = 4 they all round to 0.02."
          >
            <IpOccupation />
          </Figure>

          <Takeaway>
            n = 1/(eᵘ − 1) for bosons, 1/(eᵘ + 1) for fermions, e⁻ᵘ for
            distinguishable particles, with u = (E − μ)/kT. They agree when
            u is a few.
          </Takeaway>

          <RealWorld title="Cold atoms">
            The 1995 condensates were made by Cornell and Wieman with
            rubidium-87 and by Ketterle with sodium, and earned the 2001
            Nobel Prize. Laser-cooled atoms of the same kinds are loaded into
            tweezer arrays in <LessonLink id="trapped_ions_and_atoms" />.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Three laws at two energies"
          question="Find the three occupations at u = 1. Then find the Fermi-Dirac occupation of a state 2kT below μ."
          steps={[
            { do: 'e¹ = 2.718. BE: 1/1.718 = 0.582. FD: 1/3.718 = 0.269. MB: 1/2.718 = 0.368.', why: 'The three formulas at u = 1.' },
            { do: 'A state 2kT below μ has u = −2, and e⁻² = 0.135.', why: 'u = (E − μ)/kT.' },
            { do: 'FD: 1/(0.135 + 1) = 0.881.', why: 'Fermi-Dirac allows any u.' },
          ]}
          answer={<p>At u = 1, bosons 0.582, fermions 0.269, Boltzmann 0.368. A state 2kT below the Fermi energy is full 88.1% of the time.</p>}
        />

        <SelfCheck
          question="Why can the Bose-Einstein formula not be used at u = 0, while Fermi-Dirac can?"
          answer="At u = 0 the Bose-Einstein denominator e⁰ − 1 is 0, so the occupation is infinite: μ must stay below the lowest energy. Fermi-Dirac gives 1/(1 + 1) = 0.5 there, which is fine."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-hom') && (
      <Part
        id="part-hom"
        index={7}
        eyebrow="Two photons at a beam splitter"
        title="The Hong-Ou-Mandel dip"
        lede="Two photons meet at a half-silvered mirror at the same instant. If they are truly identical, how often do they leave by different sides?"
      >
        <Split>
        <Prose>
          <p>
            A 50:50 beam splitter transmits or reflects each photon with
            probability ½. Send one photon into each of its two inputs at the
            same moment and count coincidences: one photon at each output.
          </p>
          <p>
            There are two ways to get a coincidence: both photons transmitted,
            or both reflected. For a symmetric beam splitter the transmission
            amplitude is 1/√2 and the reflection amplitude i/√2. The two
            ways therefore have amplitudes ½ and i² × ½ = −½.
          </p>
          <p>
            If the photons can be told apart, the two ways are different
            outcomes and their probabilities add: ¼ + ¼ = ½. If they are
            identical, the two ways end in the same state, so their
            amplitudes add: ½ − ½ = 0. Identical photons never leave by
            different sides. This was first measured by Hong, Ou and Mandel
            in 1987.
          </p>
          <p>
            Real photons are only partly identical. If their overlap, the
            squared inner product of their wavepackets, is M, the coincidence
            probability is
          </p>
          <MathText value="P_c = \frac{1 - M}{2}" display />
          <p>
            For fermions the exchange sign flips and P<sub>c</sub> = (1 + M)/2:
            identical fermions always leave by different sides. Delaying one
            photon by τ reduces M, so scanning τ traces a dip. Its depth, the
            visibility, equals M and measures how identical the photons are.
          </p>
          <p>
            Fig. 7 scans the dip. At zero delay and matched polarisation,
            predict the coincidence rate before you read it: it is 0, the
            photons always leave together. Now raise θ, the angle between their
            polarisations, and watch the dip fill in, reaching the flat ½ of
            distinguishable particles at θ = 90°.
          </p>
        </Prose>

        <Rail>
          <Figure
            id="hom"
            label="The Hong-Ou-Mandel dip"
            caption="Coincidence probability against the delay τ between two photons, in units of τc, the delay at which their overlap falls to 1/e. The solid curve is identical photons: 0 at τ = 0 and ½ far away. The dashed curve is identical fermions, a peak at 1. The dotted line at ½ is distinguishable particles. Increase θ, the angle between the polarisations: the photons become partly distinguishable and the dip gets shallower. At θ = 90° it is gone."
          >
            <IpHom />
          </Figure>

          <Takeaway>
            Two identical photons at a 50:50 splitter leave together:
            Pc = (1 − M)/2. Fermions leave apart: (1 + M)/2. The dip
            visibility measures indistinguishability.
          </Takeaway>

          <Trap
            claim="The photons bump into each other at the beam splitter."
            truth="Photons do not interact there. The two-particle amplitudes for both-transmitted and both-reflected cancel, which is interference of the pair, not a collision."
          />
        </Rail>
        </Split>

        <Worked
          title="Reading a dip"
          question="Gaussian photons have overlap M = exp(−(τ/τc)²)cos²θ. Find the coincidence probability at τ = τc with matched polarisation, and at τ = 0 with θ = 45°. A source gives a dip of visibility 0.9: what is M?"
          steps={[
            { do: 'τ = τc, θ = 0: M = e⁻¹ = 0.368, so Pc = (1 − 0.368)/2 = 0.316.', why: 'Pc = (1 − M)/2.' },
            { do: 'τ = 0, θ = 45°: M = cos²45° = 0.5, so Pc = 0.25.', why: 'Half the overlap, half the dip.' },
            { do: 'Visibility 0.9 at a 50:50 splitter means M = 0.9.', why: 'Visibility = (½ − Pc)/½ = M.' },
          ]}
          answer={<p>0.316 and 0.25, against 0 for perfect photons. A visibility of 0.9 says the photons overlap 90%: they are 90% indistinguishable.</p>}
        />

        <SelfCheck
          question="Two photons arrive at the same time with perpendicular polarisations (θ = 90°). What is the coincidence probability?"
          answer="cos²90° = 0, so M = 0 and Pc = ½. Perpendicular polarisations make the photons distinguishable, and there is no dip."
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
        lede="Seven claims, each next to the rule or the figure that supports it."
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
            Identical particles have symmetric (bosons) or antisymmetric
            (fermions) states. That one sign makes bosons bunch and fermions
            exclude each other, sets the shells of atoms, and empties the
            coincidence port of a beam splitter.
          </Takeaway>

          <SelfCheck
            question="Two identical fermions with the same spin are in levels 1 and 2 of a box. What is the chance they are found in the same half?"
            answer="Same spin means a symmetric spin part, so the space part is antisymmetric: 0.140, against 0.500 for distinguishable particles."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below puts two particles in a box as distinguishable particles, bosons or fermions, plots the three occupation laws, and scans a Hong-Ou-Mandel dip. Next in the course is <LessonLink id="density_matrices" />, which describes states that are uncertain in a classical way as well as a quantum one.</>}
        settled={[
          'Build the symmetric and antisymmetric states of two identical particles.',
          'Tell bosons from fermions by their spin.',
          'Compute the exchange term and say who bunches and who spreads out.',
          'Pair the singlet with symmetric space and the triplet with antisymmetric space.',
          'Fill levels under the Pauli principle and find the Fermi level.',
          'Use the three occupation laws and predict a Hong-Ou-Mandel dip.',
        ]}
        deferred={[
          {
            k: 'Photons as qubits',
            v: <>Hong-Ou-Mandel interference is the basic operation of linear-optics quantum computing, taught in <LessonLink id="photonic_computing" />.</>,
          },
          {
            k: 'Particles that are neither',
            v: <>In two dimensions, exchange can give phases other than ±1. Such anyons are the basis of <LessonLink id="topological_quantum_computing" />.</>,
          },
          {
            k: 'Further reading',
            v: 'D. J. Griffiths, Introduction to Quantum Mechanics, 3rd ed.: Section 5.1 (two-particle systems, bosons and fermions, exchange forces), Section 5.2 (atoms, helium and the periodic table) and Section 5.4 (quantum statistical mechanics). R. Shankar, Principles of Quantum Mechanics, 2nd ed., the chapter on identical particles. C. K. Hong, Z. Y. Ou and L. Mandel, Physical Review Letters 59, 2044 (1987).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
