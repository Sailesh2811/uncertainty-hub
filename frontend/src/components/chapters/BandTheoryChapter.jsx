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
import BtBands from './figures/BtBands.jsx'
import BtMass from './figures/BtMass.jsx'
import BtIntrinsic from './figures/BtIntrinsic.jsx'
import BtFermi from './figures/BtFermi.jsx'
import BtJunction from './figures/BtJunction.jsx'
import BtWell from './figures/BtWell.jsx'
import BtDetectors from './figures/BtDetectors.jsx'
import './chapters.css'

/**
 * Band Theory, the first lesson of QTM 09, Introduction to Quantum Materials
 * (AICTE: metals, semiconductors and insulators; band structure;
 * semiconductor devices for quantum technologies).
 *
 * The Solid State Physics elective's Electrons in Solids derives bands from
 * Bloch's theorem; this lesson recaps that in one part and spends the rest on
 * what a quantum materials course needs: effective mass and holes, carrier
 * densities, doping and freeze-out, the p-n junction, heterostructures and
 * quantum wells, and the devices quantum labs use.
 *
 * Follows Sze and Ng, Physics of Semiconductor Devices (3rd ed.), Marder,
 * Condensed Matter Physics (2nd ed.), and Kittel, Introduction to Solid State
 * Physics.
 *
 *  - 01 filling bands: metal, semiconductor, insulator.
 *  - 02 effective mass from curvature, and holes.
 *  - 03 intrinsic carriers: Nc, Nv and ni for Si, Ge, GaAs.
 *  - 04 doping, the Fermi level and freeze-out.
 *  - 05 the p-n junction.
 *  - 06 heterostructures, band offsets and quantum wells.
 *  - 07 devices: HEMT amplifiers, APDs and SPADs, gate-defined dots.
 *  - 08 the lesson on one page.
 *
 * Every number comes from lib/materials/bands.js; the chapter test pins them.
 */

const FIGURES = ['bands', 'mass', 'intrinsic', 'fermi', 'junction', 'well', 'detectors']

const RECORD = [
  { k: 'Assumes', v: <>Energy levels in wells and barriers from <LessonLink id="one_dimensional_potentials" />, and the Pauli principle and Fermi-Dirac filling from <LessonLink id="identical_particles" />. How bands arise from a periodic crystal is derived in <LessonLink id="electrons_in_solids" /> (Solid State Physics elective); part 01 recaps what this lesson needs.</> },
  { k: 'Figures', v: '7, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Seven worked examples and a self check in every part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'Each band holds two electrons per cell. A partly filled band makes a metal; full and empty bands with a gap make a semiconductor or an insulator, told apart by the gap in units of kT.', rests: 'At 300 K silicon\'s 1.12 eV gap is 43.5 kT; diamond\'s 5.5 eV gap is 212.7 kT (Fig. 1).' },
  { claim: 'The curvature of a band sets the effective mass, m* = ħ²/(d²E/dk²). An empty state near a band top moves as a positive charge with positive mass: a hole.', rests: 'GaAs conduction band, m* = 0.067: at k = 0.5 per nm it sits 0.1422 eV above its edge, against 0.0095 eV for a free electron (Fig. 2).' },
  { claim: 'Pure semiconductors have ni = √(NcNv) exp(−Eg/2kT) carriers per cm³, so the smallest gap has the most.', rests: '300 K: germanium 1.72 × 10¹³, silicon 8.14 × 10⁹, gallium arsenide 2.11 × 10⁶ (Fig. 3).' },
  { claim: 'Donors set the electron density, and EF sits kT ln(Nc/n) below Ec. Below about 50 K the donors take their electrons back: freeze-out.', rests: 'Silicon with 10¹⁶ donors: 99.6% ionised and Ec − EF = 0.205 eV at 300 K; 36.4% at 77 K (Fig. 4).' },
  { claim: 'A p-n junction bends the bands by Vbi = kT ln(NaNd/ni²) across a depletion region that lies mostly in the lighter doped side.', rests: 'Silicon, 10¹⁷ and 10¹⁶: Vbi = 0.785 V, W = 0.337 µm, of which 0.306 µm on the n side (Fig. 5).' },
  { claim: 'A thin layer of a smaller-gap material between larger-gap barriers is a quantum well, with levels set by its width and the band offset.', rests: 'GaAs, 10 nm, in Al0.3Ga0.7As: 243.2 meV deep, levels at 32.5, 124.8 and 240.3 meV (Fig. 6).' },
  { claim: 'Quantum labs rely on cryogenic HEMT amplifiers, avalanche photodiodes and gate-defined dots, each a consequence of the band ideas above.', rests: 'Silicon detects to 1107 nm, InGaAs to 1653 nm (Fig. 7); a 50 nm silicon dot has a 3.80 meV charging energy, 441 kT at 100 mK.' },
]

export default function BandTheoryChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('band_theory', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="band_theory"
        title="Band Theory"
        lede="Nearly every quantum device sits on a semiconductor or is read out through one: the transistor amplifier that hears a superconducting qubit, the photodiode that counts a single photon, the silicon in which a spin qubit is drawn. This lesson takes the band picture of solids and turns it into numbers you can use: how many carriers a material has, where its Fermi level sits, what a junction and a quantum well do, and why most of these devices only work cold."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Sort a solid into metal, semiconductor or insulator from how full its bands are.</li>
            <li>Read an effective mass off the curvature of a band, and explain what a hole is.</li>
            <li>Compute the intrinsic carrier density of silicon, germanium and gallium arsenide.</li>
            <li>Find the Fermi level of a doped semiconductor, and say when its dopants freeze out.</li>
            <li>Work out the built-in potential and depletion width of a p-n junction.</li>
            <li>Find the levels of a quantum well from its width and band offset.</li>
            <li>Explain how HEMT amplifiers, avalanche photodiodes and gate-defined quantum dots use these ideas.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-filling') && (
      <Part
        id="part-filling"
        index={1}
        eyebrow="Filling bands"
        title="Metals, semiconductors and insulators"
        lede="In a crystal the allowed electron energies form bands separated by gaps. Which solid you have depends on how full those bands are."
      >
        <Split>
        <Prose>
          <p>
            An isolated atom has sharp energy levels. Put many atoms in a
            regular crystal and each level spreads into a <b>band</b>, a
            range of allowed energies. Between bands are <b>gaps</b>, ranges
            where no electron state exists. Why this happens, from the
            periodic potential and Bloch&apos;s theorem, is derived in{' '}
            <LessonLink id="electrons_in_solids" />. Here we take the result
            and use it.
          </p>
          <p>
            A crystal of N cells has N states in each band per spin, so each
            band holds two electrons per cell. Electrons fill the lowest
            states first, one per state, as the Pauli principle requires.
            The energy where filling stops is the <b>Fermi level</b> E<sub>F</sub>:{' '}
            states below it are full, states above it empty, with a blur
            about kT wide at temperature T.
          </p>
          <p>
            <b>Metal.</b> E<sub>F</sub> falls inside a band. There are empty states
            just above the top electrons, so a small field can push
            electrons into them and a current flows. Copper is a metal.
          </p>
          <p>
            <b>Semiconductor and insulator.</b> The electrons exactly fill a
            set of bands. The highest full band is the <b>valence band</b>,{' '}
            with top edge E<sub>v</sub>. The lowest empty band is the
            <b> conduction band</b>, with bottom edge E<sub>c</sub>. The gap
            between is E<sub>g</sub> = E<sub>c</sub> − E<sub>v</sub>, and E<sub>F</sub> sits in it.
          </p>
          <p>
            What separates a semiconductor from an insulator is only the
            gap measured against kT. At 300 K, kT = 0.0259 eV. Heat lifts
            electrons across in numbers that fall like exp(−E<sub>g</sub>/2kT), so a
            gap of tens of kT gives a few carriers and a gap of hundreds
            gives none.
          </p>
        </Prose>

        <Figure
          id="bands"
          label="Three solids, three fillings"
          caption="Two bands as boxes; shading marks filled states and the dashed line is the Fermi level EF. Copper: EF lies inside the band, a metal. Silicon: the lower band is full, the upper empty, and EF sits in a 1.12 eV gap, 43.5 kT at 300 K. Diamond: the same picture with a 5.5 eV gap, 212.7 kT, so no electron is ever lifted across: an insulator."
        >
          <BtBands />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Gaps in units of kT"
          question="Express the 300 K gaps of silicon (1.1245 eV) and diamond (5.5 eV) in units of kT."
          steps={[
            { do: 'kT = 8.617 × 10⁻⁵ eV/K × 300 K = 0.0259 eV.', why: 'Boltzmann\'s constant in electronvolts per kelvin.' },
            { do: 'Silicon: 1.1245/0.02585 = 43.5.', why: 'A gap of a few dozen kT: a few electrons get across.' },
            { do: 'Diamond: 5.5/0.02585 = 212.7.', why: 'Five times the gap; the factor exp(−Eg/2kT) is smaller by about 10³⁷.' },
          ]}
          answer={<p>Silicon&apos;s gap is 43.5 kT and diamond&apos;s 212.7 kT. Both are filled the same way; the size of the gap against kT is what makes one a semiconductor and the other an insulator.</p>}
        />

        <Rail>
          <Takeaway>
            Two electrons fill each band per cell. E<sub>F</sub> inside a band: metal.
            E<sub>F</sub> in a gap of tens of kT: semiconductor. Hundreds of kT:
            insulator.
          </Takeaway>

          <Trap
            claim="Insulators have no electrons free to move because their electrons are bound to atoms."
            truth="Band electrons in an insulator are spread over the whole crystal. They cannot carry current because the band is full: there is no empty state for a field to push them into."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A crystal has two atoms per cell and each atom brings one electron. With no band overlap, is it a metal or not?"
          answer="Not a metal. Two electrons per cell fill exactly one band. Whether it is a semiconductor or an insulator depends on the gap above that band."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-mass') && (
      <Part
        id="part-mass"
        index={2}
        eyebrow="Mass and holes"
        title="The effective mass, and the empty state that acts like a positive charge"
        lede="Near the edge of a band an electron moves as if it were free, but with a different mass. A missing electron near the top of a full band moves as a positive charge."
      >
        <Split>
        <Prose>
          <p>
            Near the bottom of the conduction band, the energy of a band
            state rises with its wavevector k as a parabola. A free electron
            has E = ħ²k²/2m. A band electron has the same form with m
            replaced by an <b>effective mass</b> m*, set by the curvature:
          </p>
          <MathText value="m^* \;=\; \frac{\hbar^2}{d^2E/dk^2}." display />
          <p>
            A sharply curved band means a light electron that a field
            accelerates easily. A flat band means a heavy one. The effective
            mass is not a new particle. It is the crystal&apos;s periodic
            potential folded into how the electron responds to an outside
            force. In gallium arsenide m* = 0.067 of the free electron mass,
            which is why GaAs electrons are fast.
          </p>
          <p>
            Near the top of the valence band the parabola opens downward, so
            d²E/dk² is negative and an electron there has negative mass. Now
            remove one electron. The full band carried no current; the band
            with one state empty carries a current equal and opposite to that
            of the missing electron. The bookkeeping is simplest if we track
            the empty state itself as a <b>hole</b>: a carrier with positive
            charge +e and positive mass. Holes are why some materials have a
            positive Hall coefficient.
          </p>
        </Prose>

        <Figure
          id="mass"
          label="Curvature is mass"
          caption="Energy against wavevector k near a gap. Accent: the GaAs conduction band, m* = 0.067, a steep parabola. Dashed: a free electron, m* = 1, on the same scale nearly flat. Below: a valence band curving down with the curvature of m* = 0.5. The open circle is a missing electron near the top of the valence band, a hole, which moves like a positive charge."
        >
          <BtMass />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How much a light mass matters"
          question="At k = 0.5 per nm, how far above its band edge is an electron in GaAs (m* = 0.067), and a free electron?"
          steps={[
            { do: 'E = (ħ²/2m)(k²/m*), with ħ²/2m = 0.0381 eV nm².', why: 'The free-electron constant divided by the mass ratio.' },
            { do: 'GaAs: 0.0381 × 0.25 / 0.067 = 0.1422 eV.', why: 'k² = 0.25 per nm².' },
            { do: 'Free electron: 0.0381 × 0.25 = 0.0095 eV.', why: 'The same k costs 1/0.067 = 14.9 times less energy for a free electron.' },
          ]}
          answer={<p>0.1422 eV in GaAs against 0.0095 eV for a free electron. The light mass makes the GaAs band steep, and its electrons respond strongly to fields: high mobility.</p>}
        />

        <Rail>
          <Takeaway>
            m* = ħ²/(d²E/dk²): curvature is mass. An empty state near the top
            of a full band is a hole, charge +e and positive mass.
          </Takeaway>

          <RealWorld title="Light electrons, fast transistors">
            The 0.067 mass of gallium arsenide is the reason GaAs and its
            relatives carry the microwave amplifiers and fast electronics
            used to read out qubits, as part 07 shows.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A band is twice as sharply curved as another at its bottom. How do the effective masses compare?"
          answer="The sharper band has half the effective mass, since m* is ħ² divided by the curvature d²E/dk²."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-intrinsic') && (
      <Part
        id="part-intrinsic"
        index={3}
        eyebrow="Intrinsic carriers"
        title="How many carriers a pure semiconductor has"
        lede="In a pure crystal every electron lifted into the conduction band leaves one hole behind, so the two densities are equal. Their common value is the intrinsic density."
      >
        <Split>
        <Prose>
          <p>
            The number of electrons in the conduction band is the number of
            states there times the chance each is occupied. Far from E<sub>F</sub>{' '}
            the Fermi-Dirac occupancy reduces to a Boltzmann factor, and the
            states near the edge add up to an <b>effective density of
            states</b> N<sub>c</sub>, as if all of them sat at E<sub>c</sub>:
          </p>
          <MathText value="n = N_c\, e^{-(E_c - E_F)/kT}, \qquad p = N_v\, e^{-(E_F - E_v)/kT}, \qquad N_{c} = 2\left(\frac{2\pi m^* kT}{h^2}\right)^{3/2}." display />
          <p>
            N<sub>v</sub> is the same with the hole mass. Multiply n by p and
            E<sub>F</sub> cancels:
          </p>
          <MathText value="np \;=\; n_i^2 \;=\; N_c N_v\, e^{-E_g/kT}." display />
          <p>
            This <b>mass action law</b> holds in a pure or a doped crystal.
            In a pure one n = p = n<sub>i</sub>, the <b>intrinsic carrier
            density</b>. For silicon at 300 K, N<sub>c</sub> = 2.82 × 10¹⁹ and
            N<sub>v</sub> = 1.83 × 10¹⁹ per cm³, and n<sub>i</sub> = 8.14 × 10⁹ per cm³:
            about one free electron per 6 × 10¹² atoms.
          </p>
          <p>
            The gap also shrinks as the crystal warms, by the Varshni fit
            E<sub>g</sub>(T) = E<sub>g</sub>(0) − αT²/(T + β); silicon goes from 1.17 eV
            near 0 K to 1.1245 eV at 300 K. With the gap fixed at 1.12 eV,
            n<sub>i</sub> grows 27.8 times from 300 K to 350 K. Letting it shrink
            gives 35.1 times. Either way a few tens of kelvin change the
            carrier count by more than a factor of ten.
          </p>
        </Prose>

        <Figure
          id="intrinsic"
          label="Intrinsic carriers against temperature"
          caption="The intrinsic carrier density ni per cm³ on a log scale, from 150 K to 500 K. Solid: germanium, gap 0.66 eV. Long dashes: silicon, 1.12 eV. Short dashes: gallium arsenide, 1.42 eV. The smaller the gap the more carriers and the gentler the slope. At 300 K (marks): 1.7 × 10¹³, 8.1 × 10⁹ and 2.1 × 10⁶."
        >
          <BtIntrinsic />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Silicon's intrinsic density"
          question="Find ni for silicon at 300 K from Nc = 2.82 × 10¹⁹, Nv = 1.83 × 10¹⁹ per cm³ and Eg = 1.1245 eV."
          steps={[
            { do: '√(NcNv) = √(2.82 × 1.83) × 10¹⁹ = 2.27 × 10¹⁹ per cm³.', why: 'The geometric mean of the two effective densities.' },
            { do: 'Eg/2kT = 1.1245/0.0517 = 21.75, and exp(−21.75) = 3.6 × 10⁻¹⁰.', why: 'Half the gap, because n and p share it.' },
            { do: 'ni = 2.27 × 10¹⁹ × 3.6 × 10⁻¹⁰ = 8.14 × 10⁹ per cm³.', why: 'Measured values are close to 9.7 × 10⁹; the difference is the fixed masses this model uses.' },
          ]}
          answer={<p>n<sub>i</sub> = 8.14 × 10⁹ per cm³ in this model. Silicon has 5 × 10²² atoms per cm³, so one atom in about 6 × 10¹² has given up an electron.</p>}
        />

        <Rail>
          <Takeaway>
            np = n<sub>i</sub>² = N<sub>c</sub>N<sub>v</sub> exp(−E<sub>g</sub>/kT). Pure silicon at 300 K has
            n<sub>i</sub> ≈ 8 × 10⁹ per cm³, germanium about 2,100 times more, GaAs
            about 3,850 times fewer.
          </Takeaway>

          <Trap
            claim="Doubling the temperature doubles the number of carriers."
            truth="The exponential dominates. Silicon's ni rises about 530 times from 300 K to 400 K."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Gallium arsenide has a light electron mass (0.067) and a heavier hole mass (0.47). Is its intrinsic level Ei above or below midgap?"
          answer="Above, by (3/4)kT ln(mh/me) = 37.8 meV at 300 K. The conduction band has fewer states, so EF must rise towards it to make n equal p."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-doping') && (
      <Part
        id="part-doping"
        index={4}
        eyebrow="Doping"
        title="Doping moves the Fermi level, and the cold takes it back"
        lede="A few impurity atoms in a million change the carrier density by a factor of a million. That is doping, and it is how every semiconductor device is made."
      >
        <Split>
        <Prose>
          <p>
            Replace a silicon atom with phosphorus, which has one more
            electron. The spare electron is bound to the phosphorus ion like
            a hydrogen atom in a medium of permittivity 11.9 with mass m*,
            so its binding is tiny: 45 meV. Phosphorus is a <b>donor</b>, and
            its level E<sub>d</sub> sits 45 meV below E<sub>c</sub>. Boron, with one
            electron fewer, is an <b>acceptor</b> that takes an electron from
            the valence band and leaves a hole.
          </p>
          <p>
            At room temperature 45 meV is under 2 kT, so nearly every donor
            gives up its electron. With N<sub>d</sub> donors per cm³, n ≈ N<sub>d</sub> and,
            by the mass action law, p = n<sub>i</sub>²/N<sub>d</sub>. The Fermi level moves
            up towards E<sub>c</sub>:
          </p>
          <MathText value="E_c - E_F \;=\; kT \ln\frac{N_c}{n}." display />
          <p>
            The full answer comes from <b>charge neutrality</b>: holes plus
            ionised donors equal electrons plus ionised acceptors. Each
            ionised fraction depends on E<sub>F</sub>, so one equation fixes E<sub>F</sub>.{' '}
            Fig. 4 solves it at every temperature.
          </p>
          <p>
            <b>Freeze-out.</b> Cool the crystal and kT shrinks below the
            donor binding. The electrons fall back onto their donors and the
            carrier density collapses. At 4 K the 45 meV binding is 131 kT,
            and essentially no carriers remain. At high temperature the
            opposite happens: thermal carriers across the gap outnumber the
            donors and the crystal turns intrinsic again.
          </p>
        </Prose>

        <Figure
          id="fermi"
          label="The Fermi level of doped silicon"
          caption="Silicon with phosphorus donors, from 20 K to 600 K. Ev is the axis at 0; the solid grey line is Ec, falling slowly as the gap shrinks. Dotted: the intrinsic level Ei. Accent: the Fermi level. Cold, EF sits just below Ec, between the donor level and the band, and most donors hold their electrons. Warm, all donors are ionised and EF slides down towards Ei. With 10¹⁶ donors: 36.4% ionised at 77 K, Ec − EF = 0.205 eV and n = 9.96 × 10¹⁵ at 300 K."
        >
          <BtFermi />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Silicon with 10¹⁶ phosphorus atoms per cm³"
          question="At 300 K, find n, p and the position of EF."
          steps={[
            { do: 'n ≈ Nd = 10¹⁶ per cm³ (the full solution gives 9.96 × 10¹⁵, 99.6% ionised).', why: '45 meV is under 2kT, so almost every donor is ionised.' },
            { do: 'p = ni²/n = (8.14 × 10⁹)² / 10¹⁶ = 6.6 × 10³ per cm³.', why: 'The mass action law np = ni² still holds.' },
            { do: 'Ec − EF = kT ln(Nc/n) = 0.02585 × ln(2.82 × 10³) = 0.205 eV.', why: 'Nc = 2.82 × 10¹⁹ per cm³.' },
            { do: 'EF − Ei = kT ln(n/ni) = 0.362 eV.', why: 'The same shift measured from the intrinsic level.' },
          ]}
          answer={<p>About 10¹⁶ electrons and 6.6 × 10³ holes per cm³, a ratio of 10¹². The Fermi level sits 0.205 eV below the conduction band, 0.362 eV above Ei.</p>}
        />

        <Rail>
          <Takeaway>
            Donors set n; holes follow from p = n<sub>i</sub>²/n; E<sub>F</sub> sits
            kT ln(N<sub>c</sub>/n) below E<sub>c</sub>. Cold enough, the donors take their
            electrons back: freeze-out.
          </Takeaway>

          <RealWorld title="Why silicon qubits do not use dopant carriers">
            At the 10 to 100 mK of a dilution refrigerator, dopant electrons
            are frozen onto their donors. Silicon spin qubits therefore
            gather electrons with metal gates that pull the conduction band
            down locally (part 07), or use a single donor deliberately, as in
            phosphorus donor qubits.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Boron at 10¹⁶ per cm³ in silicon at 300 K: which carrier dominates, and where does EF sit relative to Ei?"
          answer="Holes, about 10¹⁶ per cm³ (98.8% of acceptors ionised in this model). EF sits 0.362 eV below Ei, the mirror image of the phosphorus case."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-junction') && (
      <Part
        id="part-junction"
        index={5}
        eyebrow="The p-n junction"
        title="Two dopings side by side"
        lede="Join p-type and n-type silicon and electrons and holes cross and annihilate near the join. What they leave behind is a region with a built-in field: the heart of diodes, photodiodes and transistors."
      >
        <Split>
        <Prose>
          <p>
            Before contact, E<sub>F</sub> sits near E<sub>v</sub> on the p side and near
            E<sub>c</sub> on the n side. In contact, electrons flow from n to p and
            holes from p to n until E<sub>F</sub> is the same everywhere. They leave
            behind fixed ionised dopants: negative acceptors on the p side,
            positive donors on the n side. This <b>depletion region</b> has
            almost no free carriers and a strong field.
          </p>
          <p>
            The bands bend by the <b>built-in potential</b>, the difference
            between the two Fermi levels before contact:
          </p>
          <MathText value="V_{bi} \;=\; \frac{kT}{e}\ln\frac{N_a N_d}{n_i^2}." display />
          <p>
            Gauss&apos;s law with a uniform charge on each side gives a
            depletion width
          </p>
          <MathText value="W \;=\; \sqrt{\frac{2\varepsilon (V_{bi} - V)}{e}\;\frac{N_a + N_d}{N_a N_d}}," display />
          <p>
            where V is the applied bias, positive for forward. The two sides
            carry equal and opposite charge, N<sub>a</sub>x<sub>p</sub> = N<sub>d</sub>x<sub>n</sub>, so the
            depletion region reaches furthest into the lightly doped side.
            Reverse bias widens it and raises the field. That is how a
            photodiode is used: a photon absorbed in the depletion region
            makes an electron-hole pair, and the field sweeps them out as
            current.
          </p>
        </Prose>

        <Figure
          id="junction"
          label="A p-n junction"
          caption="Silicon at 300 K with 10¹⁷ acceptors per cm³ on the left and 10¹⁶ donors on the right; the shaded band is the depletion region. Accent: Ec; grey: Ev; dashed: the Fermi levels far from the junction. With no bias they are one line, and the bands bend by Vbi = 0.785 V over 0.337 µm. Reverse 2 V: bending 2.785 V over 0.635 µm. Forward 0.5 V: bending 0.285 V over 0.203 µm, and the two Fermi levels split by the bias."
        >
          <BtJunction />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A one-sided silicon junction"
          question="Na = 10¹⁷ and Nd = 10¹⁶ per cm³ at 300 K, no bias. Find Vbi, W, how it splits, and the peak field."
          steps={[
            { do: 'Vbi = 0.02585 × ln(10³³ / (8.14 × 10⁹)²) = 0.785 V.', why: 'ni² = 6.62 × 10¹⁹ per cm⁶.' },
            { do: 'W = √(2 × 11.9 ε0 × 0.785 / e × 1.1 × 10⁻²² m³) = 0.337 µm.', why: '(Na + Nd)/(NaNd) = 1.1 × 10⁻¹⁶ cm³ = 1.1 × 10⁻²² m³.' },
            { do: 'xn = W Na/(Na + Nd) = 0.306 µm; xp = 0.031 µm.', why: 'Ten times the doping means a tenth of the width.' },
            { do: 'Peak field = e Nd xn / ε = 46.6 kV/cm.', why: 'The field is largest at the junction itself.' },
          ]}
          answer={<p>V<sub>bi</sub> = 0.785 V, W = 0.337 µm with 0.306 µm on the n side, and a peak field of 46.6 kV/cm. A reverse bias of 2 V widens W to 0.635 µm and raises the field to 87.7 kV/cm.</p>}
        />

        <Rail>
          <Takeaway>
            A junction bends the bands by V<sub>bi</sub> = (kT/e) ln(N<sub>a</sub>N<sub>d</sub>/n<sub>i</sub>²) over
            a depletion width that grows as √(V<sub>bi</sub> − V) and lies in the
            lighter doped side.
          </Takeaway>

          <Trap
            claim="The built-in potential can be measured with a voltmeter across an unbiased diode."
            truth="No. With no bias EF is flat, so a voltmeter reads zero. The contact potentials at the metal leads cancel the built-in potential exactly."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Make the junction symmetric, both sides 10¹⁶ per cm³. Does Vbi go up or down, and how does the depletion region split?"
          answer="Down, to 0.725 V, because NaNd is ten times smaller. The width becomes 0.437 µm, split equally, 0.218 µm on each side."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-wells') && (
      <Part
        id="part-wells"
        index={6}
        eyebrow="Quantum wells"
        title="Heterostructures, band offsets and quantum wells"
        lede="Grow one semiconductor on another with almost the same lattice spacing and the band edges step at the interface. A thin layer between two steps is a box for electrons."
      >
        <Split>
        <Prose>
          <p>
            A <b>heterostructure</b> joins two different semiconductors.
            Gallium arsenide and aluminium gallium arsenide,
            Al<sub>x</sub>Ga<sub>1−x</sub>As, have nearly the same lattice spacing (GaAs and AlAs
            differ by about 0.14%), so one grows on the other almost without
            defects. The alloy has
            the larger gap, E<sub>g</sub> = 1.424 + 1.247x eV for x below 0.45.
          </p>
          <p>
            The gap difference is shared between the two band edges as
            <b> band offsets</b>. For GaAs and AlGaAs about 65% falls in the
            conduction band. At x = 0.3 the gaps differ by 0.374 eV, so the
            conduction band steps by 0.243 eV and the valence band by 0.131
            eV. The share is measured, not derived, and different
            experiments give 60 to 67%.
          </p>
          <p>
            Put a thin GaAs layer between AlGaAs barriers and the conduction
            band edge forms a <b>finite square well</b>, exactly the problem
            of <LessonLink id="one_dimensional_potentials" />, with the free
            mass replaced by m* = 0.067. Motion across the layer is
            quantised into levels E<sub>1</sub>, E<sub>2</sub> and so on; motion along it stays
            free. This is a <b>quantum well</b>. An infinite well of width L
            would put the first level at
          </p>
          <MathText value="E_1 \;=\; \frac{\pi^2\hbar^2}{2 m^* L^2}," display />
          <p>
            and the finite depth lowers every level, since the wavefunction
            leaks into the barriers.
          </p>
        </Prose>

        <Figure
          id="well"
          label="A GaAs quantum well"
          caption="The conduction band edge across an Al0.3Ga0.7As barrier, a GaAs well and another barrier. The well is 243.2 meV deep; accent lines are the bound levels for an electron of mass 0.067. At 10 nm there are three, at 32.5, 124.8 and 240.3 meV. At 20 nm there are five, the lowest at 10.5 meV. At 5 nm only two remain, the lowest raised to 82.2 meV."
        >
          <BtWell />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A 10 nm GaAs well"
          question="Estimate the lowest electron level of a 10 nm GaAs well, first as an infinite well, then with Al0.3Ga0.7As barriers."
          steps={[
            { do: 'Infinite: E1 = π² × 0.0381 / (0.067 × 10²) eV = 56.1 meV.', why: 'ħ²/2m = 0.0381 eV nm², divided by the mass ratio.' },
            { do: 'Finite: depth 0.65 × 1.247 × 0.3 = 243.2 meV.', why: 'The conduction band share of the gap difference.' },
            { do: 'Solving the finite well: E1 = 32.5 meV, E2 = 124.8 meV, E3 = 240.3 meV.', why: 'Each level is lower than the infinite well\'s because the electron spreads into the barriers.' },
          ]}
          answer={<p>About 56 meV for an infinite well; the real well gives 32.5 meV, with two more levels below the 243 meV barrier top.</p>}
        />

        <Rail>
          <Takeaway>
            Different gaps make band offsets. A thin small-gap layer between
            barriers is a finite well with levels set by its width, depth and
            effective mass.
          </Takeaway>

          <RealWorld title="Wells everywhere">
            Quantum wells are in every laser diode in a fibre link. Grown
            with one doped barrier, a GaAs/AlGaAs interface traps a sheet of
            electrons, the two-dimensional electron gas of part 07. How such
            layers are grown, one atomic layer at a time, is{' '}
            <LessonLink id="material_growth" />.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Halve the width of a deep quantum well. Roughly how does its lowest level change?"
          answer="It rises roughly fourfold, since E1 goes as 1/L² in a deep well. In a shallow well it rises less, because the wavefunction leaks further into the barriers: from 10 to 5 nm at x = 0.3 it goes from 32.5 to 82.2 meV, a factor of 2.5."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-devices') && (
      <Part
        id="part-devices"
        index={7}
        eyebrow="Devices"
        title="Semiconductors inside a quantum lab"
        lede="Three devices built from the ideas above sit in nearly every quantum lab: a transistor that amplifies at 4 K, a diode that counts single photons, and a dot that holds one electron."
      >
        <Split>
        <Prose>
          <p>
            <b>The HEMT amplifier.</b> Dope the AlGaAs barrier of a
            GaAs/AlGaAs heterostructure but not the GaAs. Electrons leave
            their donors, fall into the GaAs and gather in a thin sheet at
            the interface, a <b>two-dimensional electron gas</b>. They are
            separated from the ions that scatter them, so their mobility at
            low temperature is enormous, above 10⁷ cm²/(V s) in the best
            samples against about 8,500 in bulk GaAs at room temperature. A
            gate over the sheet turns it into a <b>high electron mobility
            transistor</b>. HEMT amplifiers at 4 K add only a few kelvin of
            noise and are the second stage of nearly every superconducting
            qubit readout (<LessonLink id="cryogenics_and_control" />).
          </p>
          <p>
            <b>Photodiodes, APDs and SPADs.</b> A photon is absorbed only if
            its energy exceeds the gap, so a detector stops at the
            <b> cutoff wavelength</b> λ<sub>c</sub> = hc/E<sub>g</sub>. Silicon stops at 1107 nm,
            which is why 1550 nm telecom photons need InGaAs. An
            <b> avalanche photodiode</b> reverse-biases a junction so hard
            that each photo-carrier gains enough energy to knock out more,
            multiplying the current. Biased beyond breakdown, one carrier
            starts a self-sustaining avalanche: a <b>single-photon avalanche
            diode</b>, or SPAD, which clicks for single photons, as in{' '}
            <LessonLink id="quantum_photodetection" />.
          </p>
          <p>
            <b>Gate-defined quantum dots.</b> In a Si/SiGe or GaAs
            heterostructure, metal gates on top push the band edge up or pull
            it down. Pulling it down in one spot under one gate makes a pocket
            a few tens of nanometres across that holds a few electrons, or
            one. Adding an electron costs a <b>charging energy</b> e²/C, which
            must be far larger than kT. The spin of that one electron is a
            silicon spin qubit (<LessonLink id="diamond_and_spin_qubits" />).
          </p>
        </Prose>

        <Figure
          id="detectors"
          label="Which detector sees which light"
          caption="Each bar runs up to its material's cutoff wavelength hc/Eg; longer wavelengths carry less than the gap and pass through. Gallium arsenide stops at 873 nm, silicon at 1107 nm, InGaAs at 1653 nm and germanium at 1879 nm. Dotted lines: 780 nm (rubidium atoms), 1310 nm and 1550 nm (fibre bands). Silicon covers 780 nm; only InGaAs and germanium reach the fibre bands."
        >
          <BtDetectors />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Why a quantum dot must be cold"
          question="A silicon dot is a disc of radius 50 nm in a medium of permittivity 11.9. Compare its charging energy with kT at 300 K and at 100 mK."
          steps={[
            { do: 'C = 8 ε r = 8 × 11.9 × 8.854 × 10⁻¹² × 50 × 10⁻⁹ F = 4.2 × 10⁻¹⁷ F.', why: 'The self-capacitance of a flat disc.' },
            { do: 'e²/C = e/C in electronvolts = 3.80 meV.', why: 'The energy to add one electron.' },
            { do: 'kT = 25.85 meV at 300 K, and 8.62 µeV at 100 mK.', why: 'The thermal energy that could add an electron by accident.' },
          ]}
          answer={<p>At room temperature kT is seven times the charging energy, so electrons hop on and off freely. At 100 mK the charging energy is 441 kT, and the dot holds a fixed number of electrons, one at a time.</p>}
        />

        <Rail>
          <Takeaway>
            Heterostructures give HEMTs and their 2D electron gas; gaps set
            detector cutoffs at hc/E<sub>g</sub>; gates plus cold make dots that hold
            single electrons.
          </Takeaway>

          <RealWorld title="Superconducting detectors">
            Beyond 1.7 µm, or when near-perfect efficiency is needed,
            semiconductor SPADs give way to superconducting nanowire
            detectors, which rely on a gap of a different kind.
            <LessonLink id="superconductivity" /> explains that gap.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A quantum network uses 1550 nm photons. Can a silicon SPAD detect them?"
          answer="No. A 1550 nm photon carries 1239.8/1550 = 0.80 eV, less than silicon's 1.12 eV gap, so it is not absorbed. InGaAs, with a 0.75 eV gap and a 1653 nm cutoff, can."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={8}
        eyebrow="The lesson on one page"
        title="What the lesson showed, and what each claim rests on"
        lede="Seven claims, each next to the number or figure that supports it."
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
            Band filling sorts solids; curvature gives the mass; the gap and
            the dopants set the carriers and E<sub>F</sub>; junctions and wells shape
            the bands in space; and the devices of a quantum lab are built
            from these pieces.
          </Takeaway>

          <SelfCheck
            question="Germanium is doped with 10¹⁵ donors per cm³. At 500 K, is it still clearly n-type?"
            answer="Barely. In this model n = 1.67 × 10¹⁶ and p = 1.57 × 10¹⁶ per cm³: germanium's intrinsic density at 500 K far exceeds the doping, so the crystal is nearly intrinsic again."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has three benches: carriers in silicon, germanium or gallium arsenide at any temperature and doping, a p-n junction under bias, and a GaAs quantum well whose width and barriers you set. The next lesson, <LessonLink id="correlated_systems_and_magnetism" />, turns from single electrons in bands to electrons that act together: magnetism, the Hall effect and correlated materials.</>}
        settled={[
          'Classify a solid from its band filling and its gap in units of kT.',
          'Read an effective mass from a band\'s curvature and explain holes.',
          'Compute Nc, Nv and ni for Si, Ge and GaAs.',
          'Find EF and the carrier densities of a doped crystal, and recognise freeze-out.',
          'Compute Vbi, W and the peak field of a p-n junction.',
          'Find the levels of a quantum well from its width and band offset.',
          'Say how HEMTs, APDs, SPADs and gate-defined dots use these ideas.',
        ]}
        deferred={[
          {
            k: 'Where bands come from',
            v: <>Bloch&apos;s theorem, the Kronig-Penney model and tight binding are derived in <LessonLink id="electrons_in_solids" />, with crystal structure and reciprocal space in <LessonLink id="crystal_structure" />. Measuring a band gap is a bench in <LessonLink id="experiments_showing_quantum" />.</>,
          },
          {
            k: 'Devices in context',
            v: <>Cryogenic amplifier chains are in <LessonLink id="cryogenics_and_control" />; single-photon detection in <LessonLink id="quantum_photodetection" />; spin qubits in silicon in <LessonLink id="diamond_and_spin_qubits" />; how wells and heterostructures are grown in <LessonLink id="material_growth" />.</>,
          },
          {
            k: 'Further reading',
            v: 'S. M. Sze and K. K. Ng, Physics of Semiconductor Devices, 3rd ed. (2007): physics and properties of semiconductors, the p-n junction, and the appendix of material properties. M. P. Marder, Condensed Matter Physics, 2nd ed. (2010): the sections on semiconductors and on heterostructures. C. Kittel, Introduction to Solid State Physics: the chapter on semiconductor crystals. Y. P. Varshni, Physica 34, 149 (1967), for the temperature dependence of the gap.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
