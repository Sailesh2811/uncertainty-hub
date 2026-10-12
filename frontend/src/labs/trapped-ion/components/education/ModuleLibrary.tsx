import { MODULES, MODULE_BY_ID } from "@lab-ti/data/modules/modules.en";
import { graph } from "@lab-ti/systems/graph";
import { exploration, useExploration } from "@lab-ti/systems/ExplorationStore";

/**
 * The structured curriculum.
 *
 * It deliberately does not take over the screen. The machine stays visible
 * behind the reader, and every module carries a "Show in machine" action that
 * flies the camera to the component it is about — which is the whole reason
 * the modules and the model share one component graph.
 */
export function ModuleLibrary({ onShowInMachine }: { onShowInMachine: (id: string) => void }) {
  const openId = useExploration((s) => s.moduleOpen);
  const open = openId ? MODULE_BY_ID.get(openId) : undefined;

  if (open) {
    const anchor = graph.byId.get(open.anchor);
    return (
      <section className="modules surface" aria-label={open.title}>
        <header className="module-head">
          <button
            type="button"
            className="module-back"
            onClick={() => exploration.set({ moduleOpen: null })}
          >
            ← All modules
          </button>
          <span className="eyebrow">Module {open.number}</span>
          <h2>{open.title}</h2>
          <p className="module-summary">{open.summary}</p>
          {anchor ? (
            <button type="button" className="descend" onClick={() => onShowInMachine(open.anchor)}>
              <span>
                Show in machine
                <small>{anchor.name}</small>
              </span>
              <span className="arrow" aria-hidden="true">
                →
              </span>
            </button>
          ) : null}
        </header>

        <div className="module-body">
          {open.sections.map((section) => (
            <article key={section.heading}>
              <h3>
                {section.heading}
                {section.level ? <span className={`lvl ${section.level}`}>{section.level}</span> : null}
              </h3>
              <p className="prose">{section.body}</p>
            </article>
          ))}

          {open.caveat ? (
            <p className="conceptual-note">
              <strong>Scope.</strong> {open.caveat}
            </p>
          ) : null}

          {open.alsoSee?.length ? (
            <div>
              <span className="eyebrow" style={{ display: "block", marginBottom: 7 }}>
                Also in the machine
              </span>
              <div className="jump-list">
                {open.alsoSee.map((id) => {
                  const target = graph.byId.get(id);
                  if (!target) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      className="jump"
                      onClick={() => onShowInMachine(id)}
                    >
                      {target.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section className="modules surface" aria-label="Learning modules">
      <header className="module-head">
        <span className="eyebrow">Curriculum</span>
        <h2>{spellOut(MODULES.length)} modules</h2>
        <p className="module-summary">
          Each one is anchored to a part of the machine you can go and look at.
        </p>
      </header>
      <ol className="module-list">
        {MODULES.map((entry) => (
          <li key={entry.id}>
            <button type="button" onClick={() => exploration.set({ moduleOpen: entry.id })}>
              <span className="num idx">{entry.number}</span>
              <span className="module-text">
                <b>{entry.title}</b>
                <small>{entry.summary}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * The heading counts the modules rather than asserting a number, because the
 * curriculum grows and a stale "Sixteen" is the kind of small untruth that
 * quietly undermines everything else on the page.
 */
function spellOut(count: number): string {
  const words: Record<number, string> = {
    16: "Sixteen",
    17: "Seventeen",
    18: "Eighteen",
    19: "Nineteen",
    20: "Twenty",
    21: "Twenty-one",
    22: "Twenty-two",
  };
  return words[count] ?? String(count);
}
