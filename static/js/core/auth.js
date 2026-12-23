// path: static/js/core/auth.js
// Login/register modal, session state, header rendering.

import * as ui from "./ui.js";

const state = {
  authenticated: false,
  username: null,
  id: null,
};

const listeners = new Set();

export function isAuthenticated() { return state.authenticated; }
export function getState() { return { ...state }; }
export function onChange(fn) { listeners.add(fn); }
function emit() {
  for (const fn of listeners) {
    try { fn(); } catch { /* ignore */ }
  }
}

function getCsrfToken() {
  const m = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : "";
}

export async function refresh() {
  try {
    const res = await fetch("/api/auth/me/", { credentials: "same-origin" });
    if (res.ok) {
      const data = await res.json();
      setState(data);
    }
  } catch {
    // ignore
  }
}

function setState(data) {
  if (data && data.authenticated) {
    state.authenticated = true;
    state.username = data.username;
    state.id = data.id;
  } else {
    state.authenticated = false;
    state.username = null;
    state.id = null;
  }
  emit();
}

export function renderHeaderState() {
  const btn = document.getElementById("header-login-btn");
  if (!btn) return;
  const text = btn.querySelector(".login-text") || btn;
  if (state.authenticated) {
    text.textContent = state.username;
    btn.title = "خروج";
    btn.onclick = () => {
      if (confirm("خروج از حساب؟")) logout();
    };
  } else {
    text.textContent = "ورود";
    btn.title = "ورود یا ثبت‌نام";
    btn.onclick = () => openModal("login");
  }
}

export async function logout() {
  try {
    await fetch("/api/auth/logout/", {
      method: "POST",
      credentials: "same-origin",
      headers: { "X-CSRFToken": getCsrfToken() },
    });
  } catch {
    // ignore
  }
  setState({ authenticated: false });
  ui.toast("خارج شدید", "success");
}

export function openModal(mode = "login") {
  const content = document.createElement("div");
  content.innerHTML = `
    <form id="auth-form" class="form-row" style="gap:12px">
      <div class="form-row">
        <label class="form-label" for="auth-username">نام کاربری</label>
        <input type="text" id="auth-username" autocomplete="username" required>
      </div>
      <div class="form-row">
        <label class="form-label" for="auth-password">رمز عبور</label>
        <input type="password" id="auth-password" autocomplete="current-password" required>
      </div>
      <div class="form-error" id="auth-error" aria-live="assertive"></div>
      <div style="display:flex; gap:8px; justify-content:space-between; align-items:center">
        <button type="submit" class="btn btn-primary" id="auth-submit">ورود</button>
        <button type="button" class="btn btn-ghost" id="auth-switch">ثبت‌نام</button>
      </div>
    </form>
  `;

  let currentMode = mode;

  const setMode = (m) => {
    currentMode = m;
    const submit = content.querySelector("#auth-submit");
    const sw = content.querySelector("#auth-switch");
    if (m === "login") {
      submit.textContent = "ورود";
      sw.textContent = "ثبت‌نام";
    } else {
      submit.textContent = "ثبت‌نام";
      sw.textContent = "ورود";
    }
    content.querySelector("#auth-error").textContent = "";
  };

  content.querySelector("#auth-switch").addEventListener("click", () => {
    setMode(currentMode === "login" ? "register" : "login");
  });

  content.querySelector("#auth-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = content.querySelector("#auth-username").value.trim();
    const password = content.querySelector("#auth-password").value;
    const errEl = content.querySelector("#auth-error");
    errEl.textContent = "";
    const submitBtn = content.querySelector("#auth-submit");
    submitBtn.disabled = true;
    try {
      const url = currentMode === "login" ? "/api/auth/login/" : "/api/auth/register/";
      const res = await fetch(url, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCsrfToken(),
        },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        errEl.textContent = data.error || "خطای ناشناخته";
        return;
      }
      setState({ authenticated: true, username: data.username, id: data.id });
      ui.closeModal();
      ui.toast(currentMode === "login" ? "خوش آمدید" : "ثبت‌نام شد", "success");
    } catch (err) {
      errEl.textContent = "خطای شبکه: " + (err.message || err);
    } finally {
      submitBtn.disabled = false;
    }
  });

  ui.openModal({
    title: mode === "login" ? "ورود" : "ثبت‌نام",
    content,
    onClose: () => {},
  });

  setMode(mode);
}