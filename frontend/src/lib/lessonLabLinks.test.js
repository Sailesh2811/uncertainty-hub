import { describe, expect, it } from 'vitest'
import { HARDWARE_LABS } from './hardwareLabs.js'
import { LESSON_TITLES } from './lessons.js'
import { LESSON_LAB_LINKS, labLinkPath, parseLabRoute } from './lessonLabLinks.js'
import { labRoute } from './labSession.js'

import { STAGES as scStages } from '@lab-sc/data/stages'
import { MACHINE_VIEWS as scViews } from '@lab-sc/data/views'
import { SIM_TABS as scSims } from '@lab-sc/data/simulations'
import { SEQUENCES as scSeqs } from '@lab-sc/data/sequences'
import { graph as scGraph } from '@lab-sc/systems/graph'
import { STAGES as tiStages } from '@lab-ti/data/stages'
import { LAB_VIEWS as tiViews } from '@lab-ti/data/views'
import { SIM_TABS as tiSims } from '@lab-ti/data/simulations'
import { SEQUENCES as tiSeqs } from '@lab-ti/data/sequences'
import { graph as tiGraph } from '@lab-ti/systems/graph'
import { STAGES as naStages } from '@lab-na/data/stages'
import { LAB_VIEWS as naViews } from '@lab-na/data/views'
import { SIM_TABS as naSims } from '@lab-na/data/simulations'
import { SEQUENCES as naSeqs } from '@lab-na/data/sequences'
import { graph as naGraph } from '@lab-na/systems/graph'

/**
 * A lesson's "See it in 3D" link is a route into a lab's own deep-link
 * scheme. A stale id fails silently there (the lab opens at home), so every
 * id is held to the lab's data here.
 */
const LAB_DATA = {
  superconducting: { stages: scStages, views: scViews, sims: scSims, seqs: scSeqs, graph: scGraph },
  'trapped-ion': { stages: tiStages, views: tiViews, sims: tiSims, seqs: tiSeqs, graph: tiGraph },
  'neutral-atom': { stages: naStages, views: naViews, sims: naSims, seqs: naSeqs, graph: naGraph },
}

describe('lesson to lab links', () => {
  it('cover exactly the labs in the roster', () => {
    expect(Object.keys(LAB_DATA).sort()).toEqual(HARDWARE_LABS.map((lab) => lab.key).sort())
  })

  for (const [lesson, links] of Object.entries(LESSON_LAB_LINKS)) {
    it(`${lesson} is a lesson and every link lands somewhere real`, () => {
      expect(LESSON_TITLES[lesson], `${lesson} is not in the roster`).toBeTruthy()
      for (const link of links) {
        const data = LAB_DATA[link.lab]
        expect(data, `${link.lab} is not a lab`).toBeTruthy()
        const { stage, part, params } = parseLabRoute(link.route)
        const stageNode = data.stages.find((s) => s.id === stage)
        expect(stageNode, `${link.route}: no stage ${stage}`).toBeTruthy()
        if (part) {
          expect(data.graph.byId.has(part), `${link.route}: no part ${part}`).toBe(true)
          expect(data.graph.byId.get(part).stage, `${link.route}: ${part} is not on ${stage}`).toBe(stage)
        }
        const view = params.get('view')
        if (view) {
          expect(data.views.some((v) => v.id === view), `${link.route}: no view ${view}`).toBe(true)
          // Views are poses on the root stage; the link should say so.
          expect(stageNode.parent, `${link.route}: views live on the root stage`).toBeNull()
        }
        const sim = params.get('sim')
        if (sim) {
          const tab = data.sims.find((t) => t.id === sim)
          expect(tab, `${link.route}: no simulation ${sim}`).toBeTruthy()
          expect(tab.stages, `${link.route}: ${sim} is not shown on ${stage}`).toContain(stage)
        }
        const mode = params.get('mode')
        if (mode) expect(data.seqs[mode], `${link.route}: no sequence ${mode}`).toBeTruthy()
        expect(labRoute(labLinkPath(link).slice(labLinkPath(link).indexOf('#')))).not.toBe('')
      }
    })
  }
})

describe('labRoute', () => {
  it('passes a lab route and drops anything else', () => {
    expect(labRoute('#/chip/chip-qubits')).toBe('#/chip/chip-qubits')
    expect(labRoute('#lab-superconducting')).toBe('')
    expect(labRoute('')).toBe('')
    expect(labRoute(`#/${'x'.repeat(400)}`)).toBe('')
  })
})
