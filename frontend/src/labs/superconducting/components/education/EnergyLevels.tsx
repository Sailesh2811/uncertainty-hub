import { useId, useState } from "react";

/**
 * The harmonic oscillator against the transmon.
 *
 * This is the single most important picture in the whole subject, and it only
 * works as a comparison: evenly spaced levels on one side, an uneven ladder on
 * the other. Drawn as inline SVG rather than in 3D because the quantity being
 * shown is a set of numbers on an axis, and a chart states that far more
 * precisely than a rendered object could.
 *
 * Level spacings are drawn to scale relative to a stated anharmonicity, but
 * that anharmonicity is exaggerated relative to a real device: at a true
 * α/ω₀₁ of roughly −5 %, the unevenness would be almost invisible at this
 * size. The caption says so.
 */

const WIDTH = 300;
const HEIGHT = 208;
const PAD = { top: 16, bottom: 26, left: 40, right: 14 };

/** Drawn anharmonicity as a fraction of ω₀₁ — exaggerated for legibility. */
const DRAWN_ALPHA = -0.17;

type Ladder = { label: string; caption: string; spacings: number[]; colour: string };

function ladders(): [Ladder, Ladder] {
  const harmonic: Ladder = {
    label: "Harmonic oscillator",
    caption: "Every step identical",
    spacings: [1, 1, 1],
    colour: "var(--text-muted)",
  };
  // Each successive transition drops by |α|.
  const transmon: Ladder = {
    label: "Transmon",
    caption: "Steps shrink as you climb",
    spacings: [1, 1 + DRAWN_ALPHA, 1 + 2 * DRAWN_ALPHA],
    colour: "var(--cat-quantum)",
  };
  return [harmonic, transmon];
}

export function EnergyLevels() {
  const [hovered, setHovered] = useState<number | null>(null);
  const titleId = useId();
  const [harmonic, transmon] = ladders();

  const usable = HEIGHT - PAD.top - PAD.bottom;
  const columnWidth = (WIDTH - PAD.left - PAD.right) / 2;

  const cumulative = (spacings: number[]) => {
    const out = [0];
    for (const step of spacings) out.push(out[out.length - 1]! + step);
    return out;
  };

  const harmonicLevels = cumulative(harmonic.spacings);
  const transmonLevels = cumulative(transmon.spacings);
  const maxEnergy = Math.max(...harmonicLevels, ...transmonLevels);
  const y = (energy: number) => PAD.top + usable - (energy / maxEnergy) * usable;

  return (
    <figure className="energy">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-labelledby={titleId}
        preserveAspectRatio="xMidYMid meet"
      >
        <title id={titleId}>
          Energy levels of a harmonic oscillator, evenly spaced, compared with a transmon, whose
          level spacings shrink as the ladder is climbed.
        </title>

        {/* Energy axis */}
        <line
          x1={PAD.left - 10}
          y1={PAD.top - 6}
          x2={PAD.left - 10}
          y2={PAD.top + usable}
          stroke="var(--line)"
          strokeWidth="1"
        />
        <text x={PAD.left - 14} y={PAD.top + 2} textAnchor="end" className="axis">
          E
        </text>

        {[harmonic, transmon].map((ladder, column) => {
          const levels = column === 0 ? harmonicLevels : transmonLevels;
          const x0 = PAD.left + column * columnWidth;
          const x1 = x0 + columnWidth - 22;

          return (
            <g key={ladder.label}>
              {levels.map((energy, index) => (
                <g key={index}>
                  <line
                    x1={x0}
                    y1={y(energy)}
                    x2={x1}
                    y2={y(energy)}
                    stroke={ladder.colour}
                    strokeWidth={index < 2 ? 2 : 1.2}
                    opacity={index < 2 ? 1 : 0.6}
                  />
                  <text x={x0 - 5} y={y(energy) + 3.5} textAnchor="end" className="ket">
                    |{index}⟩
                  </text>
                </g>
              ))}

              {/* Transition arrows, labelled with their frequency */}
              {ladder.spacings.map((_, index) => {
                const from = levels[index]!;
                const to = levels[index + 1]!;
                const mid = x0 + (x1 - x0) * 0.62;
                const active = hovered === index;
                return (
                  <g
                    key={`t${index}`}
                    onMouseEnter={() => setHovered(index)}
                    onMouseLeave={() => setHovered(null)}
                    style={{ cursor: "default" }}
                  >
                    <line
                      x1={mid}
                      y1={y(from) - 1}
                      x2={mid}
                      y2={y(to) + 1}
                      stroke={ladder.colour}
                      strokeWidth={active ? 1.6 : 1}
                      opacity={active ? 1 : 0.5}
                      markerEnd=""
                    />
                    <text
                      x={mid + 5}
                      y={(y(from) + y(to)) / 2 + 3}
                      className="freq"
                      opacity={active ? 1 : 0.68}
                    >
                      ω{sub(index)}
                      {sub(index + 1)}
                    </text>
                  </g>
                );
              })}

              <text
                x={(x0 + x1) / 2}
                y={HEIGHT - 12}
                textAnchor="middle"
                className="col-label"
                fill={ladder.colour}
              >
                {ladder.label}
              </text>
              <text x={(x0 + x1) / 2} y={HEIGHT - 3} textAnchor="middle" className="col-caption">
                {ladder.caption}
              </text>
            </g>
          );
        })}

        {/* The anharmonicity itself: the gap between where |2> would be and where it is. */}
        <line
          x1={PAD.left + columnWidth}
          y1={y(harmonicLevels[2]!)}
          x2={WIDTH - PAD.right}
          y2={y(harmonicLevels[2]!)}
          stroke="var(--warn)"
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity="0.7"
        />
        <text x={WIDTH - PAD.right} y={y(harmonicLevels[2]!) - 5} textAnchor="end" className="alpha">
          α
        </text>
      </svg>

      <figcaption>
        Because ω₁₂ sits below ω₀₁ by the anharmonicity α, a pulse resonant with 0→1 does not
        also drive 1→2, which is what allows two levels to be used as a qubit.{" "}
        <strong>The unevenness is exaggerated here:</strong> in a real transmon α is only about
        −5&nbsp;% of ω₀₁, which would be nearly invisible at this size.
      </figcaption>
    </figure>
  );
}

function sub(value: number): string {
  const map: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃" };
  return map[String(value)] ?? String(value);
}
