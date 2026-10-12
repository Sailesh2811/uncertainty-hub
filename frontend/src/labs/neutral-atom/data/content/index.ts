import type { ContentRecord } from "@lab-na/data/schema";
import { LAB_OPTICS_CONTENT } from "./lab-optics.en";
import { LAB_SYSTEMS_CONTENT } from "./lab-systems.en";
import { VACUUM_CONTENT } from "./vacuum.en";
import { MOT_STAGE_CONTENT } from "./mot-stage.en";
import { ARRAY_STAGE_CONTENT } from "./array-stage.en";
import { ZONES_CONTENT } from "./zones.en";
import { ATOM_CONTENT } from "./atom.en";

/** Every component's prose, keyed by component id. */
export const CONTENT: Record<string, ContentRecord> = {
  ...LAB_OPTICS_CONTENT,
  ...LAB_SYSTEMS_CONTENT,
  ...VACUUM_CONTENT,
  ...MOT_STAGE_CONTENT,
  ...ARRAY_STAGE_CONTENT,
  ...ZONES_CONTENT,
  ...ATOM_CONTENT,
};
