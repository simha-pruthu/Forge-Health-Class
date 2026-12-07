/** One shared id generator (bug #11): crypto.randomUUID with a fallback for plain HTTP. */
export function newId(): string {
  return globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2)
}
