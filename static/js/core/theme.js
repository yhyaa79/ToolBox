// path: static/js/core/theme.js
// حالت روز/شب + راهنمای شناور (tooltip). در <head> بارگذاری می‌شود.
(function () {
  var KEY = "tbox:theme";
  var root = document.documentElement;
  var media = window.matchMedia("(prefers-color-scheme: dark)");

  try {
    var saved = localStorage.getItem(KEY) || sessionStorage.getItem(KEY);
    if (saved === "dark" || saved === "light") root.dataset.theme = saved;
  } catch (e) { /* ignore */ }

  function isDark() {
    return root.dataset.theme ? root.dataset.theme === "dark" : media.matches;
  }

  function labelButton() {
    var btn = document.getElementById("theme-btn");
    if (!btn) return;
    var label = isDark() ? "حالت روز" : "حالت شب";
    btn.dataset.tip = label;
    btn.setAttribute("aria-label", label);
  }

  function toggle() {
    var next = isDark() ? "light" : "dark";
    root.dataset.theme = next;
    try {
      // در حالت خصوصی چیزی در localStorage نوشته نمی‌شود
      var priv = sessionStorage.getItem("tbox:ephemeral") === "1";
      (priv ? sessionStorage : localStorage).setItem(KEY, next);
    } catch (e) { /* ignore */ }
    labelButton();
  }

  // ---------- tooltip ----------
  var DELAY = 200;
  var tip = null, target = null, timer = 0, pressTimer = 0, swallowClick = false;

  function hide() {
    clearTimeout(timer);
    target = null;
    if (tip) tip.classList.remove("show");
  }

  function show(el) {
    var text = el.dataset.tip;
    if (!text || !el.isConnected) return;
    if (!tip) {
      tip = document.createElement("div");
      tip.className = "tooltip";
      tip.setAttribute("aria-hidden", "true");
      document.body.appendChild(tip);
    }
    tip.textContent = text;
    var r = el.getBoundingClientRect();
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var below = r.top < h + 14; // اگر بالا جا نبود، زیر دکمه
    var center = r.left + r.width / 2;
    var left = Math.max(8, Math.min(center - w / 2, root.clientWidth - w - 8));
    tip.style.left = left + "px";
    tip.style.top = (below ? r.bottom + 10 : r.top - h - 10) + "px";
    tip.style.setProperty("--arrow", (center - left) + "px");
    tip.classList.toggle("below", below);
    tip.classList.add("show");
  }

  function schedule(el) {
    if (el === target) return;
    hide();
    target = el;
    timer = setTimeout(function () { show(el); }, DELAY);
  }

  var closestTip = function (node) {
    return node && node.closest ? node.closest("[data-tip]") : null;
  };

  document.addEventListener("pointerover", function (e) {
    if (e.pointerType !== "mouse") return;
    var el = closestTip(e.target);
    if (el) schedule(el); else hide();
  });
  document.addEventListener("pointerout", function (e) {
    if (e.pointerType === "mouse" && closestTip(e.relatedTarget) !== target) hide();
  });
  document.addEventListener("focusin", function (e) {
    var el = closestTip(e.target);
    if (el && e.target.matches(":focus-visible")) schedule(el);
  });
  document.addEventListener("focusout", hide);
  window.addEventListener("scroll", hide, true);

  // موبایل: نگه‌داشتن انگشت روی دکمه، نام آن را نشان می‌دهد
  document.addEventListener("pointerdown", function (e) {
    hide();
    swallowClick = false;
    if (e.pointerType === "mouse") return;
    var el = closestTip(e.target);
    if (!el) return;
    pressTimer = setTimeout(function () { swallowClick = true; show(el); }, 450);
  });
  ["pointerup", "pointercancel"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      clearTimeout(pressTimer);
      if (e.pointerType !== "mouse") setTimeout(hide, 900);
    });
  });
  document.addEventListener("click", function (e) {
    if (swallowClick) {
      swallowClick = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    hide();
    if (e.target.closest && e.target.closest("#theme-btn")) toggle();
  }, true);

  document.addEventListener("DOMContentLoaded", labelButton);
  media.addEventListener("change", labelButton);
})();