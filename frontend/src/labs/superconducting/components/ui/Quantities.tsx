import type { Quantity } from "@lab-sc/data/schema";

/**
 * Renders numbers with their claim status attached.
 *
 * The badge is not decoration. Superconducting machines vary enormously
 * between labs and generations, so a reader needs to know whether "10 mK" is a
 * constant, a typical figure, or one design's choice — and the only reliable
 * way to guarantee that is to make the class impossible to omit at the point
 * of authoring and impossible to hide at the point of display.
 */
const CLASS_TITLE: Record<Quantity["class"], string> = {
  computed: "Computed live from the current settings by the simulation",
  typical: "Representative of current devices, not a constant",
  approximate: "Rounded or accurate to an order of magnitude",
  "architecture-dependent": "Varies materially between designs and vendors",
  illustrative: "Chosen to make a point; not a measurement",
};

export function Quantities({ items }: { items: Quantity[] }) {
  if (items.length === 0) return null;
  return (
    <dl className="quantities">
      {items.map((item, index) => (
        <div className="quantity" key={`${item.label}-${index}`}>
          <dt>{item.label}</dt>
          <dd>
            <span className="num">{item.value}</span>
            {item.unit ? <span className="unit">{item.unit}</span> : null}
            <span className={`vclass ${item.class}`} title={CLASS_TITLE[item.class]}>
              {item.class === "architecture-dependent" ? "arch-dep" : item.class}
            </span>
          </dd>
          {/* A dd, not a p: a dl's groups may hold only dt and dd. */}
          {item.note ? <dd className="note">{item.note}</dd> : null}
        </div>
      ))}
    </dl>
  );
}
