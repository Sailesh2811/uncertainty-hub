import { COMPONENTS } from "@lab-ti/data/components";
import { CONTENT } from "@lab-ti/data/content";
import { GLOSSARY } from "@lab-ti/data/glossary";
import { MODULES } from "@lab-ti/data/modules/modules.en";
import { SIM_TABS } from "@lab-ti/data/simulations";
import { STAGES } from "@lab-ti/data/stages";

/**
 * Search over everything a reader might look for: components, glossary terms,
 * learning modules, simulations and stages. A small scored match over a
 * prebuilt index; no dependency, and fast enough to run on every keystroke.
 */
export type SearchKind = "component" | "glossary" | "module" | "simulation" | "stage";

export type SearchEntry = {
  kind: SearchKind;
  id: string;
  title: string;
  /** Short line shown under the title. */
  detail: string;
  /** Lower-cased text the query is matched against. */
  haystack: string;
  /** Alternative names, matched with extra weight. */
  aka: string[];
};

const entries: SearchEntry[] = [];

for (const c of COMPONENTS) {
  if (c.selectable === false || /^ion-\d+$/.test(c.id)) continue;
  const prose = CONTENT[c.id];
  entries.push({
    kind: "component",
    id: c.id,
    title: c.name,
    detail: prose?.tagline ?? "",
    haystack: [c.qualifier, prose?.summary, prose?.why].filter(Boolean).join(" ").toLowerCase(),
    aka: [c.id.replace(/-/g, " "), c.qualifier ?? ""].filter(Boolean).map((v) => v.toLowerCase()),
  });
}
for (const g of GLOSSARY) {
  entries.push({ kind: "glossary", id: g.id, title: g.term, detail: g.short, haystack: `${g.short} ${g.body}`.toLowerCase(), aka: (g.aka ?? []).map((a) => a.toLowerCase()) });
}
for (const m of MODULES) {
  entries.push({ kind: "module", id: m.id, title: `${m.number}  ${m.title}`, detail: m.summary, haystack: `${m.summary} ${m.sections.map((s) => s.heading).join(" ")}`.toLowerCase(), aka: [m.title.toLowerCase()] });
}
for (const t of SIM_TABS) {
  entries.push({ kind: "simulation", id: t.id, title: `Simulation: ${t.label}`, detail: t.blurb, haystack: t.blurb.toLowerCase(), aka: [t.label.toLowerCase()] });
}
for (const s of STAGES) {
  entries.push({ kind: "stage", id: s.id, title: `Go to: ${s.label}`, detail: `${s.subject}, ${s.subjectSize}`, haystack: s.subject.toLowerCase(), aka: [s.label.toLowerCase()] });
}

const BASE: Record<SearchKind, number> = { component: 3, glossary: 2, module: 1, simulation: 2, stage: 2 };

export function search(query: string, limit = 12): SearchEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/).filter(Boolean);
  const scored: { e: SearchEntry; score: number }[] = [];
  for (const e of entries) {
    const title = e.title.toLowerCase();
    let score = 0;
    let all = true;
    for (const w of words) {
      let s = 0;
      if (title.startsWith(w)) s = 12;
      else if (title.split(/[\s/,()-]+/).some((t) => t.startsWith(w))) s = 8;
      else if (title.includes(w)) s = 5;
      else if (e.aka.some((a) => a.startsWith(w) || a.split(/\s+/).some((t) => t.startsWith(w)))) s = 7;
      else if (e.haystack.includes(w)) s = 2;
      if (s === 0) {
        all = false;
        break;
      }
      score += s;
    }
    if (all) scored.push({ e, score: score + BASE[e.kind] });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((x) => x.e);
}
