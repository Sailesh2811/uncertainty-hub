import type { ContentRecord } from "../schema";
import { LAB_OPTICS_CONTENT } from "./lab-optics.en";
import { LAB_SYSTEMS_CONTENT } from "./lab-systems.en";
import { VACUUM_CONTENT } from "./vacuum.en";
import { TRAP_STAGE_CONTENT } from "./trap-stage.en";
import { QCCD_CONTENT } from "./qccd.en";
import { CHAIN_ATOM_CONTENT } from "./chain-atom.en";
import { IONS_CONTENT } from "./ions.en";

/** Every component's prose, keyed by component id. */
export const CONTENT: Record<string, ContentRecord> = {
  ...LAB_OPTICS_CONTENT,
  ...LAB_SYSTEMS_CONTENT,
  ...VACUUM_CONTENT,
  ...TRAP_STAGE_CONTENT,
  ...QCCD_CONTENT,
  ...CHAIN_ATOM_CONTENT,
  ...IONS_CONTENT,
};
