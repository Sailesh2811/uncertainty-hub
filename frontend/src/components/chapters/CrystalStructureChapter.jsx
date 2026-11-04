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
import CrOrder from './figures/CrOrder.jsx'
import CrBravais from './figures/CrBravais.jsx'
import CrCubic from './figures/CrCubic.jsx'
import CrWignerSeitz from './figures/CrWignerSeitz.jsx'
import CrMiller from './figures/CrMiller.jsx'
import CrBragg from './figures/CrBragg.jsx'
import CrEwald from './figures/CrEwald.jsx'
import CrZone from './figures/CrZone.jsx'
import './chapters.css'

/**
 * Crystal Structure, the first lesson of the Solid State Physics elective
 * (AICTE: "The solid phase: typical properties, crystalline and amorphous
 * structure; Crystal structure: Bravais lattices, unit cells, Wigner-Seitz
 * cell; Real and k-space: Brillouin zones").
 *
 * Follows Kittel, Introduction to Solid State Physics (crystal structure;
 * the reciprocal lattice), Ashcroft and Mermin (crystal lattices; the
 * reciprocal lattice; X-ray diffraction) and Marder.
 *
 *  - 01 what makes a solid: long-range order, and a model glass.
 *  - 02 lattice plus basis; the 5 lattices of the plane and the 14 of space.
 *  - 03 cubic unit cells: atoms per cell, neighbours, packing, density.
 *  - 04 the Wigner-Seitz cell.
 *  - 05 planes and Miller indices, and their spacing.
 *  - 06 X-ray diffraction and Bragg's law; missing lines.
 *  - 07 the reciprocal lattice, the Laue condition and the Ewald circle.
 *  - 08 Brillouin zones, and crystals in quantum technology.
 *  - 09 the chapter on one page.
 *
 * Conventions shared with the Phonons and Electrons in Solids lessons:
 * a_i · b_j = 2π δ_ij, Miller indices (hkl), Bragg's law 2d sin θ = nλ.
 * Every number comes from lib/solid/crystal.js; the chapter test pins them.
 */

const FIGURES = ['order', 'bravais', 'cubic', 'wigner', 'miller', 'bragg', 'ewald', 'zone']

const RECORD = [
  { k: 'Assumes', v: <>Vectors and the dot product from <LessonLink id="vectors_and_kets" />, waves and wavevectors from <LessonLink id="wave_equation" />, and the phase of a complex number from <LessonLink id="complex_numbers" />.</> },
  { k: 'Figures', v: '8, each computed from the numbers it shows' },
  { k: 'Practice', v: 'Eight worked examples, one self check per part' },
  { k: 'Ends with', v: 'A guided lab and a knowledge check' },
]

const RECAP = [
  { claim: 'A crystal has long-range order: knowing a few atoms fixes the position of every other. A glass keeps short-range order only.', rests: 'In the model glass with bond spread 0.05a, the 10th neighbour spreads by 0.16a and the 100th by 0.5a (Fig. 1).' },
  { claim: 'A crystal is a lattice plus a basis. There are 5 lattices in the plane and 14 in space.', rests: 'A centred square lattice is just a square lattice of side a/√2, so it adds nothing new (Fig. 2).' },
  { claim: 'Simple cubic, BCC and FCC cells hold 1, 2 and 4 atoms, with 6, 8 and 12 nearest neighbours.', rests: 'Corner atoms count 1/8 and face atoms 1/2. FCC packs 74.0% of space; copper comes out at 8.93 g/cm³ (Fig. 3).' },
  { claim: 'The Wigner-Seitz cell is every point closer to one lattice point than to any other. It is a primitive cell.', rests: 'Its area equals the primitive cell area for every lattice; the hexagonal one is a regular hexagon (Fig. 4).' },
  { claim: 'Miller indices (hkl) name a family of planes, and for a cubic crystal the spacing is a/√(h² + k² + l²).', rests: 'Copper, a = 3.615 Å: d₁₁₁ = 2.087 Å (Fig. 5).' },
  { claim: 'Planes reflect X-rays only at the Bragg angle, 2d sin θ = λ, and some families give no reflection at all.', rests: 'Copper (FCC) shows (111) at 43.32° first; (100) and (110) are missing. Silicon has no (200) line (Fig. 6).' },
  { claim: 'The reciprocal lattice has aᵢ · bⱼ = 2π δᵢⱼ, and a reflection happens when k + G has the length of k.', rests: 'With a = 3 Å and λ = 1.5406 Å the (1, 0) point meets the Ewald circle at 104.88°, which is Bragg at θ = 14.88° (Fig. 7).' },
  { claim: 'The first Brillouin zone is the Wigner-Seitz cell of the reciprocal lattice, and its area times the cell area is (2π)².', rests: 'Square lattice, a = 1: the zone is a square from −π to π with area 39.48 (Fig. 8).' },
]

export default function CrystalStructureChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('crystal_structure', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="crystal_structure"
        title="Crystal Structure"
        lede="Most solids are crystals: their atoms sit on a pattern that repeats in every direction. That one fact explains why X-rays bounce off them at sharp angles, why sound and heat travel through them the way they do, and why some conduct electricity and others do not. This lesson describes the pattern, measures it with X-rays, and builds the second space, k-space, where the next two lessons do their work."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Say what separates a crystal from a glass.</li>
            <li>Describe a crystal as a lattice plus a basis, and name the five lattices of the plane.</li>
            <li>Count the atoms in a cubic cell and find its packing fraction and density.</li>
            <li>Build a Wigner-Seitz cell from perpendicular bisectors.</li>
            <li>Turn plane intercepts into Miller indices and find the plane spacing.</li>
            <li>Predict where a cubic crystal reflects X-rays, and which reflections are missing.</li>
            <li>Construct the reciprocal lattice and the first Brillouin zone.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-solid') && (
      <Part
        id="part-solid"
        index={1}
        eyebrow="The solid phase"
        title="Order that reaches across the whole crystal"
        lede="A solid holds its shape. A crystal does more: its atoms repeat in a pattern, so knowing a few of them fixes all the rest."
      >
        <Split>
        <Prose>
          <p>
            A solid keeps its shape under small forces, unlike a liquid or a
            gas. Its atoms still vibrate, but each one stays near a fixed
            place. Solids are also usually dense, stiff and slow to let atoms
            move through them.
          </p>
          <p>
            A <b>crystal</b> is a solid whose atoms sit on a pattern that
            repeats in every direction. This is called <b>long-range
            order</b>: if you know where a few neighbouring atoms are, you
            can predict where an atom a million spacings away is. Metals,
            salt, silicon and diamond are crystals.
          </p>
          <p>
            An <b>amorphous</b> solid, such as window glass, has
            only <b>short-range order</b>. Each atom has about the right
            number of neighbours at about the right distance, but small
            errors add up, so far atoms are not where any repeating pattern
            would put them.
          </p>
          <p>
            Fig. 1 shows this in one dimension. Each bond has length a plus a
            small random error with spread σ. The error in the position of the
            n-th neighbour is the sum of n bond errors, so its spread grows
            as σ√n. The first neighbour stays sharp; the tenth is already
            blurred.
          </p>
        </Prose>

        <Figure
          id="order"
          label="Short-range and long-range order"
          caption="Each row is a chain of 13 atoms, with bonds of length a plus a random error of spread σ. The dashed lines mark distances a and 10a; the tenth atom of each row is cyan. Choose Crystal: every row lines up exactly. Choose a glass: the first neighbours still sit near a, but the tenth atoms scatter, by about σ√10."
        >
          <CrOrder />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="How fast order is lost"
          question="In the model glass the bond spread is σ = 0.05a. How far does the position of the 10th neighbour spread, and of the 100th?"
          steps={[
            { do: '10th: 0.05a × √10 = 0.158a.', why: 'Spreads of independent errors add in quadrature, so n of them give σ√n.' },
            { do: '100th: 0.05a × √100 = 0.5a.', why: 'The same rule.' },
            { do: 'At 0.5a the 100th neighbour could be almost anywhere between two lattice sites.', why: 'Compare the spread with the spacing a.' },
          ]}
          answer={<p>About 0.16a and 0.5a. Fig. 1 measures 0.166a for the 10th neighbour over 400 chains. By the 100th neighbour there is no order left to see.</p>}
        />

        <Rail>
          <Takeaway>
            A crystal has long-range order: its pattern repeats exactly. A
            glass has short-range order only, because small errors add up
            with distance.
          </Takeaway>

          <Trap
            claim="Glass is a very slow liquid, so old windows are thicker at the bottom."
            truth="At room temperature window glass flows far too slowly for any change to show in centuries. Uneven old panes come from how they were made. Glass is an amorphous solid."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A chain has bond spread σ = 0.1a. Roughly how far out does order last, if you call it lost when the spread reaches 0.5a?"
          answer="σ√n = 0.5a gives √n = 5, so n = 25. Beyond about 25 neighbours the positions are no longer predictable."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-bravais') && (
      <Part
        id="part-bravais"
        index={2}
        eyebrow="Lattice and basis"
        title="A pattern of points, and what sits on each point"
        lede="A crystal is described in two parts: where the repeating units are, and what each unit contains."
      >
        <Split>
        <Prose>
          <p>
            A <b>Bravais lattice</b> is an infinite set of points that looks
            exactly the same from every one of its points. In two dimensions
            every point is
          </p>
          <MathText value="\mathbf{R} = n_1 \mathbf{a}_1 + n_2 \mathbf{a}_2, \qquad n_1, n_2 \text{ whole numbers}" display />
          <p>
            The two vectors a<sub>1</sub> and a<sub>2</sub> are
            the <b>primitive vectors</b>. The parallelogram they span is
            a <b>primitive cell</b>: it holds exactly one lattice point, and
            copies of it fill the plane with no gaps or overlaps.
          </p>
          <p>
            The <b>basis</b> is the group of atoms attached to every lattice
            point. A crystal is a lattice plus a basis. Copper has a basis of
            one atom. Salt has two, a sodium and a chlorine. Silicon has two
            silicon atoms per lattice point.
          </p>
          <p>
            Symmetry limits how many different lattices exist. In the plane
            there are five, shown in Fig. 2. In space there are fourteen,
            grouped into seven crystal systems by the shape of their cell:
            triclinic, monoclinic, orthorhombic, tetragonal, trigonal,
            hexagonal and cubic. Each system may also have extra points at
            the centre of the cell or of its faces, which is where most of
            the fourteen come from.
          </p>
        </Prose>

        <Figure
          id="bravais"
          label="The five Bravais lattices of the plane"
          caption="Dots are lattice points; the shaded parallelogram is the primitive cell spanned by a1 and a2. Choose each lattice in turn and read its rule. For Centred rectangular, the dashed rectangle is the conventional cell: twice the area of the primitive cell, but it shows the right angles."
        >
          <CrBravais />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Why there is no centred square lattice"
          question="Put a point at every corner of a square grid of side a and one more at the centre of each square. Is this a new lattice?"
          steps={[
            { do: 'Take a1 = (a/2, a/2) and a2 = (a/2, −a/2): together they reach every corner and every centre.', why: 'A corner plus half a diagonal is a centre.' },
            { do: 'Their lengths are both a/√2 = 0.707a, and a1 · a2 = a²/4 − a²/4 = 0.', why: 'Equal and at right angles.' },
            { do: 'So the points form a square lattice of side a/√2, turned by 45°.', why: 'A square lattice needs nothing more.' },
          ]}
          answer={<p>No. It is the square lattice again, smaller and rotated. Centring adds a new lattice only when it gives a pattern no simpler cell can describe, which is why the count stops at five in the plane and fourteen in space.</p>}
        />

        <Rail>
          <Takeaway>
            Crystal = Bravais lattice + basis. The lattice is every
            n<sub>1</sub>a<sub>1</sub> + n<sub>2</sub>a<sub>2</sub>; a
            primitive cell holds one lattice point. There are 5 lattices in
            the plane and 14 in space.
          </Takeaway>

          <Trap
            claim="The honeycomb pattern of graphene is a Bravais lattice."
            truth="No. Neighbouring honeycomb points see their surroundings mirrored, so not every point looks the same. Graphene is a hexagonal lattice with a basis of two carbon atoms."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="A primitive cell of a 2D lattice has vectors a1 = (1, 0) and a2 = (0.5, 0.75). What is its area?"
          answer="The area is |a1x a2y − a1y a2x| = 1 × 0.75 − 0 = 0.75. This is the centred rectangular lattice of Fig. 2, whose conventional cell has area 1.5."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-cells') && (
      <Part
        id="part-cells"
        index={3}
        eyebrow="Unit cells"
        title="Counting atoms in a cube"
        lede="Cubic crystals are drawn in a conventional cube of side a, the lattice constant. A few counts tell you most of what matters."
      >
        <Split>
        <Prose>
          <p>
            The <b>lattice constant</b> a is the side of the conventional
            cubic cell. Three cubic lattices matter most. <b>Simple
            cubic</b> (SC) has a point at each corner. <b>Body-centred
            cubic</b> (BCC) adds one at the centre. <b>Face-centred
            cubic</b> (FCC) adds one at the centre of each face.
          </p>
          <p>
            An atom on a corner is shared by the 8 cubes that meet there, so
            it counts 1/8. An atom on a face is shared by 2 cubes and counts
            1/2. So SC holds 8 × 1/8 = 1 atom per cell, BCC holds 1 + 1 = 2,
            and FCC holds 1 + 6 × 1/2 = 4.
          </p>
          <p>
            The <b>coordination number</b> is how many nearest neighbours
            each atom has: 6 in SC, 8 in BCC, 12 in FCC. If the atoms are
            hard spheres that just touch, the <b>packing fraction</b> is the
            share of space they fill: 0.524, 0.680 and 0.740. FCC is the
            densest way to stack equal spheres, which is why many metals,
            such as copper, aluminium and gold, choose it.
          </p>
          <p>
            The <b>diamond</b> structure is FCC with a basis of two atoms,
            the second shifted a quarter of the way along the cube diagonal.
            It holds 8 atoms per cell, and each atom has only 4 neighbours,
            arranged as a tetrahedron. Silicon, germanium and diamond itself
            take this structure.
          </p>
        </Prose>

        <Figure
          id="cubic"
          label="Conventional cubic cells"
          caption="Every atom on or inside the cube is drawn; hollow atoms sit on corners or faces and are shared with neighbouring cubes, filled atoms are wholly inside. Choose FCC: 14 atoms are drawn, but only 4 belong to the cell. Choose Diamond: the bonds show each inside atom joined to 4 neighbours, and the packing falls to 0.340."
        >
          <CrCubic />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The density of copper"
          question="Copper is FCC with a = 3.615 Å and an atomic mass of 63.546 u (1 u = 1.6605 × 10⁻²⁷ kg). What is its density?"
          steps={[
            { do: 'Mass in one cell: 4 × 63.546 u = 4.221 × 10⁻²⁵ kg.', why: 'FCC holds 4 atoms per cell.' },
            { do: 'Volume of one cell: (3.615 × 10⁻¹⁰ m)³ = 4.724 × 10⁻²⁹ m³.', why: 'The cell is a cube of side a.' },
            { do: 'Density: 4.221 × 10⁻²⁵ / 4.724 × 10⁻²⁹ = 8935 kg/m³, or 8.93 g/cm³.', why: 'Mass over volume.' },
          ]}
          answer={<p>About 8.93 g/cm³, close to the handbook value for copper. The same count for silicon, 8 atoms of 28.0855 u in a cube of 5.431 Å, gives 2.33 g/cm³.</p>}
        />

        <Rail>
          <Takeaway>
            SC, BCC, FCC and diamond cells hold 1, 2, 4 and 8 atoms, with 6,
            8, 12 and 4 nearest neighbours. FCC packs 74.0% of space.
            Density = atoms per cell × atomic mass / a³.
          </Takeaway>

          <Trap
            claim="An FCC cube has 14 atoms, because 14 are drawn."
            truth="The 8 corner atoms each belong to 8 cubes and the 6 face atoms each to 2. Only 8 × 1/8 + 6 × 1/2 = 4 belong to one cell."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Iron is BCC with a = 2.8665 Å. How far apart are nearest neighbours?"
          answer="In BCC the nearest neighbours are the corner and the centre, half a cube diagonal apart: √3 a / 2 = 0.866 × 2.8665 = 2.48 Å."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-wigner-seitz') && (
      <Part
        id="part-wigner-seitz"
        index={4}
        eyebrow="The Wigner-Seitz cell"
        title="The region that belongs to one lattice point"
        lede="There are many ways to choose a primitive cell. One choice has the full symmetry of the lattice, and it returns in k-space."
      >
        <Split>
        <Prose>
          <p>
            The parallelogram spanned by a<sub>1</sub> and a<sub>2</sub> is
            one primitive cell, but a lopsided one: it does not share the
            symmetry of the lattice. The <b>Wigner-Seitz cell</b> fixes this.
            It is the set of all points closer to one chosen lattice point
            than to any other.
          </p>
          <p>
            To build it, draw a line from the chosen point to each nearby
            lattice point. Draw the <b>perpendicular bisector</b> of each
            line: the line at right angles through its midpoint. Every point
            on the near side of all the bisectors is in the cell.
          </p>
          <p>
            The result is a primitive cell: it holds one lattice point and
            tiles the plane. It is a rectangle for square and rectangular
            lattices and a hexagon for the others. For the hexagonal lattice
            it is a regular hexagon, which is why it looks like a
            honeycomb cell.
          </p>
          <p>
            In three dimensions the bisectors become planes. The
            Wigner-Seitz cell of BCC is a truncated octahedron with 14 faces,
            and that of FCC a rhombic dodecahedron with 12 faces.
          </p>
        </Prose>

        <Figure
          id="wigner"
          label="Building a Wigner-Seitz cell"
          caption="Thin grey lines join the centre to its neighbours; the dashed lines are their perpendicular bisectors. The shaded polygon is everything on the centre's side of every bisector. Choose Hexagonal: a regular hexagon of area 0.866, the same as the primitive cell. Choose Square: a square. Every lattice gives a cell with the primitive cell's area."
        >
          <CrWignerSeitz />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The hexagonal cell"
          question="A hexagonal lattice has a = 1. How far is each corner of its Wigner-Seitz cell from the centre, and what is the cell's area?"
          steps={[
            { do: 'The six nearest neighbours are at distance 1, 60° apart. Their bisectors sit at distance 1/2.', why: 'A bisector passes through the midpoint.' },
            { do: 'Two neighbouring bisectors meet at distance (1/2) / cos 30° = 1/√3 = 0.577.', why: 'The corner lies 30° off each bisector\'s normal.' },
            { do: 'Area of a regular hexagon with that corner distance: (3√3/2) × (1/3) = 0.866.', why: 'Six equilateral triangles of side 1/√3.' },
          ]}
          answer={<p>0.577 from the centre, and an area of 0.866, the same as the primitive parallelogram |a1 × a2| = √3/2.</p>}
        />

        <Rail>
          <Takeaway>
            The Wigner-Seitz cell is every point closer to one lattice point
            than to any other. It is built from perpendicular bisectors, has
            the area of a primitive cell, and keeps the lattice's symmetry.
          </Takeaway>
        </Rail>
        </Split>

        <SelfCheck
          question="A rectangular lattice has sides 1 and 1.5. What shape and size is its Wigner-Seitz cell?"
          answer="The nearest neighbours are at ±1 and ±1.5, so the bisectors sit at ±0.5 and ±0.75. The cell is a 1 × 1.5 rectangle centred on the point, with area 1.5."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-miller') && (
      <Part
        id="part-miller"
        index={5}
        eyebrow="Planes"
        title="Miller indices name a family of planes"
        lede="A crystal can be sliced into equally spaced planes in many directions. Three small whole numbers name each family."
      >
        <Split>
        <Prose>
          <p>
            A <b>lattice plane</b> is a plane that passes through at least
            three lattice points not on a line. Because the lattice repeats,
            each such plane belongs to a family of parallel planes, equally
            spaced, that together pass through every lattice point.
          </p>
          <p>
            The <b>Miller indices</b> (hkl) name the family. To find them,
            take one plane and read where it cuts the three axes, in units
            of a<sub>1</sub>, a<sub>2</sub>, a<sub>3</sub>. Take the
            reciprocals of the three intercepts, then multiply by the
            smallest number that makes them all whole. A plane parallel to
            an axis cuts it at infinity, so that index is 0.
          </p>
          <p>
            The <b>interplanar spacing</b> d<sub>hkl</sub> is the distance
            between neighbouring planes of the family. For a cubic crystal
          </p>
          <MathText value="d_{hkl} = \frac{a}{\sqrt{h^2 + k^2 + l^2}}" display />
          <p>
            Larger indices mean more tilted planes that are closer together
            and more thinly populated with atoms. Fig. 5 shows the same idea
            in the plane, with two indices (hk) on a square lattice.
          </p>
        </Prose>

        <Figure
          id="miller"
          label="A family of lattice lines"
          caption="A square lattice of spacing a = 1, cut by the (hk) family of lines. The cyan line is the one that cuts the axes at 1/h and 1/k. Choose (10): vertical lines 1 apart. Choose (11): diagonal lines 0.707 apart. Choose (21): steeper lines 0.447 apart. Every lattice point lies on one line of each family."
        >
          <CrMiller />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="From intercepts to indices"
          question="A plane cuts the cubic axes at 2a, 3a and never meets the third axis. What are its Miller indices? For copper, a = 3.615 Å, what is d₁₁₁?"
          steps={[
            { do: 'Intercepts in units of a: 2, 3, ∞.', why: 'Read where the plane meets each axis.' },
            { do: 'Reciprocals: 1/2, 1/3, 0. Multiply by 6: 3, 2, 0.', why: 'The smallest whole numbers with the same ratios.' },
            { do: 'd₁₁₁ = 3.615 / √3 = 2.087 Å.', why: 'h² + k² + l² = 3.' },
          ]}
          answer={<p>The plane belongs to the (320) family. Copper's (111) planes are 2.087 Å apart; these are its most densely packed planes.</p>}
        />

        <Rail>
          <Takeaway>
            Miller indices: take the axis intercepts, invert, clear
            fractions. In a cubic crystal d<sub>hkl</sub> = a / √(h² + k² + l²).
          </Takeaway>

          <Trap
            claim="The (200) planes are the (100) planes counted twice."
            truth="They are a different family: planes half as far apart, a/2 instead of a. In a diffraction pattern they give a separate line, which may or may not appear."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="For a cubic crystal with a = 4 Å, which is larger: d₁₁₀ or d₂₀₀?"
          answer="d₁₁₀ = 4/√2 = 2.83 Å and d₂₀₀ = 4/2 = 2 Å. The (110) planes are farther apart."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-bragg') && (
      <Part
        id="part-bragg"
        index={6}
        eyebrow="X-ray diffraction"
        title="Planes reflect only at one angle"
        lede="X-rays have wavelengths close to the spacing of atoms, so a crystal acts as a grating for them. This is how lattice constants are measured."
      >
        <Split>
        <Prose>
          <p>
            Shine X-rays of wavelength λ on a family of planes spaced d
            apart. Each plane reflects a small part of the beam. The waves
            from neighbouring planes travel different distances: the extra
            path is 2d sin θ, where θ is the angle between the beam and the
            planes. The reflections add up only when this extra path is a
            whole number of wavelengths. This is <b>Bragg&apos;s law</b>:
          </p>
          <MathText value="2d \sin\theta = n\lambda" display />
          <p>
            At any other angle the many weak reflections cancel. So a
            crystal sends X-rays out only at sharp angles, one set for each
            family of planes. A higher order n is usually treated as the
            family with indices multiplied by n, so we take n = 1.
          </p>
          <p>
            In a <b>powder</b> sample, tiny crystals point every way, so
            every family finds the right angle somewhere. A detector swept
            through the angle 2θ between the incoming and outgoing beams
            records one line per family. Labs usually use copper Kα X-rays,
            λ = 1.5406 Å.
          </p>
          <p>
            Some families give no line at all. When the cell holds more than
            one atom, the waves from different atoms in the cell can cancel
            exactly. In FCC the (100) and (110) reflections vanish: a line
            appears only when h, k, l are all even or all odd. In BCC it
            appears only when h + k + l is even. Part 07 shows where these
            rules come from.
          </p>
        </Prose>

        <Figure
          id="bragg"
          label="A powder diffraction pattern"
          caption="Lines from a powder sample with copper Kα X-rays (λ = 1.5406 Å), against 2θ. Solid cyan lines are reflections, labelled with their planes; heights come from a simplified model. Short dashed marks show where a simple cubic lattice of the same size would have a line this structure is missing. Choose Copper: the pattern opens at (111), 43.32°. Choose Silicon: (200) is missing even though FCC allows it."
        >
          <CrBragg />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Copper's first line"
          question="Copper is FCC with a = 3.615 Å. Where is its first diffraction line with copper Kα X-rays, λ = 1.5406 Å?"
          steps={[
            { do: 'In FCC the first allowed family is (111), since (100) and (110) are missing.', why: 'All even or all odd.' },
            { do: 'd₁₁₁ = 3.615 / √3 = 2.087 Å.', why: 'The cubic spacing formula.' },
            { do: 'sin θ = 1.5406 / (2 × 2.087) = 0.369, so θ = 21.66° and 2θ = 43.32°.', why: 'Bragg\'s law with n = 1.' },
          ]}
          answer={<p>At 2θ = 43.32°, then (200) at 50.45°. Run backwards, the measured 43.32° gives a = 3.615 Å: this is how lattice constants are measured.</p>}
        />

        <Rail>
          <Takeaway>
            2d sin θ = λ. Each family of planes reflects at one angle, and
            the cell&apos;s contents decide which families reflect at all.
          </Takeaway>

          <RealWorld title="Checking a wafer">
            Every silicon wafer used for spin qubits or chips is checked by
            X-ray diffraction. The (111) line of silicon at 28.44° with
            copper Kα is a routine calibration standard.
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="Iron is BCC with a = 2.8665 Å. Which family gives its first line, and why not (100)?"
          answer="(110), at 44.67°. For (100), h + k + l = 1 is odd, so in BCC the waves from the corner and centre atoms cancel exactly."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-reciprocal') && (
      <Part
        id="part-reciprocal"
        index={7}
        eyebrow="Reciprocal lattice"
        title="A second lattice, in the space of wavevectors"
        lede="Every family of planes can be represented by a single point. Together those points form the reciprocal lattice, and diffraction becomes a statement about lengths."
      >
        <Split>
        <Prose>
          <p>
            A wave with wavevector <b>k</b> has wavelength 2π/|k| and
            travels along k. Waves in a crystal are best described in the
            space of wavevectors, called <b>k-space</b>.
          </p>
          <p>
            The <b>reciprocal lattice</b> is a lattice in k-space. Its
            primitive vectors b<sub>j</sub> are fixed by
          </p>
          <MathText value="\mathbf{a}_i \cdot \mathbf{b}_j = 2\pi\,\delta_{ij}" display />
          <p>
            where δ<sub>ij</sub> is 1 when i = j and 0 otherwise. Each
            reciprocal lattice vector G = h b<sub>1</sub> + k b<sub>2</sub> + l b<sub>3</sub> points
            at right angles to the (hkl) planes, and its length is 2π/d<sub>hkl</sub>.{' '}
            Long distances in the crystal become short ones in k-space. The
            reciprocal of an FCC lattice of constant a is a BCC lattice of
            constant 4π/a, and the reciprocal of BCC is FCC.
          </p>
          <p>
            In this language a reflection happens when the outgoing
            wavevector is k + G for some reciprocal vector G and has the same
            length as k, since X-rays bounce without losing energy. This
            is the <b>Laue condition</b>, and it is Bragg&apos;s law in
            another form. The <b>Ewald construction</b> in Fig. 7 draws it:
            a circle of radius |k| through the origin, and a reflection for
            every reciprocal point on the circle.
          </p>
          <p>
            Missing lines come from the <b>structure factor</b>, the sum of
            the phase factors e<sup>−iG·r</sup> over the atoms at positions r in the cell. For BCC
            with atoms at (0, 0, 0) and (½, ½, ½) it is 1 + (−1)<sup>h+k+l</sup>,{' '}
            which is 0 when h + k + l is odd.
          </p>
        </Prose>

        <Figure
          id="ewald"
          label="The Ewald construction"
          caption="Dots are reciprocal lattice points of a square lattice with a = 3 Å, spaced 2π/a = 2.094 Å⁻¹ apart. The arrow is the incident wavevector k, of length 2π/λ = 4.078 Å⁻¹ for copper Kα; the circle has radius |k| and passes through the origin. Drag the angle. Almost every angle leaves every other point off the circle, so nothing reflects. At 104.88° the (1, 0) point lands on the circle and turns cyan: a reflection."
        >
          <CrEwald />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="Laue and Bragg agree"
          question="A square lattice has a = 3 Å and the X-rays have λ = 1.5406 Å. At what incidence angle does the (1, 0) point meet the Ewald circle, and what Bragg angle is that?"
          steps={[
            { do: 'The condition |k + G| = |k| becomes 2k · G = −|G|², so the component of k along G is −|G|/2.', why: 'Square both sides and cancel |k|².' },
            { do: 'With G = (2π/a, 0): |k| cos φ = −π/a, so cos φ = −λ/(2a) = −0.2568 and φ = 104.88°.', why: '|k| = 2π/λ.' },
            { do: 'The beam meets the planes at θ = φ − 90° = 14.88°, and sin 14.88° = 0.2568 = λ/(2a).', why: 'Bragg\'s law with d = a.' },
          ]}
          answer={<p>At 104.88°, which is a Bragg angle of θ = 14.88° for the (10) lines spaced 3 Å apart. The two conditions are the same.</p>}
        />

        <Rail>
          <Takeaway>
            a<sub>i</sub> · b<sub>j</sub> = 2π δ<sub>ij</sub>. Each G is
            perpendicular to a family of planes with |G| = 2π/d. Reflection
            when |k + G| = |k|; the structure factor decides which G count.
          </Takeaway>

          <Trap
            claim="The reciprocal lattice is just the real lattice drawn smaller."
            truth="Its shape changes too. FCC turns into BCC, and a long direction in real space becomes a short one in k-space, so a rectangle's long side becomes the short side."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="Use the FCC basis (0, 0, 0), (0, ½, ½), (½, 0, ½), (½, ½, 0). What is the structure factor for (100)?"
          answer="For (100) the phase of each atom depends only on its x position. The atoms at x = 0 give 1 and the atoms at x = ½ give e to the power −iπ, which is −1. The four terms are 1, 1, −1 and −1, which sum to 0, so (100) is missing."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-zones') && (
      <Part
        id="part-zones"
        index={8}
        eyebrow="Brillouin zones"
        title="The Wigner-Seitz cell of k-space"
        lede="The same construction that found the cell around one lattice point, applied to the reciprocal lattice, gives the region every wave in the crystal can be described within."
      >
        <Split>
        <Prose>
          <p>
            The <b>first Brillouin zone</b> is the Wigner-Seitz cell of the
            reciprocal lattice: every point of k-space closer to the origin
            than to any other reciprocal lattice point. Its edges are the
            perpendicular bisectors of the vectors G.
          </p>
          <p>
            For a chain of spacing a, the reciprocal points are at
            multiples of 2π/a, so the first zone runs from −π/a to π/a. For a
            square lattice it is a square of side 2π/a. For the hexagonal
            lattice it is again a hexagon, turned by 30°. Its area always
            equals (2π)² divided by the area of the primitive cell.
          </p>
          <p>
            The zone matters because a wave in a lattice only has meaning at
            the atoms. Two wavevectors that differ by a reciprocal vector G
            give exactly the same displacement at every atom. So every wave
            in the crystal can be described by a k inside the first zone.
            The next lesson, <LessonLink id="phonons" />, draws the
            vibrations of a crystal only across this zone, and{' '}
            <LessonLink id="electrons_in_solids" /> finds that band gaps open
            at its edges, exactly where the Bragg condition holds.
          </p>
        </Prose>

        <Figure
          id="zone"
          label="Real space and k-space"
          caption="Left: the real lattice with its Wigner-Seitz cell. Right: the reciprocal lattice, with b1, b2 and the first Brillouin zone. Choose Square: the zone is a square from −π to π, area 39.48, and cell area × zone area = 39.48 = (2π)². Choose Rectangular: the long side of the real cell becomes the short side of the zone. Choose Hexagonal: both are hexagons, turned 30° from each other."
        >
          <CrZone />
        </Figure>
        </Split>

        <Split lean>
        <Worked
          title="The hexagonal zone"
          question="A hexagonal lattice has a = 1 and primitive cell area √3/2 = 0.866. What is the area of its first Brillouin zone?"
          steps={[
            { do: 'Zone area = (2π)² / cell area.', why: 'The zone is one primitive cell of the reciprocal lattice.' },
            { do: '(2π)² = 39.48, and 39.48 / 0.866 = 45.59.', why: 'Divide.' },
          ]}
          answer={<p>About 45.59 in units of 1/a². A smaller real cell gives a larger zone: here the hexagonal cell is smaller than the square one, so its zone is larger than 39.48.</p>}
        />

        <Rail>
          <Takeaway>
            First Brillouin zone = Wigner-Seitz cell of the reciprocal
            lattice. In 1D it runs from −π/a to π/a. Its area is (2π)² over
            the cell area. Every wave in the crystal has a k inside it.
          </Takeaway>

          <RealWorld title="Crystals in quantum technology">
            Silicon spin qubits sit in the diamond lattice of silicon,
            a = 5.431 Å, often made from silicon-28 so no nuclear spins
            disturb them. NV centres are a nitrogen atom beside a missing
            carbon in diamond, a = 3.567 Å (<LessonLink id="diamond_and_spin_qubits" />).
            Transmon chips are patterned on silicon or sapphire wafers chosen
            for their perfect, low-loss crystal (<LessonLink id="superconducting_chip" />).
          </RealWorld>
        </Rail>
        </Split>

        <SelfCheck
          question="A 1D chain has spacing a = 2 Å. Where are the edges of its first Brillouin zone, and are k = 0.5 Å⁻¹ and k = 0.5 + π Å⁻¹ different waves at the atoms?"
          answer="The edges are at ±π/2 = ±1.571 Å⁻¹. The two wavevectors differ by π = 2π/a, a reciprocal lattice vector, so they give the same displacement at every atom: they are the same wave, and k = 0.5 Å⁻¹ is the one inside the zone."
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
            A crystal is a lattice plus a basis. X-rays reflect where
            2d sin θ = λ, which in k-space reads |k + G| = |k|. The first
            Brillouin zone is the stage the next two lessons play on.
          </Takeaway>

          <SelfCheck
            question="A cubic powder pattern shows its first two lines at s = h² + k² + l² = 3 and 4. Is the lattice SC, BCC or FCC?"
            answer="FCC. SC would start at s = 1 (100), and BCC at s = 2 (110). Only FCC skips both and starts at (111) and (200)."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below builds any 2D lattice with its Wigner-Seitz cell, reciprocal lattice and Brillouin zone, predicts the powder pattern of a cubic crystal with copper or molybdenum X-rays, and finds reflections with the Ewald circle. Next in the elective is <LessonLink id="phonons" />, the vibrations of a crystal across the first Brillouin zone.</>}
        settled={[
          'Tell a crystal from a glass by its long-range order.',
          'Describe a crystal as a lattice plus a basis, and name the 5 plane lattices.',
          'Count atoms per cubic cell and find the packing fraction and density.',
          'Build a Wigner-Seitz cell from perpendicular bisectors.',
          'Find Miller indices and plane spacings, and predict Bragg angles and missing lines.',
          'Construct the reciprocal lattice and the first Brillouin zone.',
        ]}
        deferred={[
          {
            k: 'Vibrations',
            v: <><LessonLink id="phonons" /> follows sound waves through the lattice and draws them across the first Brillouin zone.</>,
          },
          {
            k: 'Electrons',
            v: <><LessonLink id="electrons_in_solids" /> puts electrons in the lattice and finds band gaps at the zone edges.</>,
          },
          {
            k: 'Quantum materials',
            v: <>Graphene and the other two-dimensional materials, built on the honeycomb lattice, are taught in <LessonLink id="two_dimensional_materials" />, part of QTM 09 Introduction to Quantum Materials.</>,
          },
          {
            k: 'Further reading',
            v: 'C. Kittel, Introduction to Solid State Physics, the chapters on crystal structure and on wave diffraction and the reciprocal lattice. N. W. Ashcroft and N. D. Mermin, Solid State Physics, the chapters on crystal lattices, the reciprocal lattice, and the determination of crystal structures by X-ray diffraction. M. P. Marder, Condensed Matter Physics, 2nd ed., the chapters on the description of crystal structure and on scattering. W. L. Bragg, Proceedings of the Cambridge Philosophical Society 17, 43 (1913). P. P. Ewald, Zeitschrift für Kristallographie 56, 129 (1921).',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
