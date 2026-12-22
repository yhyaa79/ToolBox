// path: static/js/core/storage.js
// Abstract storage with namespace + fallback + ephemeral mode.
// In ephemeral mode, nothing is written to localStorage. Ephemeral flag itself
// lives in sessionStorage so it survives navigation within the tab.

const NS = "tbox";
const VERSION = "v1";
const EPHEMERAL_KEY = "tbox:ephemeral";

function key(name) {
  return `${NS}:${name}:${VERSION}`;
}

export function isEphemeral() {
  try {
    return sessionStorage.getItem(EPHEMERAL_KEY) === "1";
  } catch {
    return false;
  }
}

export function setEphemeral(on) {
  try {
    if (on) sessionStorage.setItem(EPHEMERAL_KEY, "1");
    else sessionStorage.removeItem(EPHEMERAL_KEY);
  } catch {
    // ignore
  }
}

export function get(name, fallback = null) {
  if (isEphemeral()) return fallback;
  try {
    const raw = localStorage.getItem(key(name));
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function set(name, value) {
  if (isEphemeral()) return false;
  try {
    localStorage.setItem(key(name), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function remove(name) {
  if (isEphemeral()) return;
  try {
    localStorage.removeItem(key(name));
  } catch {
    // ignore
  }
}

// session-storage helpers (always available, ephemeral-safe)
export function sget(name, fallback = null) {
  try {
    const raw = sessionStorage.getItem(name);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function sset(name, value) {
  try {
    sessionStorage.setItem(name, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}