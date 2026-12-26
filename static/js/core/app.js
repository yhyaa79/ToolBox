// path: static/js/core/app.js
// Bootstrap. Handles home page listing and tool page form + result + chain + history.

import * as registry from "./registry.js";
import * as ui from "./ui.js";
import * as storage from "./storage.js";
import * as history from "./history.js";
import * as chain from "./chain.js";
import * as netmonitor from "./netmonitor.js";
import * as auth from "./auth.js";
import { icon, kindOf, toolKind, catName } from "./icons.js";
import { search, normalize } from "./search.js";
import { filePreview, fileKind } from "./preview.js";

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

  // دکمه‌های سربرگ قبل از هر کار دیگری فعال می‌شوند
  wireEphemeralToggle();
  const histBtn = document.getElementById("header-history-btn");
  if (histBtn) histBtn.addEventListener("click", openHistoryDrawer);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeHistoryDrawer();
  });

  const authReady = auth.refresh().then(() => {
    auth.renderHeaderState();
    auth.onChange(() => {
      auth.renderHeaderState();
      if (auth.isAuthenticated()) {
        history.mergeGuestToServer().catch(() => {});
      }
    });
  });

  const page = document.body.dataset.page || "";
  try {
    if (page === "home") await initHome();
    else if (page === "tool") await initTool();
  } catch (err) {
    console.error("[app] page error:", err);
    const box = document.getElementById(page === "home" ? "tool-list" : "tool-container");
    if (box) box.innerHTML = `<div class="error-state">${ui.escapeHtml(String(err.message || err))}</div>`;
  }
  await authReady;
}

// ============================================================
// Home page
// ============================================================
const FAV_KEY = "favorites";

function getFavorites() {
  const f = storage.get(FAV_KEY, []);
  return Array.isArray(f) ? f : [];
}

// نام فارسی دسته‌ی هر ابزار
function categoryOf(t) {
  const root = t.category.split("/")[0];
  return ({ calculator: "حساب و تاریخ", unit_converter: "تبدیل واحد", image_tools: "عکس", media_tools: "صدا و ویدیو", file_converter: "فایل و PDF", text_tools: "متن" })[root] || t.categoryTitle || catName(t.category, t.slug);
}

// هر دسته رنگ خودش را دارد؛ ابزارها هم همان رنگ دسته را می‌گیرند
const HUES = [222, 265, 172, 28, 340, 198, 140, 46, 302, 8];

function kindFor(t) {
  const names = [...new Set(data.manifest.map(categoryOf))];
  const i = Math.max(0, names.indexOf(categoryOf(t)));
  return { icon: toolKind(t).icon, hue: HUES[i % HUES.length] };
}

function toolCard(t, favs) {
  const k = kindFor(t);
  const on = favs.includes(t.slug);
  return `
    <div class="tool-card-wrap tinted" style="--hue:${k.hue}">
      <a class="tool-card" href="/tool/${encodeURIComponent(t.slug)}/">
        <span class="tile-ic">${icon(k.icon)}</span>
        <span class="tool-card-body">
          <span class="tool-card-title">${ui.escapeHtml(t.title)}</span>
          <span class="tool-card-desc">${ui.escapeHtml(t.description)}</span>
        </span>
      </a>
      <button type="button" class="icon-btn fav-btn ${on ? "on" : ""}" data-fav="${ui.escapeAttr(t.slug)}"
              aria-pressed="${on}" aria-label="نشان کردن ${ui.escapeAttr(t.title)}" data-tip="نشان کردن">${icon("star")}</button>
    </div>`;
}

async function initHome() {
  data.manifest = await registry.loadManifest();
  const searchInput = document.getElementById("home-search");
  const list = document.getElementById("tool-list");
  const catFilters = document.getElementById("category-filters");
  const count = document.getElementById("tool-count");
  const tagCloud = document.getElementById("tag-cloud");
  const quick = document.getElementById("quick-section");

  if (!searchInput || !list) return;

  let selectedCat = "";
  let query = "";

  const priorities = ["date-converter", "unit-converter", "compress", "resize", "crop", "any-to-jpg", "image-info", "strip-metadata", "images-to-pdf", "pdf-merge", "pdf-split", "pdf-compress", "pdf-to-text", "txt-to-pdf", "word-count", "remove-duplicates-lines", "sort-lines", "reverse", "mp4-to-mp3", "video-compress", "mute", "trim", "audio-trim", "wav-to-mp3", "audio-info", "percentage-calculator", "age-calculator"];
  const priority = t => { const i = priorities.indexOf(t.slug); return i < 0 ? 999 : i; };
  data.manifest.sort((a,b) => priority(a) - priority(b));
  const categories = ["حساب و تاریخ", "تبدیل واحد", "عکس", "فایل و PDF", "صدا و ویدیو", "متن"].filter(name => data.manifest.some(t => categoryOf(t) === name));
  catFilters.innerHTML = ["", ...categories].map((name) => {
    const tools = name ? data.manifest.filter((t) => categoryOf(t) === name) : data.manifest;
    const k = name
      ? { icon: kindOf(tools[0].category, tools[0].slug).icon, hue: kindFor(tools[0]).hue }
      : { icon: "grid", hue: HUES[0] };
    return `
      <button type="button" class="cat-card tinted ${name === "" ? "active" : ""}" style="--hue:${k.hue}" data-cat="${ui.escapeAttr(name)}" aria-pressed="${name === ""}">
        <span class="tile-ic">${icon(k.icon)}</span>
        <span>${name ? ui.escapeHtml(name) : "همه"}<small>${tools.length.toLocaleString("fa-IR")} ابزار</small></span>
      </button>`;
  }).join("");

  const suggestions = ["تبدیل وزن", "تبدیل تاریخ", "کم کردن حجم عکس", "شمارش کلمات"];
  if (tagCloud) tagCloud.innerHTML = suggestions.map((tag) => `<button type="button" class="chip" data-tag="${ui.escapeAttr(tag)}">${ui.escapeHtml(tag)}</button>`).join("");
  let expanded = false;
  const popular = ["date-converter", "unit-converter", "compress", "percentage-calculator", "word-count", "images-to-pdf"];
  const resetSearch = document.getElementById("search-clear");
  resetSearch?.addEventListener("click", () => { searchInput.value = ""; setQuery(""); searchInput.focus(); });

  // ابزارهای نشان‌شده و اخیراً استفاده‌شده
  const renderQuick = () => {
    if (!quick) return;
    const favs = getFavorites();
    const recent = history.getAll().map((h) => findToolForHistory(h)?.slug).filter(Boolean);
    const slugs = [...new Set([...favs, ...recent])].slice(0, 6);
    const tools = slugs.map((s) => registry.findToolBySlug(data.manifest, s)).filter(Boolean);
    quick.hidden = !tools.length || !!selectedCat;
    quick.innerHTML = `<h2>دم دست شما</h2><div class="tool-grid">${tools.map((t) => toolCard(t, favs)).join("")}</div>`;
  };

  const main = document.querySelector("main");
  const grid = (tools, favs) => `<div class="tool-grid">${tools.map((t) => toolCard(t, favs)).join("")}</div>`;
  const fa = (n) => n.toLocaleString("fa-IR");

  const render = () => {
    const favs = getFavorites();
    const searching = !!normalize(query);
    if (resetSearch) resetSearch.hidden = !query;
    document.getElementById("listing-title").textContent = searching ? "نتیجهٔ جستجو" : selectedCat || (expanded ? "همهٔ ابزارها" : "کارهای روزمره");
    main.classList.toggle("searching", searching);
    renderQuick();

    if (searching) {
      const { found } = search(data.manifest, query, categoryOf);
      count.textContent = `${fa(found.length)} نتیجه`;
      if (found.length) {
        list.innerHTML = grid(found, favs);
      } else {
        list.innerHTML = `<div class="empty-state">${icon("search")}<p>ابزاری برای «${ui.escapeHtml(query)}» پیدا نشد. نام کوتاه‌تری بنویسید یا جستجو را پاک کنید.</p><button type="button" class="btn" id="empty-clear">پاک کردن جستجو</button></div>`;
      }
      document.getElementById("empty-clear")?.addEventListener("click", () => { searchInput.value = ""; setQuery(""); searchInput.focus(); });
      return;
    }

    const filtered = selectedCat ? data.manifest.filter((t) => categoryOf(t) === selectedCat) : data.manifest;
    const shown = expanded ? filtered : selectedCat ? filtered.slice(0, 8) : popular.map((slug) => filtered.find((t) => t.slug === slug)).filter(Boolean);
    count.textContent = `${fa(shown.length)} از ${fa(filtered.length)} ابزار`;
    list.innerHTML = grid(shown, favs) + (shown.length < filtered.length ? '<button type="button" class="btn browse-more" id="show-more">دیدن همهٔ ابزارهای این بخش</button>' : "");
    document.getElementById("show-more")?.addEventListener("click", () => { expanded = true; render(); });
  };

  const selectCategory = (name) => {
    selectedCat = name;
    expanded = false;
    catFilters.querySelectorAll(".cat-card").forEach((c) => { c.classList.toggle("active", c.dataset.cat === name); c.setAttribute("aria-pressed", String(c.dataset.cat === name)); });
  };

  const setQuery = (value) => {
    query = value.trim();
    if (query) selectCategory("");
    tagCloud?.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c.dataset.tag === query));
    render();
  };

  searchInput.addEventListener("input", (e) => setQuery(e.target.value));
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); document.getElementById("listing-title")?.scrollIntoView({block:"start"}); }
  });

  tagCloud?.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    searchInput.value = btn.classList.contains("active") ? "" : btn.dataset.tag;
    setQuery(searchInput.value);
  });

  catFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".cat-card");
    if (!btn) return;
    searchInput.value = "";
    setQuery("");
    selectCategory(btn.dataset.cat);
    render();
    count.closest(".home-section").scrollIntoView();
  });

  document.querySelector("main").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-fav]");
    if (!btn) return;
    const slug = btn.dataset.fav;
    const favs = getFavorites();
    const next = favs.includes(slug) ? favs.filter((s) => s !== slug) : [slug, ...favs];
    if (!storage.set(FAV_KEY, next)) ui.toast("در حالت خصوصی ذخیره نمی‌شود");
    render();
  });

  setQuery(searchInput.value);
  if (new URLSearchParams(location.search).has("focus")) searchInput.focus();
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

  const kind = kindFor(data.toolMeta);
  const badge = document.getElementById("tool-badge");
  if (badge) {
    badge.className = "tile-ic tinted";
    badge.style.setProperty("--hue", kind.hue);
    badge.innerHTML = icon(kind.icon);
  }

  renderToolForm(tool);
  renderEmptyOutput();
  renderChainBar();
  renderRelated();

  // Chain URL params
  const params = new URLSearchParams(window.location.search);
  const from = params.get("from");
  const v = params.get("v");
  if (from) {
    await handleChainIncoming(v, params.get("bf"));
  }
  if (params.get("h")) restoreFromHistory();

  // Self-test
  if (params.get("selftest") === "1") {
    await runSelfTests(tool);
  }
}

function renderToolForm(tool) {
  const form = document.getElementById("tool-form");
  if (!form) return;
  form.innerHTML = "";

  const advanced = document.createElement("details");
  advanced.className = "advanced-settings";
  advanced.innerHTML = '<summary>تنظیمات بیشتر <small>اختیاری</small></summary>';
  for (const spec of tool.inputs || []) {
    (spec.advanced ? advanced : form).appendChild(buildInputRow(spec));
  }
  if (advanced.children.length > 1) form.appendChild(advanced);
  const feedback = document.createElement("div");
  feedback.id = "compute-feedback";
  feedback.setAttribute("role", "status");
  form.appendChild(feedback);

  const example = (tool.examples || []).find((ex) =>
    !ex.test && ex.inputs && typeof ex.inputs === "object" &&
    Object.values(ex.inputs).every((v) => ["string", "number", "boolean"].includes(typeof v))
  );

  const actions = document.createElement("div");
  actions.className = "form-actions";
  actions.innerHTML = `
    <button type="submit" class="btn btn-primary btn-run">${icon("wand")} دریافت نتیجه</button>
    ${example ? `<button type="button" class="icon-btn boxed" id="btn-example" data-tip="امتحان با نمونه" aria-label="امتحان با نمونه">${icon("play")} امتحان با نمونه</button>` : ""}
    <button type="button" class="icon-btn boxed" id="btn-reset" data-tip="پاک کردن" aria-label="پاک کردن">${icon("eraser")} پاک کردن</button>
  `;
  form.appendChild(actions);
  const syncFields = () => {
    for (const spec of tool.inputs || []) {
      const el = document.getElementById(`input-${spec.name}`);
      if (spec.dependsOn) {
        const source = document.getElementById(`input-${spec.dependsOn}`);
        const group = source.value.split(":")[0];
        const allowed = spec.options.filter(o => o.value.startsWith(`${group}:`));
        const value = el.value;
        el.replaceChildren(...allowed.map(o => Object.assign(document.createElement("option"), {value:o.value,textContent:o.label,defaultSelected:o.value === String(spec.default)})));
        el.value = allowed.some(o => o.value === value) ? value : allowed[0].value;
      }
      if (spec.visibleWhen) {
        const visible = spec.visibleWhen.values.includes(document.getElementById(`input-${spec.visibleWhen.field}`).value);
        el.closest(".form-row").hidden = !visible;
        el.disabled = !visible;
      }
    }
  };
  form.addEventListener("change", syncFields);
  form.addEventListener("reset", () => queueMicrotask(syncFields));
  syncFields();
  tool.enhanceForm?.(form);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    await runCompute();
  });
  form.addEventListener("input", onInputChange);
  form.addEventListener("change", onInputChange);

  form.querySelector("#btn-example")?.addEventListener("click", async () => {
    fillInputs(example.inputs);
    syncFields();
    await runCompute();
  });

  form.querySelector("#btn-reset").addEventListener("click", () => {
    form.reset();
    form.querySelectorAll('input[type="file"]').forEach((i) => i.dispatchEvent(new Event("change")));
    clearErrors();
    document.getElementById("compute-feedback").textContent = "";
    data.currentInputs = null;
    data.currentOutputs = null;
    renderEmptyOutput();
  });
}

function fillInputs(values) {
  for (const spec of data.tool.inputs || []) {
    const el = document.getElementById(`input-${spec.name}`);
    const v = values?.[spec.name];
    if (!el || spec.type === "file" || v === undefined || v === null) continue;
    if (spec.type === "checkbox") el.checked = !!v;
    else el.value = v;
  }
}

function hasInput() {
  return (data.tool.inputs || []).some((spec) => {
    const el = document.getElementById(`input-${spec.name}`);
    if (!el || spec.type === "select" || spec.type === "checkbox") return false;
    return spec.type === "file" ? el.files.length > 0 : el.value.trim() !== "";
  });
}

function setFlow(state) {
  const flow = document.getElementById("flow");
  if (flow) flow.dataset.state = state;
}

function onInputChange() {
  if (!data.currentOutputs) return setFlow(hasInput() ? "ready" : "idle");
  setFlow("ready");
  document.getElementById("output-panel")?.classList.add("stale");
  document.getElementById("compute-feedback").textContent = "اطلاعات تغییر کرد؛ برای نتیجهٔ تازه دوباره «دریافت نتیجه» را بزنید.";
  const note = document.getElementById("stale-note");
  if (note) note.hidden = false;
}

let resultUrls = [];

function resetOutput(hasResult) {
  resultUrls.forEach((u) => URL.revokeObjectURL(u));
  resultUrls = [];
  const panel = document.getElementById("output-panel");
  panel?.classList.remove("stale");
  panel?.classList.toggle("has-result", hasResult);
  const note = document.getElementById("stale-note");
  if (note) note.hidden = true;
}

function objectUrl(blob) {
  const url = URL.createObjectURL(blob);
  resultUrls.push(url);
  return url;
}

const KIND_KEY = "outkinds";

// نوع خروجی را حدس می‌زند؛ بعد از اولین اجرا، نوع واقعی به خاطر سپرده می‌شود
function outputKinds() {
  const tool = data.tool;
  const learned = storage.get(KIND_KEY, {})?.[data.toolMeta.slug];
  if (learned?.length) return learned;

  const guess = (text) => {
    const s = text.toLowerCase();
    if (/zip|archive|فشرده‌شده/.test(s)) return "file";
    if (/image|photo|png|jpe?g|webp|heic|عکس|تصویر/.test(s)) return "image";
    if (/video|mp4|webm|ویدیو|ویدئو|فیلم/.test(s)) return "video";
    if (/audio|mp3|wav|صدا|صوت|آهنگ/.test(s)) return "audio";
    if (/pdf/.test(s)) return "pdf";
    return null;
  };
  const accept = (tool.inputs || []).filter((i) => i.type === "file").map((i) => i.accept || "").join(" ");

  return (tool.outputs || [{}]).map((spec) => {
    if (["image", "video", "audio", "pdf", "file", "text", "number"].includes(spec.type)) return spec.type;
    const own = `${spec.name} ${spec.label}`;
    if (spec.unit || /تعداد|حجم|بایت|count|size/i.test(own)) return "number";
    if (/متن|text/i.test(own)) return "text";
    const byChain = guess((tool.producesChain || []).join(" "));
    if (byChain) return byChain;
    if ((tool.producesChain || []).some((p) => p.startsWith("text"))) return "text";
    if (guess(own)) return guess(own);
    if (accept) return guess(`${data.toolMeta.slug} ${accept}`) || "file";
    return "text";
  });
}

function rememberKinds(outputs) {
  if (storage.isEphemeral()) return;
  const kinds = (data.tool.outputs || []).map((spec) => {
    let v = outputs?.[spec.name];
    if (Array.isArray(v)) v = v[0];
    if (v instanceof Blob) return fileKind(v);
    return typeof v === "number" ? "number" : "text";
  });
  storage.set(KIND_KEY, { ...storage.get(KIND_KEY, {}), [data.toolMeta.slug]: kinds });
}

const EMPTY_ART = { image: "image", video: "video", audio: "audio", pdf: "pdf", file: "file", text: "text", number: "calc" };

// حالت خالی: فقط آیکون کم‌رنگ متناسب با نوع خروجی
function renderEmptyOutput() {
  resetOutput(false);
  setFlow(hasInput() ? "ready" : "idle");
  document.getElementById("tool-result")?.classList.remove("numeric-results");
  const kinds = [...new Set(outputKinds())];
  document.getElementById("tool-result").innerHTML = `
    <div class="output-empty">${kinds.map((k) => icon(EMPTY_ART[k] || "file")).join("")}<p>نتیجه اینجا نمایش داده می‌شود.</p><small>اطلاعات را وارد کنید و «دریافت نتیجه» را بزنید.</small></div>`;
}

function renderRelated() {
  const box = document.getElementById("related");
  if (!box) return;
  const tools = data.manifest
    .filter((t) => t.category === data.toolMeta.category && t.slug !== data.toolMeta.slug)
    .slice(0, 3);
  if (!tools.length) return;
  box.hidden = false;
  box.innerHTML = `<h2>ابزارهای مشابه</h2><div class="tool-grid">${tools.map((t) => toolCard(t, getFavorites())).join("")}</div>`;
  box.querySelectorAll(".fav-btn").forEach((b) => b.remove());
}

function buildInputRow(spec) {
  const row = document.createElement("div");
  row.className = "form-row";
  row.dataset.inputName = spec.name;

  const label = document.createElement("label");
  label.className = "form-label";
  label.htmlFor = `input-${spec.name}`;
  label.textContent = spec.label;
  if (spec.required && spec.type !== "checkbox") {
    label.insertAdjacentHTML("beforeend", ' <span class="req" aria-hidden="true">*</span>');
  }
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
    dz.innerHTML = `${icon("upload")}<div class="dropzone-text"></div><small>از گوشی یا رایانهٔ خود انتخاب کنید</small><small class="file-formats"></small>`;
    dz.querySelector(".file-formats").textContent = spec.accept ? `نوع فایل: ${spec.accept}` : "";
    const input = document.createElement("input");
    input.type = "file";
    input.id = `input-${spec.name}`;
    input.name = spec.name;
    if (spec.accept) input.accept = spec.accept;
    if (spec.required) input.required = true;
    if (spec.multiple) input.multiple = true;
    dz.appendChild(input);
    row.appendChild(dz);
    const previews = document.createElement("div");
    previews.className = "input-previews";
    row.appendChild(previews);
    attachDropzone(dz, input, previews);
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
        el.type = "text";
        el.inputMode = "decimal";
        el.dir = "ltr";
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
    if (spec.default !== undefined) {
      if (spec.type === "checkbox") el.defaultChecked = !!spec.default;
      else if (spec.type === "select") Array.from(el.options).forEach(o => o.defaultSelected = o.value === String(spec.default));
      else el.defaultValue = spec.default;
    }
    if (spec.min !== undefined) el.min = spec.min;
    if (spec.max !== undefined) el.max = spec.max;
    if (spec.placeholder) el.placeholder = spec.placeholder;
    else if (spec.type === "textarea") el.placeholder = "اینجا بنویسید…";
    if (spec.type === "textarea") el.dir = "auto";

    if (spec.type === "checkbox") {
      const wrap = document.createElement("label");
      wrap.className = "toggle";
      label.removeAttribute("for");
      const sw = document.createElement("span");
      sw.className = "switch";
      wrap.append(label, el, sw);
      row.appendChild(wrap);
    } else {
      row.appendChild(el);
    }

    if (spec.type === "textarea" && navigator.clipboard?.readText && window.isSecureContext) {
      const tools = document.createElement("div");
      tools.className = "field-tools";
      tools.innerHTML = `<button type="button" class="icon-btn" data-tip="جای‌گذاری" aria-label="جای‌گذاری">${icon("pasteIn")}</button>`;
      tools.firstChild.addEventListener("click", async () => {
        try {
          el.value = await navigator.clipboard.readText();
          el.dispatchEvent(new Event("input", { bubbles: true }));
        } catch {
          ui.toast("دسترسی به حافظه ممکن نشد", "error");
        }
      });
      const head = document.createElement("div");
      head.className = "field-head";
      label.before(head);
      head.append(label, tools);
    }
  }

  const err = document.createElement("div");
  err.className = "form-error";
  err.id = `error-${spec.name}`;
  const control = row.querySelector("input, select, textarea");
  control?.setAttribute("aria-describedby", `error-${spec.name}`);
  if (spec.help) {
    const help = document.createElement("small"); help.className = "field-hint"; help.id = `help-${spec.name}`; help.textContent = spec.help; row.appendChild(help);
    control?.setAttribute("aria-describedby", `help-${spec.name} error-${spec.name}`);
  }
  err.dataset.errorFor = spec.name;
  err.setAttribute("aria-live", "polite");
  row.appendChild(err);

  return row;
}

function attachDropzone(dz, input, previews) {
  const textEl = dz.querySelector(".dropzone-text");
  let urls = [];

  const removeAt = (index) => {
    const dt = new DataTransfer();
    [...input.files].forEach((f, i) => { if (i !== index) dt.items.add(f); });
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const update = () => {
    const files = [...input.files];
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
    previews.innerHTML = "";
    dz.classList.toggle("filled", files.length > 0);
    textEl.textContent = input.multiple ? "انتخاب فایل‌ها" : "انتخاب فایل";
    dz.dataset.tip = "بزنید یا فایل را اینجا بکشید";

    files.forEach((file, i) => {
      const url = URL.createObjectURL(file);
      urls.push(url);
      const box = filePreview(file, url);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "icon-btn btn-danger";
      remove.innerHTML = icon("trash");
      remove.dataset.tip = "حذف";
      remove.setAttribute("aria-label", "حذف");
      remove.addEventListener("click", () => removeAt(i));
      box.querySelector(".preview-actions").appendChild(remove);
      if (i === 0) {
        const swap = document.createElement("button");
        swap.type = "button";
        swap.className = "icon-btn";
        swap.innerHTML = icon("swap");
        swap.dataset.tip = "انتخاب فایل دیگر";
        swap.setAttribute("aria-label", "انتخاب فایل دیگر");
        swap.addEventListener("click", () => input.click());
        box.querySelector(".preview-actions").prepend(swap);
      }
      previews.appendChild(box);
    });
  };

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
        for (const f of e.dataTransfer.files) {
          dt.items.add(f);
          if (!input.multiple) break;
        }
        input.files = dt.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      } catch {
        ui.toast("امکان خواندن فایل رهاشده نبود", "error");
      }
    }
  });
  input.addEventListener("change", update);
  update();
}

function showFieldError(name, message) {
  const el = document.querySelector(`[data-error-for="${name}"]`);
  if (el) el.textContent = message;
  document.getElementById(`input-${name}`)?.setAttribute("aria-invalid", "true");
}

function clearErrors() {
  document.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
  document.querySelectorAll(".form-error").forEach((e) => (e.textContent = ""));
}

// پنجره‌ی «در حال انجام»: تا پایان کار هیچ چیز قابل کلیک نیست
function showBusy() {
  const button = document.querySelector(".btn-run");
  const previous = button?.innerHTML;
  if (button) button.textContent = "در حال آماده‌سازی نتیجه…";
  document.getElementById("tool-container")?.setAttribute("aria-busy", "true");
  return () => {
    if (button) button.innerHTML = previous;
    document.getElementById("tool-container")?.removeAttribute("aria-busy");
  };
}

async function runCompute() {
  if (!data.tool || data.busy) return;
  const tool = data.tool;

  const inputs = {};
  const errors = [];

  for (const spec of tool.inputs || []) {
    const el = document.querySelector(`#input-${spec.name}`);
    if (!el || el.disabled) continue;
    let value;
    if (spec.type === "file") {
      value = spec.multiple ? Array.from(el.files) : (el.files[0] || null);
    } else if (spec.type === "checkbox") {
      value = el.checked;
    } else if (spec.type === "number") {
      const raw = el.value.trim().replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632)).replace(/٫/g, ".").replace(/[٬,]/g, "");
      value = raw === "" ? null : Number(raw);
    } else {
      value = el.value;
    }

    if (spec.required) {
      const empty =
        value === null || value === undefined || value === "" ||
        (spec.type === "file" && (!value || (Array.isArray(value) && !value.length)));
      if (empty) errors.push({ name: spec.name, message: `${spec.label} الزامی است` });
    }
    if (spec.type === "number" && value !== null && value !== undefined && !Number.isFinite(value)) {
      errors.push({ name: spec.name, message: `${spec.label} باید عدد باشد` });
    }
    if (spec.type === "number" && Number.isFinite(value)) {
      if (spec.min !== undefined && value < spec.min) errors.push({name:spec.name, message:`حداقل مقدار ${spec.min} است`});
      if (spec.max !== undefined && value > spec.max) errors.push({name:spec.name, message:`حداکثر مقدار ${spec.max} است`});
    }
    inputs[spec.name] = value;
  }

  clearErrors();
  if (errors.length) {
    for (const e of errors) showFieldError(e.name, e.message);
    const first = document.getElementById(`input-${errors[0].name}`);
    const details = first?.closest("details"); if (details) details.open = true;
    first?.focus();
    return;
  }

  data.busy = true;
  ui.setBusy(true);
  data.currentOutputs = null;
  renderEmptyOutput();
  setFlow("busy");
  const formControls = [...document.querySelectorAll("#tool-form input, #tool-form select, #tool-form textarea, #tool-form button")].filter(el => !el.disabled);
  formControls.forEach(el => { el.disabled = true; });
  const hideBusy = showBusy();
  const feedback = document.getElementById("compute-feedback");
  feedback.textContent = (tool.inputs || []).some(i => i.type === "file" && /video|audio/.test(i.accept || "")) ? "در حال پردازش فایل؛ فایل‌های بزرگ ممکن است چند دقیقه زمان ببرند. این صفحه را باز نگه دارید." : "در حال آماده‌سازی نتیجه…";
  let outputs = null;
  let failure = null;
  try {
    await new Promise((r) => setTimeout(r, 60)); // فرصت برای رسم پنجره
    outputs = await tool.compute(inputs, {});
  } catch (err) {
    failure = err;
  }

  hideBusy();
  formControls.forEach(el => { el.disabled = false; });
  ui.setBusy(false);
  data.busy = false;

  if (failure) {
    feedback.textContent = `انجام نشد: ${failure.message || failure}. اطلاعات یا فایل را بررسی کنید و دوباره تلاش کنید.`;
    renderEmptyOutput();
    ui.toast(`خطا در پردازش: ${failure.message || failure}`, "error", 5000);
    return;
  }
  feedback.textContent = "نتیجه آماده است.";
  data.currentInputs = inputs;
  data.currentOutputs = outputs;
  rememberKinds(outputs);
  renderResult(outputs, tool);
  document.getElementById("output-panel")?.scrollIntoView({ block: "start" });
  await recordHistory(inputs, outputs);
}

function isFileMeta(v) {
  return !!v && typeof v === "object" && (v.type === "file" || v.type === "files");
}

function renderResult(outputs, tool) {
  const container = document.getElementById("tool-result");
  resetOutput(true);
  setFlow("done");
  container.innerHTML = "";
  const fileResult = Object.values(outputs || {}).some(v => v instanceof Blob || (Array.isArray(v) && v.some(x => x instanceof Blob)));
  const details = document.createElement("details");
  details.className = "result-details advanced-settings";
  details.innerHTML = '<summary>جزئیات فایل</summary>';
  const numericResults = !fileResult && (tool.outputs || []).filter(spec => typeof outputs?.[spec.name] === "number").length > 1;
  container.classList.toggle("numeric-results", numericResults);

  for (const spec of tool.outputs || []) {
    const val = outputs?.[spec.name];
    if (val === undefined || val === null) continue;
    const card = document.createElement("div");
    card.className = "result-card";
    if (typeof val === "number") card.classList.add("numeric-card");

    const label = document.createElement("div");
    label.className = "result-label";
    label.textContent = spec.label + (spec.unit ? ` (${spec.unit})` : "");
    card.appendChild(label);

    if (val instanceof Blob || (Array.isArray(val) && val.some((x) => x instanceof Blob))) {
      for (const item of [val].flat()) {
        if (!(item instanceof Blob)) continue;
        const file = item instanceof File
          ? item
          : new File([item], `result-${spec.name}${extForBlob(item)}`, { type: item.type });
        const url = objectUrl(file);
        const dl = document.createElement("a");
        dl.href = url;
        dl.download = file.name;
        dl.className = "btn btn-primary download-result";
        dl.innerHTML = `${icon("download")} ذخیرهٔ فایل`;
        dl.dataset.tip = "دانلود";
        dl.setAttribute("aria-label", "دانلود");
        const preview = filePreview(file, url);
        preview.querySelector(".preview-actions").appendChild(dl);
        card.appendChild(preview);
      }
    } else if (isFileMeta(val)) {
      const p = document.createElement("p");
      p.className = "history-note";
      p.textContent = `${val.name || "فایل"} — فایل‌ها ذخیره نمی‌شوند. برای ساخت دوباره، فایل را انتخاب کنید.`;
      card.appendChild(p);
    } else {
      const text = typeof val === "object" ? JSON.stringify(val, null, 2) : String(val);
      const pre = document.createElement("pre");
      pre.className = "result-value";
      pre.textContent = typeof val === "number" ? val.toLocaleString("fa-IR", {maximumFractionDigits:10}) : text;
      pre.dir = "auto";
      card.appendChild(pre);

      const row = document.createElement("div");
      row.className = "result-actions";
      row.innerHTML = `
        <button type="button" class="icon-btn" data-tip="کپی" aria-label="کپی">${icon("copy")} کپی</button>
        <button type="button" class="icon-btn" data-tip="دانلود" aria-label="دانلود">${icon("download")} ذخیره</button>`;
      row.children[0].addEventListener("click", () => ui.copyToClipboard(text));
      row.children[1].addEventListener("click", () => {
        const a = document.createElement("a");
        a.href = objectUrl(new Blob([text], { type: "text/plain;charset=utf-8" }));
        a.download = `${spec.name}.txt`;
        a.click();
      });
      if (typeof val === "number") row.children[1].remove();
      const head = document.createElement("div");
      head.className = "field-head";
      head.append(label, row);
      card.append(head, pre);
    }

    (fileResult && !(val instanceof Blob) && !(Array.isArray(val) && val.some(x => x instanceof Blob)) ? details : container).appendChild(card);
  }
  if (details.children.length > 1) container.appendChild(details);

  const produces = tool.producesChain || [];
  if (registry.findCompatibleTools(data.manifest, produces, data.toolMeta.slug).length) {
    const chainBtn = document.createElement("button");
    chainBtn.type = "button";
    chainBtn.className = "icon-btn boxed next-btn";
    chainBtn.innerHTML = `${icon("arrow")} استفاده در ابزار دیگر`;
    chainBtn.dataset.tip = "ادامه با ابزار دیگر";
    chainBtn.setAttribute("aria-label", "ادامه با ابزار دیگر");
    chainBtn.addEventListener("click", openChainPicker);
    container.appendChild(chainBtn);
  }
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
    <span class="chain-label" data-tip="مراحل قبلی">${icon("history")}</span>
    ${c
      .map(
        (step, i) => `
        <span class="chain-step">
          ${ui.escapeHtml(step.title || step.slug)}
          <button type="button" class="chain-remove" data-idx="${i}" aria-label="حذف مرحله">×</button>
        </span>
      `
      )
      .join('<span class="chain-arrow">←</span>')}
    <button type="button" class="icon-btn" id="chain-clear" data-tip="پاک کردن مراحل" aria-label="پاک کردن مراحل">${icon("eraser")} پاک کردن</button>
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

// مرحله‌ی قبل در goToNextTool به زنجیره اضافه شده؛ اینجا فقط ورودی پر می‌شود
async function handleChainIncoming(v, blobKey) {
  if (!data.tool) return;
  const inputs = data.tool.inputs || [];
  if (v !== null) {
    const first = inputs.find((i) => ["number", "text", "textarea"].includes(i.type));
    const el = first && document.getElementById(`input-${first.name}`);
    if (el) {
      el.value = v;
      ui.toast("ورودی از مرحله‌ی قبل پر شد", "info", 2200);
    }
  }
  if (blobKey) {
    try {
      const file = await takeBlob(blobKey);
      const spec = inputs.find((i) => i.type === "file");
      const el = spec && document.getElementById(`input-${spec.name}`);
      if (file && el) {
        const dt = new DataTransfer();
        dt.items.add(file);
        el.files = dt.files;
        el.dispatchEvent(new Event("change"));
        ui.toast("فایل مرحله‌ی قبل آماده است", "info", 2200);
      }
    } catch (err) {
      console.error("blob load failed:", err);
    }
  }
  onInputChange();
}

// انتقال فایل بین ابزارها (فقط داخل همین مرورگر)
function blobDb(mode, run) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("tbox-chain", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("blobs");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("blobs", mode);
      const req = run(tx.objectStore("blobs"));
      tx.oncomplete = () => { db.close(); resolve(req?.result); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
  });
}

function storeBlob(key, blob) {
  const name = blob.name || `input${extForBlob(blob)}`;
  return blobDb("readwrite", (s) => {
    s.clear();
    s.put({ blob, name }, key);
  });
}

async function takeBlob(key) {
  const rec = await blobDb("readonly", (s) => s.get(key));
  if (!rec) return null;
  await blobDb("readwrite", (s) => s.delete(key));
  return new File([rec.blob], rec.name, { type: rec.blob.type });
}

function openChainPicker() {
  if (!data.tool) return;
  const produces = data.tool.producesChain || [];
  const compat = registry.findCompatibleTools(data.manifest, produces, data.toolMeta.slug);

  const content = document.createElement("div");
  content.className = "picker";
  content.innerHTML = compat
    .map((t) => {
      const k = kindFor(t);
      return `
        <button type="button" class="tinted" style="--hue:${k.hue}" data-slug="${ui.escapeAttr(t.slug)}">
          <span class="tile-ic">${icon(k.icon)}</span>${ui.escapeHtml(t.title)}
        </button>`;
    })
    .join("");
  content.querySelectorAll("button").forEach((b) => {
    b.addEventListener("click", () => goToNextTool(b.dataset.slug));
  });

  ui.openModal({ title: "حالا چه کاری؟", content });
}

async function goToNextTool(nextSlug) {
  if (!data.tool) return;
  chain.push({ slug: data.toolMeta.slug, title: data.tool.title });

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
  params.set("from", data.toolMeta.slug);
  if (scalarVal !== null) params.set("v", String(scalarVal));
  if (blobKey) params.set("bf", blobKey);
  window.location.href = `/tool/${encodeURIComponent(nextSlug)}/?${params.toString()}`;
}

// ============================================================
// History
// ============================================================
const OPEN_KEY = "tbox:open-history";
const MAX_TEXT = 8000;

async function recordHistory(inputs, outputs) {
  if (storage.isEphemeral()) return;
  if (!data.tool) return;

  const fullIn = snapshot(inputs);
  const fullOut = snapshot(outputs);
  const entry = history.add({
    toolId: data.tool.id,
    toolSlug: data.toolMeta.slug,
    toolTitle: data.tool.title || data.toolMeta.title,
    inputSummary: summarize(inputs),
    outputSummary: summarize(outputs),
    data: { inputs: fullIn.values, outputs: fullOut.values, truncated: fullIn.cut || fullOut.cut },
    sizeBytes: estimateSize(inputs, outputs),
  });
  if (entry && auth.isAuthenticated()) history.pushToServer(entry).catch(() => {});
}

function fileMeta(v) {
  if (v instanceof Blob) return { type: "file", name: v.name || "فایل", size: v.size, mime: v.type };
  if (Array.isArray(v) && v.some((x) => x instanceof Blob)) {
    return { type: "files", name: `${v.length} فایل`, size: v.reduce((n, x) => n + (x.size || 0), 0) };
  }
  return null;
}

// نسخه‌ی کامل (فقط در همین مرورگر) برای بازکردن دوباره
function snapshot(obj) {
  const values = {};
  let cut = false;
  for (const [k, v] of Object.entries(obj || {})) {
    const meta = fileMeta(v);
    if (meta) { values[k] = meta; continue; }
    const text = typeof v === "string" ? v : JSON.stringify(v);
    if (text && text.length > MAX_TEXT) {
      values[k] = text.slice(0, MAX_TEXT);
      cut = true;
    } else {
      values[k] = v;
    }
  }
  return { values, cut };
}

function summarize(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    const meta = fileMeta(v);
    if (meta) out[k] = meta;
    else if (typeof v === "string" && v.length > 200) out[k] = v.slice(0, 200) + "…";
    else if (v && typeof v === "object") out[k] = JSON.stringify(v).slice(0, 200);
    else out[k] = v;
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

function findToolForHistory(it) {
  return data.manifest.find((t) =>
    t.slug === it.toolSlug || t.slug === it.toolId || (t.id && t.id === it.toolId) || t.title === it.toolTitle
  ) || null;
}

function signature(it) {
  const stable = (o) => JSON.stringify(Object.entries(o || {}).sort(([a], [b]) => a.localeCompare(b)));
  return `${it.toolTitle}|${stable(it.inputSummary)}|${stable(it.outputSummary)}`;
}

// تاریخچه‌ی مرورگر + سرور، بدون تکرار
async function collectHistory() {
  const items = history.getAll().map((x) => ({ ...x }));
  if (!auth.isAuthenticated()) return items;
  let server = [];
  try {
    server = await history.fetchServerHistory(50);
  } catch {
    return items;
  }
  const used = new Set();
  for (const s of server) {
    const match = items.find((x) =>
      !used.has(x.id) && (x.serverId === s.id || (!x.serverId && x.synced && signature(x) === signature(s))));
    if (match) {
      match.serverId = s.id;
      used.add(match.id);
    } else {
      items.push({ ...s, id: `s_${s.id}`, serverId: s.id });
    }
  }
  return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function openHistoryDrawer() {
  closeHistoryDrawer();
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
      <button type="button" class="icon-btn" id="drawer-close" aria-label="بستن" data-tip="بستن">${icon("close")}</button>
    </div>
    <div class="drawer-body" id="drawer-body"><div class="loading"><span class="spinner"></span></div></div>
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

  try {
    if (!data.manifest.length) data.manifest = await registry.loadManifest();
  } catch { /* بدون manifest هم فهرست نمایش داده می‌شود */ }
  const items = await collectHistory();
  body.innerHTML = "";

  const empty = () => {
    body.innerHTML = `<div class="empty-state">${icon("history")}<p>${
      storage.isEphemeral() ? "حالت خصوصی روشن است" : "هنوز کاری انجام نداده‌اید"
    }</p></div>`;
  };
  if (!items.length) return empty();

  body.innerHTML = "";

  for (const it of items) {
    const tool = findToolForHistory(it);
    const k = tool ? kindFor(tool) : kindOf(it.toolTitle);
    const row = document.createElement("div");
    row.className = "history-item tinted";
    row.style.setProperty("--hue", k.hue);
    row.innerHTML = `
      <button type="button" class="history-open">
        <span class="tile-ic">${icon(k.icon)}</span>
        <span class="history-text">
          <span class="history-item-title">${ui.escapeHtml(it.toolTitle || it.toolId || "")}</span>
          <span class="history-item-meta" dir="auto">${previewText(it.outputSummary)}</span>
          <span class="history-item-meta">${new Date(it.createdAt).toLocaleString("fa-IR", { dateStyle: "medium", timeStyle: "short" })}</span>
        </span>
      </button>
      <button type="button" class="icon-btn btn-danger" aria-label="حذف" data-tip="حذف">${icon("trash")}</button>
    `;
    const [openBtn, delBtn] = row.children;

    openBtn.addEventListener("click", () => {
      if (!tool) return ui.toast("این ابزار دیگر موجود نیست", "error");
      if (!storage.sset(OPEN_KEY, it)) return ui.toast("باز کردن ممکن نشد", "error");
      window.location.href = `/tool/${encodeURIComponent(tool.slug)}/?h=1`;
    });

    delBtn.addEventListener("click", async () => {
      try {
        if (it.serverId && auth.isAuthenticated()) {
          if (!(await history.deleteOnServer(it.serverId))) throw new Error("سرور");
        }
        history.remove(it.id);
        row.remove();
        if (!body.querySelector(".history-item")) empty();
      } catch (err) {
        ui.toast("حذف ناموفق: " + (err.message || err), "error");
      }
    });

    body.appendChild(row);
  }
}

function restoreFromHistory() {
  const it = storage.sget(OPEN_KEY, null);
  if (!it || !data.tool || findToolForHistory(it)?.slug !== data.toolMeta.slug) return;

  fillInputs(it.data?.inputs || it.inputSummary);
  const outputs = it.data?.outputs || it.outputSummary || {};
  data.currentOutputs = outputs;
  renderResult(outputs, data.tool);

  if (it.data?.truncated || (!it.data && JSON.stringify(it).includes("…"))) {
    ui.toast("متن بلند بوده و فقط بخشی از آن ذخیره شده", "info", 4000);
  }
}

function previewText(summary) {
  if (!summary || typeof summary !== "object") return "";
  const v = Object.values(summary)[0];
  if (v === undefined || v === null) return "";
  if (isFileMeta(v)) return ui.escapeHtml(v.name || "فایل");
  return ui.escapeHtml(String(typeof v === "object" ? JSON.stringify(v) : v).slice(0, 80));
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