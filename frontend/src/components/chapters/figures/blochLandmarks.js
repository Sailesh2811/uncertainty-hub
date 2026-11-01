/**
 * The stops on the Bloch-sphere tour, in the order the chapter walks them.
 *
 * Separate from the figure because both the figure and the chapter's scroll
 * stage need them — the chapter renders the commentary, the figure renders the
 * pose — and a component file that also exports data breaks fast refresh.
 *
 * The order is the argument: both poles first, so the classical values are
 * placed before anything new is asked of the reader; then the equator, which
 * is the first genuinely non-classical point; then a quarter-turn round it,
 * which is the first change that moves no probability at all.
 */
export const LANDMARKS = [
  {
    id: 'north',
    title: 'The north pole is |0⟩',
    body: 'Straight up. Measure this and you get 0, every time, forever. θ = 0°, and φ has nothing to describe yet.',
    theta: 0,
    phi: 0,
    ket: '|0⟩',
  },
  {
    id: 'south',
    title: 'The south pole is |1⟩',
    body: 'Straight down, θ = 180°. Note what the sphere has done to the two classical values: it has put them as far apart as two points can be, which is why they are so easy to tell apart.',
    theta: 180,
    phi: 0,
    ket: '|1⟩',
  },
  {
    id: 'equator',
    title: 'The equator gives 50/50',
    body: 'Tilt to θ = 90° and the vector lies flat. Now both outcomes are equally likely, but the state is still one definite arrow. It is not a coin with a hidden side. This one is |+⟩.',
    theta: 90,
    phi: 0,
    ket: '|+⟩',
  },
  {
    id: 'phase',
    title: 'Going round the equator is phase',
    body: 'Keep θ at 90° and turn φ instead. The probabilities never move, because θ, which sets them, stays fixed. Yet every step round is a different state, and later gates treat each one differently. Four of them have names: |+⟩, |+i⟩, |−⟩ and |−i⟩, a quarter turn apart.',
    theta: 90,
    phi: 90,
    ket: '|+i⟩',
  },
  {
    id: 'anywhere',
    title: 'Everywhere else is a qubit too',
    body: 'Two angles, one surface, and every point on it is a state you can prepare. A classical bit gets two of these points. A qubit gets all of them.',
    theta: 122,
    phi: 305,
    ket: '|ψ⟩',
  },
]
