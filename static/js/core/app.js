// path: static/js/core/app.js
// Bootstrap. Handles home page listing and tool page form + result + chain + history.

import * as registry from "./registry.js";
import * as ui from "./ui.js";
import * as storage from "./storage.js";
import * as history from "./history.js";
import * as chain from "./chain.js";
import * as netmonitor from "./netmonitor.js";
import * as auth from "./auth.js";

const data = {
  manifest: [],
  tool: null,
  toolMeta: null,
  currentInputs: null,
  currentOutputs: null,
};

// ============================================================
// Boot
// ============================================================
async function boot() {
  netmonitor.install();
  netmonitor.renderIndicator();

  const page = document.body.dataset.page || "";

  if (page === "home") {
    await initHome();
  } else if (page === "tool") {
    await initTool();
  }

  // Auth state (always)
  await auth.refresh();
  auth.renderHeaderState();
  auth.onChange(() => {
    auth.renderHeaderState();
    if (auth.isAuthenticated()) {
      history.mergeGuestToServer().catch(() => {});
    }
  });

  // Ephemeral toggle (tool page only)
  wireEphemeralToggle();

  // Header history button
  const histBtn = document.getElementById("header-history-btn");
  if (histBtn) histBtn.addEventListener("click", openHistoryDrawer);
}

// ============================================================
// Home page
// ============================================================
async function initHome() {
  data.manifest = await registry.loadManifest();
  const searchInput = document.getElementById("home-search");
  const list = document.getElementById("tool-list");
  const catFilters = document.getElementById("category-filters");
  const count = document.getElementById("tool-count");

  if (!searchInput || !list) return;

  const categories = [...new Set(data.manifest.map((t) => t.category))].sort();
  catFilters.innerHTML =
    `<button class="chip active" data-cat="">همه</button>` +
    categories
      .map((c) => `<button class="chip" data-cat="${ui.escapeAttr(c)}">${ui.escapeHtml(c)}</button>`)
      .join("");

  let selectedCat = "";
  let query = "";

  const render = () => {
    const filtered = registry.filterTools(data.manifest, { query, category: selectedCat });
    if (count) count.textContent = `${filtered.length} ابزار`;
    if (filtered.length === 0) {
      list.innerHTML = '<p class="empty-state">ابزاری با این معیار یافت نشد.</p>';
      return;
    }
    list.innerHTML = filtered.map((t) => `
      <a class="tool-card" href="/tool/${encodeURIComponent(t.slug)}/">
        <div class="tool-card-title">${ui.escapeHtml(t.title)}</div>
        <div class="tool-card-desc">${ui.escapeHtml(t.description)}</div>
        ${t.tags?.length ? `<div class="tool-card-tags">${t.tags.slice(0, 4).map((tag) => `<span class="tag">${ui.escapeHtml(tag)}</span>`).join("")}</div>` : ""}
      </a>
    `).join("");
  };

  searchInput.addEventListener("input", (e) => {
    query = e.target.value;
    render();
  });

  catFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    catFilters.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    selectedCat = btn.dataset.cat || "";
    render();
  });

  render();
}

// ============================================================
// Tool page
// ============================================================
async function initTool() {
  data.manifest = await registry.loadManifest();
  const slug = document.body.dataset.toolSlug;
  data.toolMeta = registry.findToolBySlug(data.manifest, slug);

  const container = document.getElementById("tool-container");
  if (!data.toolMeta) {
    container.innerHTML =
      '<div class="error-state">ابزار مورد نظر یافت نشد. <a href="/">بازگشت به خانه</a></div>';
    return;
  }

  let tool;
  try {
    tool = await registry.importTool(data.toolMeta);
  } catch (err) {
    container.innerHTML = `<div class="error-state">بارگذاری ابزار با خطا مواجه شد: ${ui.escapeHtml(String(err.message || err))}</div>`;
    return;
  }

  data.tool = tool;

  if (tool.title) document.title = `${tool.title} | جعبه‌ابزار آنلاین`;
  const titleEl = document.getElementById("tool-title");
  const descEl = document.getElementById("tool-description");
  if (titleEl && tool.title) titleEl.textContent = tool.title;
  if (descEl && tool.description) descEl.textContent = tool.description;

  renderToolForm(tool);
  renderChainBar();

  // Chain URL params
  const params = new URLSearchParams(window.location.search);
  const from = params.get("from");
  const v = params.get("v");
  if (from && v !== null) {
    handleChainIncoming(from, v);
  }

  // Self-test
  if (params.get("selftest") === "1") {
    await runSelfTests(tool);
  }
}

function renderToolForm(tool) {
  const form = document.getElementById("tool-form");
  if (!form) return;
  form.innerHTML = "";

  for (const spec of tool.inputs || []) {
    form.appendChild(buildInputRow(spec));
  }

  const actions = document.createElement("div");
  actions.className = "form-actions";
  actions.innerHTML = `
    <button type="submit" class="btn btn-primary">تبدیل</button>
    <button type="button" class="btn" id="btn-reset">پاک‌سازی</button>
  `;
  form.appendChild(actions);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    await runCompute();
  });

  form.querySelector("#btn-reset").addEventListener("click", () => {
    form.reset();
    clearErrors();
    document.getElementById("tool-result").innerHTML = "";
    data.currentInputs = null;
    data.currentOutputs = null;
  });
}

function buildInputRow(spec) {
  const row = document.createElement("div");
  row.className = "form-row";
  row.dataset.inputName = spec.name;

  const label = document.createElement("label");
  label.className = "form-label";
  label.htmlFor = `input-${spec.name}`;
  label.textContent = spec.label + (spec.required ? " *" : "");
  if (spec.unit) {
    const u = document.createElement("span");
    u.className = "unit-hint";
    u.textContent = ` (${spec.unit})`;
    label.appendChild(u);
  }
  row.appendChild(label);

  if (spec.type === "file") {
    const dz = document.createElement("div");
    dz.className = "dropzone";
    const text = document.createElement("div");
    text.className = "dropzone-text";
    text.textContent = spec.multiple
      ? "فایل‌ها را اینجا رها کنید یا کلیک کنید"
      : "فایل را اینجا رها کنید یا کلیک کنید";
    dz.appendChild(text);
    const input = document.createElement("input");
    input.type = "file";
    input.id = `input-${spec.name}`;
    input.name = spec.name;
    if (spec.accept) input.accept = spec.accept;
    if (spec.required) input.required = true;
    if (spec.multiple) input.multiple = true;
    dz.appendChild(input);
    row.appendChild(dz);
    attachDropzone(dz, input, text);
    const note = document.createElement("p");
    note.className = "dropzone-note";
    note.innerHTML =
      'فایل شما فقط در حافظه مرورگر پردازش می‌شود و هرگز به سرور ارسال نمی‌شود. ' +
      '<a href="#" class="why-link">چطور مطمئن شوم؟</a>';
    note.querySelector(".why-link").addEventListener("click", (e) => {
      e.preventDefault();
      openPrivacyModal();
    });
    row.appendChild(note);
  } else {
    let el;
    switch (spec.type) {
      case "textarea": {
        el = document.createElement("textarea");
        el.rows = 4;
        break;
      }
      case "select": {
        el = document.createElement("select");
        for (const opt of spec.options || []) {
          const o = document.createElement("option");
          o.value = opt.value;
          o.textContent = opt.label;
          el.appendChild(o);
        }
        break;
      }
      case "checkbox": {
        el = document.createElement("input");
        el.type = "checkbox";
        break;
      }
      case "number": {
        el = document.createElement("input");
        el.type = "number";
        el.step = "any";
        break;
      }
      case "date": {
        el = document.createElement("input");
        el.type = "date";
        break;
      }
      default: {
        el = document.createElement("input");
        el.type = "text";
      }
    }
    el.id = `input-${spec.name}`;
    el.name = spec.name;
    if (spec.required) el.required = true;
    row.appendChild(el);
  }

  const err = document.createElement("div");
  err.className = "form-error";
  err.dataset.errorFor = spec.name;
  err.setAttribute("aria-live", "polite");
  row.appendChild(err);

  return row;
}

function attachDropzone(dz, input, textEl) {
  dz.addEventListener("dragover", (e) => {
    e.preventDefault();
    dz.classList.add("dragging");
  });
  dz.addEventListener("dragleave", () => dz.classList.remove("dragging"));
  dz.addEventListener("drop", (e) => {
    e.preventDefault();
    dz.classList.remove("dragging");
    if (e.dataTransfer.files.length) {
      try {
        const dt = new DataTransfer();
        for (const f of e.dataTransfer.files) dt.items.add(f);
        input.files = dt.files;
        textEl.textContent = `فایل: ${input.files[0].name}`;
      } catch {
        ui.toast("امکان خواندن فایل رهاشده نبود", "error");
      }
    }
  });
  input.addEventListener("change", () => {
    if (input.files.length) {
      textEl.textContent = `فایل: ${input.files[0].name}`;
    }
  });
}

function showFieldError(name, message) {
  const el = document.querySelector(`[data-error-for="${name}"]`);
  if (el) el.textContent = message;
}

function clearErrors() {
  document.querySelectorAll(".form-error").forEach((e) => (e.textContent = ""));
}

async function runCompute() {
  if (!data.tool) return;
  const tool = data.tool;

  const inputs = {};
  const errors = [];

  for (const spec of tool.inputs || []) {
    const el = document.querySelector(`#input-${spec.name}`);
    if (!el) continue;
    let value;
    if (spec.type === "file") {
      value = spec.multiple ? Array.from(el.files) : (el.files[0] || null);
    } else if (spec.type === "checkbox") {
      value = el.checked;
    } else if (spec.type === "number") {
      const raw = el.value;
      value = raw === "" ? null : Number(raw);
    } else {
      value = el.value;
    }

    if (spec.required) {
      const empty =
        value === null || value === undefined || value === "" ||
        (spec.type === "file" && !value);
      if (empty) errors.push({ name: spec.name, message: `${spec.label} الزامی است` });
    }
    if (spec.type === "number" && value !== null && value !== undefined && !Number.isFinite(value)) {
      errors.push({ name: spec.name, message: `${spec.label} باید عدد باشد` });
    }
    inputs[spec.name] = value;
  }

  clearErrors();
  if (errors.length) {
    for (const e of errors) showFieldError(e.name, e.message);
    return;
  }

  ui.setBusy(true);
  try {
    const outputs = await tool.compute(inputs, {});
    data.currentInputs = inputs;
    data.currentOutputs = outputs;
    renderResult(outputs, tool);
    await recordHistory(inputs, outputs);
  } catch (err) {
    ui.toast(`خطا در پردازش: ${err.message || err}`, "error", 5000);
  } finally {
    ui.setBusy(false);
  }
}

function renderResult(outputs, tool) {
  const container = document.getElementById("tool-result");
  container.innerHTML = "";
  const outputSpecs = tool.outputs || [];

  for (const spec of outputSpecs) {
    const val = outputs?.[spec.name];
    const card = document.createElement("div");
    card.className = "result-card";

    const label = document.createElement("div");
    label.className = "result-label";
    label.textContent = spec.label + (spec.unit ? ` (${spec.unit})` : "");
    card.appendChild(label);

    if (val instanceof Blob || val instanceof File) {
      // Single blob/file output
      const url = URL.createObjectURL(val);
      const dl = document.createElement("a");
      dl.href = url;
      dl.download = val.name || `result-${spec.name}${extForBlob(val)}`;
      dl.className = "btn btn-primary";
      dl.textContent = "دانلود نتیجه";
      card.appendChild(dl);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } else if (Array.isArray(val)) {
      // Array of files/blobs (e.g., pdf-to-images "files" output)
      const list = document.createElement("div");
      list.style.cssText = "display:flex; flex-direction:column; gap:6px; margin-top:6px";
      for (const item of val) {
        if (item instanceof Blob || item instanceof File) {
          const url = URL.createObjectURL(item);
          const dl = document.createElement("a");
          dl.href = url;
          dl.download = item.name || "file";
          dl.className = "btn btn-small";
          dl.style.justifyContent = "flex-start";
          dl.textContent = `${item.name || "file"} (${Math.round(item.size / 1024 * 10) / 10} KB)`;
          list.appendChild(dl);
          setTimeout(() => URL.revokeObjectURL(url), 60000);
        } else {
          const p = document.createElement("div");
          p.textContent = String(item).slice(0, 200);
          list.appendChild(p);
        }
      }
      card.appendChild(list);
    } else if (typeof val === "string" || typeof val === "number") {
      // String/number: show text + copy + download buttons
      const pre = document.createElement("pre");
      pre.className = "result-value";
      pre.textContent = String(val);
      card.appendChild(pre);

      const btnRow = document.createElement("div");
      btnRow.style.display = "flex";
      btnRow.style.gap = "8px";

      const copy = document.createElement("button");
      copy.type = "button";
      copy.className = "btn btn-small";
      copy.textContent = "کپی";
      copy.addEventListener("click", () => ui.copyToClipboard(String(val)));
      btnRow.appendChild(copy);

      const dl = document.createElement("button");
      dl.type = "button";
      dl.className = "btn btn-small";
      dl.textContent = "دانلود";
      dl.addEventListener("click", () => {
        const blob = new Blob([String(val)], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${spec.name}.txt`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      });
      btnRow.appendChild(dl);
      card.appendChild(btnRow);
    } else if (val !== undefined && val !== null) {
      // JSON / object
      const pre = document.createElement("pre");
      pre.className = "result-value";
      pre.textContent = JSON.stringify(val, null, 2);
      card.appendChild(pre);
    }

    container.appendChild(card);
  }

  // "Continue with this output" button
  const chainBtn = document.createElement("button");
  chainBtn.type = "button";
  chainBtn.className = "btn";
  chainBtn.textContent = "ادامه با این خروجی";
  chainBtn.addEventListener("click", openChainPicker);
  container.appendChild(chainBtn);
}

// path: core/app.js — اگر وجود ندارد اضافه کنید
function extForBlob(blob) {
  const map = {
    "audio/mpeg": ".mp3", "audio/wav": ".wav", "audio/ogg": ".ogg",
    "audio/mp4": ".m4a", "audio/flac": ".flac",
    "video/mp4": ".mp4", "video/webm": ".webm",
    "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp",
    "image/gif": ".gif", "image/svg+xml": ".svg",
    "application/pdf": ".pdf", "application/json": ".json",
    "application/zip": ".zip", "text/plain": ".txt", "text/csv": ".csv",
    "application/xml": ".xml", "text/yaml": ".yaml",
  };
  return map[blob.type] || "";
}

// ============================================================
// Chain
// ============================================================
function renderChainBar() {
  const bar = document.getElementById("chain-bar");
  if (!bar) return;
  const c = chain.load();
  if (!c.length) {
    bar.hidden = true;
    bar.innerHTML = "";
    return;
  }
  bar.hidden = false;
  bar.innerHTML = `
    <span class="chain-label">زنجیره:</span>
    ${c
      .map(
        (step, i) => `
        <span class="chain-step">
          ${ui.escapeHtml(step.title || step.slug)}
          <button type="button" class="chain-remove" data-idx="${i}" aria-label="حذف مرحله">×</button>
        </span>
      `
      )
      .join('<span class="chain-arrow">→</span>')}
    <button type="button" class="btn btn-small" id="chain-clear">پاک‌کردن</button>
  `;
  bar.querySelectorAll(".chain-remove").forEach((btn) => {
    btn.addEventListener("click", () => {
      chain.removeAt(Number(btn.dataset.idx));
      renderChainBar();
    });
  });
  bar.querySelector("#chain-clear").addEventListener("click", () => {
    chain.clear();
    renderChainBar();
  });
}

function handleChainIncoming(fromSlug, v) {
  // Push previous tool to chain
  const prev = registry.findToolBySlug(data.manifest, fromSlug);
  if (prev) {
    chain.push({ slug: fromSlug, title: prev.title });
  }
  // Prefill first compatible input
  if (data.tool) {
    const firstInput = (data.tool.inputs || []).find(
      (i) => i.type === "number" || i.type === "text" || i.type === "textarea"
    );
    if (firstInput) {
      const el = document.querySelector(`#input-${firstInput.name}`);
      if (el) {
        el.value = v;
        ui.toast(`مقدار «${v}» از مرحله قبل پر شد`, "info", 2200);
      }
    }
  }
  renderChainBar();
}

function openChainPicker() {
  if (!data.tool) return;
  const produces = data.tool.producesChain || [];
  const compat = registry.findCompatibleTools(data.manifest, produces, data.tool.slug);

  const content = document.createElement("div");
  if (compat.length === 0) {
    content.innerHTML = '<p class="empty-state">ابزار سازگاری برای ادامه یافت نشد.</p>';
  } else {
    const list = document.createElement("div");
    list.style.display = "flex";
    list.style.flexDirection = "column";
    list.style.gap = "8px";
    list.innerHTML = compat
      .map(
        (t) => `
        <a class="btn" style="justify-content:flex-start" data-slug="${ui.escapeAttr(t.slug)}">
          ${ui.escapeHtml(t.title)}
          <span style="color:var(--text-muted); font-size:.85em">— ${ui.escapeHtml(t.description)}</span>
        </a>
      `
      )
      .join("");
    list.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", async (e) => {
        e.preventDefault();
        await goToNextTool(a.dataset.slug);
      });
    });
    content.appendChild(list);
  }

  ui.openModal({
    title: "ادامه با این خروجی",
    content,
  });
}

async function goToNextTool(nextSlug) {
  if (!data.tool) return;
  chain.push({ slug: data.tool.slug, title: data.tool.title });

  const outputs = data.currentOutputs || {};
  let blobToStore = null;
  let scalarVal = null;

  // Prefer explicit "zip" output for chain (single artifact for multi-file results)
  for (const spec of data.tool.outputs || []) {
    const v = outputs[spec.name];
    if (spec.name === "zip" && (v instanceof Blob || v instanceof File)) {
      blobToStore = v;
      break;
    }
  }
  if (!blobToStore) {
    for (const spec of data.tool.outputs || []) {
      const v = outputs[spec.name];
      if ((v instanceof Blob || v instanceof File) && spec.name !== "files") {
        blobToStore = v;
        break;
      }
    }
  }
  if (!blobToStore) {
    for (const spec of data.tool.outputs || []) {
      const v = outputs[spec.name];
      if (Array.isArray(v) && v.length > 0 && (v[0] instanceof Blob || v[0] instanceof File)) {
        blobToStore = v[0];
        break;
      }
    }
  }
  if (!blobToStore) {
    for (const spec of data.tool.outputs || []) {
      const v = outputs[spec.name];
      if (typeof v === "string" || typeof v === "number") {
        scalarVal = v;
        break;
      }
    }
  }

  let blobKey = null;
  if (blobToStore) {
    blobKey = "chain_" + Date.now().toString(36) + "_" +
      Math.random().toString(36).slice(2, 8);
    try {
      await storeBlob(blobKey, blobToStore);
    } catch (e) {
      console.error("blob store failed:", e);
      blobKey = null;
    }
  }

  const params = new URLSearchParams();
  params.set("from", data.tool.slug);
  if (scalarVal !== null) params.set("v", String(scalarVal));
  if (blobKey) params.set("bf", blobKey);
  window.location.href = `/tool/${encodeURIComponent(nextSlug)}/?${params.toString()}`;
}

// ============================================================
// History
// ============================================================
async function recordHistory(inputs, outputs) {
  if (storage.isEphemeral()) return;
  if (!data.tool) return;

  const item = {
    toolId: data.tool.id,
    toolTitle: data.tool.title,
    inputSummary: summarize(inputs),
    outputSummary: summarize(outputs),
    sizeBytes: estimateSize(inputs, outputs),
  };
  history.add(item);
}

function summarize(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    if (v instanceof File || v instanceof Blob) {
      out[k] = { type: "file", name: v.name || "blob", size: v.size, mime: v.type };
    } else if (typeof v === "string" && v.length > 200) {
      out[k] = v.slice(0, 200) + "…";
    } else if (v && typeof v === "object") {
      try {
        out[k] = JSON.stringify(v).slice(0, 200);
      } catch {
        out[k] = "[object]";
      }
    } else {
      out[k] = v;
    }
  }
  return out;
}

function estimateSize(inputs, outputs) {
  let bytes = 0;
  const walk = (v) => {
    if (v instanceof Blob) bytes += v.size;
    else if (typeof v === "string") bytes += v.length * 2;
    else if (typeof v === "number" || typeof v === "boolean") bytes += 8;
    else if (v && typeof v === "object") for (const x of Object.values(v)) walk(x);
  };
  walk(inputs);
  walk(outputs);
  return bytes;
}

async function openHistoryDrawer() {
  const backdrop = document.createElement("div");
  backdrop.className = "drawer-backdrop";
  backdrop.addEventListener("click", closeHistoryDrawer);

  const drawer = document.createElement("aside");
  drawer.className = "drawer";
  drawer.setAttribute("role", "dialog");
  drawer.setAttribute("aria-label", "تاریخچه");

  drawer.innerHTML = `
    <div class="drawer-header">
      <strong>تاریخچه</strong>
      <button type="button" class="modal-close" id="drawer-close" aria-label="بستن" style="position:static">×</button>
    </div>
    <div class="drawer-body" id="drawer-body"></div>
  `;

  document.body.appendChild(backdrop);
  document.body.appendChild(drawer);

  drawer.querySelector("#drawer-close").addEventListener("click", closeHistoryDrawer);

  await renderHistoryDrawer();
}

function closeHistoryDrawer() {
  document.querySelectorAll(".drawer-backdrop, .drawer").forEach((el) => el.remove());
}

async function renderHistoryDrawer() {
  const body = document.getElementById("drawer-body");
  if (!body) return;

  let items = history.getAll();
  let fromServer = false;

  if (auth.isAuthenticated()) {
    try {
      const serverItems = await history.fetchServerHistory(50);
      items = serverItems.map((s) => ({
        id: `s_${s.id}`,
        serverId: s.id,
        toolId: s.toolId,
        toolTitle: s.toolTitle,
        inputSummary: s.inputSummary,
        outputSummary: s.outputSummary,
        sizeBytes: s.sizeBytes,
        createdAt: s.createdAt,
      }));
      fromServer = true;
    } catch {
      // fall back to local
    }
  }

  let html = "";

  if (!auth.isAuthenticated() && items.length > 0) {
    html += `<p class="history-item-meta">
      تاریخچه فقط روی همین مرورگر ذخیره شده؛ برای نگه‌داشتن آن وارد شوید.
    </p>`;
  }

  if (items.length === 0) {
    html += '<p class="empty-state">تاریخچه خالی است.</p>';
  } else {
    html += items
      .map(
        (it) => `
        <div class="history-item" data-id="${ui.escapeAttr(it.id)}" data-server="${fromServer ? "1" : "0"}">
          <div class="history-item-title">${ui.escapeHtml(it.toolTitle || it.toolId || "")}</div>
          <div class="history-item-meta">
            ${new Date(it.createdAt).toLocaleString("fa-IR")}
            ${it.sizeBytes ? ` · ${formatBytes(it.sizeBytes)}` : ""}
          </div>
          <div class="history-item-meta">${summarizeHtml(it.outputSummary)}</div>
          <div class="history-item-actions">
            <button type="button" class="btn btn-small btn-danger" data-act="del">حذف</button>
          </div>
        </div>
      `
      )
      .join("");
  }

  body.innerHTML = html;

  body.querySelectorAll(".history-item").forEach((el) => {
    el.querySelector('[data-act="del"]').addEventListener("click", async () => {
      const id = el.dataset.id;
      const isServer = el.dataset.server === "1";
      try {
        if (isServer) {
          const serverId = id.replace(/^s_/, "");
          await history.deleteOnServer(serverId);
        } else {
          history.remove(id);
        }
        el.remove();
      } catch (err) {
        ui.toast("حذف ناموفق: " + (err.message || err), "error");
      }
    });
  });
}

function summarizeHtml(summary) {
  if (!summary || typeof summary !== "object") return "";
  return Object.entries(summary)
    .slice(0, 3)
    .map(([k, v]) => {
      if (v && typeof v === "object" && v.type === "file") {
        return `${ui.escapeHtml(k)}: ${ui.escapeHtml(v.name || "فایل")} (${formatBytes(v.size || 0)})`;
      }
      const s = typeof v === "string" ? v : JSON.stringify(v);
      return `${ui.escapeHtml(k)}: ${ui.escapeHtml(String(s).slice(0, 80))}`;
    })
    .join(" · ");
}

function formatBytes(n) {
  if (n < 1024) return `${n} ب`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} ک‌ب`;
  return `${(n / 1024 / 1024).toFixed(2)} م‌ب`;
}

// ============================================================
// Ephemeral toggle
// ============================================================
function wireEphemeralToggle() {
  const toggle = document.getElementById("ephemeral-toggle");
  if (!toggle) return;
  toggle.checked = storage.isEphemeral();
  toggle.addEventListener("change", () => {
    storage.setEphemeral(toggle.checked);
    ui.toast(
      toggle.checked
        ? "حالت خصوصی روشن است — تاریخچه ذخیره نمی‌شود"
        : "حالت خصوصی خاموش شد",
      "info",
      2200
    );
  });
}

// ============================================================
// Privacy modal
// ============================================================
function openPrivacyModal() {
  const counters = netmonitor.getCounters();
  const content = document.createElement("div");
  content.innerHTML = `
    <p>
      تمام پردازش‌های این ابزار در مرورگر شما انجام می‌شود. هیچ بایتی از فایل
      شما به سرور ارسال نمی‌شود. کد تبدیل در جاوااسکریپت روی دستگاه شما اجرا
      می‌شود و فایل‌ها هرگز از مرورگر خارج نمی‌شوند.
    </p>
    <p>
      در گوشه‌ی پایین صفحه یک شمارنده‌ی زنده هست که حجم داده‌های ارسالی به سرور
      را نشان می‌دهد. هنگام یک تبدیل محلی، این عدد روی صفر می‌ماند.
    </p>
    <p style="background:var(--bg-muted);padding:10px;border-radius:6px;font-family:var(--font-mono);font-size:.85em">
      بایت ارسال‌شده (تبدیل محلی): ${counters.userBytes} بایت<br>
      متادیتا/API: ${counters.metaBytes} بایت در ${counters.requests} درخواست
    </p>
    <p>
      می‌توانید خودتان در تب Network مرورگر (F12) بررسی کنید که هنگام یک تبدیل،
      هیچ درخواستی با محتوای فایل شما ارسال نمی‌شود.
    </p>
  `;
  ui.openModal({
    title: "چطور مطمئن شوم؟",
    content,
  });
}

// ============================================================
// Self-test
// ============================================================
async function runSelfTests(tool) {
  const container = document.getElementById("tool-container");
  if (!container) return;
  const box = document.createElement("div");
  box.className = "selftest-box";
  const title = document.createElement("h3");
  title.textContent = "خودآزمایی";
  box.appendChild(title);
  const list = document.createElement("ul");

  for (const [i, ex] of (tool.examples || []).entries()) {
    const li = document.createElement("li");
    try {
      if (ex.test === "buildArgs" && typeof tool.buildArgs === "function") {
        const args = tool.buildArgs("input", "output", ex.inputs || {});
        const ok = JSON.stringify(args) === JSON.stringify(ex.expect);
        li.className = ok ? "pass" : "fail";
        li.textContent = `مثال ${i + 1}: buildArgs ${ok ? "✓ موفق" : "✗ ناموفق"}`;
        if (!ok) {
          li.textContent += ` (انتظار: ${JSON.stringify(ex.expect)} / دریافت: ${JSON.stringify(args)})`;
        }
      } else {
        const actualInputs = typeof ex.inputs === "function" ? ex.inputs() : ex.inputs;
        const out = await tool.compute(actualInputs, {});
        let ok;
        if (typeof ex.validate === "function") {
          ok = await ex.validate(out);
          li.className = ok ? "pass" : "fail";
          li.textContent = `مثال ${i + 1}: ${ok ? "✓ موفق" : "✗ ناموفق"}`;
          if (!ok) li.textContent += ` (خروجی: ${JSON.stringify(out).slice(0, 200)})`;
        } else {
          ok = deepEqual(out, ex.expect);
          li.className = ok ? "pass" : "fail";
          li.textContent = `مثال ${i + 1}: ${ok ? "✓ موفق" : "✗ ناموفق"}`;
          if (!ok) {
            li.textContent += ` (انتظار: ${JSON.stringify(ex.expect).slice(0, 150)} / دریافت: ${JSON.stringify(out).slice(0, 150)})`;
          }
        }
      }
    } catch (err) {
      li.className = "fail";
      li.textContent = `مثال ${i + 1}: ✗ خطا - ${err.message || err}`;
    }
    list.appendChild(li);
  }
  box.appendChild(list);
  container.prepend(box);
}

function deepEqual(a, b) {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return a === b;
  }
}

// ============================================================
// Go
// ============================================================
boot().catch((err) => {
  console.error("[app] boot error:", err);
});