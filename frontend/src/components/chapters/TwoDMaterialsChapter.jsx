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
import TdLayers from './figures/TdLayers.jsx'
import TdLattice from './figures/TdLattice.jsx'
import TdBands from './figures/TdBands.jsx'
import TdCone from './figures/TdCone.jsx'
import TdDos from './figures/TdDos.jsx'
import TdBilayer from './figures/TdBilayer.jsx'
import TdMoire from './figures/TdMoire.jsx'
import TdTmd from './figures/TdTmd.jsx'
import TdExciton from './figures/TdExciton.jsx'
import './chapters.css'

/**
 * Two-Dimensional Materials, QTM 09 Introduction to Quantum Materials
 * (AICTE: 2D materials, graphene in single and few layers, transition metal
 * dichalcogenides).
 *
 * Follows Castro Neto, Guinea, Peres, Novoselov and Geim, Rev. Mod. Phys. 81,
 * 109 (2009) for the tight-binding bands, the cone and the density of states;
 * McCann and Koshino, Rep. Prog. Phys. 76, 056503 (2013) for the bilayer;
 * Bistritzer and MacDonald, PNAS 108, 12233 (2011) for the twist; Xiao, Liu,
 * Feng, Xu and Yao, PRL 108, 196802 (2012) for the TMD valleys; Katsnelson,
 * Graphene: Carbon in Two Dimensions; and Marder, Condensed Matter Physics.
 *
 *  - 01 why two dimensions, and the opacity πα.
 *  - 02 the honeycomb: two sublattices, the zone, K and K'.
 *  - 03 tight binding: the full π bands.
 *  - 04 the Dirac cone, its velocity and pseudospin.
 *  - 05 density of states and gating.
 *  - 06 opening a gap: a mass term, and bilayer graphene.
 *  - 07 twisted bilayers and the magic angle.
 *  - 08 TMDs: direct gaps, valleys and circular light.
 *  - 09 excitons and quantum emitters.
 *  - 10 the chapter on one page.
 *
 * Every number comes from lib/materials/twoD.js; the chapter test pins them.
 */

const FIGURES = ['layers', 'lattice', 'bands', 'cone', 'dos', 'bilayer', 'moire', 'tmd', 'exciton']

const RECORD = [
  { k: 'Assumes', v: <>Bands, filling and the Fermi level from <LessonLink id="band_theory" />, spin and the Pauli matrices from <LessonLink id="angular_momentum_and_spin" />. Part 07 points back to <LessonLink id="correlated_systems_and_magnetism" /> and <LessonLink id="superconductivity" />.</> },
  { k: 'Figures', v: '9, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Nine worked examples, a self check in every part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A single layer of carbon absorbs πα of visible light, a number set by the fine-structure constant alone.', rests: 'πα = 2.29%; five layers pass 89.1% (Fig. 1).' },
  { claim: 'Graphene is a triangular lattice with two atoms per cell, A and B, and a hexagonal zone whose corners K and K′ are not equivalent.', rests: 'a = 0.246 nm, cell 0.0524 nm², Γ to K 17.03 per nm (Fig. 2).' },
  { claim: 'Nearest-neighbour tight binding gives E = ±t|f(k)|: ±3t at Γ, ±t at M, and zero at K, where the two bands touch.', rests: 't = 2.7 eV: ±8.10 eV and ±2.70 eV (Fig. 3).' },
  { claim: 'Near K the bands are a cone, E = ±ħvq, with v = 3ta/2ħ for the bond length a.', rests: '8.74 × 10⁵ m/s from t = 2.7 eV; measured 1.0 × 10⁶ m/s. Within 2% of the exact band at 0.5 per nm (Fig. 4).' },
  { claim: 'The cone\'s density of states grows linearly from zero, so a gate moves the Fermi level as the square root of its voltage.', rests: '10.2 V on 300 nm of oxide puts EF at 0.100 eV; 1 × 10¹² per cm² needs 13.9 V (Fig. 5).' },
  { claim: 'A sublattice mass opens a gap 2Δ; in a bilayer, a voltage U between the layers opens Uγ1/√(γ1² + U²).', rests: 'U = 0.2 eV gives 178 meV; the unbiased bilayer mass is 0.034 m (Fig. 6).' },
  { claim: 'A small twist makes a moiré of period a/(2 sin(θ/2)); near α = 0.586 the lowest bands go flat.', rests: '1.10° with w = 110 meV: L = 12.8 nm, about 10,900 atoms a cell (Fig. 7).' },
  { claim: 'Monolayer TMDs have direct gaps at K and K′, spin-split valence bands, and absorb σ+ light in one valley and σ− in the other.', rests: 'MoS₂ 1.88 eV (659 nm), splitting 150 meV; WSe₂ 1.65 eV, 460 meV (Fig. 8).' },
  { claim: 'In two dimensions an exciton is bound four times as strongly as in three, before screening is counted.', rests: 'GaAs 4.74 meV against 18.97 meV; the TMD model gives 0.672 eV, against a few hundred meV measured (Fig. 9).' },
]

export default function TwoDMaterialsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('two_dimensional_materials', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="two_dimensional_materials"
        title="Two-Dimensional Materials"
        lede="A single sheet of carbon atoms, one atom thick, carries electrons that behave as if they had no mass. Stack two sheets and a gate can open a gap; twist them by about a degree and the electrons nearly stop moving and start to superconduct. Swap carbon for molybdenum and sulfur and the sheet glows, with two valleys that light of each handedness can address separately. This lesson builds all of it from one idea: electrons hopping on a honeycomb."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Explain how single layers are made and why πα of light identifies them.</li>
            <li>Describe the honeycomb lattice, its two sublattices and its zone.</li>
            <li>Derive graphene&apos;s π bands from tight binding and find where they touch.</li>
            <li>Get the Dirac velocity from t and say what pseudospin protects.</li>
            <li>Turn a gate voltage into a carrier density and a Fermi level.</li>
            <li>Open a gap with a sublattice mass or a biased bilayer, and estimate its size.</li>
            <li>Compute a moiré period and say why a magic angle gives flat bands.</li>
            <li>Explain valleys, spin-orbit splitting and circular dichroism in TMDs, and why their excitons are so strongly bound.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-why-2d') && (
      <Part
        id="part-why-2d"
        index={1}
        eyebrow="Why two dimensions"
        title="Peeling one layer off a crystal"
        lede="Some crystals are stacks of sheets held together weakly. Peel one sheet off and every atom in it is a surface atom."
      >
        <Split>
        <Prose>
          <p>
            Graphite is a stack of carbon sheets. Inside a sheet each carbon
            is bonded to three neighbours 0.142 nm away by strong covalent
            bonds. Between sheets, 0.335 nm apart, there is only the weak van
            der Waals attraction. A millimetre of graphite holds about three
            million sheets.
          </p>
          <p>
            In 2004 Novoselov, Geim and coworkers pressed adhesive tape onto
            graphite, peeled it off, and repeated the process until some flakes
            were one sheet thick. This is <b>mechanical exfoliation</b>. They
            found the single sheets, called <b>graphene</b>, on a silicon wafer
            with 300 nm of oxide, under an ordinary optical microscope.
          </p>
          <p>
            Why does a single layer matter? In a thick crystal the electrons
            move in three dimensions and most atoms are buried. In a single
            layer the electrons move only in the plane, and every atom is
            exposed. A gate voltage, a substrate or a neighbouring layer
            changes the whole material. Different layers can be stacked like
            building blocks into <b>van der Waals heterostructures</b>.
          </p>
          <p>
            One layer is also easy to count with light. A single graphene layer
            absorbs a fraction πα of visible light, where α ≈ 1/137 is the
            fine-structure constant. That is 2.29%, with no dependence on the
            colour or on any property of carbon. Each extra layer absorbs the
            same fraction of what reaches it, so N layers transmit
          </p>
          <MathText value="T_N = (1 - \pi\alpha)^N." display />
        </Prose>

        <Figure
          id="layers"
          label="Light through stacked layers"
          caption="The fraction of visible light transmitted by 0 to 6 graphene layers. Each layer takes away 2.29% of what reaches it, so the bars fall in nearly equal steps. Choose a number of layers: one layer passes 97.7%, five pass 89.1%. A measured transmission therefore counts the layers."
        >
          <TdLayers />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Five layers"
          question="How much light do five graphene layers absorb?"
          steps={[
            { do: 'T = (1 − 0.0229) to the power 5 = 0.891.', why: 'Each layer passes 97.7% of what reaches it.' },
            { do: 'Absorbed: 1 − 0.891 = 10.9%.', why: 'Light not transmitted is absorbed; reflection is tiny.' },
            { do: 'Compare 5 × 2.29% = 11.5%.', why: 'For thin stacks the absorption is close to N times πα.' },
          ]}
          answer={<p>Five layers absorb 10.9%. Up to a few layers, each layer adds about 2.3%, which is how flakes are counted under a microscope.</p>}
        />

        <Rail>
          <Takeaway>
            Weak bonds between layers let single sheets be peeled off. Each
            graphene layer absorbs πα = 2.29% of visible light.
          </Takeaway>

          <Trap
            claim="A sheet one atom thick is invisible."
            truth="It absorbs 2.3% of the light, which the eye can see against a clean background. On 300 nm of oxide, interference in the oxide raises the contrast further."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What fraction of light do three graphene layers transmit?"
          answer="(1 − 0.0229) cubed = 0.933, so 93.3%. They absorb 6.7%."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-honeycomb') && (
      <Part
        id="part-honeycomb"
        index={2}
        eyebrow="The honeycomb"
        title="Two atoms per cell, and a zone with two kinds of corner"
        lede="The honeycomb is not a lattice by itself. It is a triangular lattice with two atoms in every cell."
      >
        <Split>
        <Prose>
          <p>
            Look at Fig. 2. Every atom has three neighbours, but the atoms fall
            into two families. An atom of family <b>A</b> has its neighbours
            above it and to the lower left and lower right; an atom of family
            <b> B</b> has them the other way up. Shifting the sheet so that an
            A atom lands on a B atom does not reproduce it. The two families are
            the <b>sublattices</b> A and B.
          </p>
          <p>
            The repeating unit is therefore a cell containing one A and one B.
            The cells sit on a triangular lattice with primitive vectors
            a<sub>1</sub> and a<sub>2</sub>. Their length, the
            <b> lattice constant</b>, is √3 times the bond: 0.246 nm. One cell
            covers 0.0524 nm², so graphene holds 3.82 × 10<sup>15</sup> atoms
            per square centimetre.
          </p>
          <p>
            Each carbon has four outer electrons. Three form the strong bonds in
            the plane. The fourth sits in a p<sub>z</sub> orbital that points out
            of the plane. These p<sub>z</sub> electrons, one per atom and so two
            per cell, are the ones that conduct. Their bands are called the
            <b> π bands</b>.
          </p>
          <p>
            The wavevectors of a crystal live in its Brillouin zone (see{' '}
            <LessonLink id="band_theory" />). For graphene the zone is a hexagon.
            Its centre is <b>Γ</b>, the midpoint of an edge is <b>M</b>, and
            its corners are <b>K</b> and <b>K′</b>, alternating. Opposite
            corners of one kind are joined by a reciprocal lattice vector, so
            they are the same point; a K and a K′ are not. Graphene has two
            distinct corners, and they will become its two <b>valleys</b>.
          </p>
        </Prose>

        <Figure
          id="lattice"
          label="The honeycomb and its zone"
          caption="Real space: filled A sites, open B sites, the primitive vectors a1 and a2 and the cell they span (shaded), holding one atom of each kind. Brillouin zone: a hexagon with Γ at the centre, K and K′ on alternate corners and M at an edge midpoint. The line Γ to K to M to Γ is the path along which the next figures draw the bands."
        >
          <TdLattice />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How far is K from Γ?"
          question="Find the lattice constant and the distance from Γ to K, given the bond length 0.142 nm."
          steps={[
            { do: 'a = √3 × 0.142 nm = 0.246 nm.', why: 'Two bonds at 120° span one lattice vector.' },
            { do: 'Γ to K = 4π/(3a) = 4π/(3 × 0.246 nm).', why: 'The corner of a hexagonal zone sits at 4π/(3a).' },
            { do: 'That is 17.03 per nm. Γ to M is 2π/(√3 a) = 14.75 per nm.', why: 'M is the edge midpoint, closer than the corner.' },
          ]}
          answer={<p>a = 0.246 nm and Γ to K = 17.03 per nm. These set the scale of every band plot that follows.</p>}
        />

        <Rail>
          <Takeaway>
            Two atoms per cell, A and B. One p<sub>z</sub> electron per atom
            conducts. The zone is a hexagon with two inequivalent corners, K
            and K′.
          </Takeaway>

          <Trap
            claim="All six corners of the hexagonal zone are the same point."
            truth="Only alternate corners are joined by reciprocal lattice vectors. There are three copies of K and three of K′, and K and K′ are different points."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="How many pz electrons does one cell hold, and how many electrons does one band hold per cell?"
          answer="Two electrons per cell, one from each atom. A band holds one state per cell for each spin, so two electrons, and the two pz electrons fill exactly one of the two π bands."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-tight-binding') && (
      <Part
        id="part-tight-binding"
        index={3}
        eyebrow="Tight binding"
        title="Electrons hopping on a honeycomb"
        lede="Put one orbital on every atom, let an electron hop to a neighbour with amplitude t, and the bands follow from a two-by-two matrix."
      >
        <Split>
        <Prose>
          <p>
            In the <b>tight-binding</b> model an electron sits in a
            p<sub>z</sub> orbital and hops to a neighbouring atom. The hopping
            energy is t ≈ 2.7 eV. Every hop goes from A to B or from B to A,
            because all three neighbours of an A atom are B atoms.
          </p>
          <p>
            A Bloch state has one amplitude on the A atom of each cell and one
            on the B atom, each changing by a phase from cell to cell. For a
            wavevector k the problem becomes a two-by-two matrix acting on the
            pair (A, B):
          </p>
          <MathText value="H(\mathbf{k}) = \begin{pmatrix} 0 & -t\,f(\mathbf{k}) \\ -t\,f^{*}(\mathbf{k}) & 0 \end{pmatrix},\qquad f(\mathbf{k}) = 1 + e^{i\mathbf{k}\cdot\mathbf{a}_1} + e^{i\mathbf{k}\cdot\mathbf{a}_2}." display />
          <p>
            The function f adds the three phases from the three neighbours. The
            eigenvalues are E = ±t|f(k)|: one band above zero, one below,
            mirror images. Fig. 3 draws them along the path from Γ to K to M.
          </p>
          <p>
            At Γ all three phases are 1, so |f| = 3 and E = ±3t = ±8.10 eV. At
            M, |f| = 1 and E = ±t = ±2.70 eV. At K the three phases are three
            cube roots of 1 and add to zero, so E = 0: <b>the two bands
            touch</b>.
          </p>
          <p>
            The two p<sub>z</sub> electrons per cell fill the lower band
            exactly. The Fermi level is therefore at E = 0, right where the
            bands touch, at the points K and K′. Graphene has no gap, but it
            has almost no states at the Fermi level either. It is called a
            <b> semimetal</b>, or a zero-gap semiconductor.
          </p>
        </Prose>

        <Figure
          id="bands"
          label="The π bands"
          caption="The two π bands of graphene along Γ to K to M to Γ, from nearest-neighbour tight binding. The upper band (blue) and lower band (dark) touch at K. Move t: the band edges at Γ stay at ±3t and the values at M at ±t. Move the mass Δ: a gap of 2Δ opens at K, which part 06 explains."
        >
          <TdBands />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Why f vanishes at K"
          question="At K = (4π/3a, 0), with a1 = a(1, 0) and a2 = a(1/2, √3/2), show that f(K) = 0."
          steps={[
            { do: 'K · a1 = 4π/3 and K · a2 = 2π/3.', why: 'Dot products of the vectors given.' },
            { do: 'f = 1 + exp(i4π/3) + exp(i2π/3) = 1 + (−1/2 − i√3/2) + (−1/2 + i√3/2).', why: 'Each exponential is a point on the unit circle.' },
            { do: 'The real parts give 1 − 1/2 − 1/2 = 0 and the imaginary parts cancel.', why: 'Three unit arrows 120° apart add to nothing.' },
          ]}
          answer={<p>f(K) = 0, so both eigenvalues are zero and the bands meet. The same happens at K′, with the phases going round the other way.</p>}
        />

        <Rail>
          <Takeaway>
            E = ±t|f(k)|. The bands reach ±3t at Γ, pass ±t at M, and touch at
            K and K′, where the Fermi level sits.
          </Takeaway>

          <Trap
            claim="Graphene's bands touch at the Fermi level, so it is an ordinary metal."
            truth="A metal has many states at its Fermi level. Graphene has none exactly at E = 0, and the number grows only linearly away from it (part 05). It is a semimetal, and a gate can change its carrier density enormously."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="With t = 3.0 eV instead of 2.7 eV, what are the band energies at Γ and at M?"
          answer="±3t = ±9.0 eV at Γ and ±t = ±3.0 eV at M. The touching point at K stays at zero, whatever t is."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-dirac') && (
      <Part
        id="part-dirac"
        index={4}
        eyebrow="The Dirac cone"
        title="Electrons that move like light"
        lede="Close to K the bands are straight lines in every direction: a cone. Electrons on it have one speed, whatever their energy."
      >
        <Split>
        <Prose>
          <p>
            Write a wavevector near K as K + q, with q small. Expanding f to
            first order in q gives |f| = (3a/2)q, where a here is the bond
            length 0.142 nm. The energy is then
          </p>
          <MathText value="E = \pm \hbar v q,\qquad v = \frac{3ta}{2\hbar}." display />
          <p>
            E is proportional to q, as for light, and unlike the
            E = ħ²q²/2m of an ordinary electron. There is no curvature and
            therefore no mass. The slope v is the same at every energy. With
            t = 2.7 eV, ħv = 0.575 eV nm and v = 8.74 × 10<sup>5</sup> m/s.
            Measurements give about 1.0 × 10<sup>6</sup> m/s, about 1/300 of
            the speed of light. The difference comes from the repulsion between
            electrons, which the simple model leaves out; t = 3.09 eV would
            reproduce the measured value.
          </p>
          <p>
            Near K the two-by-two matrix becomes
            H = ħv(σ<sub>x</sub>q<sub>x</sub> + σ<sub>y</sub>q<sub>y</sub>),
            where σ<sub>x</sub> and σ<sub>y</sub> are Pauli matrices (see{' '}
            <LessonLink id="angular_momentum_and_spin" />). This is the Dirac
            equation for a massless particle in two dimensions, which is why
            K and K′ are called <b>Dirac points</b>.
          </p>
          <p>
            Here the Pauli matrices do not act on spin. They act on the pair
            (A, B), so the two components describe how the electron is shared
            between the sublattices. This is called <b>pseudospin</b>. On the
            upper cone the pseudospin points along q. To scatter straight back,
            from q to −q, the pseudospin would have to reverse, and a smooth
            potential cannot do that. So an electron hitting a barrier head on
            passes through it completely, however high the barrier is. This is
            <b> Klein tunnelling</b>. It means gates alone cannot trap electrons
            in graphene; a quantum dot needs a gap (part 06).
          </p>
        </Prose>

        <Figure
          id="cone"
          label="The cone up close"
          caption="Energy against distance q from K. The dashed line is the cone, ħvq with v from t = 2.7 eV. The blue curve is the exact band heading towards Γ, the dark curve heading towards M. Choose q: at 0.5 per nm the three agree within 2%; at 1 per nm the exact band is 0.594 eV towards Γ and 0.553 eV towards M, against 0.575 eV for the cone. The direction dependence further out is called trigonal warping."
        >
          <TdCone />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How good is the cone?"
          question="Compare the cone with the exact band at q = 0.5 per nm from K."
          steps={[
            { do: 'Cone: ħvq = 0.575 eV nm × 0.5 per nm = 0.288 eV.', why: 'ħv = 3ta/2 = 3 × 2.7 × 0.142 / 2 eV nm.' },
            { do: 'Exact: 0.292 eV towards Γ and 0.282 eV towards M.', why: 'From t|f(K + q)| in the two directions.' },
            { do: 'Both within 2% of the cone.', why: 'Corrections grow like q², so they are small near K.' },
          ]}
          answer={<p>For energies below about 0.3 eV, which covers everything a gate can reach, the cone is an excellent description.</p>}
        />

        <Rail>
          <Takeaway>
            Near K and K′, E = ±ħvq with v ≈ 1 × 10<sup>6</sup> m/s: massless
            electrons whose sublattice pseudospin is tied to their direction.
          </Takeaway>

          <RealWorld title="Relativity in a pencil">
            Graphene lets experiments test the physics of massless Dirac
            particles at a speed 300 times below light. Its cones carry a Berry
            phase of π, which shows up as a quantum Hall effect at half-integer
            filling; <LessonLink id="topological_matter" /> explains the Berry
            phase.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="On the cone, how does the electron's speed at q = 0.1 per nm compare with its speed at q = 1 per nm?"
          answer="They are the same. The speed is the slope dE/d(ħq) = v, and on a straight cone the slope does not change with q."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-dos') && (
      <Part
        id="part-dos"
        index={5}
        eyebrow="Density of states"
        title="Few states near zero, and a gate that fills them"
        lede="The cone has no states at its tip and more the further out you go. That is what makes graphene's carrier density tunable."
      >
        <Split>
        <Prose>
          <p>
            Count the states with energy below E on the upper cone. They fill a
            disc of radius q = E/ħv around K. A disc of area πq² in the plane of
            wavevectors holds πq²/(2π)² states per unit area of sheet. Two
            spins and two valleys multiply this by four, so the electron density
            is
          </p>
          <MathText value="n = \frac{E_F^{2}}{\pi(\hbar v)^{2}},\qquad g(E) = \frac{dn}{dE} = \frac{2|E|}{\pi(\hbar v)^{2}}." display />
          <p>
            The <b>density of states</b> g(E) is zero at the Dirac point and
            grows in proportion to |E|. An ordinary two-dimensional electron
            gas, with E = ħ²q²/2m, has a constant density of states instead.
            Fig. 5 shows the full tight-binding result: linear near zero,
            peaks at ±t where the bands are flat at M (the
            <b> van Hove points</b>), and edges at ±3t.
          </p>
          <p>
            A <b>gate</b> sets the Fermi level. Graphene on 300 nm of silicon
            dioxide over doped silicon forms a capacitor. A voltage V puts a
            charge density CV on it, so n = CV/e. With ε<sub>r</sub> = 3.9 this
            is 7.18 × 10<sup>10</sup> carriers per cm² per volt. Positive V adds
            electrons; negative V removes them, leaving holes in the lower cone.
            The same sheet is n-type or p-type on demand.
          </p>
          <p>
            The rest of this part uses the measured velocity
            1.0 × 10<sup>6</sup> m/s, so ħv = 0.658 eV nm.
          </p>
        </Prose>

        <Figure
          id="dos"
          label="Density of states and gating"
          caption="The tight-binding density of states per cell per spin (blue), from a sweep over the whole zone, and the straight-line cone result (dashed). Choose the whole band to see the peaks at ±2.7 eV and the edges at ±8.1 eV; choose near zero to see the linear rise. The slider sets the Fermi level: at 0.1 eV there are 0.73 × 10¹² carriers per cm², which takes 10.2 V on 300 nm of oxide."
        >
          <TdDos />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="A typical gated device"
          question="What Fermi level and gate voltage give n = 1 × 10¹² per cm² on 300 nm of oxide?"
          steps={[
            { do: 'n = 10¹² per cm² = 0.01 per nm².', why: '1 cm² = 10¹⁴ nm².' },
            { do: 'EF = ħv√(πn) = 0.658 eV nm × √(0.0314 per nm²) = 0.117 eV.', why: 'Invert n = EF²/π(ħv)².' },
            { do: 'V = n/(7.18 × 10¹⁰ per cm² per V) = 13.9 V.', why: 'The capacitor relation n = CV/e.' },
          ]}
          answer={<p>About 0.117 eV and 13.9 V. That is one extra electron for every 3,800 atoms, enough to change the conductance many times over.</p>}
        />

        <Rail>
          <Takeaway>
            g(E) ∝ |E|, zero at the Dirac point. A gate sets n = CV/e and the
            Fermi level EF = ħv√(πn).
          </Takeaway>

          <Trap
            claim="Doubling the gate voltage doubles the Fermi level."
            truth="It doubles the carrier density. Because the density of states grows with energy, EF rises only as the square root, by a factor 1.41."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Raising EF from 0.1 to 0.2 eV multiplies the carrier density by what, and how much gate voltage does it take?"
          answer="n ∝ EF², so by 4: from 0.73 to 2.94 × 10¹² per cm². The voltage goes from 10.2 V to 40.9 V."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-gaps') && (
      <Part
        id="part-gaps"
        index={6}
        eyebrow="Opening a gap"
        title="A mass from unequal sites, and a gate-tunable gap in two layers"
        lede="Devices need a gap to switch off and to trap electrons. Graphene has none, but two simple changes make one."
      >
        <Split>
        <Prose>
          <p>
            <b>A mass term.</b> Suppose the A sites have energy +Δ and the B
            sites −Δ. The matrix gains +Δ and −Δ on its diagonal, and the
            energies become
          </p>
          <MathText value="E = \pm\sqrt{\Delta^{2} + (\hbar v q)^{2}}." display />
          <p>
            A gap of 2Δ opens at K. Near the gap the band is curved, like a
            particle with mass, so Δ is called a <b>mass term</b>. Hexagonal
            boron nitride (<b>hBN</b>) is exactly this: the same honeycomb, with
            boron on one sublattice and nitrogen on the other. Their energies
            differ by several eV, and hBN is an insulator with a gap near 6 eV.
            Graphene laid on hBN with its lattice aligned feels a weak version
            of the same imbalance, and a gap of some tens of meV has been
            reported.
          </p>
          <p>
            <b>Bilayer graphene.</b> In the common Bernal stacking, half of the
            top layer&apos;s atoms sit directly above atoms of the bottom layer,
            and electrons hop between those pairs with energy γ<sub>1</sub>
            ≈ 0.39 eV. The bands near K split into a high pair at about ±γ
            <sub>1</sub> and a low pair that touch with a parabola,
            E ≈ (ħvq)²/γ<sub>1</sub>. So bilayer electrons do have a mass,
            m* = γ<sub>1</sub>/2v² = 0.034 m, where m is the free electron mass.
          </p>
          <p>
            Gates above and below the bilayer can make one layer&apos;s
            potential energy higher than the other&apos;s by U. Then a gap opens
            in the low pair, of size
          </p>
          <MathText value="E_g = \frac{U\gamma_1}{\sqrt{\gamma_1^{2} + U^{2}}}." display />
          <p>
            For small U the gap is about U. For large U it can never exceed
            γ<sub>1</sub>. The gap sits on a small ring around K, and the band
            edge has the shape of a Mexican hat.
          </p>
        </Prose>

        <Figure
          id="bilayer"
          label="One layer or two"
          caption="Bands near K, using v = 1.0 × 10⁶ m/s. Monolayer: a straight cone with no gap. Bilayer: a low pair (blue) touching as a parabola and a high pair (grey) near ±0.39 eV. Raise the bias U between the layers: the low pair separates, by 97 meV at U = 0.1 eV, 178 meV at 0.2 eV and 279 meV at 0.4 eV, never more than γ1."
        >
          <TdBilayer />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The gap at U = 0.2 eV"
          question="What gap does a bias U = 0.2 eV between the layers open, with γ1 = 0.39 eV?"
          steps={[
            { do: 'Uγ1 = 0.2 × 0.39 = 0.078 eV².', why: 'The numerator.' },
            { do: '√(0.39² + 0.2²) = √0.192 = 0.438 eV.', why: 'The denominator.' },
            { do: 'Eg = 0.078/0.438 = 0.178 eV.', why: 'Somewhat less than U, because the gap saturates at γ1.' },
          ]}
          answer={<p>178 meV, nearly seven times kT at room temperature, and set by the gates rather than by the material.</p>}
        />

        <Rail>
          <Takeaway>
            A sublattice imbalance Δ opens a gap 2Δ (hBN). In a bilayer, a
            voltage U between layers opens Uγ<sub>1</sub>/√(γ<sub>1</sub>² + U²).
          </Takeaway>

          <RealWorld title="Gates draw quantum dots">
            Because the bilayer gap is set by gates, gates can also draw a small
            island where the gap is closed and an electron is trapped. Such
            bilayer graphene quantum dots hold single electrons whose spin and
            valley are being studied as qubits. Encapsulation in hBN keeps the
            graphene flat and clean.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="If U is made very large, what does the bilayer gap approach?"
          answer="γ1 = 0.39 eV. Uγ1/√(γ1² + U²) tends to γ1 as U grows, so no gate can open a gap larger than the interlayer hopping."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-twist') && (
      <Part
        id="part-twist"
        index={7}
        eyebrow="Twisted bilayers"
        title="A small twist, a large pattern, and bands that go flat"
        lede="Turn one layer by about a degree and the two lattices make a moiré pattern tens of times larger than the atoms."
      >
        <Split>
        <Prose>
          <p>
            Lay one graphene sheet on another and turn it by a small angle θ.
            Where the atoms of the two layers line up, the pattern looks
            dense; where they fall between each other, it looks open. These
            regions repeat with the <b>moiré period</b>
          </p>
          <MathText value="L = \frac{a}{2\sin(\theta/2)}," display />
          <p>
            with a = 0.246 nm. At 5° L is 2.82 nm. At 1.10° it is 12.8 nm, and
            one moiré cell holds about 10,900 atoms.
          </p>
          <p>
            Electrons in the two layers each have their own Dirac cones. The
            twist turns one layer&apos;s zone relative to the other, so the two
            K points are a distance k<sub>θ</sub> = 2|K| sin(θ/2) apart.
            Electrons tunnel between layers with an energy w ≈ 110 meV. The
            <b> Bistritzer-MacDonald model</b> compares this tunnelling with
            the kinetic energy needed to cross between the cones, through the
            ratio
          </p>
          <MathText value="\alpha = \frac{w}{\hbar v k_\theta}." display />
          <p>
            At large angles α is small and the two layers behave almost
            independently. As θ shrinks, α grows. The model predicts that the
            velocity at the Dirac points falls to zero at α ≈ 0.586, and the
            two lowest bands become nearly flat. With w = 110 meV and the
            velocity of part 04, that happens at θ = 1.10°, the
            <b> magic angle</b>.
          </p>
          <p>
            In a flat band the kinetic energy is almost zero, so the repulsion
            between electrons dominates. In 2018 experiments on magic-angle
            bilayers found insulating states caused by this repulsion, the
            correlated insulators of <LessonLink id="correlated_systems_and_magnetism" />,
            and superconductivity next to them (<LessonLink id="superconductivity" />),
            all switched by a gate.
          </p>
        </Prose>

        <Figure
          id="moire"
          label="A moiré from a twist"
          caption="Two triangular lattices of graphene cells, one turned by +θ/2 (blue) and one by −θ/2 (dark). Where the dots coincide the pattern is dense; the dense spots repeat every L (the cyan bar). Choose 5°, 7° or 10°: L shrinks from 2.82 to 1.41 nm and α from 0.129 to 0.064. The magic angle, 1.10°, is too small to draw: there L is 12.8 nm."
        >
          <TdMoire />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The moiré cell at 1.1°"
          question="Find the moiré period and the number of atoms per moiré cell at θ = 1.1°."
          steps={[
            { do: 'sin(0.55°) = 0.0096, so L = 0.246/(2 × 0.0096) = 12.8 nm.', why: 'The moiré formula with a = 0.246 nm.' },
            { do: 'L/a = 52.1, so each layer has 52.1² ≈ 2,700 cells in a moiré cell.', why: 'The moiré cell is the same shape as the graphene cell, L/a times larger.' },
            { do: 'Atoms: 2 layers × 2 atoms × 2,700 ≈ 10,900.', why: 'Two atoms per cell, two layers.' },
          ]}
          answer={<p>About 12.8 nm and 10,900 atoms. A gate can add a few electrons per moiré cell, which is why a whole band can be filled or emptied with a gate.</p>}
        />

        <Rail>
          <Takeaway>
            L = a/(2 sin(θ/2)). When α = w/(ħvk<sub>θ</sub>) reaches about
            0.586, near 1.1°, the lowest bands go flat and interactions take
            over.
          </Takeaway>

          <Trap
            claim="The magic angle is an exact property of carbon."
            truth="It follows from the model's w and v, which are fitted numbers. With slightly different values it moves by a tenth of a degree, and real devices, which relax and strain, show the effects between about 1.0° and 1.2°."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Halving the twist from 2° to 1°: what happens to L and to the number of atoms per moiré cell?"
          answer="L doubles, from 7.05 to 14.09 nm, because for small angles L ≈ a/θ. The atom count goes as L², so it rises four times, from about 3,280 to 13,130."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-tmd') && (
      <Part
        id="part-tmd"
        index={8}
        eyebrow="Transition metal dichalcogenides"
        title="Semiconductors one layer thick, with two valleys"
        lede="Molybdenum disulfide and its relatives have the honeycomb's two valleys, but with a real gap, strong spin-orbit coupling and a bright glow."
      >
        <Split>
        <Prose>
          <p>
            A <b>transition metal dichalcogenide</b> (TMD), written MX₂, has a
            layer of transition metal atoms M (molybdenum, tungsten) between two
            layers of chalcogen atoms X (sulfur, selenium). Seen from above it
            is a honeycomb, with M on one sublattice and the pair of X atoms on
            the other. Like hBN, the two sublattices differ, so there is a gap.
            The examples here are MoS₂ and WSe₂.
          </p>
          <p>
            <b>Indirect to direct.</b> Bulk MoS₂ has an indirect gap of about
            1.29 eV: the lowest conduction state and the highest valence state
            are at different wavevectors, so absorbing or emitting light needs a
            phonon as well, and the crystal barely glows. In a single layer the
            gap becomes <b>direct</b>, at K and K′, near 1.88 eV. The monolayer
            emits red light, at 659 nm, far brighter than the bulk.
          </p>
          <p>
            <b>Spin and valley.</b> Molybdenum and tungsten are heavy, so
            spin-orbit coupling is strong. A monolayer has no centre of
            inversion, and the coupling splits the valence band at K into two,
            by about 150 meV in MoS₂ and 460 meV in WSe₂. At K′ the order of the
            two spins is reversed, because K′ is the time-reversed copy of K.
            The spin of a hole at the top of the valence band is therefore
            locked to its valley.
          </p>
          <p>
            <b>Light picks a valley.</b> Circularly polarised light carries
            angular momentum. In a monolayer TMD, right-circular light (σ+) is
            absorbed only at K and left-circular light (σ−) only at K′. This is
            <b> valley-selective circular dichroism</b>. Light can therefore
            write information into the valley index, and the handedness of the
            light emitted reads it back. Using the valley to carry information
            is called <b>valleytronics</b>.
          </p>
        </Prose>

        <Figure
          id="tmd"
          label="Valleys, spin and light"
          caption="Band edges of a monolayer TMD at K and K′, with curvature drawn for shape only. The conduction band (blue) sits the optical gap above the valence band top. The valence band is split by spin-orbit coupling (the dashed lower branch), with the spins in opposite order in the two valleys. Choose σ+ or σ−: the cyan arrow shows which valley absorbs. Choose WSe₂ to see a larger splitting and a smaller gap."
        >
          <TdTmd />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Colour and spin locking"
          question="What wavelength does monolayer MoS₂ emit at 1.88 eV, and how does WSe₂'s valence splitting compare with kT at room temperature?"
          steps={[
            { do: 'λ = 1239.8 eV nm / 1.88 eV = 659 nm.', why: 'λ = hc/E.' },
            { do: 'kT at 300 K = 0.0259 eV.', why: 'Boltzmann constant times temperature.' },
            { do: '0.46/0.0259 = 17.8.', why: 'The splitting is many times the thermal energy.' },
          ]}
          answer={<p>Red light at 659 nm. In WSe₂ the splitting is 17.8 kT, so heat almost never flips a hole into the other spin branch; spin and valley stay locked together.</p>}
        />

        <Rail>
          <Takeaway>
            Monolayer TMDs: direct gap at K and K′, valence bands split by spin
            with opposite order in the two valleys, σ+ light at K and σ− at K′.
          </Takeaway>

          <Trap
            claim="Thinning a flake down to one layer must make it a weaker light source."
            truth="The opposite. Thinning MoS₂ to one layer changes the gap from indirect to direct, and the monolayer glows far brighter than thicker flakes."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="In the figure's convention, σ− light on monolayer MoS₂ creates holes in which valley, and with which spin?"
          answer="In K′. The top valence branch at K′ is spin down, so the holes have spin down."
        />
      </Part>
      )}

      {/* 09 */}
      {show('part-excitons') && (
      <Part
        id="part-excitons"
        index={9}
        eyebrow="Excitons and emitters"
        title="Electron and hole bound like hydrogen, squashed flat"
        lede="An absorbed photon makes an electron and a hole. In a thin layer they stay bound to each other, strongly enough to survive room temperature."
      >
        <Split>
        <Prose>
          <p>
            When light lifts an electron across the gap it leaves a
            <b> hole</b>, a missing electron with positive charge. The two
            attract and can form a bound pair, an <b>exciton</b>. It is a small
            hydrogen atom inside the crystal. The hydrogen formulas apply with
            two changes: the electron mass becomes the reduced mass μ of the
            electron and hole, and the Coulomb force is weakened by the
            dielectric constant ε. The binding energy and radius become
          </p>
          <MathText value="R = 13.6\ \text{eV}\times\frac{\mu}{\varepsilon^{2}},\qquad a_X = 0.0529\ \text{nm}\times\frac{\varepsilon}{\mu}." display />
          <p>
            In three dimensions the levels lie R/n² below the band edge. In a
            perfectly flat layer the same Coulomb attraction gives levels
            R/(n − ½)². The ground state, n = 1, is bound by <b>4R</b>, four
            times as strongly, and is half the size. Confinement squeezes the
            pair together.
          </p>
          <p>
            Bulk GaAs has μ = 0.058 and ε = 12.9, so R = 4.74 meV: below kT at
            room temperature, and its excitons fall apart. A monolayer TMD has
            heavier carriers and, surrounded by hBN, weaker screening. The
            flat-layer formula with μ = 0.25 and ε = 4.5 gives 0.672 eV.
          </p>
          <p>
            Measured binding energies are a few hundred meV, smaller than this.
            The reason is screening. Inside the layer the material screens
            strongly, but the field lines between a distant electron and hole
            run mostly through the surroundings. So the effective ε depends on
            the distance, and the series is not exactly hydrogen-like. Even so,
            a few hundred meV is ten times kT at room temperature: excitons in
            monolayer TMDs survive and control how the material absorbs and
            emits light.
          </p>
        </Prose>

        <Figure
          id="exciton"
          label="Exciton levels in 3D and 2D"
          caption="Bound levels below the band edge in units of R = 13.6 eV × μ/ε². Left, three dimensions: R/n². Right, a flat layer: R/(n − ½)², with the ground state (blue) at 4R. Choose a material: GaAs gives R = 4.74 meV and a flat-layer binding of 18.97 meV; a TMD in hBN gives 0.168 eV and 0.672 eV, which overestimates the measured value because screening in a thin layer is weaker at long range."
        >
          <TdExciton />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Excitons in GaAs, bulk and flat"
          question="With μ = 0.058 and ε = 12.9, find R, the exciton radius, and the binding if the same exciton were perfectly two-dimensional."
          steps={[
            { do: 'R = 13.6 eV × 0.058 / 12.9² = 4.74 meV.', why: 'The hydrogen Rydberg, rescaled.' },
            { do: 'a = 0.0529 nm × 12.9 / 0.058 = 11.8 nm.', why: 'Much larger than the lattice spacing, so the model is safe.' },
            { do: 'Flat: 4R = 18.97 meV, radius 5.9 nm.', why: 'The 2D ground state is bound four times as strongly and is half as big.' },
          ]}
          answer={<p>4.74 meV in bulk, 18.97 meV flat. Thin GaAs quantum wells do show exciton binding between these two values.</p>}
        />

        <Rail>
          <Takeaway>
            An exciton is hydrogen with mass μ and charge screened by ε. In 2D
            its binding is 4R before screening corrections; in monolayer TMDs it
            is hundreds of meV.
          </Takeaway>

          <RealWorld title="Single photons from flat crystals">
            A local defect or strain in WSe₂ can trap one exciton and emit one
            photon at a time, at cryogenic temperatures. Defects in hBN do the
            same at room temperature. Both are studied as single-photon sources
            for quantum communication, and the layers can be placed on
            waveguides and cavities.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="If the surroundings change so that ε doubles, what happens to the exciton binding energy in the hydrogen model?"
          answer="It falls by a factor of 4, because R ∝ 1/ε². This is why the same monolayer has a smaller exciton binding when encapsulated in hBN than when suspended in vacuum."
        />
      </Part>
      )}

      {/* 10 */}
      {show('part-recap') && (
      <Part
        id="part-recap"
        index={10}
        eyebrow="The chapter on one page"
        title="What the chapter showed, and what each claim rests on"
        lede="Nine claims, each next to the number or figure that supports it."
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
            One model, electrons hopping between two sublattices, explains
            graphene&apos;s cones. Breaking the symmetry between the
            sublattices or the layers opens gaps, twisting flattens bands, and
            heavy atoms add spin to the valleys.
          </Takeaway>

          <SelfCheck
            question="Which change to graphene would turn its Dirac points into a gapped semiconductor: more layers, a twist, or different atoms on the two sublattices?"
            answer="Different atoms on the two sublattices, as in hBN and the TMDs. A Bernal bilayer still has no gap until a voltage is applied between the layers, and a twist alone keeps the Dirac points."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The lab below has four benches: the π bands of graphene with t and a mass term, its density of states and gating, the moiré period and the coupling α against the twist, and an exciton calculator in three and two dimensions. Next in the course is <LessonLink id="topological_matter" />, where the Berry phase hidden in graphene&apos;s cones becomes the main subject.</>}
        settled={[
          'Count graphene layers by their absorption of πα each.',
          'Describe the two sublattices and the points Γ, K, K′ and M.',
          'Derive E = ±t|f(k)| and find where the bands touch.',
          'Get the Dirac velocity from t and explain pseudospin and Klein tunnelling.',
          'Turn a gate voltage into a carrier density and a Fermi level.',
          'Open a gap with a mass term or a biased bilayer.',
          'Compute a moiré period and say what the magic angle is.',
          'Explain valleys, spin-orbit splitting, circular dichroism and strongly bound excitons in TMDs.',
        ]}
        deferred={[
          {
            k: 'Still to come in the course',
            v: <>The Berry phase, Chern numbers and edge states are in <LessonLink id="topological_matter" />. How graphene, hBN and TMD layers are grown, by chemical vapour deposition among other methods, is in <LessonLink id="material_growth" />.</>,
          },
          {
            k: 'See also',
            v: <>Lattices, reciprocal space and the Brillouin zone in general are in <LessonLink id="crystal_structure" />; tight binding in one dimension is in <LessonLink id="electrons_in_solids" />. Both belong to the Solid State Physics elective. Single-photon sources and how they are tested are in <LessonLink id="states_of_light" />.</>,
          },
          {
            k: 'Further reading',
            v: 'A. H. Castro Neto, F. Guinea, N. M. R. Peres, K. S. Novoselov and A. K. Geim, The electronic properties of graphene, Rev. Mod. Phys. 81, 109 (2009): the tight-binding bands, the Dirac cone and the density of states. M. I. Katsnelson, Graphene: Carbon in Two Dimensions: the chapters on the electronic structure and on Klein tunnelling. E. McCann and M. Koshino, The electronic properties of bilayer graphene, Rep. Prog. Phys. 76, 056503 (2013). R. Bistritzer and A. H. MacDonald, Moiré bands in twisted double-layer graphene, PNAS 108, 12233 (2011). D. Xiao, G.-B. Liu, W. Feng, X. Xu and W. Yao, Coupled spin and valley physics in monolayers of MoS₂ and other group-VI dichalcogenides, Phys. Rev. Lett. 108, 196802 (2012). M. P. Marder, Condensed Matter Physics, 2nd ed. (2010): the chapters on electrons in periodic potentials and on two-dimensional electron systems.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
