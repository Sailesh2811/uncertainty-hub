/**
 * The shared drawing hand for every icon in this app: a 20×20 box, a 1.4
 * stroke in currentColor, round joins. Kept out of the component files so
 * those export components only (react-refresh).
 */
export const iconBase = {
  viewBox: '0 0 20 20',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}
