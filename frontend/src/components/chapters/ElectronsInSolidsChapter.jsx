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
import EsDrude from './figures/EsDrude.jsx'
import EsScorecard from './figures/EsScorecard.jsx'
import EsFermiSphere from './figures/EsFermiSphere.jsx'
import EsDos from './figures/EsDos.jsx'
import EsBloch from './figures/EsBloch.jsx'
import EsKronigPenney from './figures/EsKronigPenney.jsx'
import EsTwoPictures from './figures/EsTwoPictures.jsx'
import EsFilling from './figures/EsFilling.jsx'
import './chapters.css'

/**
 * Electrons in Solids, the last lesson of the Solid State Physics elective
 * (AICTE: Drude model, Bloch theorem, density of states, band theory).
 *
 * Follows Kittel, Introduction to Solid State Physics (free electron Fermi
 * gas, energy bands, semiconductor crystals), Ashcroft and Mermin (the Drude
 * theory of metals, the Sommerfeld theory, Bloch electrons, nearly free and
 * tight-binding electrons), Marder, Kronig and Penney (1931) and Bloch (1929).
 *
 *  - 01 the Drude model: conductivity from collisions.
 *  - 02 what Drude gets right and wrong.
 *  - 03 the free electron gas: the Fermi sphere.
 *  - 04 the density of states, and why only electrons near E_F matter.
 *  - 05 a periodic potential and Bloch's theorem.
 *  - 06 Kronig-Penney: bands and gaps appear.
 *  - 07 two pictures of bands: nearly free and tight binding.
 *  - 08 filling bands: metals, insulators, semiconductors.
 *  - 09 the chapter on one page.
 *
 * Every number comes from lib/solid/electrons.js; the chapter test pins them.
 */

const FIGURES = ['drude', 'scorecard', 'sphere', 'dos', 'bloch', 'kp', 'pictures', 'filling']

const RECORD = [
  { k: 'Assumes', v: <>The wavevector and the Brillouin zone from <LessonLink id="crystal_structure" />, the Pauli principle and filling levels from <LessonLink id="identical_particles" />, and wells and barriers from <LessonLink id="one_dimensional_potentials" />. <LessonLink id="phonons" /> is the same wave idea for atoms; it helps but is not needed.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Drude: σ = ne²τ/m. Copper\'s resistivity gives a relaxation time τ of about 25 fs.', rests: 'n = 8.47 × 10²⁸ per m³, ρ = 1.68 × 10⁻⁸ Ω m give τ = 2.49 × 10⁻¹⁴ s and a mobility of 43.9 cm²/(V s) (Fig. 1).' },
  { claim: 'Drude gets the conductivity and the Hall sign of copper right, and the heat capacity, the mean free path and aluminium\'s Hall sign wrong.', rests: 'Classical heat capacity 1.5k per electron against a measured value near 0.018k (Fig. 2).' },
  { claim: 'In the free electron gas the electrons fill a Fermi sphere whose radius kF is the cube root of 3π²n.', rests: 'Copper: 13.6 per nm, EF = 7.03 eV, vF = 1.57 × 10⁶ m/s, TF about 81,600 K (Fig. 3).' },
  { claim: 'Only electrons within a few kT of EF can change energy, so the electron heat capacity is (π²/2)(T/TF)k.', rests: '4kT is 1.5% of copper\'s EF at 300 K; the heat capacity is 83 times below Drude\'s (Fig. 4).' },
  { claim: 'In a periodic potential every state changes from one cell to the next only by a phase, ka: Bloch\'s theorem.', rests: 'The ratio ψ(x + a)/ψ(x) of a computed state has size 1 and phase ka (Fig. 5).' },
  { claim: 'A periodic row of barriers splits the free-electron energies into bands separated by gaps.', rests: 'Kronig-Penney, V0 = 4 eV: band 1 from 0.612 to 1.552 eV, gaps of 1.318 and 1.280 eV (Fig. 6).' },
  { claim: 'A weak potential opens a gap of 2|U| at the zone edge; tight binding gives a band 4t wide with effective mass ħ²/(2ta²).', rests: 'U = 0.3 eV gives 0.600 eV; t = 1 eV, a = 0.3 nm gives 4 eV and 0.423 m (Fig. 7).' },
  { claim: 'Each band holds two electrons per cell. A partly filled band makes a metal; full bands and a gap make an insulator or, if the gap is small, a semiconductor.', rests: 'exp(−Eg/2kT) at 300 K: 3.9 × 10⁻¹⁰ for silicon, 6.3 × 10⁻⁴⁷ for diamond (Fig. 8).' },
]

export default function ElectronsInSolidsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('electrons_in_solids', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="electrons_in_solids"
        title="Electrons in Solids"
        lede="Copper conducts electricity a hundred billion billion times better than glass, yet both are made of atoms and electrons. This lesson builds the explanation in steps: electrons as a classical gas, then as a quantum gas that fills a Fermi sea, then as waves in a periodic crystal, where energies split into bands and gaps. How full the bands are decides whether a solid is a metal, a semiconductor or an insulator."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Get a relaxation time and a mobility from a measured resistivity.</li>
            <li>Say what the Drude model gets right and where it fails.</li>
            <li>Compute the Fermi wavevector, energy, velocity and temperature of a metal.</li>
            <li>Explain why only electrons near the Fermi energy take part in heat and conduction.</li>
            <li>State Bloch&apos;s theorem and say what the wavevector k of a crystal electron means.</li>
            <li>Find bands and gaps in the Kronig-Penney model.</li>
            <li>Use the nearly free and tight-binding pictures to estimate a gap, a bandwidth and an effective mass.</li>
            <li>Decide from the filling of its bands whether a solid is a metal, an insulator or a semiconductor.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-drude') && (
      <Part
        id="part-drude"
        index={1}
        eyebrow="The Drude model"
        title="Electrons as a gas that keeps bumping into things"
        lede="In 1900 Paul Drude treated the conduction electrons of a metal as a classical gas. It explains Ohm's law in one line."
      >
        <Split>
        <Prose>
          <p>
            A metal atom gives up its outer electrons. These <b>conduction
            electrons</b> move through the whole crystal, while the ions stay
            fixed. Copper gives one per atom, which makes
            n = 8.47 × 10<sup>28</sup> electrons per cubic metre.
          </p>
          <p>
            Drude assumed each electron moves freely until it collides, and
            that a collision wipes out any velocity it had picked up from a
            field. The average time between collisions is the
            <b> relaxation time</b> τ.
          </p>
          <p>
            In a field E an electron accelerates at eE/m between collisions.
            On average it has been accelerating for a time τ, so the gas
            drifts at v = eEτ/m. Fig. 1 shows one electron&apos;s velocity
            rising and resetting. The current density is j = nev, which gives
            Ohm&apos;s law j = σE with a conductivity
          </p>
          <MathText value="\sigma \;=\; \frac{n e^2 \tau}{m}." display />
          <p>
            Read backwards, a measured resistivity ρ = 1/σ gives τ. The
            <b> mobility</b> μ = eτ/m is the drift speed per unit field.
          </p>
        </Prose>

        <Figure
          id="drude"
          label="One electron in a field"
          caption="The velocity of one electron along the field, in units of eEτ/m, against time in units of τ. It rises at a steady rate, then a collision (tick on the time axis) resets it to zero. Collision times are random, so short runs scatter: run 1 averages 1.33 and run 2 averages 0.61. Over a long run the average settles at 1, the dashed line: the drift speed eEτ/m."
        >
          <EsDrude />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Copper's relaxation time"
          question="Copper has n = 8.47 × 10²⁸ per m³ and resistivity ρ = 1.68 × 10⁻⁸ Ω m at room temperature. Find τ and the mobility."
          steps={[
            { do: 'τ = m/(ρ n e²) = 9.11 × 10⁻³¹ / (1.68 × 10⁻⁸ × 8.47 × 10²⁸ × (1.602 × 10⁻¹⁹)²).', why: 'Rearrange σ = ne²τ/m with σ = 1/ρ.' },
            { do: 'τ = 2.49 × 10⁻¹⁴ s, about 25 femtoseconds.', why: 'Electrons collide forty trillion times a second.' },
            { do: 'μ = eτ/m = 4.39 × 10⁻³ m²/(V s) = 43.9 cm²/(V s).', why: 'Mobility is drift speed per unit field.' },
          ]}
          answer={<p>τ = 2.49 × 10⁻¹⁴ s and μ = 43.9 cm²/(V s). A current of 1 A through a 1 mm² copper wire drifts at only 7.37 × 10⁻⁵ m/s, about 74 micrometres a second.</p>}
        />

        <Rail>
          <Takeaway>
            Drude: collisions every τ limit the drift, so σ = ne²τ/m. Copper
            has τ ≈ 25 fs.
          </Takeaway>

          <Trap
            claim="Electrons in a wire move at nearly the speed of light, which is why a lamp lights at once."
            truth="The drift is micrometres per second. The signal travels fast because the field along the wire is set up at close to light speed and pushes every electron at once."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Cooling copper makes collisions rarer, so τ doubles. What happens to the conductivity, if n does not change?"
          answer="It doubles. σ = ne²τ/m is proportional to τ, so the resistivity halves."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-drude-limits') && (
      <Part
        id="part-drude-limits"
        index={2}
        eyebrow="Right and wrong"
        title="What a classical gas gets right, and where it fails"
        lede="Drude's model explains conductivity and the Hall effect in simple metals. It fails badly on heat, on how far electrons travel, and on some Hall signs."
      >
        <Split>
        <Prose>
          <p>
            <b>The Hall effect.</b> Put a current along a strip in a magnetic
            field B at right angles to it. The magnetic force pushes the
            carriers to one side until the charge that builds up there
            balances it. The resulting side voltage gives the
            <b> Hall coefficient</b> R<sub>H</sub> = −1/(ne) for electrons.
            Its size counts the carriers and its sign says whether they are
            negative or positive. For copper the Drude value is
            −7.37 × 10<sup>−11</sup> m³/C, close to the measured one, with the
            right sign.
          </p>
          <p>
            <b>Heat capacity.</b> A classical gas has an average energy
            (3/2)kT per particle, so each electron should add (3/2)k to the
            heat capacity. Metals show almost nothing of the kind: the
            electron contribution is about a hundred times smaller.
          </p>
          <p>
            <b>Mean free path.</b> The distance between collisions is the
            speed times τ. With the classical thermal speed √(3kT/m), about
            1.17 × 10<sup>5</sup> m/s at 300 K, copper&apos;s electrons would
            travel 2.9 nm, a few atoms. Experiments on thin wires show they
            go much further.
          </p>
          <p>
            <b>Heat against charge.</b> Metals that conduct electricity well
            also conduct heat well. The ratio κ/(σT), the
            <b> Lorenz number</b>, is nearly the same for many metals. Drude
            predicts a constant, which is right, but the classical value
            1.11 × 10<sup>−8</sup> W Ω/K² is about half the measured one.
          </p>
          <p>
            All three failures have one cause: electrons obey the Pauli
            principle, not classical statistics. Part 04 fixes them. The
            wrong Hall sign of some metals needs more: the band theory of
            parts 05 to 08.
          </p>
        </Prose>

        <Figure
          id="scorecard"
          label="Drude against the free electron gas"
          caption="Each row puts the classical Drude prediction beside the quantum free-electron one for copper at 300 K, and the note under the table says what is measured. Choose each quantity in turn. Heat capacity, mean free path and the Lorenz number are fixed by quantum statistics. Aluminium's Hall coefficient stays negative in both free-electron pictures, but the measured one is positive."
        >
          <EsScorecard />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Sodium's Hall coefficient"
          question="Sodium has one conduction electron per atom, n = 2.65 × 10²⁸ per m³. What does Drude predict for the Hall coefficient?"
          steps={[
            { do: 'The Hall coefficient is −1/(ne) = −1/(2.65 × 10²⁸ × 1.602 × 10⁻¹⁹).', why: 'One electron per atom, charge −e.' },
            { do: 'That is −2.36 × 10⁻¹⁰ m³/C.', why: 'Three times copper\'s, because sodium has a third the density.' },
          ]}
          answer={<p>−2.36 × 10⁻¹⁰ m³/C. For the alkali metals the measured values agree closely, which is strong evidence that each atom gives exactly one free electron.</p>}
        />

        <Rail>
          <Takeaway>
            Drude gets σ and simple Hall coefficients. It fails on heat
            capacity, mean free path and the Lorenz number because electrons
            are fermions, and on positive Hall signs because of bands.
          </Takeaway>

          <RealWorld title="Hall sensors">
            The Hall voltage is largest when n is small, so practical Hall
            sensors use semiconductors, not metals. They measure magnetic
            fields in phones, cars and the current monitors of quantum
            control electronics.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A metal's measured Hall coefficient is positive. What would Drude conclude, and why is that puzzling?"
          answer="Drude would conclude the carriers are positive. That is puzzling because the moving charges in a metal are electrons. Band theory resolves it: a nearly full band behaves as if it carried positive holes."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-fermi-gas') && (
      <Part
        id="part-fermi-gas"
        index={3}
        eyebrow="The free electron gas"
        title="Electrons fill a Fermi sea"
        lede="Arnold Sommerfeld kept Drude's free electrons but treated them as quantum particles that obey the Pauli principle."
      >
        <Split>
        <Prose>
          <p>
            Put free electrons in a box of side L. As in{' '}
            <LessonLink id="one_dimensional_potentials" />, only certain
            waves fit. With periodic edges the allowed wavevectors form a
            grid with spacing 2π/L in each direction. A state with wavevector
            k has energy ħ²k²/2m.
          </p>
          <p>
            Electrons are fermions, so each wavevector holds at most two of
            them, one of each spin (<LessonLink id="identical_particles" />).
            At zero temperature they fill the lowest energies first. Energy
            depends only on the length of k, so the filled states make a
            sphere in k-space, the <b>Fermi sphere</b>. Its radius is the
            <b> Fermi wavevector</b> k<sub>F</sub>.
          </p>
          <p>
            Counting the grid points inside the sphere and setting the total
            equal to the number of electrons gives
          </p>
          <MathText value="k_F \;=\; (3\pi^2 n)^{1/3}, \qquad E_F \;=\; \frac{\hbar^2 k_F^2}{2m}." display />
          <p>
            E<sub>F</sub> is the <b>Fermi energy</b>, the energy of the most
            energetic electrons at zero temperature. Two more numbers follow:
            the <b>Fermi velocity</b> v<sub>F</sub> = ħk<sub>F</sub>/m, the speed of
            those electrons, and the <b>Fermi temperature</b>{' '}
            T<sub>F</sub> = E<sub>F</sub>/k, the temperature at which kT would
            equal E<sub>F</sub>.
          </p>
          <p>
            For metals these numbers are huge: E<sub>F</sub> is several
            electronvolts and T<sub>F</sub> tens of thousands of kelvin. The
            electrons near the top move at a million metres a second even at
            absolute zero.
          </p>
        </Prose>

        <Figure
          id="sphere"
          label="Filling the Fermi sea"
          caption="Each dot is an allowed wavevector of a two-dimensional box; filled dots hold two electrons each. Electrons fill the lowest energies first, so the filled dots form a disc. At radius 4 grid steps, 49 wavevectors are filled: 98 electrons. Below, the three-dimensional numbers for sodium, copper and aluminium: more electrons per volume means a larger sphere and a higher Fermi energy."
        >
          <EsFermiSphere />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Copper's Fermi sea"
          question="Copper has n = 8.47 × 10²⁸ electrons per m³. Find kF, EF, vF and TF."
          steps={[
            { do: 'kF is the cube root of 3π² × 8.47 × 10²⁸, which is 1.36 × 10¹⁰ per m, or 13.6 per nm.', why: 'The sphere that holds n electrons per volume.' },
            { do: 'EF = ħ²kF²/2m = 1.13 × 10⁻¹⁸ J = 7.03 eV.', why: 'Divide by e to convert to electronvolts.' },
            { do: 'vF = ħkF/m = 1.57 × 10⁶ m/s.', why: 'Momentum ħk over mass.' },
            { do: 'TF = EF/k = 81,600 K.', why: 'k = 8.617 × 10⁻⁵ eV per kelvin.' },
          ]}
          answer={<p>kF = 13.6 per nm, EF = 7.03 eV, vF = 1.57 × 10⁶ m/s and TF about 81,600 K. Room temperature, 300 K, is under half a percent of TF: the electron gas is deeply cold.</p>}
        />

        <Rail>
          <Takeaway>
            Free electrons fill a Fermi sphere: k<sub>F</sub> = (3π²n)<sup>1/3</sup> and
            E<sub>F</sub> = ħ²k<sub>F</sub>²/2m, several eV for a metal.
          </Takeaway>

          <Trap
            claim="At absolute zero the electrons in a metal stop moving."
            truth="The Pauli principle forbids it. The top electrons move at vF, 1.57 × 10⁶ m/s in copper, even at zero temperature."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Aluminium gives three electrons per atom, so its n is about twice copper's. Is its Fermi energy twice as large?"
          answer="No, it grows as n to the power 2/3. Aluminium has n = 18.1 × 10²⁸ per m³, 2.14 times copper's, and EF = 11.67 eV, 1.66 times copper's 7.03 eV."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-dos') && (
      <Part
        id="part-dos"
        index={4}
        eyebrow="Density of states"
        title="Only the electrons near the top can change"
        lede="How many states sit at each energy decides what heat and fields can do to the electrons."
      >
        <Split>
        <Prose>
          <p>
            The <b>density of states</b> g(E) is the number of electron
            states per unit energy and volume. In three dimensions the
            number of states inside a sphere grows as k³, so as E<sup>3/2</sup>,{' '}
            and its derivative gives
          </p>
          <MathText value="g(E) \;=\; \frac{1}{2\pi^2}\left(\frac{2m}{\hbar^2}\right)^{3/2}\sqrt{E}." display />
          <p>
            In two dimensions g(E) is constant, and in one dimension it falls
            as 1/√E. At the Fermi energy the three-dimensional formula gives
            g(E<sub>F</sub>) = 3n/(2E<sub>F</sub>). For copper that is 18.1
            states per eV per cubic nanometre.
          </p>
          <p>
            At temperature T the occupation of each state is the
            Fermi-Dirac function (see <LessonLink id="statistics_and_noise" />):
          </p>
          <MathText value="f(E) \;=\; \frac{1}{e^{(E - E_F)/kT} + 1}." display />
          <p>
            At zero temperature it is a sharp step at E<sub>F</sub>. At room
            temperature kT = 0.0259 eV, so the step blurs over about
            4kT = 0.10 eV, 1.5% of copper&apos;s 7.03 eV.
          </p>
          <p>
            This is why Drude&apos;s heat capacity failed. An electron deep in
            the sea cannot take a little thermal energy: every state just
            above it is full. Only the electrons within about kT of
            E<sub>F</sub> can move up. That is a fraction of order T/T<sub>F</sub>,{' '}
            and the careful result is (π²/2)(T/T<sub>F</sub>)k per electron.
            For copper at 300 K that is 0.0181k, 83 times below
            Drude&apos;s 1.5k.
          </p>
          <p>
            The same idea fixes the other two failures. The electrons that
            carry current and heat are those near E<sub>F</sub>, moving at
            v<sub>F</sub>, not at the thermal speed, so the mean free path is
            v<sub>F</sub>τ = 39 nm, not 2.9 nm. And with Fermi-Dirac statistics
            the Lorenz number becomes (π²/3)(k/e)² = 2.44 × 10<sup>−8</sup>{' '}
            W Ω/K², close to what is measured.
          </p>
        </Prose>

        <Figure
          id="dos"
          label="Density of states and its occupation"
          caption="The curve is g(E) for a free electron gas, energy in units of copper's EF; the shaded area is the occupied part, g(E) times f(E). Choose 1D, 2D or 3D to see the shape change from 1/√E to flat to √E. At 300 K the edge at EF is sharp: 4kT is only 1.5% of EF. Choose 3,000 K and then 30,000 K to see the step blur, as it never does in a real metal before it melts."
        >
          <EsDos />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How full is a state just above EF?"
          question="In copper at 300 K, what is the occupation of a state one kT above EF, and of a state 0.1 eV below EF?"
          steps={[
            { do: 'At E = EF + kT: f = 1/(e¹ + 1) = 0.269.', why: '(E − EF)/kT = 1.' },
            { do: 'At E = EF − 0.1 eV: (E − EF)/kT = −0.1/0.0259 = −3.87, so f = 0.980.', why: 'A few kT below EF a state is almost surely full.' },
          ]}
          answer={<p>0.269 and 0.980. Only a band about 4kT wide around EF is partly occupied, and only electrons there respond to heat.</p>}
        />

        <Rail>
          <Takeaway>
            g(E) ∝ √E in 3D. At temperature T only electrons within a few kT
            of E<sub>F</sub> can change state, so the electron heat capacity
            is (π²/2)(T/T<sub>F</sub>)k per electron.
          </Takeaway>

          <Trap
            claim="Heating a metal raises the energy of all its electrons a little."
            truth="Almost all electrons are frozen deep in the Fermi sea. The heat goes into the few within about kT of EF, which is why the electron heat capacity is so small."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A semiconductor quantum well confines electrons to two dimensions. How does its density of states depend on energy?"
          answer="It is constant: in 2D the number of states inside a circle grows as k², so as E, and its derivative is flat. Each new subband of the well adds a step."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-bloch') && (
      <Part
        id="part-bloch"
        index={5}
        eyebrow="Bloch's theorem"
        title="Waves in a periodic potential"
        lede="The ions of a crystal make a potential that repeats every lattice spacing a. That one fact fixes the form of every electron state."
      >
        <Split>
        <Prose>
          <p>
            The free electron gas ignores the ions. In a crystal they sit on
            a lattice, so the potential an electron feels repeats:
            V(x + a) = V(x). Moving the whole crystal by a changes nothing,
            so the Hamiltonian commutes with that shift.
          </p>
          <p>
            Two operators that commute share eigenstates. An eigenstate of a
            shift by a can only pick up a phase, because the shift does not
            change the probability density. That gives <b>Bloch&apos;s
            theorem</b> (Felix Bloch, 1929): every energy eigenstate can be
            chosen so that
          </p>
          <MathText value="\psi(x + a) \;=\; e^{ika}\,\psi(x) \quad\Longleftrightarrow\quad \psi(x) \;=\; e^{ikx}\,u(x),\;\; u(x + a) = u(x)." display />
          <p>
            A <b>Bloch state</b> is a plane wave e<sup>ikx</sup> times a
            function u(x) with the period of the lattice. Its density
            |ψ|² = |u|² repeats every cell, so the electron is spread through
            the whole crystal. It does not bounce off each ion, and a perfect
            crystal has no resistance at all. Resistance comes from what
            breaks the periodicity: vibrations (<LessonLink id="phonons" />),
            impurities and defects.
          </p>
          <p>
            The number k is the <b>crystal wavevector</b>. Adding
            G = 2π/a to k leaves e<sup>ika</sup> unchanged, so k and k + G
            label the same states. Every state can be labelled with k in the
            first Brillouin zone, −π/a to π/a (see{' '}
            <LessonLink id="crystal_structure" />). That is the
            <b> reduced zone</b> used in the rest of this chapter.
          </p>
        </Prose>

        <Figure
          id="bloch"
          label="A Bloch state"
          caption="A computed state of a crystal with potential 2U cos(2πx/a), U = 0.3 eV, a = 0.5 nm, over four cells (dotted lines). The accent curve is the real part of ψ, the grey curve |ψ|². Choose k = 0.25π/a: Re ψ changes from cell to cell, but |ψ|² repeats exactly, and the ratio ψ(x + a)/ψ(x) has size 1.000 and phase 45°, which is ka. At k = π/a the phase is 180°: ψ flips sign every cell."
        >
          <EsBloch />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The phase from cell to cell"
          question="A Bloch state has k = π/(2a). By what phase does ψ change from one cell to the next, and after how many cells does ψ return to its starting value?"
          steps={[
            { do: 'Phase per cell = ka = π/2, that is 90°.', why: 'Bloch: one cell multiplies ψ by a phase factor of angle ka.' },
            { do: 'After 4 cells the phase is 4 × 90° = 360°.', why: 'A full turn of phase returns ψ to itself.' },
          ]}
          answer={<p>90° a cell, back to the start after 4 cells: the wavelength of the plane-wave part is 4a. The density |ψ|² repeats every single cell.</p>}
        />

        <Rail>
          <Takeaway>
            Bloch: ψ(x) = e<sup>ikx</sup>u(x) with u periodic. k is defined up
            to 2π/a, so states are labelled in the first Brillouin zone.
          </Takeaway>

          <Trap
            claim="ħk is the electron's momentum."
            truth="ħk is the crystal momentum. A Bloch state is not a momentum eigenstate, because u(x) mixes in k + G for every reciprocal vector G. It is conserved in collisions only up to adding ħG."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Why does a perfect, motionless crystal have zero electrical resistance, while a real one does not?"
          answer="A Bloch state already includes the periodic potential exactly, so it runs through the perfect crystal without scattering. Scattering needs something that breaks the periodicity: thermal vibrations, impurities or defects. That is why resistance falls on cooling and levels off at a value set by impurities."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-kronig-penney') && (
      <Part
        id="part-kronig-penney"
        index={6}
        eyebrow="Kronig-Penney"
        title="A row of barriers makes bands and gaps"
        lede="The simplest crystal that can be solved exactly: square wells separated by square barriers, repeated forever."
      >
        <Split>
        <Prose>
          <p>
            Ralph Kronig and William Penney (1931) took wells of width b with
            V = 0, separated by barriers of width c and height
            V<sub>0</sub>, repeating with period a = b + c. Inside each
            region the solutions are the ones from{' '}
            <LessonLink id="one_dimensional_potentials" />: waves in the
            wells, rising and falling exponentials in the barriers.
          </p>
          <p>
            Matching ψ and its slope at each edge, and then imposing Bloch&apos;s
            theorem across one period, leaves one condition. For energies
            below the barrier top it reads
          </p>
          <MathText value="\begin{gathered}\cos ka \;=\; \cos\alpha b\,\cosh\beta c \;+\; \frac{\beta^2 - \alpha^2}{2\alpha\beta}\,\sin\alpha b\,\sinh\beta c,\\ \alpha = \sqrt{2mE}/\hbar,\qquad \beta = \sqrt{2m(V_0 - E)}/\hbar.\end{gathered}" display />
          <p>
            Above the barrier β becomes imaginary and the cosh and sinh turn
            into cos and sin. The right side is a function F(E) of energy
            alone. The left side, cos ka, lies between −1 and 1.
          </p>
          <p>
            So an energy is <b>allowed</b> only where |F(E)| ≤ 1, and then
            k follows from cos ka = F(E). Where |F(E)| &gt; 1 no real k
            exists: no Bloch state has that energy. The allowed ranges are
            the <b>bands</b>; the forbidden ranges between them are the
            <b> gaps</b>.
          </p>
          <p>
            With 0.4 nm wells, 0.1 nm barriers and V<sub>0</sub> = 4 eV, the
            first band runs from 0.612 to 1.552 eV, the first gap is 1.318 eV
            wide (up to 2.870 eV) and the second gap is 1.280 eV. With no
            barrier the bands are the free parabola folded into the zone,
            with no gaps. Raising V<sub>0</sub> widens the gaps and narrows
            the bands, because the wells become more isolated.
          </p>
        </Prose>

        <Figure
          id="kp"
          label="Kronig-Penney bands"
          caption="E(k) in the reduced zone for wells 0.4 nm wide and barriers 0.1 nm wide. Accent curves are the bands, grey stripes the gaps, and the dashed curves the free-electron parabola folded into the zone. Choose V0 = 0: the bands are the parabola, and there is no gap. Step up to 1, 2, 4 and 8 eV: the first gap grows from 0.363 to 2.311 eV, and band 1 flattens from 1.330 to 0.623 eV wide. Gaps open at k = 0 and k = π/a, where the folded parabolas cross."
        >
          <EsKronigPenney />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Is an energy allowed?"
          question="For the crystal with V0 = 4 eV, test E = 1 eV and E = 2 eV."
          steps={[
            { do: 'F(1 eV) = −0.137. Its size is below 1, so 1 eV is allowed.', why: 'Allowed means |F(E)| ≤ 1.' },
            { do: 'Then cos ka = −0.137, so ka = 97.9° and k = 3.42 per nm.', why: 'k from the inverse cosine, in the reduced zone.' },
            { do: 'F(2 eV) = −1.237. Its size is above 1, so 2 eV is forbidden.', why: 'No real k satisfies cos ka = −1.237.' },
          ]}
          answer={<p>1 eV lies in band 1 (0.612 to 1.552 eV); 2 eV lies in the first gap (1.552 to 2.870 eV). No electron in this crystal can have 2 eV.</p>}
        />

        <Rail>
          <Takeaway>
            In Kronig-Penney an energy is allowed only if |F(E)| ≤ 1. Bands
            are the allowed ranges; gaps open where the folded free parabolas
            cross, at k = 0 and k = π/a.
          </Takeaway>

          <Trap
            claim="The bands are just the energy levels of one well, slightly blurred."
            truth="For deep, isolated wells that is a good picture: each well level widens into a band (part 07, tight binding). For shallow barriers it fails, and the bands follow the free parabola instead. Kronig-Penney contains both limits."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Keep V0 = 4 eV but make the barriers wider, 0.2 nm, with 0.3 nm wells so a stays 0.5 nm. Do you expect band 1 to be wider or narrower?"
          answer="Narrower. A wider barrier lets less of the wave tunnel to the next well, so the wells are more isolated and their level spreads less. The lab gives band 1 from 1.162 to 1.833 eV, 0.671 eV wide, against 0.940 eV for 0.1 nm barriers."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-two-pictures') && (
      <Part
        id="part-two-pictures"
        index={7}
        eyebrow="Two pictures"
        title="Nearly free electrons and tight binding"
        lede="Bands can be understood from either end: free electrons slightly disturbed by the ions, or atomic orbitals slightly overlapping."
      >
        <Split>
        <Prose>
          <p>
            <b>Nearly free electrons.</b> Start from free waves and add a
            weak periodic potential with Fourier component U at the
            reciprocal vector G = 2π/a. Most states barely change. But at
            k = π/a the waves e<sup>iπx/a</sup> and e<sup>−iπx/a</sup> have the same
            energy, and the potential couples them. This is Bragg
            reflection: 2k = G is the diffraction condition of{' '}
            <LessonLink id="crystal_structure" />.
          </p>
          <p>
            Two degenerate states coupled by U split by 2|U|, as degenerate
            perturbation theory says (<LessonLink id="approximation_methods" />).
            The two new standing waves pile charge either on the ions or
            between them, and their energies differ. So a weak potential
            opens a gap of
          </p>
          <MathText value="E_g \;\approx\; 2|U_G|" display />
          <p>
            at the zone edge. For U = 0.3 eV and a = 0.5 nm the computed gap
            is 0.600 eV.
          </p>
          <p>
            <b>Tight binding.</b> Start instead from atoms far apart, each
            with an orbital of energy E<sub>0</sub>. Bring them close, and an
            electron can hop to a neighbour with an energy t, the
            <b> hopping</b>. The Bloch combinations of the orbitals have
          </p>
          <MathText value="E(k) \;=\; E_0 - 2t\cos ka." display />
          <p>
            The level has spread into a band 4t wide. Near the bottom,
            E ≈ E<sub>0</sub> − 2t + t a² k², which looks like a free
            electron with an <b>effective mass</b> m* = ħ²/(2ta²). In
            general m* = ħ²/(d²E/dk²): a flat band means a heavy electron, a
            steep band a light one.
          </p>
        </Prose>

        <Figure
          id="pictures"
          label="Two ways to bands"
          caption="Nearly free: the accent curves are the lowest two bands of a weak cosine potential, the dashed curves the free parabola folded into the zone. The bands follow the parabola except at k = π/a, where a gap opens: 0.200, 0.600 and 1.197 eV for U = 0.1, 0.3 and 0.6 eV, close to 2U each time. Tight binding: one cosine band 4t wide; with a = 0.3 nm, t = 1 eV gives an effective mass of 0.423 electron masses at the bottom, and t = 0.5 eV gives 0.847."
        >
          <EsTwoPictures />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A tight-binding band"
          question="Atoms 0.3 nm apart have hopping t = 1 eV. Find the bandwidth and the effective mass at the band bottom."
          steps={[
            { do: 'Bandwidth = 4t = 4 eV.', why: 'E runs from E0 − 2t at k = 0 to E0 + 2t at k = π/a.' },
            { do: 'm*/m = ħ²/(2ta²m) = 0.0381 eV nm² / (1 eV × 0.09 nm²) = 0.423.', why: 'ħ²/2m = 0.0381 eV nm² for a free electron.' },
          ]}
          answer={<p>A band 4 eV wide, with electrons at its bottom behaving as if they had 0.423 of the free mass. Halve t and the band narrows to 2 eV while m* doubles to 0.847.</p>}
        />

        <Rail>
          <Takeaway>
            A weak potential opens gaps of 2|U| at the zone edge. Tight
            binding gives E<sub>0</sub> − 2t cos ka, a band 4t wide with
            m* = ħ²/(2ta²).
          </Takeaway>

          <RealWorld title="Heavy and light electrons">
            Effective masses run from about 0.067 of the free mass in gallium
            arsenide, a steep band, to hundreds of free masses in some
            &quot;heavy fermion&quot; compounds, very flat bands. The mass
            sets how fast electrons respond in transistors and in quantum
            dots.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="In the nearly free picture, why is there no gap at k = 0.5π/a?"
          answer="At k = 0.5π/a no other plane wave k + G has the same free energy, so the potential only shifts the energy slightly at second order. A gap needs two degenerate waves coupled by U, which happens only at k = 0 and k = ±π/a, where the folded parabolas cross."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-filling') && (
      <Part
        id="part-filling"
        index={8}
        eyebrow="Filling bands"
        title="Metals, insulators and semiconductors"
        lede="A band has room for exactly two electrons per cell. How many electrons each atom brings decides what the solid is."
      >
        <Split>
        <Prose>
          <p>
            A crystal of N cells has N allowed values of k in each band,
            just as a ring of N sites has N standing waves. With two spins,
            each band holds 2N electrons: two per cell.
          </p>
          <p>
            <b>Metal.</b> One electron per atom fills half a band, as in
            sodium and copper. Empty states sit just above the top
            electrons, so a small field can shift them into slightly faster
            states and a current flows.
          </p>
          <p>
            <b>Insulator.</b> Two electrons per atom can fill a band exactly.
            If the next band is separated by a gap, there is no nearby empty
            state, a small field can change nothing, and no current flows.
            Some divalent metals, such as magnesium, still conduct because
            two of their bands overlap in energy.
          </p>
          <p>
            <b>Semiconductor.</b> A semiconductor is an insulator with a
            small gap. Heat lifts a few electrons across it, in numbers that
            scale as exp(−E<sub>g</sub>/2kT). Silicon&apos;s 1.12 eV gap gives
            3.9 × 10<sup>−10</sup> at 300 K; diamond&apos;s 5.5 eV gives
            6.3 × 10<sup>−47</sup>, effectively none. The empty state an
            electron leaves behind moves like a positive charge, a
            <b> hole</b>. Holes are how band theory explains the positive
            Hall coefficients of part 02. The same exponential makes
            semiconductors sensitive to temperature: silicon&apos;s
            intrinsic carrier density grows by a factor of 27.8 from 300 K to
            350 K.
          </p>
          <p>
            <b>Doping.</b> Replace a few silicon atoms with phosphorus, which
            has one more electron. That electron sits just below the upper
            band and is freed easily, so the carrier density is set by the
            dopant, not by the gap. This is how every transistor is made.
            You can measure a band gap yourself in the band-gap bench of{' '}
            <LessonLink id="experiments_showing_quantum" />.
          </p>
        </Prose>

        <Figure
          id="filling"
          label="Filling decides the material"
          caption="Two bands separated by a gap; shading marks the filled states. With one electron per atom the lower band is half full: a metal. With two it is exactly full. Then choose a material: germanium (0.66 eV) and silicon (1.12 eV) are semiconductors, diamond (5.5 eV) an insulator. The readout exp(−Eg/2kT) at 300 K falls from 2.9 × 10⁻⁶ for germanium to 3.9 × 10⁻¹⁰ for silicon and 6.3 × 10⁻⁴⁷ for diamond."
        >
          <EsFilling />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Why silicon conducts a little and diamond not at all"
          question="Compare exp(−Eg/2kT) at 300 K for silicon (1.12 eV) and diamond (5.5 eV)."
          steps={[
            { do: 'kT at 300 K = 0.02585 eV, so 2kT = 0.0517 eV.', why: 'k = 8.617 × 10⁻⁵ eV per kelvin.' },
            { do: 'Silicon: 1.12/0.0517 = 21.7, so exp(−21.7) = 3.9 × 10⁻¹⁰.', why: 'The Boltzmann factor for crossing half the gap.' },
            { do: 'Diamond: 5.5/0.0517 = 106.4, so exp(−106.4) = 6.3 × 10⁻⁴⁷.', why: 'Five times the gap, but 37 orders of magnitude fewer carriers.' },
          ]}
          answer={<p>Silicon has a small but useful number of thermal carriers; diamond has none. The difference between a semiconductor and an insulator is only the size of the gap.</p>}
        />

        <Rail>
          <Takeaway>
            Each band holds two electrons per cell. Partly filled: metal.
            Full with a large gap: insulator. Full with a small gap:
            semiconductor, with carriers ∝ exp(−E<sub>g</sub>/2kT).
          </Takeaway>

          <RealWorld title="Bands and qubits">
            Silicon spin qubits trap single electrons in gates drawn on
            silicon, inside its gap. The NV centre is a defect whose levels
            sit deep in diamond&apos;s 5.5 eV gap, so it behaves like an atom
            held in a solid (<LessonLink id="diamond_and_spin_qubits" />). A
            superconductor has a gap of a different kind, from paired
            electrons, which protects the qubits of{' '}
            <LessonLink id="superconducting_chip" />. The platforms are
            compared in <LessonLink id="qubit_modalities" />.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Gallium arsenide has a 1.42 eV gap. Is its exp(−Eg/2kT) at 300 K larger or smaller than silicon's, and by about how much?"
          answer="Smaller: 1.2 × 10⁻¹² against 3.9 × 10⁻¹⁰, about 330 times smaller, because the exponent grows by 0.30/0.0517 = 5.8 and e to the 5.8 is about 330."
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
            Free electrons explain conduction once they obey the Pauli
            principle. The periodic lattice turns their energies into bands
            and gaps, and how full the bands are decides metal, insulator or
            semiconductor.
          </Takeaway>

          <SelfCheck
            question="A new crystal has one atom per cell and three electrons per atom, and its bands do not overlap. Metal or insulator?"
            answer="Metal. Three electrons per cell fill the first band (two) and half the second (one more). A partly filled band conducts."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here, and so does the Solid State Physics elective. The lab below has three benches: Kronig-Penney bands with barrier height and width, a tight-binding band you fill with electrons, and the Fermi gas of three metals at any temperature. The next step is the QTM 09 Quantum Materials course, which takes bands on to semiconductor devices in <LessonLink id="band_theory" />, then magnetism, superconductivity and topological matter.</>}
        settled={[
          'Get τ and a mobility from a resistivity, and a carrier density from a Hall coefficient.',
          'Say where the Drude model fails and why.',
          'Compute kF, EF, vF and TF of a metal.',
          'Explain why only electrons near EF matter.',
          'State Bloch\'s theorem and use the reduced zone.',
          'Find bands and gaps in the Kronig-Penney model.',
          'Estimate a gap from 2|U| and a bandwidth and effective mass from t.',
          'Classify a solid from the filling of its bands.',
        ]}
        deferred={[
          {
            k: 'Bands in quantum hardware',
            v: <>Defects deep in a wide gap are the subject of <LessonLink id="diamond_and_spin_qubits" />; the superconducting gap is used in <LessonLink id="superconducting_chip" />. Measuring a gap with light is a bench in <LessonLink id="experiments_showing_quantum" />.</>,
          },
          {
            k: 'Real band structures',
            v: <>Semiconductor devices, magnetism and superconductivity belong to QTM 09, Introduction to Quantum Materials, starting with <LessonLink id="band_theory" />.</>,
          },
          {
            k: 'Further reading',
            v: 'C. Kittel, Introduction to Solid State Physics: the chapters on the free electron Fermi gas, energy bands and semiconductor crystals. N. W. Ashcroft and N. D. Mermin, Solid State Physics: the Drude theory of metals, the Sommerfeld theory, electrons in a periodic potential, the nearly free electron and tight-binding methods. M. P. Marder, Condensed Matter Physics, 2nd ed. (2010): electrons in a periodic potential. R. de L. Kronig and W. G. Penney, Proc. R. Soc. Lond. A 130, 499 (1931). F. Bloch, Z. Phys. 52, 555 (1929).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
