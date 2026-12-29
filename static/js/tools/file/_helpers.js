// path: static/js/tools/file/_helpers.js
// Shared helpers for file_converter tools.

export function sanitizeName(name) {
  return String(name || "file")
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_\-.\u0600-\u06FF]+/g, "_")
    .slice(0, 60) || "file";
}

export function extOf(file) {
  const n = (file && file.name) || "";
  const i = n.lastIndexOf(".");
  return i > 0 ? n.slice(i + 1).toLowerCase() : "bin";
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("خواندن فایل ناموفق بود"));
    r.readAsText(file);
  });
}

export function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error("خواندن فایل ناموفق بود"));
    r.readAsArrayBuffer(file);
  });
}

export function makeFile(blob, name, mime) {
  return new File([blob], name, { type: mime || blob.type || "application/octet-stream" });
}

export async function fileToBytes(file) {
  const buf = await readFileAsArrayBuffer(file);
  return new Uint8Array(buf);
}

export function bytesToBlob(bytes, mime) {
  return new Blob([bytes], { type: mime || "application/octet-stream" });
}

// CSV parser matching text_tools behavior
export function parseCsv(text, sep = ",") {
  const rows = [];
  let row = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQ = false;
      else cur += c;
    } else {
      if (c === '"') inQ = true;
      else if (c === sep) { row.push(cur); cur = ""; }
      else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
      else if (c === "\r") { /* skip */ }
      else cur += c;
    }
  }
  if (cur !== "" || row.length > 0) { row.push(cur); rows.push(row); }
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

export function escapeCsv(v, sep = ",") {
  const s = v === null || v === undefined ? "" : String(v);
  if (s.includes(sep) || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

export function rowsToCsv(rows, sep = ",") {
  return rows.map((r) => r.map((c) => escapeCsv(c, sep)).join(sep)).join("\n");
}

// Validate file size
export function checkSize(file, maxMB = 100) {
  if (!file || typeof file.size !== "number") throw new Error("فایل نامعتبر است");
  if (file.size === 0) throw new Error("فایل خالی است");
  if (file.size > maxMB * 1024 * 1024) {
    throw new Error(`حجم فایل بیش از ${maxMB} مگابایت است`);
  }
}

// Show progress box (reuse pattern from media_tools)
export function createProgressBox(message = "در حال پردازش...") {
  const container = document.getElementById("tool-result") || document.body;
  const box = document.createElement("div");
  box.style.cssText =
    "padding:12px; background:var(--bg-muted); border-radius:8px; margin-bottom:12px;";
  box.innerHTML = `<div class="fp-status" style="font-weight:500">${message}</div>
    <div style="margin-top:6px; font-size:.85em; color:var(--text-muted);">
      پردازش این فایل در مرورگر انجام می‌شود؛ انتشار نتیجه فقط با تأیید اشتراک شماست.
    </div>`;
  container.prepend(box);
  return {
    setStatus(msg) { box.querySelector(".fp-status").textContent = msg; },
    remove() { box.remove(); },
  };
}
