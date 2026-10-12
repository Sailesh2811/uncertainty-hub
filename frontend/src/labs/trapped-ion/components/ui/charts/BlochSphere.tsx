/**
 * The Bloch sphere, projected. The view is fixed (rotated a little about z
 * and tipped towards the viewer) so the same state always draws the same way;
 * the back half of the equator is dashed so depth reads. |1> (the up state,
 * bright under detection) is at the top and |0> (dark) at the bottom.
 */
type V3 = [number, number, number];

const AZ = 0.62;
const EL = 0.42;

function project(v: V3, r: number): { x: number; y: number; depth: number } {
  const [x, y, z] = v;
  const x1 = x * Math.cos(AZ) - y * Math.sin(AZ);
  const y1 = x * Math.sin(AZ) + y * Math.cos(AZ);
  const y2 = y1 * Math.cos(EL) - z * Math.sin(EL);
  const z2 = y1 * Math.sin(EL) + z * Math.cos(EL);
  return { x: r * x1, y: -r * z2, depth: y2 };
}

export function BlochSphere({ vector, trace = [], size = 150, label }: { vector: V3; trace?: V3[]; size?: number; label: string }) {
  const r = size * 0.38;
  const c = size / 2;
  const ring = (fn: (t: number) => V3) =>
    Array.from({ length: 73 }, (_, i) => {
      const p = project(fn((i / 72) * Math.PI * 2), r);
      return `${i === 0 ? "M" : "L"}${(c + p.x).toFixed(1)},${(c + p.y).toFixed(1)}`;
    }).join("");
  const tip = project(vector, r);
  const axes: { v: V3; text: string }[] = [
    { v: [1, 0, 0], text: "x" },
    { v: [0, 1, 0], text: "y" },
    { v: [0, 0, 1], text: "|1⟩" },
    { v: [0, 0, -1], text: "|0⟩" },
  ];
  return (
    <svg className="bloch" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
      <title>{label}</title>
      <circle cx={c} cy={c} r={r} className="bloch-shell" />
      <path d={ring((t) => [Math.cos(t), Math.sin(t), 0])} transform="" className="bloch-ring" style={{ transform: `translate(0,0)` }} />
      <path d={ring((t) => [Math.cos(t), 0, Math.sin(t)])} className="bloch-ring faint" />
      {axes.map((a) => {
        const p = project(a.v, r);
        return (
          <g key={a.text}>
            <line x1={c} y1={c} x2={c + p.x} y2={c + p.y} className="bloch-axis" />
            <text x={c + p.x * 1.2} y={c + p.y * 1.2 + 3} textAnchor="middle" className="bloch-label">
              {a.text}
            </text>
          </g>
        );
      })}
      {trace.length > 1 ? (
        <path
          d={trace.map((v, i) => {
            const p = project(v, r);
            return `${i === 0 ? "M" : "L"}${(c + p.x).toFixed(1)},${(c + p.y).toFixed(1)}`;
          }).join("")}
          className="bloch-trace"
        />
      ) : null}
      <line x1={c} y1={c} x2={c + tip.x} y2={c + tip.y} className="bloch-vector" />
      <circle cx={c + tip.x} cy={c + tip.y} r={4} className="bloch-tip" />
    </svg>
  );
}
