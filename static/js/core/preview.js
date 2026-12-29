// path: static/js/core/preview.js
// پیش‌نمایش فایل‌های ورودی و خروجی + نمایش بزرگ عکس

import { icon } from "./icons.js";
import * as ui from "./ui.js";

export function fileKind(file) {
  const type = file.type || "";
  const ext = (file.name || "").split(".").pop().toLowerCase();
  if (type.startsWith("image/") || /^(png|jpe?g|webp|gif|svg|bmp|avif|heic|heif)$/.test(ext)) return "image";
  if (type.startsWith("video/") || /^(mp4|webm|mov|mkv|avi)$/.test(ext)) return "video";
  if (type.startsWith("audio/") || /^(mp3|wav|ogg|m4a|flac|aac)$/.test(ext)) return "audio";
  if (type === "application/pdf" || ext === "pdf") return "pdf";
  if (type.startsWith("text/") || /json|xml|yaml/.test(type) || /^(txt|csv|json|xml|ya?ml|md|log|srt)$/.test(ext)) return "text";
  return "file";
}

export function formatSize(n) {
  const format = value => value.toLocaleString("fa-IR", { maximumFractionDigits: 2 });
  if (n < 1024) return `${format(n)} بایت`;
  if (n < 1024 * 1024) return `${format(n / 1024)} کیلوبایت`;
  return `${format(n / 1024 / 1024)} مگابایت`;
}

function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html) node.innerHTML = html;
  return node;
}

function fallback(file, message) {
  const ext = ((file.name || "").split(".").pop() || "").slice(0, 5);
  return el("div", "file-card",
    `<span class="file-ext">${icon("pdf")}<b>${ui.escapeHtml(ext.toUpperCase())}</b></span>
     <span>${ui.escapeHtml(message)}</span>`);
}

// url را سازنده می‌دهد تا خودش هم آن را آزاد کند
export function filePreview(file, url) {
  const kind = fileKind(file);
  const name = file.name || "فایل";
  const wrap = el("div", "preview-wrap");
  const box = el("figure", `preview preview-${kind}`);
  const actions = el("div", "preview-actions");
  const stage = el("div", "preview-stage");
  const cantShow = () => stage.replaceChildren(fallback(file, "مرورگر نمی‌تواند این قالب را نشان دهد"));

  if (kind === "image") {
    const button = el("button", "zoomable");
    button.type = "button";
    button.setAttribute("aria-label", "بزرگ‌نمایی");
    const img = el("img");
    img.alt = name;
    img.onerror = cantShow;
    img.src = url;
    button.prepend(img);
    button.addEventListener("click", () => openLightbox(url, name));
    stage.append(button);
    const zoom = el("button", "icon-btn", icon("expand"));
    zoom.type = "button";
    zoom.dataset.tip = "بزرگ‌نمایی";
    zoom.setAttribute("aria-label", "بزرگ‌نمایی");
    zoom.addEventListener("click", () => openLightbox(url, name));
    actions.append(zoom);
  } else if (kind === "video" || kind === "audio") {
    if (kind === "audio") stage.append(el("span", "audio-art", icon("audio")));
    const media = el(kind);
    media.controls = true;
    media.preload = "metadata";
    media.playsInline = true;
    media.onerror = cantShow;
    media.src = url;
    stage.append(media);
  } else if (kind === "pdf" && file.type === 'application/pdf') {
    const frame = el("iframe");
    frame.title = name;
    frame.setAttribute('sandbox', '');
    frame.src = url;
    const open = el("a", "icon-btn", icon("expand"));
    open.dataset.tip = "تمام‌صفحه";
    open.setAttribute("aria-label", "تمام‌صفحه");
    open.href = url;
    open.target = "_blank";
    open.rel = "noopener";
    stage.append(frame);
    actions.append(open);
  } else if (kind === "text") {
    const pre = el("pre", "result-value");
    pre.dir = "auto";
    file.slice(0, 20000).text().then((t) => {
      pre.textContent = file.size > 20000 ? `${t}\n…` : t;
    }).catch(cantShow);
    stage.append(pre);
  } else {
    stage.append(fallback(file, "این نوع فایل پیش‌نمایش ندارد"));
  }

  const caption = el("div", "preview-name");
  caption.textContent = `${name} · ${formatSize(file.size)}`;
  const head = el("div", "preview-head");
  head.append(caption, actions);
  box.append(stage);
  wrap.append(head, box);
  return wrap;
}

export function openLightbox(url, name) {
  const last = document.activeElement;
  const root = el("div", "lightbox");
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", name);
  root.innerHTML = `
    <div class="lightbox-box">
      <div class="lightbox-bar">
        <button type="button" class="icon-btn" data-z="out" aria-label="کوچک‌تر" data-tip="کوچک‌تر">${icon("zoomOut")}</button>
        <span class="lightbox-zoom">۱۰۰٪</span>
        <button type="button" class="icon-btn" data-z="in" aria-label="بزرگ‌تر" data-tip="بزرگ‌تر">${icon("zoomIn")}</button>
        <button type="button" class="icon-btn lightbox-close" aria-label="بستن" data-tip="بستن">${icon("close")}</button>
      </div>
      <div class="lightbox-stage"><img alt=""></div>
    </div>`;
  const img = root.querySelector("img");
  const label = root.querySelector(".lightbox-zoom");
  let scale = 1;
  let fitWidth = 0;

  const zoom = (next) => {
    if (!fitWidth) fitWidth = img.clientWidth;
    scale = Math.min(5, Math.max(0.25, next));
    const free = scale === 1;
    img.style.maxWidth = img.style.maxHeight = free ? "" : "none";
    img.style.width = free ? "" : `${fitWidth * scale}px`;
    label.textContent = `${Math.round(scale * 100).toLocaleString("fa-IR")}٪`;
  };
  const close = () => {
    document.removeEventListener("keydown", onKey);
    document.body.style.overflow = "";
    root.remove();
    last?.focus?.();
  };
  const onKey = (e) => {
    if (e.key === "Escape") close();
    if (e.key === "+" || e.key === "=") zoom(scale + 0.25);
    if (e.key === "-") zoom(scale - 0.25);
  };

  root.querySelector('[data-z="in"]').addEventListener("click", () => zoom(scale + 0.25));
  root.querySelector('[data-z="out"]').addEventListener("click", () => zoom(scale - 0.25));
  root.querySelector(".lightbox-close").addEventListener("click", close);
  root.addEventListener("click", (e) => { if (e.target === root) close(); });
  document.addEventListener("keydown", onKey);
  img.src = url;
  document.body.style.overflow = "hidden";
  document.body.appendChild(root);
  root.querySelector(".lightbox-close").focus();
}
