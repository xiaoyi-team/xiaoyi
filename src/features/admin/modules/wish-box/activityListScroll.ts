const positions = new Map<string, number>();
let ready: string | undefined;

export function saveListScroll(key: string, top: number) { positions.set(key, top); }
export function requestListScroll(key: unknown) { if (typeof key === "string" && positions.has(key)) ready = key; }
export function takeListScroll(key: string): number | undefined {
  if (ready !== key) return undefined;
  ready = undefined;
  const value = positions.get(key);
  positions.delete(key);
  return value;
}
