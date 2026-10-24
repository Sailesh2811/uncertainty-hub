import { useMemo, useState } from "react";
import { GLOSSARY, GLOSSARY_BY_ID } from "@lab-sc/data/glossary";
import { MODULES } from "@lab-sc/data/modules/modules.en";
import { exploration, useExploration } from "@lab-sc/systems/ExplorationStore";
import { graph } from "@lab-sc/systems/graph";

/**
 * The glossary: an index with filtering, and a detail view with links back into
 * the machine and the curriculum. Terms are deep-linkable (#/glossary/lamb-dicke).
 */
export function GlossaryPanel({ onShowInMachine }: { onShowInMachine: (id: string) => void }) {
  const open = useExploration((s) => s.glossary);
  const [query, setQuery] = useState("");
  const entry = open ? GLOSSARY_BY_ID.get(open) : undefined;
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY.filter((e) => !q || e.term.toLowerCase().includes(q) || (e.aka ?? []).some((a) => a.toLowerCase().includes(q)) || e.short.toLowerCase().includes(q)).sort((a, b) => a.term.localeCompare(b.term));
  }, [query]);
  if (open === null) return null;
  return (
    <section className="glossary surface" aria-label="Glossary">
      <header className="stack-head">
        <div>
          <span className="eyebrow">Glossary</span>
          <h2>{entry ? entry.term : "Terms of the machine"}</h2>
        </div>
        <button type="button" className="panel-close" aria-label="Close glossary" onClick={() => exploration.set({ glossary: null })}>
          ×
        </button>
      </header>
      {entry ? (
        <div className="glossary-body">
          <button type="button" className="module-back" onClick={() => exploration.set({ glossary: "" })}>
            ← All terms
          </button>
          {entry.aka?.length ? <p className="hint">Also: {entry.aka.join(", ")}</p> : null}
          <p className="prose strong">{entry.short}</p>
          <p className="prose">{entry.body}</p>
          {entry.components?.length ? (
            <div>
              <span className="eyebrow">In the machine</span>
              <div className="jump-list">
                {entry.components.map((id) => (
                  <button key={id} type="button" className="jump" onClick={() => onShowInMachine(id)}>
                    {graph.byId.get(id)?.name ?? id}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {entry.modules?.length ? (
            <div>
              <span className="eyebrow">Read more</span>
              <div className="jump-list">
                {entry.modules.map((id) => (
                  <button key={id} type="button" className="jump" onClick={() => exploration.set({ glossary: null, mode: "learn", moduleOpen: id })}>
                    {MODULES.find((m) => m.id === id)?.title ?? id}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {entry.see?.length ? (
            <div>
              <span className="eyebrow">See also</span>
              <div className="jump-list">
                {entry.see.map((id) => (
                  <button key={id} type="button" className="jump" onClick={() => exploration.set({ glossary: id })}>
                    {GLOSSARY_BY_ID.get(id)?.term ?? id}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="glossary-body">
          <input type="search" className="search-input" placeholder="Filter terms" aria-label="Filter glossary terms" value={query} onChange={(e) => setQuery(e.target.value)} />
          <ul className="glossary-list">
            {list.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => exploration.set({ glossary: e.id })}>
                  <b>{e.term}</b>
                  <small>{e.short}</small>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
