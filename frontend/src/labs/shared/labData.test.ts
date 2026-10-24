import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { COMPARE_ROWS, PLATFORMS, VALUE_CLASSES } from "@site/lib/platformCompare.js";

import * as scSims from "@lab-sc/data/simulations";
import * as scStages from "@lab-sc/data/stages";
import * as scGlossary from "@lab-sc/data/glossary";
import * as scModules from "@lab-sc/data/modules/modules.en";
import { graph as scGraph } from "@lab-sc/systems/graph";
import * as tiSims from "@lab-ti/data/simulations";
import * as tiStages from "@lab-ti/data/stages";
import * as tiGlossary from "@lab-ti/data/glossary";
import * as tiModules from "@lab-ti/data/modules/modules.en";
import { graph as tiGraph } from "@lab-ti/systems/graph";
import * as naSims from "@lab-na/data/simulations";
import * as naStages from "@lab-na/data/stages";
import * as naGlossary from "@lab-na/data/glossary";
import * as naModules from "@lab-na/data/modules/modules.en";
import { graph as naGraph } from "@lab-na/systems/graph";

/**
 * The three labs describe their tools as data (simulation tabs, glossary
 * entries, the shared comparison table) and refer to stages, parts, modules
 * and panels by id. A wrong id fails silently in the browser: a tab with no
 * panel draws nothing, a glossary jump goes nowhere. This holds every id to
 * the thing it names.
 */
const LABS = [
  { dir: "superconducting", sims: scSims, stages: scStages, glossary: scGlossary, modules: scModules, graph: scGraph },
  { dir: "trapped-ion", sims: tiSims, stages: tiStages, glossary: tiGlossary, modules: tiModules, graph: tiGraph },
  { dir: "neutral-atom", sims: naSims, stages: naStages, glossary: naGlossary, modules: naModules, graph: naGraph },
];

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf-8");

for (const lab of LABS) {
  test(`${lab.dir}: every simulation tab has a panel and real stages, and every stage opens on one of its own`, () => {
    const dock = read(`../${lab.dir}/components/education/SimDock.tsx`);
    const stageIds = new Set(lab.stages.STAGES.map((s: { id: string }) => s.id));
    for (const tab of lab.sims.SIM_TABS) {
      assert.match(dock, new RegExp(`\\n\\s+"?${tab.id}"?: `), `${tab.id} has no panel in SimDock`);
      for (const st of tab.stages) assert.ok(stageIds.has(st), `${tab.id} names unknown stage ${st}`);
    }
    for (const st of stageIds) {
      const tab = lab.sims.simTab(lab.sims.defaultTab(st as never));
      assert.ok(tab, `stage ${st} opens on a tab that does not exist`);
      assert.ok(tab!.stages.includes(st as never), `stage ${st} opens on ${tab!.id}, which is not shown there`);
    }
  });

  test(`${lab.dir}: glossary entries point at real parts, modules and terms`, () => {
    const moduleIds = new Set(lab.modules.MODULES.map((m: { id: string }) => m.id));
    const ids = new Set<string>();
    for (const e of lab.glossary.GLOSSARY) {
      assert.ok(!ids.has(e.id), `duplicate glossary id ${e.id}`);
      ids.add(e.id);
      for (const c of e.components ?? []) assert.ok(lab.graph.byId.has(c), `${e.id} names unknown part ${c}`);
      for (const m of e.modules ?? []) assert.ok(moduleIds.has(m), `${e.id} names unknown module ${m}`);
    }
    for (const e of lab.glossary.GLOSSARY) for (const s of e.see ?? []) assert.ok(ids.has(s), `${e.id} sees unknown term ${s}`);
  });
}

test("the comparison table gives every platform a classed value in every row", () => {
  assert.deepEqual(
    PLATFORMS.map((p: { lab: string }) => p.lab),
    LABS.map((l) => l.dir),
  );
  const rowIds = new Set<string>();
  for (const row of COMPARE_ROWS) {
    assert.ok(!rowIds.has(row.id), `duplicate row ${row.id}`);
    rowIds.add(row.id);
    for (const p of PLATFORMS) {
      const side = row[p.id];
      assert.ok(side && typeof side.value === "string" && side.value.length > 0, `${row.id} has no ${p.id} value`);
      assert.ok(VALUE_CLASSES.includes(side.class), `${row.id}.${p.id} has unknown class ${side.class}`);
    }
    assert.ok(row.tradeoff.length > 40, `${row.id} has no tradeoff`);
  }
});
