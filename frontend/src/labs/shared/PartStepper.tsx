import { useLayoutEffect, useState } from "react";

/**
 * Previous and next part, in the order the rail lists them.
 *
 * Walking a machine one marker at a time means finding the next marker on a
 * rotating model; this lets the reader step through every part from the
 * inspector instead. The order is read from the rail's own rows
 * (`[data-part-id]`), so it is exactly what the reader sees there, search
 * filter included, and it cannot drift from a second list kept here.
 */
export function PartStepper({ selected, onSelect }: { selected: string; onSelect: (id: string) => void }) {
  const [order, setOrder] = useState<string[]>([]);

  useLayoutEffect(() => {
    const read = () =>
      setOrder(
        Array.from(document.querySelectorAll<HTMLElement>(".rail [data-part-id]")).map(
          (row) => row.dataset.partId ?? "",
        ),
      );
    read();
    const rail = document.querySelector(".rail");
    if (!rail) return;
    const observer = new MutationObserver(read);
    observer.observe(rail, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [selected]);

  const index = order.indexOf(selected);
  if (index < 0 || order.length < 2) return null;
  const previous = order[(index - 1 + order.length) % order.length]!;
  const next = order[(index + 1) % order.length]!;

  return (
    <nav className="part-stepper" aria-label="Step through the parts">
      <button type="button" onClick={() => onSelect(previous)}>
        <span aria-hidden="true">‹</span> Previous
      </button>
      <span className="part-stepper-count num" aria-live="polite">
        {index + 1} of {order.length}
      </span>
      <button type="button" onClick={() => onSelect(next)}>
        Next <span aria-hidden="true">›</span>
      </button>
    </nav>
  );
}
