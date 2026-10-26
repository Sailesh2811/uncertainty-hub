/** A polyline path through points [[x, y], ...] in data units, for the
 *  adiabatic chapter's figures (AdiaFrame hands them sx and sy). */
export const pathOf = (pts, sx, sy) => pts.map(([a, b], i) => `${i ? 'L' : 'M'}${sx(a).toFixed(1)},${sy(b).toFixed(1)}`).join(' ')
