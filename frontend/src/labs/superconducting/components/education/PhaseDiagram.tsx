import { useId } from "react";
import {
  DILUTE_LIMIT,
  TRICRITICAL,
  concentratedBranch,
  diluteBranch,
} from "@lab-sc/physics/cryoModel";

/**
 * The ³He–⁴He phase diagram.
 *
 * This is to the refrigerator what the energy ladder is to the transmon: the
 * one picture the subject is actually about. Everything the machine does is a
 * consequence of the shape drawn here — a gap that opens below 867 mK, and a
 * left-hand edge that stops at 6.6 % instead of running to zero.
 *
 * Drawn as inline SVG rather than in 3D for the same reason as the energy
 * ladder: the quantity being shown is a pair of numbers on axes, and a chart
 * states that far more precisely than a rendered object could. The operating
 * point is live, so the picture and the running machine cannot disagree.
 */

const WIDTH = 300;
const HEIGHT = 224;
const PAD = { top: 14, bottom: 34, left: 38, right: 16 };
/** Top of the temperature axis, K. A little above the tricritical point. */
const T_MAX = 1.0;

export function PhaseDiagram({
  temperatureK,
  separated,
  compact = false,
}: {
  temperatureK: number;
  separated: boolean;
  /**
   * Drops the caption. Used in the console, where the diagram is beside the
   * numbers it is plotting and the reader is watching it move rather than
   * reading about it — and where the prose would double the strip's height
   * over the top of the machine. The SVG title keeps the full description, so
   * nothing is lost to assistive technology.
   */
  compact?: boolean;
}) {
  const titleId = useId();

  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const x = (fraction: number) => PAD.left + fraction * plotWidth;
  const y = (tK: number) => PAD.top + plotHeight - (tK / T_MAX) * plotHeight;

  // Sample both branches of the coexistence curve.
  const steps = 48;
  const dilutePath: string[] = [];
  const concentratedPath: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * TRICRITICAL.temperatureK;
    dilutePath.push(`${i === 0 ? "M" : "L"}${x(diluteBranch(t))},${y(t)}`);
    concentratedPath.push(`${i === 0 ? "M" : "L"}${x(concentratedBranch(t))},${y(t)}`);
  }
  // The two branches plus the line joining them at the top enclose the gap.
  const gap = `${dilutePath.join(" ")} L${x(TRICRITICAL.he3Fraction)},${y(TRICRITICAL.temperatureK)} ${concentratedPath
    .slice()
    .reverse()
    .join(" ")
    .replace(/^M/, "L")} Z`;

  const here = Math.min(Math.max(temperatureK, 0), T_MAX);
  const plotted = Math.min(here, TRICRITICAL.temperatureK);
  const leftDot = { x: x(diluteBranch(plotted)), y: y(plotted) };
  const rightDot = { x: x(concentratedBranch(plotted)), y: y(plotted) };

  return (
    <figure className="phase-diagram" data-compact={compact}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-labelledby={titleId}
        preserveAspectRatio="xMidYMid meet"
      >
        <title id={titleId}>
          The helium-3 / helium-4 phase diagram. Below about 867 millikelvin the mixture separates
          into two phases whose compositions diverge as the temperature falls: a concentrated phase
          approaching pure helium-3, and a dilute phase whose helium-3 content stops falling at
          6.6 per cent rather than reaching zero.{" "}
          {separated
            ? `The machine is currently at ${formatTemperature(temperatureK)}, inside the two-phase region.`
            : `The machine is currently at ${formatTemperature(temperatureK)}, above the separation temperature: one fluid, no boundary.`}
        </title>

        {/* The miscibility gap: the region where two phases coexist. */}
        <path d={gap} fill="var(--cat-cryogenic)" opacity="0.1" />
        <path d={dilutePath.join(" ")} fill="none" stroke="var(--cat-cryogenic)" strokeWidth="1.6" />
        <path
          d={concentratedPath.join(" ")}
          fill="none"
          stroke="var(--cat-quantum)"
          strokeWidth="1.6"
        />

        {/* The 6.6 % limit, which is the whole reason the method works. */}
        <line
          x1={x(DILUTE_LIMIT)}
          y1={y(0)}
          x2={x(DILUTE_LIMIT)}
          y2={y(T_MAX)}
          stroke="var(--warn)"
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity="0.65"
        />
        <text x={x(DILUTE_LIMIT) + 4} y={PAD.top + 9} className="axis">
          6.6 %
        </text>

        {/* The tricritical point, where the gap closes. */}
        <circle
          cx={x(TRICRITICAL.he3Fraction)}
          cy={y(TRICRITICAL.temperatureK)}
          r="2.6"
          fill="var(--text-secondary)"
        />
        <text
          x={x(TRICRITICAL.he3Fraction) + 6}
          y={y(TRICRITICAL.temperatureK) - 4}
          className="axis"
        >
          867 mK
        </text>

        {/* Axes. */}
        <line
          x1={PAD.left}
          y1={y(0)}
          x2={WIDTH - PAD.right}
          y2={y(0)}
          stroke="var(--line)"
          strokeWidth="1"
        />
        <line
          x1={PAD.left}
          y1={PAD.top}
          x2={PAD.left}
          y2={y(0)}
          stroke="var(--line)"
          strokeWidth="1"
        />
        <text x={PAD.left - 6} y={PAD.top + 4} textAnchor="end" className="axis">
          1 K
        </text>
        <text x={PAD.left - 6} y={y(0) + 3} textAnchor="end" className="axis">
          0
        </text>
        <text x={PAD.left} y={HEIGHT - 20} textAnchor="start" className="axis">
          0
        </text>
        <text x={WIDTH - PAD.right} y={HEIGHT - 20} textAnchor="end" className="axis">
          100 % ³He
        </text>
        <text x={WIDTH / 2} y={HEIGHT - 6} textAnchor="middle" className="col-caption">
          helium-3 fraction
        </text>

        {/* The live operating point, as a tie line between the two phases. */}
        {separated ? (
          <g>
            <line
              x1={leftDot.x}
              y1={leftDot.y}
              x2={rightDot.x}
              y2={rightDot.y}
              stroke="var(--accent)"
              strokeWidth="1.3"
              strokeDasharray="2 2"
            />
            <circle cx={leftDot.x} cy={leftDot.y} r="3.4" fill="var(--cat-cryogenic)" />
            <circle cx={rightDot.x} cy={rightDot.y} r="3.4" fill="var(--cat-quantum)" />
            <text x={leftDot.x} y={leftDot.y + 14} textAnchor="middle" className="axis">
              dilute
            </text>
            <text x={rightDot.x} y={rightDot.y - 8} textAnchor="middle" className="axis">
              conc.
            </text>
          </g>
        ) : (
          <g>
            <line
              x1={PAD.left}
              y1={y(here)}
              x2={WIDTH - PAD.right}
              y2={y(here)}
              stroke="var(--warn)"
              strokeWidth="1.4"
            />
            <text x={WIDTH - PAD.right} y={y(here) - 5} textAnchor="end" className="axis">
              one fluid
            </text>
          </g>
        )}
      </svg>

      {compact ? null : (
      <figcaption>
        {separated ? (
          <>
            At <strong>{formatTemperature(temperatureK)}</strong> the two phases sit at the ends of
            the tie line: {(concentratedBranch(plotted) * 100).toFixed(0)}&nbsp;% ³He above,{" "}
            {(diluteBranch(plotted) * 100).toFixed(1)}&nbsp;% below.
          </>
        ) : (
          <>
            At <strong>{formatTemperature(temperatureK)}</strong> the machine is above the
            separation temperature. There is one fluid, no boundary, and no cooling.
          </>
        )}{" "}
        The left-hand edge is the point: it stops at 6.6&nbsp;%, not at zero. Ordinary evaporative
        cooling fails as its vapour thins out; this one has a vapour that never does.
      </figcaption>
      )}
    </figure>
  );
}

function formatTemperature(tK: number): string {
  if (tK < 1) return `${Math.round(tK * 1000)} mK`;
  return `${tK.toFixed(2)} K`;
}
