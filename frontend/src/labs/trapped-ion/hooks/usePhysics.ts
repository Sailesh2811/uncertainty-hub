import { useEffect, useRef, useState } from "react";
import { physics } from "@lab-ti/physics/client";
import type { OpName, Ops } from "@lab-ti/physics/ops";

/**
 * Runs a physics call off the main thread whenever its arguments change.
 *
 * Latest wins: if the slider moves again before an answer arrives, the older
 * answer is dropped. `delay` debounces fast drags. While a request is in
 * flight the previous result stays on screen, so charts update smoothly
 * instead of flashing empty.
 */
export function usePhysics<K extends OpName>(
  op: K,
  args: Parameters<Ops[K]>[0] | null,
  deps: readonly unknown[],
  delay = 30,
): { data: Awaited<ReturnType<Ops[K]>> | null; pending: boolean } {
  const [data, setData] = useState<Awaited<ReturnType<Ops[K]>> | null>(null);
  const [pending, setPending] = useState(false);
  const token = useRef(0);
  useEffect(() => {
    if (args === null) return;
    const mine = (token.current += 1);
    const timer = window.setTimeout(() => {
      setPending(true);
      physics(op, args)
        .then((result) => {
          if (token.current !== mine) return;
          setData(result as Awaited<ReturnType<Ops[K]>>);
          setPending(false);
        })
        .catch(() => {
          if (token.current === mine) setPending(false);
        });
    }, delay);
    return () => window.clearTimeout(timer);
    // The caller lists exactly the values the arguments depend on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, pending };
}
