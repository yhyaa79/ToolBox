// path: static/js/core/ui.js
// Shared UI primitives: toast, modal, copy, spinner, dropzone helpers.

import { icon } from "./icons.js";

let busyCount = 0;

export function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function escapeAttr(s) {
  return escapeHtml(s).replace(/`/g, "&#096;");
}

export function toast(message, kind = "info", ms = 3200) {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.setAttribute("role", kind === "error" ? "alert" : "status");
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 200);
  }, ms);
}

export function setBusy(busy) {
  busyCount = Math.max(0, busyCount + (busy ? 1 : -1));
  document.querySelectorAll("button[type=submit]").forEach((b) => {
    b.disabled = busyCount > 0;
    b.classList.toggle("is-busy", busyCount > 0);
  });
}

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast("کپی شد", "success", 1600);
  } catch {
    toast("کپی ناموفق بود", "error");
  }
}

// ------- Modal -------
let activeModal = null;
let lastFocus = null;

export function openModal({ title, content, footer, onClose, className = "" }) {
  closeModal();
  lastFocus = document.activeElement;
  const root = document.getElementById("modal-root");
  if (!root) return;

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });

  const modal = document.createElement("div");
  modal.className = `modal ${className}`;
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");

  const header = document.createElement("div");
  header.className = "modal-header";
  const h2 = document.createElement("h2");
  h2.textContent = title || "";
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "modal-close";
  closeBtn.setAttribute("aria-label", "بستن");
  closeBtn.dataset.tip = "بستن";
  closeBtn.innerHTML = icon("close");
  closeBtn.addEventListener("click", closeModal);
  header.appendChild(h2);
  header.appendChild(closeBtn);
  modal.appendChild(header);

  const body = document.createElement("div");
  body.className = "modal-body";
  if (typeof content === "string") body.innerHTML = content;
  else if (content instanceof Node) body.appendChild(content);
  modal.appendChild(body);

  if (footer) {
    const f = document.createElement("div");
    f.className = "modal-footer";
    if (typeof footer === "string") f.innerHTML = footer;
    else if (footer instanceof Node) f.appendChild(footer);
    modal.appendChild(f);
  }

  backdrop.appendChild(modal);
  root.appendChild(backdrop);
  activeModal = { backdrop, onClose };

  // Focus first focusable
  const focusable = modal.querySelector("button, [href], input, select, textarea");
  if (focusable) focusable.focus();
}

export function closeModal() {
  if (!activeModal) return;
  const { backdrop, onClose } = activeModal;
  backdrop.remove();
  activeModal = null;
  if (onClose) {
    try { onClose(); } catch { /* ignore */ }
  }
  if (lastFocus && lastFocus.focus) {
    try { lastFocus.focus(); } catch { /* ignore */ }
  }
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && activeModal) closeModal();
});