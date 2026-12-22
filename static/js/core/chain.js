// path: static/js/core/chain.js
// Manages tool chain state in sessionStorage.

import * as storage from "./storage.js";

const KEY = "tbox:chain:v1";

export function load() {
  const c = storage.sget(KEY, []);
  return Array.isArray(c) ? c : [];
}

export function save(chain) {
  storage.sset(KEY, chain);
}

export function push(step) {
  const c = load();
  c.push({ ...step, ts: Date.now() });
  save(c);
  return c;
}

export function removeAt(idx) {
  const c = load();
  c.splice(idx, 1);
  save(c);
  return c;
}

export function clear() {
  try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
}