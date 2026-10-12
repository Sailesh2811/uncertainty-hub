import { withChildren } from "../schema";
import { LAB_COMPONENTS } from "./lab";
import { VACUUM_COMPONENTS } from "./vacuum";
import { TRAP_COMPONENTS } from "./trap";
import { ION_COMPONENTS } from "./ion";

/** Every component record, with children derived from parents. */
export const COMPONENTS = withChildren([
  ...LAB_COMPONENTS,
  ...VACUUM_COMPONENTS,
  ...TRAP_COMPONENTS,
  ...ION_COMPONENTS,
]);
