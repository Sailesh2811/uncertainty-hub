/// <reference lib="webworker" />
import { OPS, type OpName, type OpContext } from "../ops";

type Request = { id: number; op: OpName; args: unknown };

/**
 * One request at a time (the client queues the rest). Long operations report
 * `{ id, progress }` while they run; cancelling is done by the client
 * terminating this worker, which is the only way to stop a synchronous loop.
 */
self.onmessage = async (event: MessageEvent<Request>) => {
  const { id, op, args } = event.data;
  const ctx: OpContext = { progress: (fraction) => self.postMessage({ id, progress: fraction }) };
  try {
    const fn = OPS[op] as (a: unknown, c: OpContext) => unknown;
    const result = await fn(args, ctx);
    self.postMessage({ id, ok: true, result });
  } catch (error) {
    self.postMessage({ id, ok: false, error: error instanceof Error ? error.message : String(error) });
  }
};
