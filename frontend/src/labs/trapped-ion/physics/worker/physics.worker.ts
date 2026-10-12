/// <reference lib="webworker" />
import { OPS, type OpName } from "../ops";

type Request = { id: number; op: OpName; args: unknown };

self.onmessage = (event: MessageEvent<Request>) => {
  const { id, op, args } = event.data;
  try {
    const fn = OPS[op] as (a: unknown) => unknown;
    self.postMessage({ id, ok: true, result: fn(args) });
  } catch (error) {
    self.postMessage({ id, ok: false, error: error instanceof Error ? error.message : String(error) });
  }
};
