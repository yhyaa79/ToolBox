// path: static/js/core/netmonitor.js
// Monitors outgoing network bytes. Patches fetch and XMLHttpRequest.
// Categorises requests: "user" = contains user data, "meta" = metadata/API.
// Ordinary tool execution is local. Explicit snapshot publication counts as user data.

const state = {
  userBytes: 0,
  metaBytes: 0,
  requests: 0,
  indicatorEl: null,
};

let installed = false;

function isMetaRequest(url) {
  // API calls and static assets count as metadata, not user data.
  try {
    const u = new URL(url, window.location.origin);
    if (u.pathname.startsWith('/api/shares/')) return false;
    if (u.pathname.startsWith("/api/")) return true;
    if (u.pathname.startsWith("/static/")) return true;
    if (u.pathname === "/" || u.pathname.startsWith("/tool/") || u.pathname.startsWith("/privacy/"))
      return true;
    return false;
  } catch {
    return true;
  }
}

function bodyBytes(body) {
  if (body == null) return 0;
  if (typeof body === "string") return new TextEncoder().encode(body).length;
  if (body instanceof Blob) return body.size;
  if (body instanceof ArrayBuffer) return body.byteLength;
  if (ArrayBuffer.isView(body)) return body.byteLength;
  if (body instanceof URLSearchParams) return new TextEncoder().encode(body.toString()).length;
  if (body instanceof FormData) {
    // Conservative estimate: sum of file sizes + string field lengths.
    let n = 0;
    for (const [k, v] of body.entries()) {
      if (v instanceof File || v instanceof Blob) n += v.size;
      else if (typeof v === "string") n += v.length * 2;
    }
    return n;
  }
  return 0;
}

function record(url, bytes, method) {
  // GET requests with no body are still requests but count as metadata
  const isMeta = isMetaRequest(url);
  state.requests += 1;
  if (isMeta) {
    state.metaBytes += bytes;
  } else {
    state.userBytes += bytes;
  }
  render();
}

export function install() {
  if (installed) return;
  installed = true;

  const origFetch = window.fetch.bind(window);
  window.fetch = function patchedFetch(input, init = {}) {
    try {
      const url = typeof input === "string" ? input : input.url;
      const method = (init.method || (typeof input !== "string" && input.method) || "GET").toUpperCase();
      const bytes = bodyBytes(init.body);
      if (bytes > 0) record(url, bytes, method);
      else record(url, 0, method);
    } catch {
      // never break fetch
    }
    return origFetch(input, init);
  };

  const OrigXHR = window.XMLHttpRequest;
  function PatchedXHR() {
    const xhr = new OrigXHR();
    const origOpen = xhr.open.bind(xhr);
    const origSend = xhr.send.bind(xhr);
    let method = "GET", url = "";
    xhr.open = function (m, u, ...rest) {
      method = (m || "GET").toUpperCase();
      url = u;
      return origOpen(m, u, ...rest);
    };
    xhr.send = function (body) {
      try {
        const bytes = bodyBytes(body);
        record(url, bytes, method);
      } catch {
        // ignore
      }
      return origSend(body);
    };
    return xhr;
  }
  PatchedXHR.prototype = OrigXHR.prototype;
  window.XMLHttpRequest = PatchedXHR;
}

function formatBytes(n) {
  if (n < 1024) return `${n} بایت`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} کیلوبایت`;
  return `${(n / 1024 / 1024).toFixed(2)} مگابایت`;
}

function render() {
  const el = state.indicatorEl || (state.indicatorEl = document.getElementById("privacy-indicator"));
  if (!el) return;
  const userEl = el.querySelector(".sent-bytes");
  const metaEl = el.querySelector(".meta-bytes");
  if (userEl) {
    userEl.textContent = formatBytes(state.userBytes);
    userEl.classList.toggle("nonzero", state.userBytes > 0);
  }
  if (metaEl) {
    metaEl.textContent = `متادیتا/API: ${formatBytes(state.metaBytes)} · ${state.requests} درخواست`;
  }
}

export function renderIndicator() {
  const el = document.getElementById("privacy-indicator");
  if (!el) return;
  state.indicatorEl = el;
  el.innerHTML = `
    <details>
      <summary>🔒 پردازش محلی؛ ارسال فقط با اشتراک صریح</summary>
      <div class="privacy-details">
        <span>از فایل شما ارسال شده: <span class="sent-bytes">۰ بایت</span></span>
        <span class="meta-bytes">متادیتا/API: ۰ بایت · ۰ درخواست</span>
      </div>
    </details>
  `;
  render();
}

export function getCounters() {
  return { ...state };
}
