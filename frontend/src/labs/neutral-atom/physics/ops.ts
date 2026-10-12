import { ATOM_OPS, type OpContext } from "./atomOps";

export type { OpContext };

/**
 * The calls the app makes to the physics layer, by name. The worker and the
 * main-thread fallback both dispatch through this table (defined in
 * `atomOps.ts`), so there is one definition of what can be asked of the
 * physics and the arguments are structured-cloneable plain data.
 */
export const OPS = ATOM_OPS;

export type Ops = typeof OPS;
export type OpName = keyof Ops;
