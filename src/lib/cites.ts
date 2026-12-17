import { getCollection } from "astro:content";
import type { Ref } from "./refs";

/** Per-page citation numbering. The page calls setCiteOrder() with ids in order of first appearance
 * (from citeOrder() on its source) before rendering, so numbers never depend on render order. */
type Locals = Record<string, unknown>;

let refMap: Map<string, Ref> | undefined;
export async function allRefs(): Promise<Map<string, Ref>> {
  if (!refMap) refMap = new Map((await getCollection("references")).map((e) => [e.id, e.data]));
  return refMap;
}

export function setCiteOrder(locals: Locals, ids: string[]) {
  locals.citeOrder = [...ids];
}

export function citeNumber(locals: Locals, id: string): number {
  const order = ((locals.citeOrder as string[] | undefined) ??= []);
  let i = order.indexOf(id);
  if (i < 0) { order.push(id); i = order.length - 1; }
  return i + 1;
}

export function nextId(locals: Locals, prefix: string): string {
  const n = ((locals.idCounter as number | undefined) ?? 0) + 1;
  locals.idCounter = n;
  return `${prefix}-${n}`;
}
