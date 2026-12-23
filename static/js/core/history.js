// path: static/js/core/history.js
// Guest history in localStorage. Syncs with API after login.
// File bytes are NEVER stored. Full text stays in this browser only;
// the server receives the same short summaries as before.

import * as storage from "./storage.js";

const KEY = "history";
const MAX_ITEMS = 50;
const MAX_BYTES = 500 * 1024;
const SERVER_MAX_BYTES = 100 * 1024;

function getCsrfToken() {
  const m = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : "";
}

function jsonHeaders() {
  return { "Content-Type": "application/json", "X-CSRFToken": getCsrfToken() };
}

export function getAll() {
  const items = storage.get(KEY, []);
  return Array.isArray(items) ? items : [];
}

function save(items) {
  storage.set(KEY, items);
}

function totalBytes(items) {
  try { return JSON.stringify(items).length * 2; } catch { return 0; }
}

function trim(items) {
  // FIFO: remove oldest until within limits
  while (items.length > MAX_ITEMS) items.pop();
  while (items.length > 1 && totalBytes(items) > MAX_BYTES) items.pop();
  return items;
}

export function add(item) {
  if (storage.isEphemeral()) return null;
  const items = getAll();
  const entry = {
    id: "h_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8),
    createdAt: new Date().toISOString(),
    ...item,
  };
  items.unshift(entry);
  trim(items);
  save(items);
  return entry;
}

function update(id, patch) {
  save(getAll().map((x) => (x.id === id ? { ...x, ...patch } : x)));
}

export function remove(id) {
  save(getAll().filter((x) => x.id !== id));
}

export function clear() {
  save([]);
}

// فقط خلاصه‌ی کوتاه به سرور می‌رود (بدون فیلد data)
function forServer(x) {
  const body = {
    toolId: x.toolSlug || x.toolId,
    toolTitle: x.toolTitle,
    inputSummary: x.inputSummary,
    outputSummary: x.outputSummary,
  };
  body.sizeBytes = JSON.stringify(body).length * 2;
  return body;
}

// Save one new entry to the server (authenticated user)
export async function pushToServer(entry) {
  const body = forServer(entry);
  if (body.sizeBytes > SERVER_MAX_BYTES) return;
  const res = await fetch("/api/history/", {
    method: "POST",
    credentials: "same-origin",
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) return;
  const data = await res.json();
  update(entry.id, { serverId: data.id, synced: true });
}

// Merge local guest history into server once logged in.
export async function mergeGuestToServer() {
  const pending = getAll().filter((x) => !x.synced);
  if (!pending.length) return { created: 0 };

  const res = await fetch("/api/history/bulk-merge/", {
    method: "POST",
    credentials: "same-origin",
    headers: jsonHeaders(),
    body: JSON.stringify({ items: pending.map(forServer) }),
  });
  if (!res.ok) return { created: 0 };
  const ids = new Set(pending.map((x) => x.id));
  save(getAll().map((x) => (ids.has(x.id) ? { ...x, synced: true } : x)));
  return res.json();
}

// Fetch server history (authenticated user)
export async function fetchServerHistory(limit = 50) {
  const res = await fetch(`/api/history/?limit=${limit}`, {
    credentials: "same-origin",
  });
  if (!res.ok) throw new Error("دریافت تاریخچه از سرور ناموفق بود");
  const data = await res.json();
  return data.items || [];
}

export async function deleteOnServer(id) {
  const res = await fetch(`/api/history/${encodeURIComponent(id)}/`, {
    method: "DELETE",
    credentials: "same-origin",
    headers: { "X-CSRFToken": getCsrfToken() },
  });
  return res.ok;
}