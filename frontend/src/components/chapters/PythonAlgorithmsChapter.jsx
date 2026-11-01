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
  CodeListing,
} from './Chapter.jsx'
import { useChapterPage } from './useChapterPage.js'
import { LISTINGS } from './figures/paListings.js'
import PaComplex from './figures/PaComplex.jsx'
import PaCounts from './figures/PaCounts.jsx'
import PaGrowth from './figures/PaGrowth.jsx'
import PaSearch from './figures/PaSearch.jsx'
import PaSort from './figures/PaSort.jsx'
import PaStatevector from './figures/PaStatevector.jsx'
import './chapters.css'

/**
 * Python, Data Structures and Algorithms: the first lesson of QTM 05,
 * Programming for Quantum Technologies (AICTE syllabus: "Basics of
 * programming: data structures; Basics of algorithms: sorting, searching;
 * Python, Julia and QASM").
 *
 * The reader can already write a loop. The chapter teaches the Python that
 * quantum work uses, with the quantum use in view: complex amplitudes, a
 * dictionary of measurement counts, the cost of searching and sorting, numpy
 * arrays, and a two-qubit statevector simulator in a dozen lines.
 *
 * Nine parts on four pages:
 *
 *  - 01 values and types, complex numbers.
 *  - 02 lists, tuples, dictionaries and sets; the counts dictionary.
 *  - 03 functions and comprehensions.
 *  - 04 cost: counting steps, and how counts grow.
 *  - 05 linear and binary search.
 *  - 06 insertion sort, merge sort, and sorted() with a key.
 *  - 07 numpy arrays, vectorised arithmetic, matrix products.
 *  - 08 a statevector simulator; where Julia fits.
 *  - 09 the chapter on one page.
 *
 * Every program and its output is in figures/paListings.js (run in the
 * sandbox), and every number the figures and worked examples use comes from
 * lib/programming/algorithms.js; the chapter test pins them.
 */

const FIGURES = ['complex', 'counts', 'growth', 'search', 'sort', 'statevector']

const RECORD = [
  { k: 'Assumes', v: <>You can write a loop and an if statement in some language. <LessonLink id="complex_numbers" />, <LessonLink id="matrices_and_operators" /> and <LessonLink id="tensor_products" /> for parts 01, 07 and 08.</> },
  { k: 'Figures', v: '6, each computed by the code it describes' },
  { k: 'Practice', v: 'Seven worked examples, one self check per part' },
  { k: 'Ends with', v: 'A code lab of five exercises and a knowledge check' },
]

const RECAP = [
  { claim: 'Python has a complex type: 3 + 4j. abs(z) is its size and cmath.phase(z) its angle in radians.', rests: 'abs(3 + 4j) is 5.0 and the phase 0.9273 (Fig. 1). Floats round: abs((1 + 1j)/2) ** 2 prints 0.5000000000000001.' },
  { claim: 'A list is ordered and changeable, a tuple ordered and fixed, a set has no repeats, and a dictionary maps keys to values.', rests: 'Measurement counts are a dictionary from outcome to count (Fig. 2).' },
  { claim: 'A function names a computation; a comprehension builds a list or dictionary in one expression.', rests: 'probabilities(counts) divides each count by the total: 512 / 1024 = 0.5.' },
  { claim: 'Cost is the number of basic steps as the input grows, written in big O.', rests: 'At n = 1,000,000: 20 probes for binary search, 1,000,000 for linear search (Fig. 3).' },
  { claim: 'Binary search halves a sorted list on each probe, so it needs at most as many probes as n has binary digits.', rests: 'Finding 57 in list(range(0, 100, 3)) takes 5 probes against 20 for a scan (Fig. 4).' },
  { claim: 'Insertion sort makes up to n(n − 1)/2 comparisons; merge sort about n log2 n.', rests: 'On 8 reversed items: 28 against 12 (Fig. 5). sorted() with a key orders outcomes by count.' },
  { claim: 'numpy applies arithmetic to whole arrays, and @ is the matrix product.', rests: 'H @ [1, 0] gives [0.7071, 0.7071], the state |+⟩.' },
  { claim: 'A statevector simulator is a vector of amplitudes and a matrix per gate.', rests: 'kron(H, I) then CNOT turns |00⟩ into a Bell state, probabilities 0.5, 0, 0, 0.5 (Fig. 6).' },
]

const L = LISTINGS

export default function PythonAlgorithmsChapter({ page = 0 }) {
  const { pages, index: pageIndex, show, isFirstPage, isLastPage, rail } = useChapterPage('python_and_algorithms', page)

  return (
    <ChapterRoot figureOrder={FIGURES}>
      <SectionRail items={rail} outline />

      {!isFirstPage && <ChapterPageOpen pages={pages} index={pageIndex} />}

      {isFirstPage && (
      <ChapterCover
        lessonId="python_and_algorithms"
        title="Python, Data Structures and Algorithms"
        lede="Quantum software is mostly ordinary code. A program builds a circuit, a simulator multiplies matrices, and the results come back as a dictionary of counts to be sorted, summed and searched. This lesson teaches the Python that work needs, and how to tell a fast algorithm from a slow one by counting its steps."
        meta={RECORD}
      >
        <div className="chapter-outcomes">
          <p className="chapter-outcomes-label">By the end you can</p>
          <ul>
            <li>Work with complex numbers in Python, and read a floating-point result.</li>
            <li>Choose between a list, a tuple, a set and a dictionary.</li>
            <li>Write a function and a comprehension that turn counts into probabilities.</li>
            <li>Estimate an algorithm&apos;s cost by counting its steps.</li>
            <li>Write linear and binary search, and say when each is the right one.</li>
            <li>Compare insertion sort and merge sort, and sort counts by frequency.</li>
            <li>Simulate two qubits with numpy arrays.</li>
          </ul>
        </div>
      </ChapterCover>
      )}

      {/* 01 */}
      {show('part-values') && (
      <Part
        id="part-values"
        index={1}
        eyebrow="Values and types"
        title="Every value has a type, and complex is one of them"
        lede="Python decides what you can do with a value from its type. Quantum amplitudes are complex numbers, and Python has them built in."
      >
        <Split>
        <Prose>
          <p>
            A value is a piece of data: 3, 2.5, the text &apos;00&apos;. Every
            value has a type, which says what it is and what can be done with
            it. 3 is an int (a whole number), 2.5 is a float (a number with a
            fractional part), and &apos;00&apos; is a str (a string of
            characters). The function type() returns the type of a value.
          </p>
          <p>
            Python also has a complex type. A complex number has a real part
            and an imaginary part, and Python writes the imaginary unit as j,
            the engineering convention, not i. So 3 + 4j is the complex number
            with real part 3 and imaginary part 4. The <LessonLink id="complex_numbers" />{' '}
            lesson explains why amplitudes are complex.
          </p>
          <p>
            Three operations do most of the work. z.real and z.imag read the
            two parts. abs(z) is the size of z, its distance from 0 on the
            complex plane: abs(3 + 4j) is 5.0. cmath.phase(z), from the cmath
            module, is the angle of z in radians. A module is a file of
            ready-made functions that you load with import.
          </p>
          <p>
            Floats are stored in binary with about 16 significant digits, so
            most decimal fractions are rounded. The amplitude (1 + 1j)/2 has
            size squared exactly ½ on paper, but Python prints
            0.5000000000000001. The last digit is rounding error, not physics.
            Round before you compare or print: round(x, 10) gives 0.5.
          </p>
        </Prose>

        <CodeListing title={L.values.title} code={L.values.code} output={L.values.output} />
        </Split>

        <Split lean>
        <Figure
          id="complex"
          label="A complex number in Python"
          caption="Set z.real and z.imag. The arrow is z on the complex plane. The readouts are what Python returns: abs(z), the arrow's length; cmath.phase(z), its angle from the real axis in radians (and degrees); and abs(z) ** 2, the probability an amplitude of that size gives. At 3 + 4j the size is 5 and the phase 0.9273 rad, about 53°."
        >
          <PaComplex />
        </Figure>

        <Rail>
          <Takeaway>
            Python writes the imaginary unit as j: 3 + 4j. abs(z) is the size,
            cmath.phase(z) the angle in radians, and abs(z) ** 2 a probability.
          </Takeaway>

          <Trap
            claim="0.5000000000000001 means the calculation is wrong."
            truth="It is floating-point rounding: 0.1, ½ squared roots and most decimals cannot be stored exactly in binary. Compare floats with a tolerance or round them, never with == on raw results."
          />
        </Rail>
        </Split>

        <Worked
          title="An amplitude in Python"
          question="An amplitude is a = 0.6 + 0.8j. What do abs(a), abs(a) ** 2 and cmath.phase(a) return, to four places?"
          steps={[
            { do: 'abs(a) = √(0.6² + 0.8²) = √1.00 = 1.0.', why: 'abs of a complex number is its distance from 0.' },
            { do: 'abs(a) ** 2 = 1.0.', why: 'The square of the size, the Born rule probability.' },
            { do: 'cmath.phase(a) = atan2(0.8, 0.6) = 0.9273.', why: 'The angle from the real axis; the same angle as 3 + 4j, which is five times longer.' },
          ]}
          answer={<p>1.0, 1.0 and 0.9273. This amplitude alone would give its outcome with certainty; its phase matters only when it is added to another amplitude.</p>}
        />

        <SelfCheck
          question="What does type(2 * 1j * 1j) return, and what is the value?"
          answer="1j * 1j is −1, so 2 * 1j * 1j is (-2+0j). Its type is still complex: multiplying two complex numbers never gives back an int, even when the imaginary part is 0."
        />
      </Part>
      )}

      {/* 02 */}
      {show('part-containers') && (
      <Part
        id="part-containers"
        index={2}
        eyebrow="Data structures"
        title="Lists, tuples, sets and dictionaries"
        lede="A data structure is a way of holding many values. Python has four built in, and each one is right for a different job."
      >
        <Split>
        <Prose>
          <p>
            A list holds values in order, and it can change: you can append,
            remove and replace items. It is written with square brackets,
            [&apos;00&apos;, &apos;01&apos;, &apos;10&apos;, &apos;11&apos;].
            Items are read by position, called the index, starting from 0.
          </p>
          <p>
            A tuple holds values in order and cannot change once made. It is
            written with round brackets, (0, 1). Use a tuple for a fixed group
            of values, such as the two qubits a gate acts on.
          </p>
          <p>
            A set holds values with no order and no repeats. Writing
            {' '}{'{'}&apos;00&apos;, &apos;11&apos;, &apos;00&apos;{'}'}{' '}
            keeps one copy of &apos;00&apos;. Use a set to ask &quot;have I seen
            this before?&quot;
          </p>
          <p>
            A dictionary maps keys to values. Every quantum framework returns
            measurement results as one: each outcome, a string of bits, is a
            key, and its count is the value. counts[&apos;11&apos;] reads the
            count for 11, and &apos;01&apos; in counts asks whether 01 occurred
            at all. Looking up a key takes about the same time however large
            the dictionary is, because Python finds the key by its hash, a
            number computed from the key, instead of searching.
          </p>
        </Prose>

        <CodeListing title={L.containers.title} code={L.containers.code} output={L.containers.output} />
        </Split>

        <Split lean>
        <Figure
          id="counts"
          label="A dictionary of counts"
          caption="The bars are counts = {'00': 512, '01': 6, '10': 3, '11': 503}: 1,024 shots of a Bell pair with a few readout errors. Choose an order. As stored keeps the order the keys were inserted; By key is sorted(counts); By count is sorted(counts, key=counts.get, reverse=True). The data does not change, only the order you read it in."
        >
          <PaCounts />
        </Figure>

        <Rail>
          <Takeaway>
            List: ordered, changeable. Tuple: ordered, fixed. Set: no repeats.
            Dictionary: key to value, and the natural home for counts.
          </Takeaway>

          <Trap
            claim="To find the count of '11', loop over the dictionary until you meet it."
            truth="counts['11'] finds it directly, in about the same time for 4 keys or 4 million. Looping turns a single step into n steps. Use counts.get('11', 0) when the key might be missing."
          />
        </Rail>
        </Split>

        <Worked
          title="Counting shots into a dictionary"
          question="A run returns the shots ['00', '11', '01', '00', '11', '10', '00', '11']. Build the counts dictionary, and find the fraction of shots where the two bits agree."
          steps={[
            { do: 'Start with counts = {} and, for each shot s, set counts[s] = counts.get(s, 0) + 1.', why: 'get returns 0 the first time a key appears.' },
            { do: 'The result is {\'00\': 3, \'11\': 3, \'01\': 1, \'10\': 1}.', why: 'Three 00, three 11, one 01, one 10.' },
            { do: 'Agree = (counts[\'00\'] + counts[\'11\']) / 8 = 6 / 8 = 0.75.', why: 'The bits agree on 00 and 11.' },
          ]}
          answer={<p>{'{'}&apos;00&apos;: 3, &apos;11&apos;: 3, &apos;01&apos;: 1, &apos;10&apos;: 1{'}'}, and the bits agree on 0.75 of the shots. Exercise 1 in the lab asks you to write this loop.</p>}
        />

        <SelfCheck
          question="You want to store the gates of a circuit in the order they are applied, and add more later. Which structure?"
          answer="A list. Order matters and the circuit grows, so a tuple (fixed) and a set (no order, no repeats: two H gates would collapse into one) are both wrong."
        />
      </Part>
      )}

      {/* 03 */}
      {show('part-functions') && (
      <Part
        id="part-functions"
        index={3}
        eyebrow="Functions and comprehensions"
        title="Name a computation once, use it everywhere"
        lede="A function packages a computation under a name. A comprehension builds a whole list or dictionary in one line."
      >
        <Split>
        <Prose>
          <p>
            A function is a named block of code that takes inputs, called
            arguments, and returns a result. It is defined with def. The
            function probabilities(counts) in the listing takes a counts
            dictionary and returns a new dictionary of probabilities. Once it
            is written, every later program calls it instead of repeating the
            arithmetic.
          </p>
          <p>
            Inside it is a dictionary comprehension: {'{'}k: v / total for k, v
            in counts.items(){'}'}. Read it from the middle: for each key k and
            value v in the dictionary, make an entry k with value v / total. A
            list comprehension does the same with square brackets, and may
            filter: [k for k in counts if k[0] == k[1]] keeps the outcomes
            whose two bits agree.
          </p>
          <p>
            A comprehension is not faster magic. It runs the same loop you
            would write by hand. Its value is that it says what is being built
            in one line, so it is easier to read and harder to get wrong.
          </p>
          <p>
            Each probability is a frequency, a count divided by the number of
            shots, so it carries the error bar the{' '}
            <LessonLink id="probability_for_quantum" /> lesson derives.
          </p>
        </Prose>

        <CodeListing title={L.functions.title} code={L.functions.code} output={L.functions.output} />
        </Split>

        <Split lean>
        <Worked
          title="From counts to probabilities"
          question="Using counts = {'00': 512, '01': 6, '10': 3, '11': 503}, what do probabilities(counts)['11'] and the sum over agreeing outcomes return?"
          steps={[
            { do: 'total = 512 + 6 + 3 + 503 = 1024.', why: 'sum(counts.values()).' },
            { do: "p['11'] = 503 / 1024 = 0.4912109375.", why: 'Each value divided by the total.' },
            { do: "agree = ['00', '11'], and p['00'] + p['11'] = 1015 / 1024 = 0.9912109375.", why: 'The filtered comprehension keeps keys whose bits match.' },
          ]}
          answer={<p>0.4912 for 11, and 0.9912 for agreement. A perfect Bell pair would agree every time; the 9 disagreeing shots are readout errors.</p>}
        />

        <Rail>
          <Takeaway>
            def names a computation. {'{'}k: f(v) for k, v in d.items(){'}'}
            {' '}builds a dictionary, [x for x in xs if test] a filtered list.
          </Takeaway>

          <Trap
            claim="A function that changes its argument hands you a new object."
            truth="Lists and dictionaries are passed by reference: a function that appends to a list it was given changes the caller's list too. probabilities() builds a new dictionary instead, so the counts are left alone."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What does [k for k in counts if counts[k] > 100] return for the counts above?"
          answer="['00', '11']: the comprehension keeps keys whose count is above 100, in the dictionary's own order."
        />
      </Part>
      )}

      {/* 04 */}
      {show('part-cost') && (
      <Part
        id="part-cost"
        index={4}
        eyebrow="Cost"
        title="Count the steps, then see how the count grows"
        lede="An algorithm is a precise recipe for a task. Its cost is how many basic steps it takes, and what matters is how that number grows with the size of the input."
      >
        <Split>
        <Prose>
          <p>
            An algorithm is a finite list of steps that solves a problem for
            any input of the right kind. Two algorithms can give the same
            answer at very different cost. To compare them, count basic steps,
            such as one comparison or one look at an element, as a function of
            the input size n.
          </p>
          <p>
            Big O notation keeps only how the count grows for large n. It drops
            constant factors and smaller terms: n(n − 1)/2 steps is O(n²),
            because doubling n roughly quadruples it. The common classes, from
            cheapest to dearest, are O(log n), O(n), O(n log n) and O(n²).
          </p>
          <MathText value="\log_2 n \;\ll\; n \;\ll\; n\log_2 n \;\ll\; n^2" display />
          <p>
            The listing prints worst cases for searching a list of n items.
            Scanning every item costs n. Binary search, in the next part,
            costs <code>n.bit_length()</code>, the number of binary digits of n, which is
            about log<sub>2</sub> n: 5 for 16 items, 11 for 1,024, and 20 for a
            million. n² for a million is a trillion.
          </p>
          <p>
            Quantum computing states its claims in exactly these terms. Grover
            search needs about √N queries where a classical scan needs N, and
            simulating n qubits on a laptop needs 2<sup>n</sup> amplitudes.
            Counting steps is how you read such claims.
          </p>
        </Prose>

        <CodeListing title={L.cost.title} code={L.cost.code} output={L.cost.output} />
        </Split>

        <Split lean>
        <Figure
          id="growth"
          label="Step counts against input size"
          caption="Worst-case steps for the four algorithms in this chapter against n, on log scales, so each class is a straight line with its own slope. Move n. Binary search crawls along the bottom; insertion sort climbs twice as steeply as linear search. At n = 1,024: 11, 1,024, 9,217 and 523,776."
        >
          <PaGrowth />
        </Figure>

        <Rail>
          <Takeaway>
            Cost is a count of basic steps as a function of n. Big O keeps the
            growth: O(log n) &lt; O(n) &lt; O(n log n) &lt; O(n²).
          </Takeaway>

          <Trap
            claim="Big O tells you how long a program takes."
            truth="It tells you how the time grows. An O(n²) method can beat an O(n log n) one for small n if its steps are cheaper. Big O wins for large n, which is where the difference matters."
          />
        </Rail>
        </Split>

        <Worked
          title="How a quadratic grows"
          question="An O(n²) step takes 1 second for n = 1,000. Roughly how long for n = 10,000? And an O(n log n) step that also takes 1 second at n = 1,000?"
          steps={[
            { do: 'O(n²): n grows 10 times, so the time grows 10² = 100 times, to about 100 seconds.', why: 'Square the growth factor.' },
            { do: 'O(n log n): n log2 n grows from 1,000 × 9.97 to 10,000 × 13.3, a factor of about 13.3.', why: 'log2 1,000 ≈ 9.97 and log2 10,000 ≈ 13.3.' },
          ]}
          answer={<p>About 100 seconds for the quadratic, about 13 seconds for the n log n method.</p>}
        />

        <SelfCheck
          question="Doubling n doubles the run time of one program and quadruples another's. Which classes are they?"
          answer="O(n) and O(n²). Doubling n multiplies n by 2 and n² by 4."
        />
      </Part>
      )}

      {/* 05 */}
      {show('part-search') && (
      <Part
        id="part-search"
        index={5}
        eyebrow="Searching"
        title="Scan everything, or halve the list each time"
        lede="Searching a list for a value takes n probes by scanning, or about log2 n if the list is sorted."
      >
        <Split>
        <Prose>
          <p>
            A probe is one look at an element. Linear search probes the items
            from left to right and stops at the first match. It works on any
            list, sorted or not. If the target is at index i it takes i + 1
            probes, and if the target is missing it takes all n.
          </p>
          <p>
            Binary search needs a sorted list. It keeps a range [lo, hi] that
            must contain the target if the target is there at all. Each probe
            looks at the middle item, mid = (lo + hi) {'//'} 2, where {'//'} is
            integer division. If that item is too small, the target is to the
            right, so lo moves past mid; if too large, hi moves before mid.
            Each probe halves the range, so after k probes about n / 2
            <sup>k</sup> items remain, and the search ends within
            <code>n.bit_length()</code> probes.
          </p>
          <p>
            The listing searches list(range(0, 100, 3)), the 34 numbers 0, 3,
            6 up to 99. Finding 57 at index 19 takes 20 probes by scanning and
            5 by halving. Searching for 58, which is missing, also takes 5: the
            range empties and the function returns −1.
          </p>
        </Prose>

        <CodeListing title={L.search.title} code={L.search.code} output={L.search.output} />
        </Split>

        <Split lean>
        <Figure
          id="search"
          label="Binary search, probe by probe"
          caption="The 34 cells are list(range(0, 100, 3)). Move the target. The numbered cells are the probes binary search makes, in order: 16, 25, 20, 18 and 19 for 57, each halving what is left. A cyan cell is the match. The readouts are the two functions' results, (index, probes). No target ever needs more than 6 probes, since 34 has 6 binary digits."
        >
          <PaSearch />
        </Figure>

        <Rail>
          <Takeaway>
            Linear search: any list, up to n probes. Binary search: sorted
            list, at most <code>n.bit_length()</code> probes, about log<sub>2</sub> n.
          </Takeaway>

          <Trap
            claim="Binary search is always the better choice."
            truth="It needs the list sorted, and sorting costs about n log n. For one search in an unsorted list, a scan (n probes) is cheaper. Sort once when you will search many times."
          />
        </Rail>
        </Split>

        <Worked
          title="Probes for a sorted list of a million"
          question="A sorted list holds 1,000,000 numbers. How many probes does binary search need at most? How many does a scan need on average when the target is present?"
          steps={[
            { do: '1,000,000 written in binary has 20 digits, so binary search needs at most 20 probes.', why: '2¹⁹ = 524,288 ≤ 1,000,000 < 2²⁰.' },
            { do: 'A scan finds a target at a uniformly random position after about n / 2 = 500,000 probes.', why: 'The average of 1, 2, up to n is (n + 1)/2.' },
          ]}
          answer={<p>At most 20 probes against about 500,000. This is the gap Fig. 3 draws between the bottom two lines.</p>}
        />

        <SelfCheck
          question="Binary search for 0 in list(range(0, 100, 3)): which indices does it probe?"
          answer="16, 7, 3, 1 and 0: five probes, each moving hi down because the middle item is too large. Set the target to 0 in Fig. 4 to check."
        />
      </Part>
      )}

      {/* 06 */}
      {show('part-sort') && (
      <Part
        id="part-sort"
        index={6}
        eyebrow="Sorting"
        title="Insertion sort, merge sort, and sorted() with a key"
        lede="Sorting puts items in order. Simple methods compare every pair; good ones split the work in halves."
      >
        <Split>
        <Prose>
          <p>
            A comparison is one test of which of two items is smaller. Both
            sorts in the listing count them.
          </p>
          <p>
            Insertion sort builds a sorted prefix one item at a time. It takes
            the next item, the key, and walks left past every larger item to
            find its place. On a list that is already sorted, each key stops
            after one comparison: n − 1 in all. On a reversed list each key
            walks all the way: 1 + 2 + up to (n − 1) = n(n − 1)/2 comparisons,
            O(n²).
          </p>
          <p>
            Merge sort splits the list in half, sorts each half by calling
            itself (recursion: a function that calls itself on a smaller
            input), and merges the two sorted halves by repeatedly taking the
            smaller front item. There are about log<sub>2</sub> n levels of
            halving, and each level&apos;s merges compare at most n items, so it
            makes at most about n log<sub>2</sub> n comparisons on any input.
          </p>
          <p>
            On [5, 2, 8, 1, 7, 3, 6, 4] insertion sort makes 19 comparisons and
            merge sort 17. On the reversed list of 8 the gap opens: 28 against
            12. Python&apos;s own sorted() uses Timsort, a merge sort that also
            spots runs already in order. Its key argument sorts by any
            function of the items: sorted(counts, key=counts.get,
            reverse=True) lists outcomes from most to least frequent.
          </p>
        </Prose>

        <Rail>
          <CodeListing title={L.sort.title} code={L.sort.code} output={L.sort.output} />
          <CodeListing title={L.sorted.title} code={L.sorted.code} output={L.sorted.output} />
        </Rail>
        </Split>

        <Split lean>
        <Figure
          id="sort"
          label="Comparisons by insertion sort and merge sort"
          caption="Choose 8 or 16 items and an input. The bars are the input's values in order. The readouts count the comparisons each function in the listing makes, beside its worst case for that length. Insertion sort ranges from n − 1 (sorted) to n(n − 1)/2 (reversed); merge sort stays near n log2 n whatever the input. For 16 reversed items: 120 against 32."
        >
          <PaSort />
        </Figure>

        <Rail>
          <Takeaway>
            Insertion sort: n − 1 to n(n − 1)/2 comparisons. Merge sort: about
            n log<sub>2</sub> n on any input. sorted(xs, key=f) orders by f.
          </Takeaway>

          <Trap
            claim="Insertion sort is never worth using."
            truth="On short or nearly sorted lists it makes very few comparisons, n − 1 when already sorted, and it needs no extra memory. Timsort uses insertion sort on short runs for exactly this reason."
          />
        </Rail>
        </Split>

        <Worked
          title="Counting insertion sort by hand"
          question="How many comparisons does insertion sort make on [3, 1, 2]?"
          steps={[
            { do: 'Key 1: compare with 3 (3 > 1, shift), then j reaches −1. 1 comparison.', why: 'The loop ends at the start of the list without a further test.' },
            { do: 'Key 2: compare with 3 (shift), compare with 1 (1 ≤ 2, stop). 2 comparisons.', why: 'It stops at the first item not larger than the key.' },
          ]}
          answer={<p>3 comparisons, and the list is [1, 2, 3]. The reversed list [3, 2, 1] would take 3 as well: n(n − 1)/2 = 3 for n = 3.</p>}
        />

        <SelfCheck
          question="Roughly how many comparisons would insertion sort make on 1,000 reversed items, and merge sort?"
          answer="Insertion: 1000 × 999 / 2 = 499,500. Merge sort: about 1000 × log2 1000 ≈ 10,000. Fifty times fewer."
        />
      </Part>
      )}

      {/* 07 */}
      {show('part-numpy') && (
      <Part
        id="part-numpy"
        index={7}
        eyebrow="numpy"
        title="Arrays: arithmetic on whole vectors and matrices"
        lede="numpy is the library every quantum simulator in Python is built on. Its arrays hold numbers in a block of memory and operate on them all at once."
      >
        <Split>
        <Prose>
          <p>
            An array is a grid of numbers of one type: a vector is a
            one-dimensional array, a matrix a two-dimensional one.
            np.array([1, 0]) is the vector for |0⟩.
          </p>
          <p>
            Arithmetic on an array applies to every element. x ** 2 squares
            each entry of x; np.sum(x ** 2) adds them. Writing the operation on
            the whole array, instead of a Python loop over its elements, is
            called vectorisation. The loop still happens, but inside numpy in
            compiled code, which is typically tens to hundreds of times faster
            than a Python loop.
          </p>
          <p>
            The operator @ is the matrix product. H @ ket0 applies the Hadamard
            matrix to |0⟩ and gives [0.70710678, 0.70710678], the state |+⟩,
            just as the <LessonLink id="matrices_and_operators" /> lesson
            computes by hand. np.allclose(A, B) tests whether two arrays agree
            to within rounding, the safe way to compare floats; here it
            confirms H @ H is the identity.
          </p>
          <p>
            The * operator on two arrays multiplies element by element. It is
            not the matrix product. Mixing the two up is the most common numpy
            bug in quantum code.
          </p>
        </Prose>

        <CodeListing title={L.numpy.title} code={L.numpy.code} output={L.numpy.output} />
        </Split>

        <Split lean>
        <Worked
          title="A gate on a state, in numpy"
          question="X = np.array([[0, 1], [1, 0]]). What do X @ np.array([1, 0]) and X * np.array([1, 0]) return?"
          steps={[
            { do: 'X @ [1, 0] = [0·1 + 1·0, 1·1 + 0·0] = [0, 1].', why: 'The matrix product: X flips |0⟩ to |1⟩.' },
            { do: 'X * [1, 0] multiplies each row by [1, 0] element by element: [[0, 0], [1, 0]].', why: 'Broadcasting stretches the vector across both rows.' },
          ]}
          answer={<p>[0 1], the state |1⟩, and a 2 × 2 array that means nothing physical. Use @ for gates.</p>}
        />

        <Rail>
          <Takeaway>
            np.array holds vectors and matrices. Arithmetic is element by
            element; @ is the matrix product; np.allclose compares floats.
          </Takeaway>

          <Trap
            claim="A numpy array behaves like a list."
            truth="[1, 2] + [3, 4] joins two lists into [1, 2, 3, 4]. np.array([1, 2]) + np.array([3, 4]) adds them into [4, 6]. The same symbol means different operations on the two types."
          />
        </Rail>
        </Split>

        <SelfCheck
          question="What does np.array([1, 1j]) @ np.array([1, 1j]) return, and why is it not the squared length of the vector?"
          answer="1 + 1j·1j = 1 − 1 = 0. The squared length needs the complex conjugate of the first vector: np.vdot([1, 1j], [1, 1j]) = 2. np.vdot conjugates its first argument, as the bra in ⟨ψ|ψ⟩ does."
        />
      </Part>
      )}

      {/* 08 */}
      {show('part-statevector') && (
      <Part
        id="part-statevector"
        index={8}
        eyebrow="A simulator"
        title="Two qubits in a dozen lines"
        lede="A statevector simulator stores the 2ⁿ amplitudes of n qubits in one array, and applies each gate as a matrix product."
      >
        <Split>
        <Prose>
          <p>
            A statevector is the list of amplitudes of a quantum state. Two
            qubits have four, for |00⟩, |01⟩, |10⟩ and |11⟩, so the state is a
            numpy array of length 4. In this listing the left bit is the first
            qubit; frameworks differ on this order, and Qiskit uses the
            opposite one, as the <LessonLink id="tensor_products" /> lesson
            explains.
          </p>
          <p>
            A gate on one qubit of two is the tensor product of the gate with
            the identity on the other qubit, built by np.kron. So np.kron(H, I)
            applies H to the left qubit. The CNOT is already a 4 × 4 matrix: it
            swaps the amplitudes of |10⟩ and |11⟩.
          </p>
          <p>
            The program starts in |00⟩, applies kron(H, I) and then CNOT, and
            prints the Bell state with amplitudes 0.7071 on |00⟩ and |11⟩. The
            probabilities are the squared sizes, np.abs(psi) ** 2. Finally a
            seeded random generator draws 1,000 shots from them, the same way
            hardware returns results: {'{'}&apos;00&apos;: 502, &apos;11&apos;: 498{'}'}.
            A seed fixes the random sequence, so the program prints the same
            counts every time.
          </p>
          <p>
            This is the whole idea behind every statevector simulator. Its
            cost is the limit: n qubits need 2<sup>n</sup> amplitudes, so 30
            qubits already need 2<sup>30</sup> complex numbers, about 17 GB. The
            course capstone, the{' '}
            <Link to="/projects/statevector-simulator-from-scratch" className="lesson-link">statevector simulator project</Link>,
            grows this listing into a simulator for any number of qubits.
          </p>
        </Prose>

        <CodeListing title={L.statevector.title} code={L.statevector.code} output={L.statevector.output} />
        </Split>

        <Split lean>
        <Figure
          id="statevector"
          label="The Bell circuit, one line at a time"
          caption="The bars are the four entries of psi, labelled with the left qubit first. Step through the program: |00⟩ has one amplitude 1; kron(H, I) splits it into 0.7071 on |00⟩ and |10⟩; CNOT moves the |10⟩ amplitude to |11⟩. The cyan numbers are the probabilities, which end at 0.5, 0, 0, 0.5."
        >
          <PaStatevector />
        </Figure>

        <Rail>
          <Takeaway>
            State: an array of 2<sup>n</sup> amplitudes. Gate on one qubit:
            np.kron with the identity. Run: one matrix product per gate.
            Probabilities: np.abs(psi) ** 2.
          </Takeaway>

          <RealWorld title="Julia, and why some groups use it">
            Julia is a language built for numerical work: it reads like Python
            but compiles to fast machine code, so a loop is as quick as numpy.
            Yao.jl simulates circuits and QuantumOptics.jl open systems. The
            sandbox here runs Python only, so the lessons use Python; the ideas
            in this part carry over line for line.
          </RealWorld>
        </Rail>
        </Split>

        <Worked
          title="Memory for a statevector"
          question="Each complex amplitude takes 16 bytes. How much memory does a statevector of 20 qubits need? Of 40?"
          steps={[
            { do: '20 qubits: 2²⁰ × 16 bytes = 16,777,216 bytes, about 16.8 MB.', why: '2²⁰ = 1,048,576 amplitudes.' },
            { do: '40 qubits: 2⁴⁰ × 16 bytes ≈ 1.76 × 10¹³ bytes, about 17.6 TB.', why: 'Twenty more qubits multiply the size by 2²⁰, about a million.' },
          ]}
          answer={<p>About 17 MB, then about 18 TB. Every extra qubit doubles the memory, which is why classical simulation stops in the forties.</p>}
        />

        <SelfCheck
          question="Change the program to apply kron(I, H) instead of kron(H, I), then CNOT. Which amplitudes are non-zero?"
          answer="kron(I, H) puts H on the right qubit: 0.7071 on |00⟩ and |01⟩. CNOT acts only when the left qubit is 1, so nothing moves: the state stays (|00⟩ + |01⟩)/√2, which is not entangled."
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
        lede="Eight claims, each next to the program or figure that supports it."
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
            Hold counts in a dictionary, name computations with functions,
            count steps to compare algorithms, sort before searching many
            times, and let numpy do the arithmetic on whole arrays.
          </Takeaway>

          <SelfCheck
            question="A result dictionary has 2²⁰ keys. Is it faster to find one key by counts[k] or by binary search over sorted(counts)?"
            answer="counts[k]: a dictionary lookup takes about one step at any size. Binary search would need 21 probes, after a sort of about 20 million comparisons."
          />
        </Rail>
        </Split>
      </Part>
      )}

      {isLastPage && (
      <ChapterExit
        label="Where this leaves you"
        lede={<>The reading ends here. The lab below has five exercises that run on the server: count shots into a dictionary, write binary search, finish merge sort, sort outcomes by frequency, and build a Bell state in numpy. Next in the course, <LessonLink id="qasm_and_qiskit" /> writes the same circuits as OpenQASM and Qiskit programs.</>}
        settled={[
          'Use Python complex numbers, and round floats before comparing them.',
          'Pick a list, tuple, set or dictionary for the job.',
          'Turn counts into probabilities with a function and a comprehension.',
          'Count an algorithm\'s steps and state its cost in big O.',
          'Write linear and binary search, and insertion and merge sort.',
          'Simulate two qubits with numpy arrays and np.kron.',
        ]}
        deferred={[
          {
            k: 'Circuits as code',
            v: <>Writing circuits for real frameworks, and running them on simulators and hardware, is the subject of <LessonLink id="qasm_and_qiskit" />.</>,
          },
          {
            k: 'A full simulator',
            v: <>The <Link to="/projects/statevector-simulator-from-scratch" className="lesson-link">statevector simulator project</Link> extends Part 08 to n qubits, any one-qubit gate and measurement.</>,
          },
          {
            k: 'Further reading',
            v: 'A. B. Downey, Think Python, 2nd ed., the sections Lists, Dictionaries and Tuples. The Python Tutorial, Data Structures and More Control Flow Tools. T. H. Cormen et al., Introduction to Algorithms, Getting Started (insertion sort, merge sort) and the exercises on binary search. The NumPy user guide, NumPy: the absolute basics for beginners.',
          },
        ]}
      />
      )}
    </ChapterRoot>
  )
}
