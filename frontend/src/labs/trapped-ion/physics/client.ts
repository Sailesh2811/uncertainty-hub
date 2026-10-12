import { OPS, type OpName, type Ops } from "./ops";

/**
 * Promise interface to the physics worker.
 *
 * Heavy calls (gate sweeps, shot sampling, transport integration, Langevin
 * cooling) run off the main thread so sliders stay responsive. Where no
 * Worker exists (tests, very old browsers) the same table is called
 * directly, so behaviour is identical and only latency differs.
 */

type Pending = { resolve: (value: unknown) => void; reject: (reason: Error) => void };

let worker: Worker | null = null;
let failed = false;
let counter = 0;
const pending = new Map<number, Pending>();

function ensureWorker(): Worker | null {
  if (failed || typeof Worker === "undefined") return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./worker/physics.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<{ id: number; ok: boolean; result?: unknown; error?: string }>) => {
      const entry = pending.get(event.data.id);
      if (!entry) return;
      pending.delete(event.data.id);
      if (event.data.ok) entry.resolve(event.data.result);
      else entry.reject(new Error(event.data.error));
    };
    worker.onerror = () => {
      // Fall back for everything still in flight and for later calls.
      failed = true;
      worker?.terminate();
      worker = null;
      for (const [, entry] of pending) entry.reject(new Error("physics worker failed"));
      pending.clear();
    };
    return worker;
  } catch {
    failed = true;
    return null;
  }
}

export function physics<K extends OpName>(op: K, args: Parameters<Ops[K]>[0]): Promise<ReturnType<Ops[K]>> {
  const w = ensureWorker();
  if (!w) {
    try {
      return Promise.resolve((OPS[op] as (a: unknown) => unknown)(args) as ReturnType<Ops[K]>);
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  }
  const id = (counter += 1);
  return new Promise<ReturnType<Ops[K]>>((resolve, reject) => {
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
    w.postMessage({ id, op, args });
  }).catch(() => (OPS[op] as (a: unknown) => unknown)(args) as ReturnType<Ops[K]>);
}
