// path: static/js/core/history.js
// Guest history in localStorage. Syncs with API after login.
// File bytes are NEVER stored - only small summaries.

import * as storage from "./storage.js";

const KEY = "history";
const MAX_ITEMS = 50;
const MAX_BYTES = 500 * 1024;
const SERVER_MAX_BYTES = 100 * 1024;

function getCsrfToken() {
  const m = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : "";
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

export function remove(id) {
  const items = getAll().filter((x) => x.id !== id);
  save(items);
}

export function clear() {
  save([]);
}

// Merge local guest history into server once logged in.
export async function mergeGuestToServer() {
  const guest = getAll();
  if (!guest.length) return { created: 0 };
  const small = guest.filter((x) => (x.sizeBytes || 0) <= SERVER_MAX_BYTES);
  if (!small.length) return { created: 0 };

  const res = await fetch("/api/history/bulk-merge/", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": getCsrfToken(),
    },
    body: JSON.stringify({ items: small }),
  });
  if (!res.ok) return { created: 0 };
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