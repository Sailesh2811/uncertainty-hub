import type { Quantity } from "@lab-na/data/schema";

/**
 * Renders numbers with their claim status attached.
 *
 * The badge is not decoration. Neutral atom machines vary between labs and
 * species, so a reader needs to know whether "2.5 MHz" is a constant, a
 * typical figure, one design's choice or the output of the running model, and
 * the only reliable way to guarantee that is to make the class impossible to
 * omit at the point of authoring and impossible to hide at the point of
 * display.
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
            <span className="num" title={item.source ? `Source: ${item.source}` : undefined}>{item.value}</span>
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
