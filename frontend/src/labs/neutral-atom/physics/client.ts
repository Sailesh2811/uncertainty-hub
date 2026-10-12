import { OPS, type OpName, type Ops, type OpContext } from "./ops";

/**
 * Promise interface to the physics worker.
 *
 * Heavy calls (the many-body solver, rearrangement statistics, gate error
 * budgets, Gerchberg-Saxton) run off the main thread so sliders stay
 * responsive. Where no Worker exists (tests, very old browsers) the same
 * table is called directly, so behaviour is identical and only latency
 * differs.
 *
 * The client keeps a queue and sends one request at a time:
 *  - a newer request for an operation replaces an older one still waiting;
 *  - for operations listed in `HEAVY`, a newer request also cancels the one
 *    running, by terminating the worker (the only way to stop a synchronous
 *    loop) and starting a fresh one;
 *  - progress callbacks receive a number from 0 to 1 while a request runs.
 */

export class Superseded extends Error {
  constructor() {
    super("superseded by a newer request");
    this.name = "Superseded";
  }
}

type Result<K extends OpName> = Awaited<ReturnType<Ops[K]>>;

type Entry = {
  id: number;
  op: OpName;
  args: unknown;
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
  onProgress: ((fraction: number) => void) | undefined;
};

/** Operations whose stale runs are worth killing. */
const HEAVY = new Set<OpName>(["analog", "rearrangeStats", "rearrangeBenchmark", "rearrangeScaling", "gateBudget", "manyBodyRun", "hologram"]);

let worker: Worker | null = null;
let failed = false;
let counter = 0;
let running: Entry | null = null;
const queue: Entry[] = [];

function spawn(): Worker | null {
  if (failed || typeof Worker === "undefined") return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./worker/physics.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<{ id: number; progress?: number; ok?: boolean; result?: unknown; error?: string }>) => {
      const entry = running;
      if (!entry || entry.id !== event.data.id) return;
      if (event.data.progress !== undefined) {
        entry.onProgress?.(event.data.progress);
        return;
      }
      running = null;
      if (event.data.ok) entry.resolve(event.data.result);
      else entry.reject(new Error(event.data.error));
      pump();
    };
    worker.onerror = () => {
      // The worker itself crashed: run what is in flight here, and everything after.
      failed = true;
      worker?.terminate();
      worker = null;
      const stuck = running;
      running = null;
      if (stuck) void runLocal(stuck).finally(pump);
      else pump();
    };
    return worker;
  } catch {
    failed = true;
    return null;
  }
}

async function runLocal(entry: Entry): Promise<void> {
  try {
    const ctx: OpContext = { progress: (f) => entry.onProgress?.(f) };
    entry.resolve(await (OPS[entry.op] as (a: unknown, c: OpContext) => unknown)(entry.args, ctx));
  } catch (error) {
    entry.reject(error instanceof Error ? error : new Error(String(error)));
  }
}

function pump(): void {
  if (running) return;
  const next = queue.shift();
  if (!next) return;
  const w = spawn();
  if (!w) {
    running = next;
    void runLocal(next).finally(() => {
      running = null;
      pump();
    });
    return;
  }
  running = next;
  w.postMessage({ id: next.id, op: next.op, args: next.args });
}

function killWorker(): void {
  worker?.terminate();
  worker = null;
}

export type Job<T> = { promise: Promise<T>; cancel: () => void };

export function physicsJob<K extends OpName>(op: K, args: Parameters<Ops[K]>[0], options: { onProgress?: (fraction: number) => void } = {}): Job<Result<K>> {
  // Replace queued requests of the same operation.
  for (let i = queue.length - 1; i >= 0; i -= 1) {
    if (queue[i]!.op === op) {
      queue[i]!.reject(new Superseded());
      queue.splice(i, 1);
    }
  }
  if (running && running.op === op && HEAVY.has(op) && worker) {
    const stale = running;
    running = null;
    killWorker();
    stale.reject(new Superseded());
  }
  const id = (counter += 1);
  let entry!: Entry;
  const promise = new Promise<Result<K>>((resolve, reject) => {
    entry = { id, op, args, resolve: resolve as (v: unknown) => void, reject, onProgress: options.onProgress };
  });
  queue.push(entry);
  pump();
  const cancel = () => {
    const qi = queue.indexOf(entry);
    if (qi >= 0) {
      queue.splice(qi, 1);
      entry.reject(new Superseded());
    } else if (running === entry) {
      running = null;
      killWorker();
      entry.reject(new Superseded());
      pump();
    }
  };
  return { promise, cancel };
}

export function physics<K extends OpName>(op: K, args: Parameters<Ops[K]>[0], options?: { onProgress?: (fraction: number) => void }): Promise<Result<K>> {
  return physicsJob(op, args, options).promise;
}
