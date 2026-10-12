import { withChildren } from "@lab-na/data/schema";
import { LAB_COMPONENTS } from "./lab";
import { VACUUM_COMPONENTS } from "./vacuum";
import { MOT_COMPONENTS } from "./mot";
import { ARRAY_COMPONENTS } from "./array";
import { ZONE_COMPONENTS } from "./zones";
import { ATOM_COMPONENTS } from "./atom";

/** Every component record, with children derived from parents. */
export const COMPONENTS = withChildren([
  ...LAB_COMPONENTS,
  ...VACUUM_COMPONENTS,
  ...MOT_COMPONENTS,
  ...ARRAY_COMPONENTS,
  ...ZONE_COMPONENTS,
  ...ATOM_COMPONENTS,
]);
