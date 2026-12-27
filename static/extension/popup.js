import { icon } from "../js/core/icons.js";
import { search } from "../js/core/search.js";
import * as storage from "../js/core/storage.js";

const TOOL_KEY = "quick-tool";

export function setupPopup(tools, categoryOf, webApp) {
  const params = new URLSearchParams(location.search);
  const requested = params.get(webApp ? "tool" : "tab") || storage.get(TOOL_KEY);
  const selected = tools.find(tool => tool.slug === requested) || tools[0];
  const picker = document.getElementById("tool-picker");
  const query = document.getElementById("tool-search");
  const options = document.getElementById("tool-options");
  const toggle = document.getElementById("change-tool");
  const tab = document.getElementById("open-tab");
  const container = document.getElementById("tool-container");
  const isTab = webApp || params.has("tab");

  document.body.classList.toggle("standalone", isTab);
  tab.hidden = isTab;
  tab.href = `?tab=${encodeURIComponent(selected.slug)}`;
  tab.innerHTML = icon("expand");

  function choose(slug) {
    storage.set(TOOL_KEY, slug);
    location.replace(isTab && !webApp ? `?tab=${encodeURIComponent(slug)}` : location.pathname);
  }

  function renderOptions() {
    const term = query.value.trim();
    const matches = term ? search(tools, term, categoryOf).found : tools;
    options.replaceChildren();
    for (const tool of matches) {
      const option = document.createElement("button");
      option.type = "button";
      option.textContent = tool.title;
      option.dataset.slug = tool.slug;
      if (tool === selected) option.setAttribute("aria-current", "true");
      option.addEventListener("click", () => choose(tool.slug));
      options.append(option);
    }
    if (!matches.length) options.textContent = "ابزاری پیدا نشد";
    options.scrollTop = 0;
  }

  function showPicker(open) {
    picker.hidden = !open;
    container.hidden = open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.innerHTML = icon(open ? "close" : "search");
    toggle.title = open ? "بازگشت" : "تغییر ابزار";
    toggle.setAttribute("aria-label", toggle.title);
    if (open) {
      query.value = "";
      renderOptions();
      query.focus();
    } else {
      toggle.focus();
    }
  }

  toggle.innerHTML = icon("search");
  toggle.addEventListener("click", () => showPicker(picker.hidden));
  query.addEventListener("input", renderOptions);
  picker.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      showPicker(false);
    } else if (event.key === "Enter" && event.target === query) {
      options.querySelector("button")?.click();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = event.target === query ? options.firstElementChild :
        event.key === "ArrowDown" ? event.target.nextElementSibling : event.target.previousElementSibling;
      (next || query).focus();
    }
  });
  return selected.slug;
}

export function prepareForm(tool, form) {
  for (const action of form.querySelectorAll("button[data-tip]")) action.title = action.dataset.tip;
  const calculator = tool.slug === "scientific-calculator";
  if (calculator) addKeypad(form);
  form.querySelector("input:not([type=file]):not(:disabled), textarea, select")?.focus();
  form.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.isComposing &&
        (event.ctrlKey || event.metaKey || (calculator && event.target.id === "input-expression"))) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
}

function addKeypad(form) {
  const field = form.elements.expression;
  field.dir = "ltr";
  field.setAttribute("aria-label", "عبارت ریاضی");
  field.rows = 1;
  field.placeholder = "۰";
  field.spellcheck = false;
  const keys = form.querySelector(".form-actions");
  keys.classList.add("keypad");
  keys.dir = "ltr";
  const reset = keys.querySelector("#btn-reset");
  const submit = keys.querySelector(".btn-run");
  submit.textContent = "=";
  submit.setAttribute("aria-label", "دریافت نتیجه");
  keys.replaceChildren(reset);
  const symbols = ["(", ")", "÷", "۷", "۸", "۹", "×", "۴", "۵", "۶", "−", "۱", "۲", "۳", "+", "۰", "٫"];
  for (const symbol of symbols) {
    const key = document.createElement("button");
    key.type = "button";
    key.className = "btn";
    key.textContent = symbol;
    key.addEventListener("click", () => {
      field.setRangeText(symbol, field.selectionStart, field.selectionEnd, "end");
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.focus();
    });
    keys.append(key);
  }
  keys.append(submit);
  reset.addEventListener("click", () => field.focus());
}
