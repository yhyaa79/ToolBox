// path: static/js/core/app.js
// Bootstrap. Handles home page listing and tool page form + result + chain + history.

import * as registry from "./registry.js?v=collections-8";
import * as ui from "./ui.js";
import * as storage from "./storage.js";
import * as history from "./history.js";
import * as chain from "./chain.js";
import * as netmonitor from "./netmonitor.js";
import * as auth from "./auth.js";
import { icon, kindOf, toolKind, catName } from "./icons.js";
import { search, normalize } from "./search.js";
import {findNeeds, toolsForNeed, searchWithNeeds} from './needs.js?v=discover-5';
import { filePreview } from "./preview.js";
import { structuredResult } from "./result-report.js?v=collections-8";
import { revealResult, revealNeedResults } from "./result-scroll.js?v=polish-6";
import { collectionSpec, buildCollectionRow, buildLinkedCollectionRow } from "./collection-input.js?v=collection-style-9";
import {initPersonalTools, restoreSnapshot, resultActions, reportError} from './personal-tools.js?v=discover-5';

const data = {
  manifest: [],
  tool: null,
  toolMeta: null,
};
const inExtension = document.body.dataset.page === "extension-popup";

// ============================================================
// Boot
// ============================================================
async function boot() {
  if (inExtension) {
    await initTool();
    return;
  }
  netmonitor.install();
  netmonitor.renderIndicator();

  // دکمه‌های سربرگ قبل از هر کار دیگری فعال می‌شوند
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
    else data.manifest = await registry.loadManifest();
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

function toolGrid(tools, favs) {
  return `<div class="tool-grid">${tools.map(t => toolCard(t, favs)).join("")}</div>`;
}

function toggleFavorite(button) {
  const slug = button.dataset.fav;
  const favs = getFavorites();
  const next = favs.includes(slug) ? favs.filter(s => s !== slug) : [slug, ...favs];
  if (!storage.set(FAV_KEY, next)) {
    ui.toast("نشان ابزار ذخیره نشد");
    return;
  }
  button.classList.toggle("on", next.includes(slug));
  button.setAttribute("aria-pressed", String(next.includes(slug)));
}

async function initHome() {
  data.manifest = await registry.loadManifest();
  const searchInput = document.getElementById("home-search");
  const list = document.getElementById("tool-list");
  const catFilters = document.getElementById("category-filters");
  const count = document.getElementById("tool-count");
  const quick = document.getElementById("quick-section");
  const needsSection = document.getElementById('needs-section');
  const needList = document.getElementById('need-list');
  const needsMore = document.getElementById('needs-more');
  const clearNeed = document.getElementById('clear-need');

  if (!searchInput || !list) return;

  let selectedCat = "";
  let query = "";
  let selectedNeed = null;
  let needsLimit = 6;
  const initialNeed = new URLSearchParams(location.search).get('need');
  const tasks = findNeeds(data.manifest);

  const priorities = ["date-converter", "unit-converter", "compress", "resize", "crop", "any-to-jpg", "image-info", "strip-metadata", "images-to-pdf", "pdf-merge", "pdf-split", "pdf-compress", "pdf-to-text", "txt-to-pdf", "word-count", "remove-duplicates-lines", "sort-lines", "reverse", "mp4-to-mp3", "video-compress", "mute", "trim", "audio-trim", "wav-to-mp3", "audio-info", "percentage-calculator", "age-calculator"];
  const priority = t => { const i = priorities.indexOf(t.slug); return i < 0 ? 999 : i; };
  data.manifest.sort((a,b) => priority(a) - priority(b));
  const order = ["حساب و تاریخ", "تبدیل واحد", "عکس", "فایل و PDF", "صدا و ویدیو", "متن"];
  const categories = [...new Set([...order, ...data.manifest.map(categoryOf)])]
    .filter(name => data.manifest.some(t => categoryOf(t) === name));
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

  const categoryToggle = document.getElementById("category-toggle");
  if (categoryToggle) {
    categoryToggle.hidden = categories.length <= 6;
    categoryToggle.addEventListener("click", () => {
      const expanded = categoryToggle.getAttribute("aria-expanded") !== "true";
      catFilters.classList.toggle("is-expanded", expanded);
      categoryToggle.setAttribute("aria-expanded", String(expanded));
      categoryToggle.textContent = expanded ? "دسته‌های کمتر" : "دسته‌های بیشتر";
    });
  }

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
    quick.hidden = !tools.length || !!selectedCat || !!normalize(query) || !!selectedNeed;
    quick.innerHTML = `<h2>دم دست شما</h2><div class="tool-grid">${tools.map((t) => toolCard(t, favs)).join("")}</div>`;
  };

  const main = document.querySelector("main");
  const fa = (n) => n.toLocaleString("fa-IR");

  const renderNeeds = () => {
    if (!needsSection || !needList) return;
    const matches = query ? findNeeds(data.manifest, query) : tasks;
    needsSection.hidden = !matches.length;
    document.getElementById('needs-title').textContent = query ? 'کارهای مرتبط' : 'می‌خواهم…';
    needList.innerHTML = matches.slice(0, needsLimit).map(task => `<a href="/?need=${encodeURIComponent(task.id)}" class="need-link" data-need="${ui.escapeAttr(task.id)}"${selectedNeed?.id === task.id ? ' aria-current="true"' : ''} aria-controls="tool-list">${ui.escapeHtml(task.title)}</a>`).join('');
    needsMore.hidden = matches.length <= 6;
    needsMore.querySelector('span').textContent = needsLimit >= matches.length ? 'نمایش کمتر' : 'نمایش بیشتر';
    needsMore.setAttribute('aria-expanded', String(needsLimit > 6));
    needsMore.classList.toggle('is-expanded', needsLimit >= matches.length);
  };

  const render = () => {
    const favs = getFavorites();
    const searching = !!normalize(query);
    // Keep filters within reach when browsing a category or the full directory.
    const categorySection = document.getElementById("category-section");
    const listingSection = list.closest(".home-section");
    if (categorySection && listingSection) {
      if (expanded || selectedCat) listingSection.before(categorySection);
      else listingSection.after(categorySection);
    }
    if (resetSearch) resetSearch.hidden = !query;
    document.getElementById("listing-title").textContent = selectedNeed?.title || (searching ? "نتیجهٔ جستجو" : selectedCat || (expanded ? "همهٔ ابزارها" : "کارهای روزمره"));
    clearNeed.hidden = !selectedNeed;
    main.classList.toggle("searching", searching || !!selectedNeed);
    renderQuick();
    renderNeeds();

    if (selectedNeed) {
      const tools = toolsForNeed(data.manifest, selectedNeed.id);
      count.textContent = `${fa(tools.length)} ابزار`;
      list.innerHTML = toolGrid(tools, favs);
      return;
    }

    if (searching) {
      const { found } = searchWithNeeds(data.manifest, query, categoryOf);
      count.textContent = `${fa(found.length)} نتیجه`;
      if (found.length) {
        list.innerHTML = toolGrid(found, favs);
      } else {
        list.innerHTML = `<div class="empty-state">${icon("search")}<p>ابزاری برای «${ui.escapeHtml(query)}» پیدا نشد. نام کوتاه‌تری بنویسید یا جستجو را پاک کنید.</p><button type="button" class="btn" id="empty-clear">پاک کردن جستجو</button></div>`;
      }
      document.getElementById("empty-clear")?.addEventListener("click", () => { searchInput.value = ""; setQuery(""); searchInput.focus(); });
      return;
    }

    const filtered = selectedCat ? data.manifest.filter((t) => categoryOf(t) === selectedCat) : data.manifest;
    const shown = expanded ? filtered : selectedCat ? filtered.slice(0, 8) : popular.map((slug) => filtered.find((t) => t.slug === slug)).filter(Boolean);
    count.textContent = `${fa(shown.length)} از ${fa(filtered.length)} ابزار`;
    if (expanded && !selectedCat) {
      count.textContent = `${fa(shown.length)} ابزار`;
      list.innerHTML = categories.map(name => {
        const tools = shown.filter(t => categoryOf(t) === name);
        return `<section class="tool-group">
          <h3 class="group-title">${ui.escapeHtml(name)} <span class="tool-count">${fa(tools.length)}</span></h3>
          ${toolGrid(tools, favs)}
        </section>`;
      }).join("");
      return;
    }
    list.innerHTML = toolGrid(shown, favs);
    if (shown.length < filtered.length) {
      const title = selectedCat ? "دیدن همهٔ ابزارهای این بخش" : "دیدن همهٔ ابزارها";
      list.insertAdjacentHTML("beforeend", `
        <button type="button" class="btn browse-more" id="show-more">
          ${title} <span>${fa(filtered.length)}</span> ${icon("arrow")}
        </button>`);
    }
    document.getElementById("show-more")?.addEventListener("click", () => { expanded = true; render(); });
  };

  const selectCategory = (name) => {
    selectedCat = name;
    expanded = false;
    catFilters.querySelectorAll(".cat-card").forEach((c) => { c.classList.toggle("active", c.dataset.cat === name); c.setAttribute("aria-pressed", String(c.dataset.cat === name)); });
  };

  const writeNeedURL = id => {
    const url = new URL(location.href);
    if (id) { url.searchParams.set('need', id); url.hash = ''; }
    else url.searchParams.delete('need');
    window.history.replaceState(window.history.state, '', url);
  };

  const setQuery = (value, {preserveNeed = false} = {}) => {
    query = value.trim();
    selectedNeed = null; needsLimit = 6;
    if (!preserveNeed) writeNeedURL(null);
    if (query && selectedCat) selectCategory("");
    render();
  };

  searchInput.addEventListener("input", (e) => setQuery(e.target.value));
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); document.getElementById("listing-title")?.scrollIntoView({block:"start"}); }
  });

  needList?.addEventListener('click', event => {
    const link = event.target.closest('[data-need]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    selectedNeed = tasks.find(task => task.id === link.dataset.need);
    selectCategory(''); expanded = false; render();
    writeNeedURL(selectedNeed.id);
    void revealNeedResults(list);
  });
  needsMore?.addEventListener('click', () => {
    const matches = query ? findNeeds(data.manifest, query) : tasks;
    needsLimit = needsLimit >= matches.length ? 6 : Math.min(needsLimit + 6, matches.length); renderNeeds();
  });
  clearNeed?.addEventListener('click', () => { selectedNeed = null; writeNeedURL(null); render(); });

  catFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".cat-card");
    if (!btn) return;
    searchInput.value = "";
    selectCategory(btn.dataset.cat);
    expanded = !selectedCat;
    setQuery("");
    count.closest(".home-section").scrollIntoView();
  });

  document.querySelector("main").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-fav]");
    if (!btn) return;
    toggleFavorite(btn);
    render();
  });

  expanded = location.hash === "#all";
  setQuery(searchInput.value, {preserveNeed: true});
  if (initialNeed) {
    selectedNeed = tasks.find(task => task.id === initialNeed) || null;
    if (selectedNeed) { selectCategory(''); expanded = false; render(); void revealNeedResults(list); }
  }
  if (expanded) count.closest(".home-section").scrollIntoView();
  if (new URLSearchParams(location.search).has("focus")) searchInput.focus();
  window.addEventListener('hashchange', () => {
    if (location.hash !== '#all') return;
    writeNeedURL(null);
    searchInput.value = ''; query = ''; selectedNeed = null; selectCategory(''); expanded = true; render();
    document.getElementById('listing-title').scrollIntoView({block: 'start'});
  });
}

// ============================================================
// Tool page
// ============================================================
async function initTool() {
  const webApp = inExtension && location.pathname === "/extension/quick/";
  data.manifest = await registry.loadManifest(webApp ? "/extension/catalog.json" : undefined);
  let slug = document.body.dataset.toolSlug;
  let popup;
  if (inExtension) {
    popup = await import("../../extension/popup.js");
    slug = popup.setupPopup(data.manifest, categoryOf, webApp);
  }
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
  const infoToggle = document.querySelector(".tool-info-toggle");
  infoToggle?.addEventListener("click", () => {
    const expanded = infoToggle.getAttribute("aria-expanded") !== "true";
    infoToggle.setAttribute("aria-expanded", String(expanded));
    infoToggle.closest(".tool-header").classList.toggle("description-open", expanded);
  });


  const kind = kindFor(data.toolMeta);
  const badge = document.getElementById("tool-badge");
  if (badge) {
    badge.className = "tile-ic tinted";
    badge.style.setProperty("--hue", kind.hue);
    badge.innerHTML = icon(kind.icon);
  }

  renderToolForm(tool);
  if (popup) {
    popup.prepareForm(tool, document.getElementById("tool-form"));
    return;
  }
  renderRelated();
  initPersonalTools({tool});

  // Chain URL params
  const params = new URLSearchParams(window.location.search);
  const from = params.get("from");
  if (from) await handleChainIncoming(params);
  if (from || window.history.state?.transferred) renderChainBar();
  if (params.get("h")) restoreFromHistory();

  try {
    const saved = await restoreSnapshot(slug);
    if (saved) {
      fillInputs(saved.inputs, true);
      // Rebuild dependent selects/visibility, then restore values a second time.
      document.getElementById('tool-form').dispatchEvent(new Event('change', {bubbles: true}));
      fillInputs(saved.inputs, true);
      renderResult(saved.outputs, tool, saved.inputs);
      const notice = document.getElementById('snapshot-notice');
      notice.hidden = false;
      notice.textContent = 'نتیجهٔ اشتراک‌گذاری‌شده';
    }
  } catch (error) {
    const notice = document.getElementById('snapshot-notice'); notice.hidden = false;
    notice.textContent = `بازیابی محتوا انجام نشد: ${error.message || 'برای دریافت اشتراک به اینترنت وصل شوید'}`;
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
  const inputs = tool.inputs || [];
  const compact = inputs.length <= 3 && inputs.every(spec => ["number", "select", "text", "date"].includes(spec.type));
  form.closest(".tool-page")?.classList.toggle("compact-tool", compact);

  const advanced = document.createElement("details");
  advanced.className = "advanced-settings";
  advanced.innerHTML = '<summary>تنظیمات بیشتر <small>اختیاری</small></summary>';
  const extraFields = document.createElement("div");
  extraFields.className = "advanced-fields";
  const linked = inputs.filter(spec => collectionSpec(tool, spec)?.format === "numbers");
  for (const spec of inputs) {
    if (linked.length > 1 && linked.includes(spec)) {
      if (spec === linked[0]) form.appendChild(buildLinkedCollectionRow(linked,
        Object.assign(Object.fromEntries(linked.map(s => [s.name, collectionSpec(tool, s)])), {title: tool.title})));
      continue;
    }
    (spec.advanced ? extraFields : form).appendChild(buildInputRow(spec));
  }
  if (extraFields.children.length) {
    advanced.appendChild(extraFields);
    form.appendChild(advanced);
  }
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
    <button type="submit" class="btn btn-primary btn-run">${icon("arrow")} دریافت نتیجه</button>
    ${example ? `<button type="button" class="btn btn-ghost" id="btn-example">${icon("play")} ${inExtension ? "نمونه" : "امتحان با نمونه"}</button>` : ""}
    <button type="button" class="icon-btn" id="btn-reset" data-tip="پاک کردن" aria-label="پاک کردن">${icon("eraser")}</button>
  `;
  form.appendChild(actions);
  const syncFields = () => {
    for (const spec of inputs) {
      const el = document.getElementById(`input-${spec.name}`);
      if (spec.color) el.dispatchEvent(new Event("input"));
      if (spec.labelsByMode) {
        const label = el.closest(".form-row").querySelector("label");
        label.firstChild.textContent = spec.labelsByMode[form.elements.mode.value];
      }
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
  form.addEventListener("reset", () => {
    form.querySelectorAll(".collection-field").forEach(row => row.resetCollection());
    queueMicrotask(syncFields);
  });
  syncFields();
  const pair = inputs.find(spec => spec.swapWith);
  if (pair) addSwapButton(form, pair.name, pair.swapWith);
  tool.enhanceForm?.(form);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    await runCompute();
  });
  form.addEventListener("input", event => {
    const field = event.target;
    if (field.name && field.hasAttribute("aria-invalid")) {
      field.removeAttribute("aria-invalid");
      document.getElementById(`error-${field.name}`).textContent = "";
    }
    clearResult();
  });
  form.addEventListener("change", clearResult);

  form.querySelector("#btn-example")?.addEventListener("click", () => {
    form.reset();
    clearErrors();
    clearResult();
    fillInputs(example.inputs);
    syncFields();
    for (const name of Object.keys(example.inputs)) {
      const details = document.getElementById(`input-${name}`)?.closest("details");
      if (details) details.open = true;
    }
  });

  form.querySelector("#btn-reset").addEventListener("click", () => {
    form.reset();
    form.querySelectorAll('input[type="file"]').forEach((i) => i.dispatchEvent(new Event("change")));
    clearErrors();
    clearResult();
  });
}

function fillInputs(values, withFiles = false) {
  for (const spec of data.tool.inputs || []) {
    const el = document.getElementById(`input-${spec.name}`);
    const v = values?.[spec.name];
    if (!el || v === undefined || v === null) continue;
    if (spec.type === 'file') {
      if (withFiles) {
        const files = [v].flat().filter(x => x instanceof File);
        const transfer = new DataTransfer(); files.forEach(file => transfer.items.add(file));
        el.files = transfer.files; el.dispatchEvent(new Event('change', {bubbles: true}));
      }
      continue;
    }
    if (spec.type === "checkbox") el.checked = !!v;
    else {
      try { el.value = v; }
      catch (error) {
        if (!el.validateCollection) throw error;
        showFieldError(spec.name, "بازیابی این ورودی ممکن نشد؛ مقادیر را دوباره وارد کنید");
      }
    }
  }
}

let resultUrls = [];

function clearResult() {
  document.getElementById('personal-result-actions')?.remove();
  document.getElementById("compute-feedback").textContent = "";
  const panel = document.getElementById("output-panel");
  if (panel.hidden && !resultUrls.length) return;
  const notice = document.getElementById('snapshot-notice');
  if (notice && !notice.hidden) notice.hidden = true;
  panel.hidden = true;
  panel.querySelector(".panel-title .result-actions")?.remove();
  document.getElementById("tool-result").replaceChildren();
  resultUrls.forEach(url => URL.revokeObjectURL(url));
  resultUrls = [];
}

function objectUrl(blob) {
  const url = URL.createObjectURL(blob);
  resultUrls.push(url);
  return url;
}

function renderRelated() {
  const box = document.getElementById("related");
  if (!box) return;
  const tools = data.manifest
    .filter((t) => t.category === data.toolMeta.category && t.slug !== data.toolMeta.slug)
    .slice(0, 3);
  if (!tools.length) return;
  box.hidden = false;
  box.innerHTML = `<h2>ابزارهای مشابه</h2>${toolGrid(tools, getFavorites())}`;
  box.addEventListener("click", event => {
    const button = event.target.closest("[data-fav]");
    if (button) toggleFavorite(button);
  });

}

function buildInputRow(spec) {
  const collection = collectionSpec(data.tool, spec);
  if (collection) return buildCollectionRow(spec, collection);
  const row = document.createElement("div");
  row.className = "form-row";
  row.dataset.inputName = spec.name;
  row.dataset.fieldType = spec.type;
  if (spec.fullRow) row.classList.add("full-row");
  if (spec.type === "number" && spec.min >= 0 && spec.max <= 9999) {
    row.classList.add("short-number");
  }

  const label = document.createElement("label");
  label.className = "form-label";
  label.htmlFor = `input-${spec.name}`;
  label.textContent = spec.label;
  if (spec.unit) {
    const u = document.createElement("span");
    u.className = "unit-hint";
    u.textContent = ` (${unitNames[spec.unit] || spec.unit})`;
    label.appendChild(u);
  }
  if (spec.required && spec.type !== "checkbox") {
    label.insertAdjacentHTML("beforeend", ' <span class="req" aria-hidden="true">*</span>');
  }
  row.appendChild(label);

  if (spec.type === "file") {
    const dz = document.createElement("div");
    dz.className = "dropzone";
    dz.innerHTML = `${icon("upload")}<div class="dropzone-text"></div><small class="file-formats"></small>`;
    const formats = { "image/*": "تصویر", "audio/*": "صوت", "video/*": "ویدیو", "application/pdf": "پی‌دی‌اف" };
    dz.querySelector(".file-formats").textContent = formats[spec.accept] || spec.accept || "";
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
      if (spec.color) attachColorPicker(row, el, spec.label);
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

function attachColorPicker(row, field, label) {
  const swatch = document.createElement("input");
  swatch.type = "color";
  swatch.className = "color-picker";
  swatch.setAttribute("aria-label", `انتخاب ${label}`);
  field.dir = "ltr";
  field.placeholder = "#2146a0";
  const wrap = document.createElement("div");
  wrap.className = "color-field";
  field.before(wrap);
  wrap.append(field, swatch);
  const sync = () => {
    let hex = field.value.trim().replace(/^#/, "");
    if (/^[\da-f]{3}$/i.test(hex)) hex = [...hex].map(c => c + c).join("");
    swatch.value = /^[\da-f]{6}$/i.test(hex) ? `#${hex}` : "#2146a0";
  };
  field.addEventListener("input", sync);
  swatch.addEventListener("input", () => {
    field.value = swatch.value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
  sync();
}

function addSwapButton(form, fromName, toName) {
  const from = form.elements[fromName];
  const to = form.elements[toName];
  const first = from.closest(".form-row");
  const group = document.createElement("div");
  group.className = "field-pair";
  const swap = document.createElement("button");
  swap.type = "button";
  swap.className = "icon-btn";
  swap.dataset.tip = fromName === "width" ? "جابه‌جایی عرض و ارتفاع" : "جابه‌جایی مبدأ و مقصد";
  swap.setAttribute("aria-label", swap.dataset.tip);
  swap.innerHTML = icon("exchange");
  first.before(group);
  group.append(first, swap, to.closest(".form-row"));
  swap.addEventListener("click", () => {
    const previous = from.value;
    from.value = to.value;
    to.value = previous;
    to.dispatchEvent(new Event("change", { bubbles: true }));
  });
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
  clearErrors();

  for (const spec of tool.inputs || []) {
    const el = document.querySelector(`#input-${spec.name}`);
    if (!el || el.disabled) continue;
    let value;
    if (el.validateCollection) {
      try { value = el.validateCollection(); }
      catch (error) { errors.push({ name: spec.name, message: error.message }); continue; }
    } else if (spec.type === "file") {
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
      if (empty) errors.push({ name: spec.name, message: "این قسمت را پر کنید" });
    }
    if (spec.type === "number" && value !== null && value !== undefined && !Number.isFinite(value)) {
      errors.push({ name: spec.name, message: "یک عدد وارد کنید" });
    }
    if (spec.type === "number" && Number.isFinite(value)) {
      if (spec.min !== undefined && value < spec.min) errors.push({name:spec.name, message:`حداقل مقدار ${spec.min} است`});
      if (spec.max !== undefined && value > spec.max) errors.push({name:spec.name, message:`حداکثر مقدار ${spec.max} است`});
    }
    inputs[spec.name] = value;
  }

  if (errors.length) {
    for (const e of errors) showFieldError(e.name, e.message);
    const first = document.getElementById(`input-${errors[0].name}`);
    const details = first?.closest("details"); if (details) details.open = true;
    first?.focus();
    return;
  }

  data.busy = true;
  ui.setBusy(true);
  clearResult();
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
    ui.toast(`خطا در پردازش: ${failure.message || failure}`, "error", 5000);
    return;
  }
  feedback.textContent = "";
  renderResult(outputs, tool, inputs);
  void revealResult(document.getElementById("output-panel"));
  if (!inExtension) await recordHistory(inputs, outputs);
}

function isFileMeta(v) {
  return !!v && typeof v === "object" && (v.type === "file" || v.type === "files");
}

const unitNames = {
  px: "پیکسل", pt: "پوینت", KB: "کیلوبایت", kg: "کیلوگرم", cm: "سانتی‌متر",
  m: "متر", W: "وات", "TH/s": "تراهش بر ثانیه", "kcal/روز": "کیلوکالری در روز",
};

function displayResult(value, spec, tool) {
  if (typeof value === "number") {
    return value.toLocaleString("fa-IR", { maximumFractionDigits: 10 });
  }
  if (typeof value !== "string") return JSON.stringify(value, null, 2);
  if (tool.category?.startsWith("calculator/") || tool.category === "design/css" ||
      tool.slug === "audio-info" || spec.name === "aspect_ratio" || tool.slug === "utf8-size") {
    // متن و کدهای قابل استفاده در ابزارهای دیگر باید با همان نویسه‌ها نمایش داده شوند.
    if (/[a-z#]/i.test(value)) return value;
    return value.replace(/[0-9]/g, digit => "۰۱۲۳۴۵۶۷۸۹"[digit])
      .replace(/(?<=\d)\.(?=\d)/g, "٫").replaceAll("%", "٪");
  }
  return value;
}

function renderResult(outputs, tool, inputs = {}) {
  const container = document.getElementById("tool-result");
  const fileResult = Object.values(outputs || {}).some(v => v instanceof Blob || (Array.isArray(v) && v.some(x => x instanceof Blob)));
  const details = document.createElement("details");
  details.className = "result-details advanced-settings";
  details.innerHTML = '<summary>جزئیات فایل</summary>';
  const numericResults = !fileResult && (tool.outputs || []).filter(spec => typeof outputs?.[spec.name] === "number").length > 1;
  container.classList.toggle("numeric-results", numericResults);
  container.classList.toggle("multiple-results", !fileResult && (tool.outputs || []).filter(spec => outputs?.[spec.name] != null).length > 1);

  const visibleOutputs = (tool.outputs || []).filter(spec => outputs?.[spec.name] != null);
  for (const spec of visibleOutputs) {
    const val = outputs[spec.name];
    const card = document.createElement("div");
    card.className = "result-card";
    if (typeof val === "number") card.classList.add("numeric-card");
    if (typeof val === "number" || (typeof val === "string" && !val.includes("\n") && val.length < 160)) card.classList.add("scalar-card");

    const label = document.createElement("div");
    label.className = "result-label";
    label.textContent = spec.label + (spec.unit ? ` (${unitNames[spec.unit] || spec.unit})` : "");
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
        dl.className = "icon-btn download-result";
        dl.innerHTML = `${icon("download")}`;
        dl.dataset.tip = "دانلود";
        dl.setAttribute("aria-label", "دانلود");
        const preview = filePreview(file, url);
        const textPreview = preview.querySelector(".result-value");
        if (textPreview) textPreview.dir = "rtl";
        const actions = preview.querySelector(".preview-actions");
        actions.appendChild(dl);
        addTransferAction(actions, file);
        card.appendChild(preview);
      }
    } else if (isFileMeta(val)) {
      const p = document.createElement("p");
      p.className = "history-note";
      p.textContent = `${val.name || "فایل"} — فایل‌ها ذخیره نمی‌شوند. برای ساخت دوباره، فایل را انتخاب کنید.`;
      card.appendChild(p);
    } else {
      const text = typeof val === "object" ? JSON.stringify(val, null, 2) : String(val);
      const report = structuredResult(val, tool);
      const pre = report || document.createElement("pre");
      pre.classList.add("result-value");
      if (!report) pre.textContent = displayResult(val, spec, tool);
      pre.dir = report ? "rtl" : typeof val === "object" ||
        (typeof val === "string" && /^[\s]*[\[{]/.test(val)) ? "ltr" : "auto";
      card.appendChild(pre);

      const row = document.createElement("div");
      row.className = "result-actions";
      row.innerHTML = `
        <button type="button" class="icon-btn" data-tip="کپی" aria-label="کپی">${icon("copy")}</button>
        <button type="button" class="icon-btn" data-tip="دانلود" aria-label="دانلود">${icon("download")}</button>`;
      row.children[0].addEventListener("click", () => ui.copyToClipboard(text));
      row.children[1].addEventListener("click", () => {
        const a = document.createElement("a");
        a.href = objectUrl(new Blob([text], { type: "text/plain;charset=utf-8" }));
        a.download = `${spec.name}.txt`;
        a.click();
      });
      if (typeof val === "number") row.children[1].remove();
      if (typeof val === "number" || typeof val === "string") addTransferAction(row, val);
      if (visibleOutputs.length === 1 && spec.label === "نتیجه" && !spec.unit) {
        label.remove();
        document.querySelector("#output-panel .panel-title").appendChild(row);
      } else {
        const head = document.createElement("div");
        head.className = "result-head";
        head.append(label, row);
        card.prepend(head);
      }
    }

    (fileResult && !(val instanceof Blob) && !(Array.isArray(val) && val.some(x => x instanceof Blob)) ? details : container).appendChild(card);
  }
  if (details.children.length > 1) container.appendChild(details);
  if (inExtension) {
    for (const action of document.querySelectorAll("#output-panel [data-tip]")) action.title = action.dataset.tip;
  }
  document.getElementById("output-panel").hidden = false;
  if (!inExtension) resultActions({tool, inputs, outputs});
}

function addTransferAction(actions, value) {
  if (inExtension) return;
  const type = value instanceof File ? value.type || "file" : typeof value === "number" ? "number" : "text";
  const targets = registry.findCompatibleTools(data.manifest, [type], data.toolMeta.slug);
  if (value instanceof File && data.toolMeta.slug !== "zip-create") {
    const archive = registry.findToolBySlug(data.manifest, "zip-create");
    if (archive && !targets.includes(archive)) targets.push(archive);
  }
  if (!targets.length) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "icon-btn transfer-btn";
  btn.dataset.tip = "استفاده از این نتیجه در ابزار دیگر";
  btn.setAttribute("aria-label", btn.dataset.tip);
  btn.innerHTML = icon("transfer");
  btn.addEventListener("click", () => openChainPicker(targets, value));
  actions.appendChild(btn);
}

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
          <button type="button" class="chain-remove" data-idx="${i}" data-tip="حذف مرحله" aria-label="حذف مرحله">${icon("close")}</button>
        </span>
      `
      )
      .join('<span class="chain-arrow">←</span>')}
    <button type="button" class="icon-btn" id="chain-clear" data-tip="پاک کردن مراحل" aria-label="پاک کردن مراحل">${icon("eraser")}</button>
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

async function handleChainIncoming(params) {
  const key = params.get("bf");
  try {
    const value = key ? await takeTransfer(key) : params.get("v");
    if (value == null) throw new Error();
    const inputs = data.tool.inputs || [];
    const file = value instanceof File;
    const preferred = file ? "file" : typeof value === "number" ? "number" : "textarea";
    const spec = inputs.find(i => i.type === preferred)
      || (!file && inputs.find(i => ["text", "textarea", "number"].includes(i.type)));
    const el = spec && document.getElementById(`input-${spec.name}`);
    if (!el || el.disabled) throw new Error();
    if (file) {
      const dt = new DataTransfer();
      dt.items.add(value);
      el.files = dt.files;
    } else {
      el.value = String(value);
      if (!el.value && value !== "") throw new Error();
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
    el.dispatchEvent(new Event("change", { bubbles: true }));
    const details = el.closest("details");
    if (details) details.open = true;
    document.getElementById("compute-feedback").textContent = `«${spec.label}» از نتیجهٔ قبلی پر شد.`;
    el.focus({ preventScroll: true });
  } catch {
    document.getElementById("compute-feedback").textContent = "انتقال نتیجه انجام نشد. ورودی را وارد کنید یا به ابزار قبلی برگردید.";
  }
  const url = new URL(location.href);
  for (const name of ["from", "bf", "v"]) url.searchParams.delete(name);
  window.history.replaceState({ transferred: true }, "", url);
}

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

async function takeTransfer(key) {
  const record = await blobDb("readwrite", store => {
    const request = store.get(key);
    store.delete(key);
    return request;
  });
  if (record?.blob) return new File([record.blob], record.name, { type: record.blob.type });
  return record?.value;
}

function openChainPicker(targets, value) {
  const content = document.createElement("div");
  content.className = "picker";
  const searchBox = document.createElement("input");
  searchBox.type = "search";
  searchBox.placeholder = "جستجوی ابزار";
  searchBox.setAttribute("aria-label", searchBox.placeholder);
  const list = document.createElement("div");
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  if (targets.length > 6) content.append(searchBox);
  content.append(list, status);
  const render = () => {
    const matches = searchBox.value.trim() ? search(targets, searchBox.value, categoryOf).found : targets;
    list.innerHTML = matches.map(t => `
      <button type="button" data-slug="${ui.escapeAttr(t.slug)}">
        ${icon(kindFor(t).icon)}${ui.escapeHtml(t.title)}
      </button>`).join("");
    status.textContent = matches.length ? "" : "ابزاری پیدا نشد.";
  };
  render();
  searchBox.addEventListener("input", render);
  list.addEventListener("click", async event => {
    const btn = event.target.closest("button");
    if (!btn || list.inert) return;
    list.inert = true;
    searchBox.disabled = true;
    status.textContent = "در حال انتقال…";
    try {
      const key = crypto.getRandomValues(new Uint32Array(4)).join("-");
      await blobDb("readwrite", store => store.put({ value }, key));
      if (!content.isConnected) {
        await takeTransfer(key);
        return;
      }
      chain.push({ slug: data.toolMeta.slug, title: data.tool.title });
      const params = new URLSearchParams({ from: data.toolMeta.slug, bf: key });
      location.href = `/tool/${encodeURIComponent(btn.dataset.slug)}/?${params}`;
    } catch {
      list.inert = false;
      searchBox.disabled = false;
      status.textContent = "انتقال انجام نشد. دوباره تلاش کنید.";
    }
  });
  ui.openModal({ title: "استفاده از نتیجه در کدام ابزار؟", content });
  if (searchBox.isConnected) searchBox.focus();
}

// ============================================================
// History
// ============================================================
const OPEN_KEY = "tbox:open-history";
const MAX_TEXT = 8000;

async function recordHistory(inputs, outputs) {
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

  const close = drawer.querySelector("#drawer-close");
  close.addEventListener("click", closeHistoryDrawer);
  close.focus();

  await renderHistoryDrawer();
}

function closeHistoryDrawer() {
  const wasOpen = document.querySelector(".drawer");
  document.querySelectorAll(".drawer-backdrop, .drawer").forEach((el) => el.remove());
  if (wasOpen) document.getElementById("header-history-btn")?.focus();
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
    body.innerHTML = `<div class="empty-state">${icon("history")}<p>هنوز کاری انجام نداده‌اید</p></div>`;
  };
  if (!items.length) return empty();

  body.innerHTML = "";

  let previousDate;
  for (const it of items) {
    const created = new Date(it.createdAt);
    const date = created.toLocaleDateString("fa-IR", { dateStyle: "long" });
    if (date !== previousDate) {
      const heading = document.createElement("h3");
      heading.className = "history-date";
      heading.textContent = created.toDateString() === new Date().toDateString() ? "امروز" : date;
      body.appendChild(heading);
      previousDate = date;
    }
    const tool = findToolForHistory(it);
    const k = tool ? kindFor(tool) : kindOf(it.toolTitle);
    const row = document.createElement("div");
    row.className = "history-item";
    row.innerHTML = `
      <button type="button" class="history-open">
        ${icon(k.icon)}
        <span class="history-text">
          <span class="history-item-title">${ui.escapeHtml(it.toolTitle || it.toolId || "")}</span>
          <span class="history-item-meta" dir="auto">${previewText(it.outputSummary)}</span>
        </span>
        <span class="history-time">${created.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}</span>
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
        const heading = row.previousElementSibling;
        row.remove();
        if (heading?.matches(".history-date") && !heading.nextElementSibling?.matches(".history-item")) heading.remove();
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
  document.getElementById("tool-form").dispatchEvent(new Event("change"));
  if (it.data?.truncated || (!it.data && JSON.stringify(it).includes("…"))) {
    ui.toast("متن بلند بوده و فقط بخشی از آن ذخیره شده", "info", 4000);
  }
}

function previewText(summary) {
  if (!summary || typeof summary !== "object") return "";
  const v = Object.values(summary)[0];
  if (v === undefined || v === null) return "";
  if (isFileMeta(v)) return ui.escapeHtml(v.name || "فایل");
  if (typeof v === "number") return v.toLocaleString("fa-IR");
  return ui.escapeHtml(String(typeof v === "object" ? JSON.stringify(v) : v).slice(0, 80));
}

function formatBytes(n) {
  if (n < 1024) return `${n} ب`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} ک‌ب`;
  return `${(n / 1024 / 1024).toFixed(2)} م‌ب`;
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
  if (inExtension) {
    document.getElementById("tool-container").textContent = "بارگذاری ابزار انجام نشد. افزونه را دوباره باز کنید.";
  }
});
