import { useExploration } from "@lab-sc/systems/ExplorationStore";
import { magnification, stageChain, stageChildren } from "@lab-sc/data/stages";
import type { MachineController } from "@lab-sc/systems/MachineController";

/**
 * Where the user is on the scale ladder, and how far they have zoomed.
 *
 * This is the honesty mechanism for the descent. The stages are separate
 * normalised scenes joined by match cuts, because a single scene cannot hold a
 * span of 10⁹ — so rather than let the geometry imply a false continuity, the
 * true magnification is stated here and updates as the user descends.
 *
 * The ladder is a tree. It shows the chain from the machine down to wherever
 * you are, and then the rungs immediately below you — which at the machine is
 * two, because the processor and the refrigerator are separate journeys into
 * the same object. Drawing them as one column would impose an order on them
 * that the hardware does not have, and would bury the refrigerator descent
 * under four rungs of processor it has nothing to do with.
 */
export function ScaleLadder({ controller }: { controller: MachineController | null }) {
  const stage = useExploration((s) => s.stage);
  const transitioning = useExploration((s) => s.transitioning);
  if (!controller) return null;

  const chain = stageChain(stage);
  if (chain.length === 0) return null;
  const children = stageChildren(stage);
  const depth = chain.length - 1;

  return (
    <aside className="ladder surface" aria-label="Scale">
      <span className="eyebrow">Scale</span>
      <ol>
        {chain.map((entry, i) => {
          const here = i === depth;
          // Ascend one level per press so every match cut is played rather
          // than skipped — the continuity is the point.
          const steps = depth - i;
          return (
            <li key={entry.id} data-state={here ? "current" : "above"}>
              <button
                type="button"
                disabled={here || transitioning}
                aria-current={here}
                title={here ? entry.subject : `Return to ${entry.subject}`}
                onClick={() => void controller.ascendBy(steps)}
              >
                <span className="rung" aria-hidden="true" />
                <span className="name">{entry.label}</span>
                <span className="size num">{entry.subjectSize}</span>
                <span className="mag num">{scaleReadout(entry.id, entry.cutaway)}</span>
              </button>
            </li>
          );
        })}

        {children.map((entry) => (
          <li key={entry.id} data-state="below" data-branch={children.length > 1}>
            <button
              type="button"
              disabled={transitioning}
              title={`Go inside ${entry.subject}`}
              onClick={() => void controller.descendToStage(entry.id)}
            >
              <span className="rung" aria-hidden="true" />
              <span className="name">{entry.label}</span>
              <span className="size num">{entry.subjectSize}</span>
              <span className="mag num">{scaleReadout(entry.id, entry.cutaway)}</span>
            </button>
          </li>
        ))}
      </ol>
    </aside>
  );
}

/**
 * A rung that cuts its subject open rather than magnifying it says so. The
 * refrigerator's internals are nearly the same size as the refrigerator, and
 * "×3" next to a rung that reveals an entire hidden system would be both true
 * and thoroughly misleading about what the rung is for.
 */
function scaleReadout(id: Parameters<typeof magnification>[0], cutaway?: boolean): string {
  if (cutaway) return "cut-away";
  return formatMagnification(magnification(id));
}

function formatMagnification(factor: number): string {
  if (factor <= 1) return "×1";
  if (factor < 1000) return `×${Math.round(factor)}`;
  const exponent = Math.floor(Math.log10(factor));
  const mantissa = factor / 10 ** exponent;
  return `×${mantissa.toFixed(1)}e${exponent}`;
}
