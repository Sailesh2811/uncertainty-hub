/**
 * Constants the Superconductivity figures (Sup...) share with JosephsonLab
 * and the chapter test. Plain JS, so the figure files export components only.
 */

/** Fig. 1: what is inside at the end, with the field still applied. */
export const meissnerInside = (kind, order) => (kind === 'pc' && order === 'field-first' ? 'applied' : 'zero')

/** Fig. 3 and the gap bench: the materials offered. */
export const SUP_GAP_MATERIALS = ['Al', 'Nb', 'NbTiN']

/** Fig. 6: fields in tesla, with their labels. */
export const SUP_FIELDS = [[50e-6, '50 µT (Earth)'], [1e-3, '1 mT'], [10e-3, '10 mT']]

/** Fig. 7 and the junction bench: the four RCSJ curves. */
export const RCSJ_CURVES = {
  none: { label: 'No drive', beta: 0, iac: 0 },
  half: { label: 'Microwaves, iac = 0.5', beta: 0, iac: 0.5 },
  one: { label: 'Microwaves, iac = 1', beta: 0, iac: 1 },
  under: { label: 'Underdamped, βc = 4', beta: 4, iac: 0 },
}

/** Fig. 8 and the SQUID bench: EJΣ and EC in GHz, and the asymmetries. */
export const SQUID_EJ = 20
export const SQUID_EC = 0.25
export const SQUID_ASYM = [0, 0.2, 0.5]
