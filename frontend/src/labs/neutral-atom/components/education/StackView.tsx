import { STACK } from "@lab-na/data/stack";
import { graph } from "@lab-na/systems/graph";

/**
 * The abstraction stack, with a physical address for every layer.
 *
 * Read top to bottom it is the path a problem takes into the machine; the
 * marked layers are the measurement coming back out. The reason it earns its
 * place rather than being a diagram in a document is that every row is a link
 * into the 3D model — the claim "this layer is implemented by that hardware"
 * is checkable by pressing it.
 */
export function StackView({
  onSelect,
  onClose,
}: {
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <section className="stack surface" aria-label="System architecture">
      <header className="stack-head">
        <div>
          <span className="eyebrow">System architecture</span>
          <h2>From a person to a qubit</h2>
        </div>
        <button type="button" className="panel-close" onClick={onClose} aria-label="Close">
          ×
        </button>
      </header>

      <ol className="stack-list">
        {STACK.map((layer, index) => {
          const target = layer.component ? graph.byId.get(layer.component) : undefined;
          const Row = target ? "button" : "div";
          return (
            <li key={layer.id} data-domain={layer.domain} data-returns={layer.returns ?? false}>
              <Row
                {...(target
                  ? { type: "button" as const, onClick: () => onSelect(layer.component!) }
                  : {})}
                className="stack-row"
              >
                <span className="stack-rail" aria-hidden="true">
                  <i />
                  {index < STACK.length - 1 ? <b /> : null}
                </span>
                <span className="stack-text">
                  <span className="stack-title">
                    {layer.label}
                    {layer.returns ? (
                      <span className="ret" title="On the measurement path back out">
                        ↑ return
                      </span>
                    ) : null}
                  </span>
                  <small>{layer.note}</small>
                  {target ? <em>{target.name}</em> : <em className="none">No single component</em>}
                </span>
              </Row>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
