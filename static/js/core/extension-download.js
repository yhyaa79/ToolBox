import { copyToClipboard } from "./ui.js";
import * as storage from "./storage.js";

const select = document.getElementById("extension-tool");
const download = document.getElementById("extension-download");
const install = document.getElementById("install-app");
const open = document.getElementById("open-quick");
const note = document.getElementById("install-note");
let promptEvent;

function updateDownload() {
  download.href = select.selectedOptions[0].dataset.download;
  open.href = `/extension/quick/?tool=${encodeURIComponent(select.value)}`;
}
select.addEventListener("change", updateDownload);
updateDownload();

function showInstall(available) {
  install.hidden = !available;
  open.hidden = available;
  note.textContent = available
    ? "برنامه در پنجره‌ای جدا باز می‌شود."
    : "برای نصب برنامه، گزینهٔ نصب را در منوی مرورگر انتخاب کنید.";
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  promptEvent = event;
  showInstall(true);
});

install.addEventListener("click", async () => {
  if (!promptEvent) return;
  const event = promptEvent;
  promptEvent = null;
  install.disabled = true;
  storage.set("quick-tool", select.value);
  try {
    await event.prompt();
    const choice = await event.userChoice;
    showInstall(false);
    if (choice.outcome === "accepted") note.textContent = "برنامه را از فهرست برنامه‌ها باز کنید.";
  } catch {
    showInstall(false);
  } finally {
    install.disabled = false;
  }
});

window.addEventListener("appinstalled", () => {
  showInstall(false);
  note.textContent = "برنامه نصب شد.";
});
open.addEventListener("click", () => storage.set("quick-tool", select.value));

const address = document.getElementById("browser-address");
const switchBrowser = document.getElementById("switch-browser");
let edge = /Edg\//.test(navigator.userAgent);
function updateAddress() {
  address.textContent = edge ? "edge://extensions" : "chrome://extensions";
  switchBrowser.textContent = edge ? "برای کروم" : "برای اج";
}
switchBrowser.addEventListener("click", () => {
  edge = !edge;
  updateAddress();
});
updateAddress();
document.getElementById("copy-address").addEventListener("click", () => copyToClipboard(address.textContent));
