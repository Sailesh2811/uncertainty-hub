import { useEffect, useRef, useState } from "react";
import { physicsJob, Superseded } from "@lab-na/physics/client";
import type { OpName, Ops } from "@lab-na/physics/ops";

/**
 * Runs a physics call off the main thread whenever its arguments change.
 *
 * Latest wins: if the slider moves again before an answer arrives, the older
 * answer is dropped. `delay` debounces fast drags. While a request is in
 * flight the previous result stays on screen, so charts update smoothly
 * instead of flashing empty. `progress` runs from 0 to 1 for operations that
 * report it, and a heavy request that is no longer wanted is cancelled.
 */
export function usePhysics<K extends OpName>(
  op: K,
  args: Parameters<Ops[K]>[0] | null,
  deps: readonly unknown[],
  delay = 30,
): { data: Awaited<ReturnType<Ops[K]>> | null; pending: boolean; progress: number } {
  const [data, setData] = useState<Awaited<ReturnType<Ops[K]>> | null>(null);
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState(0);
  const token = useRef(0);
  useEffect(() => {
    if (args === null) return;
    const mine = (token.current += 1);
    let cancel: (() => void) | null = null;
    const timer = window.setTimeout(() => {
      setPending(true);
      setProgress(0);
      const job = physicsJob(op, args, {
        onProgress: (f) => {
          if (token.current === mine) setProgress(f);
        },
      });
      cancel = job.cancel;
      job.promise
        .then((result) => {
          if (token.current !== mine) return;
          setData(result as Awaited<ReturnType<Ops[K]>>);
          setPending(false);
          setProgress(1);
        })
        .catch((error: unknown) => {
          if (error instanceof Superseded) return;
          if (token.current === mine) setPending(false);
        });
    }, delay);
    return () => {
      window.clearTimeout(timer);
      // A heavy run for stale arguments is stopped; light ones simply finish and are dropped.
      cancel?.();
    };
    // The caller lists exactly the values the arguments depend on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, pending, progress };
}
